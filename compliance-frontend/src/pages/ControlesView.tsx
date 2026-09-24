import { useState } from 'react';
import { 
  Box, Paper, Typography, Table, TableBody, TableCell, TableContainer, 
  TableHead, TableRow, Chip, IconButton, Tooltip, TextField, 
  InputAdornment, Button, Alert, Dialog, DialogTitle, DialogContent, 
  DialogActions, Checkbox, Drawer, List, ListItem, 
  ListItemIcon, ListItemText, Divider, MenuItem 
} from '@mui/material';
import ShieldIcon from '@mui/icons-material/Shield';
import SearchIcon from '@mui/icons-material/Search';
import HistoryIcon from '@mui/icons-material/History';
import SyncIcon from '@mui/icons-material/Sync';
import ManageSearchIcon from '@mui/icons-material/ManageSearch';
import AssignmentTurnedInIcon from '@mui/icons-material/AssignmentTurnedIn';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import UndoIcon from '@mui/icons-material/Undo';
import CompareArrowsIcon from '@mui/icons-material/CompareArrows';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import ThumbUpAltIcon from '@mui/icons-material/ThumbUpAlt'; // <-- NUEVO ÍCONO PARA APROBAR

interface LogItem {
  fecha: string;
  usuario: string;
  accion: string;
}

interface ControlDOC {
  id: string;
  dominio: string;
  descripcion: string;
  estado: 'Implementado' | 'En Proceso' | 'No Implementado' | 'N/A';
  origen: 'Repositorio Oficial' | 'Local';
  modificado?: boolean; 
  requiereRevision?: boolean;
  requiereEvidencia: boolean;
  tareasCumplimiento: string;
  
  // NUEVOS CAMPOS DE APROBACIÓN
  estadoAprobacion: 'Aprobado' | 'Pendiente de Aprobación';
  aprobadoPor?: string;

  datosOriginales?: {
    dominio: string;
    descripcion: string;
    estado: 'Implementado' | 'En Proceso' | 'No Implementado' | 'N/A';
    requiereEvidencia: boolean;
    tareasCumplimiento: string;
  };
  logs: LogItem[];
}

type TipoCambio = 'Nuevo' | 'Eliminado' | 'Modificado' | 'Igual';

interface AnalisisCambio {
  id: string;
  tipo: TipoCambio;
  remoto: any | null;
  local: ControlDOC | null;
  seleccionado: boolean;
  camposCambiados?: string[];
}

const BD_LOCAL_MOCK: ControlDOC[] = [
  { 
    id: 'DOC-001', dominio: 'Seguridad de la Arquitectura', descripcion: 'Diseño de red compartimentada original.', 
    estado: 'Implementado', origen: 'Repositorio Oficial', modificado: false, requiereRevision: false,
    requiereEvidencia: true, tareasCumplimiento: '1. Planos de red \n2. Configuración de Firewall',
    estadoAprobacion: 'Aprobado', aprobadoPor: 'Director_CSIRT', // <-- ESTADO INICIAL
    datosOriginales: { dominio: 'Seguridad de la Arquitectura', descripcion: 'Diseño de red compartimentada original.', estado: 'Implementado', requiereEvidencia: true, tareasCumplimiento: '1. Planos de red \n2. Configuración de Firewall' },
    logs: [{ fecha: '2026-09-01 10:00', usuario: 'Admin_Sistema', accion: 'Control importado del repositorio y aprobado por Director_CSIRT' }] 
  }
];

export default function ControlesView() {
  const [searchTerm, setSearchTerm] = useState('');
  const [controles, setControles] = useState<ControlDOC[]>(BD_LOCAL_MOCK);
  
  const [modalSyncAbierto, setModalSyncAbierto] = useState(false);
  const [analisis, setAnalisis] = useState<AnalisisCambio[]>([]);
  const [sincronizando, setSincronizando] = useState(false);
  const [cambioDetalleEnVista, setCambioDetalleEnVista] = useState<AnalisisCambio | null>(null);

  const [modalEditAbierto, setModalEditAbierto] = useState(false);
  const [controlEditando, setControlEditando] = useState<ControlDOC | null>(null);

  const [drawerAbierto, setDrawerAbierto] = useState(false);
  const [controlSeleccionado, setControlSeleccionado] = useState<ControlDOC | null>(null);

  const GITHUB_USER = 'AntonioReyH'; 
  const GITHUB_REPO = 'cibercompliance-datos-abiertos'; 
  const FILE_PATH = 'matriz_controles.json';

  const iniciarSincronizacion = async () => {
    setSincronizando(true);
    setModalSyncAbierto(true);
    try {
      const resCommits = await fetch(`https://api.github.com/repos/${GITHUB_USER}/${GITHUB_REPO}/commits?path=${FILE_PATH}&per_page=1&t=${new Date().getTime()}`);
      const dataCommits = await resCommits.json();
      const commitSha = dataCommits.length > 0 ? dataCommits[0].sha : 'main';
      
      const resControles = await fetch(`https://raw.githubusercontent.com/${GITHUB_USER}/${GITHUB_REPO}/${commitSha}/${FILE_PATH}`);
      const datosRemotos: any[] = await resControles.json();

      const nuevosAnalisis: AnalisisCambio[] = [];
      const idsProcesados = new Set<string>();

      datosRemotos.forEach(remoto => {
        idsProcesados.add(remoto.id);
        const local = controles.find(c => c.id === remoto.id);
        
        if (!local) {
          nuevosAnalisis.push({ id: remoto.id, tipo: 'Nuevo', remoto, local: null, seleccionado: true });
        } else {
          const camposAlterados: string[] = [];
          if (local.descripcion !== remoto.descripcion) camposAlterados.push('Descripción');
          if (local.dominio !== remoto.dominio) camposAlterados.push('Dominio');

          const esIgual = camposAlterados.length === 0;
          nuevosAnalisis.push({ id: remoto.id, tipo: esIgual ? 'Igual' : 'Modificado', remoto, local, seleccionado: !esIgual, camposCambiados: camposAlterados });
        }
      });

      controles.forEach(local => {
        if (local.origen === 'Repositorio Oficial' && !idsProcesados.has(local.id)) {
          nuevosAnalisis.push({ id: local.id, tipo: 'Eliminado', remoto: null, local, seleccionado: false });
        }
      });

      setAnalisis(nuevosAnalisis);
    } catch (err) {
      alert("Error al conectar con el repositorio.");
      setModalSyncAbierto(false);
    } finally {
      setSincronizando(false);
    }
  };

  const aplicarCambiosSeleccionados = () => {
    let nuevosControles = [...controles];
    const fechaLog = new Date().toLocaleString('es-CL');

    analisis.filter(a => a.seleccionado).forEach(cambio => {
      if (cambio.tipo === 'Nuevo' && cambio.remoto) {
        nuevosControles.push({
          ...cambio.remoto, estado: 'No Implementado', origen: 'Repositorio Oficial', modificado: false, requiereRevision: false, requiereEvidencia: cambio.remoto.requiereEvidencia || false, tareasCumplimiento: cambio.remoto.tareasCumplimiento || '',
          estadoAprobacion: 'Pendiente de Aprobación', aprobadoPor: undefined, // <-- ENTRA COMO PENDIENTE
          datosOriginales: { dominio: cambio.remoto.dominio, descripcion: cambio.remoto.descripcion, estado: 'No Implementado', requiereEvidencia: cambio.remoto.requiereEvidencia || false, tareasCumplimiento: cambio.remoto.tareasCumplimiento || '' },
          logs: [{ fecha: fechaLog, usuario: 'Admin_Sistema', accion: 'Importado desde Repositorio (Enviado a revisión para aprobación)' }]
        });
      } else if (cambio.tipo === 'Modificado' && cambio.remoto && cambio.local) {
        const necesitaRevision = cambio.local.estado === 'Implementado' || cambio.local.estado === 'En Proceso';
        const msjRevision = necesitaRevision ? ' (Alerta: Requiere revisión de cumplimiento)' : '';

        nuevosControles = nuevosControles.map(c => c.id === cambio.id ? { 
          ...c, ...cambio.remoto, modificado: false, requiereRevision: necesitaRevision,
          estadoAprobacion: 'Pendiente de Aprobación', aprobadoPor: undefined, // <-- PIERDE LA APROBACIÓN AL ACTUALIZARSE
          datosOriginales: { dominio: cambio.remoto.dominio, descripcion: cambio.remoto.descripcion, estado: c.estado, requiereEvidencia: cambio.remoto.requiereEvidencia, tareasCumplimiento: cambio.remoto.tareasCumplimiento },
          logs: [...c.logs, { fecha: fechaLog, usuario: 'Admin_Sistema', accion: `Regla actualizada desde Repositorio${msjRevision}. Requiere nueva aprobación.` }] 
        } : c);
      } else if (cambio.tipo === 'Eliminado') {
        nuevosControles = nuevosControles.filter(c => c.id !== cambio.id);
      }
    });
    setControles(nuevosControles);
    setModalSyncAbierto(false);
  };

  const agregarControlLocal = () => {
    const nuevoControl: ControlDOC = {
      id: `LOC-${Math.floor(Math.random() * 1000)}`, dominio: 'Normativa Interna', descripcion: 'Describa el control interno aquí...',
      estado: 'No Implementado', origen: 'Local', modificado: false, requiereRevision: false, requiereEvidencia: false, tareasCumplimiento: '',
      estadoAprobacion: 'Pendiente de Aprobación', aprobadoPor: undefined,
      logs: [{ fecha: new Date().toLocaleString('es-CL'), usuario: 'Admin_Sistema', accion: 'Control local creado manualmente. Esperando aprobación.' }]
    };
    setControles([nuevoControl, ...controles]);
  };

  const abrirEdicion = (control: ControlDOC) => {
    setControlEditando({ ...control });
    setModalEditAbierto(true);
  };

  const guardarEdicion = () => {
    if (controlEditando) {
      setControles(prev => prev.map(c => {
        if (c.id === controlEditando.id) {
          const esPrimeraVez = c.origen === 'Repositorio Oficial' && !c.modificado;
          return {
            ...controlEditando,
            modificado: c.origen === 'Repositorio Oficial' ? true : c.modificado,
            requiereRevision: false,
            estadoAprobacion: 'Pendiente de Aprobación', // <-- LA EDICIÓN INVALIDA LA APROBACIÓN ANTERIOR
            aprobadoPor: undefined,
            datosOriginales: esPrimeraVez ? { dominio: c.dominio, descripcion: c.descripcion, estado: c.estado, requiereEvidencia: c.requiereEvidencia, tareasCumplimiento: c.tareasCumplimiento } : c.datosOriginales,
            logs: [...c.logs, { fecha: new Date().toLocaleString('es-CL'), usuario: 'Admin_Sistema', accion: 'Control modificado localmente. Requiere nueva aprobación.' }]
          };
        }
        return c;
      }));
    }
    setModalEditAbierto(false);
  };

  const descartarModificacionLocal = () => {
    if(controlEditando && confirm(`¿Está seguro de descartar los cambios locales? Los textos y el estado volverán a su versión oficial.`)) {
      setControles(prev => prev.map(c => {
        if (c.id === controlEditando.id && c.datosOriginales) {
          return {
            ...c, dominio: c.datosOriginales.dominio, descripcion: c.datosOriginales.descripcion, estado: c.datosOriginales.estado,
            requiereEvidencia: c.datosOriginales.requiereEvidencia, tareasCumplimiento: c.datosOriginales.tareasCumplimiento,
            modificado: false, requiereRevision: false,
            estadoAprobacion: 'Pendiente de Aprobación',
            aprobadoPor: undefined,
            logs: [...c.logs, { fecha: new Date().toLocaleString('es-CL'), usuario: 'Admin_Sistema', accion: 'Cambios locales descartados. Restaurado a versión oficial. Requiere validación final.' }]
          };
        }
        return c;
      }));
      setModalEditAbierto(false);
    }
  };

  // NUEVA FUNCIÓN: Aprobar Cambios
  const aprobarControl = (control: ControlDOC) => {
    if(confirm(`¿Confirma la aprobación definitiva de la regla ${control.id}? Los cambios se volverán permanentes en la matriz operativa.`)) {
      setControles(prev => prev.map(c => {
        if (c.id === control.id) {
          return {
            ...c,
            estadoAprobacion: 'Aprobado',
            aprobadoPor: 'Auditor_Jefe', // Aquí iría el usuario real extraído del JWT en producción
            logs: [...c.logs, { fecha: new Date().toLocaleString('es-CL'), usuario: 'Auditor_Jefe', accion: 'Regla aprobada y oficializada en la matriz.' }]
          };
        }
        return c;
      }));
    }
  };

  const getTipoCambioColor = (tipo: TipoCambio) => {
    switch(tipo){
      case 'Nuevo': return 'success';
      case 'Eliminado': return 'error';
      case 'Modificado': return 'warning';
      default: return 'default';
    }
  };

  const controlesFiltrados = controles.filter(c => 
    c.dominio.toLowerCase().includes(searchTerm.toLowerCase()) || c.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Box sx={{ width: '100%', height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Paper elevation={0} sx={{ p: 3, flexGrow: 1, borderRadius: 0, border: '1px solid #e0e0e0' }}>
        
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
          <Box>
            <Typography variant="h5" color="primary" sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 'bold' }}>
              <ShieldIcon sx={{ borderRadius: 0 }} /> Matriz de Declaración Obligatoria de Controles (DOC)
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Gestión centralizada y extendida de controles oficiales e internos.
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <Button variant="outlined" color="primary" startIcon={<AddIcon />} onClick={agregarControlLocal} sx={{ borderRadius: 0 }}>
              Añadir Control Local
            </Button>
            <Button variant="contained" color="secondary" startIcon={<SyncIcon />} onClick={iniciarSincronizacion} sx={{ borderRadius: 0 }}>
              Verificar Actualizaciones
            </Button>
          </Box>
        </Box>

        <Box sx={{ display: 'flex', mb: 3 }}>
          <TextField
            size="small"
            placeholder="Buscar controles por ID o dominio..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            sx={{ flexGrow: 1, maxWidth: 600, '& .MuiOutlinedInput-root': { borderRadius: 0 } }}
            slotProps={{ input: { startAdornment: (<InputAdornment position="start"><SearchIcon color="action" /></InputAdornment>) } }}
          />
        </Box>

        <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid rgba(0,0,0,0.1)', borderRadius: 0 }}>
          <Table aria-label="Matriz">
            <TableHead sx={{ bgcolor: '#f5f5f5' }}>
              <TableRow>
                <TableCell width="12%"><strong>ID / Origen</strong></TableCell>
                <TableCell width="20%"><strong>Dominio</strong></TableCell>
                <TableCell width="28%"><strong>Descripción & Acciones a Cumplir</strong></TableCell>
                <TableCell width="15%"><strong>Aprobación</strong></TableCell>
                <TableCell width="12%"><strong>Estado</strong></TableCell>
                <TableCell width="13%" align="center"><strong>Acciones</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {controlesFiltrados.map((control) => (
                <TableRow key={control.id} hover sx={control.requiereRevision ? { bgcolor: 'rgba(211, 47, 47, 0.04)' } : {}}>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 'bold' }}>{control.id}</Typography>
                    <Chip label={control.origen} size="small" sx={{ display: 'block', mt: 1, width: 'max-content', borderRadius: 0 }} color={control.origen === 'Repositorio Oficial' ? 'primary' : 'default'} variant={control.origen === 'Repositorio Oficial' ? 'filled' : 'outlined'} />
                  </TableCell>
                  <TableCell>
                    {control.dominio}
                    {control.modificado && (
                      <Typography component="span" sx={{ color: 'warning.main', fontWeight: 'bold', ml: 1, fontSize: '1.2rem' }}>*</Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    <Typography sx={{ fontSize: '0.85rem', mb: 1 }}>{control.descripcion}</Typography>
                    {control.tareasCumplimiento && (
                      <Box sx={{ p: 1, bgcolor: 'rgba(0,0,0,0.03)', borderLeft: '3px solid #1976d2' }}>
                        <Typography variant="caption" sx={{ fontWeight: 'bold' }}>Campos a cumplir:</Typography>
                        <Typography variant="caption" sx={{ display: 'block', whiteSpace: 'pre-wrap' }}>{control.tareasCumplimiento}</Typography>
                      </Box>
                    )}
                  </TableCell>
                  
                  {/* COLUMNA DE APROBACIÓN */}
                  <TableCell>
                    {control.estadoAprobacion === 'Aprobado' ? (
                      <Box>
                        <Chip label="Aprobado" color="success" size="small" sx={{ borderRadius: 0, fontWeight: 'bold', mb: 0.5 }} />
                        <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary' }}>Por: {control.aprobadoPor}</Typography>
                      </Box>
                    ) : (
                      <Chip label="Pendiente Aprobación" color="warning" size="small" variant="outlined" sx={{ borderRadius: 0, fontWeight: 'bold' }} />
                    )}
                  </TableCell>

                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Chip label={control.estado} size="small" color={control.estado === 'Implementado' ? 'success' : 'warning'} sx={{ borderRadius: 0 }} />
                      {control.requiereRevision && <WarningAmberIcon color="error" fontSize="small" />}
                    </Box>
                  </TableCell>
                  
                  <TableCell align="center">
                    {/* BOTÓN PARA APROBAR (Idealmente solo visible para ciertos Roles/Policies) */}
                    {control.estadoAprobacion === 'Pendiente de Aprobación' && (
                      <Tooltip title="Aprobar y Hacer Oficial">
                        <IconButton color="success" onClick={() => aprobarControl(control)} sx={{ borderRadius: 1 }}>
                          <ThumbUpAltIcon />
                        </IconButton>
                      </Tooltip>
                    )}

                    <Tooltip title="Editar y Gestionar">
                      <IconButton color={control.requiereRevision ? "error" : "secondary"} onClick={() => abrirEdicion(control)} sx={{ borderRadius: 1 }}>
                        <EditIcon />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Ver Logs y Trazabilidad">
                      <IconButton color="primary" onClick={() => { setControlSeleccionado(control); setDrawerAbierto(true); }} sx={{ borderRadius: 1 }}>
                        <ManageSearchIcon />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* MODAL DE EDICIÓN LOCAL */}
      <Dialog open={modalEditAbierto} onClose={() => setModalEditAbierto(false)} maxWidth="md" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: '#101F33', color: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <EditIcon /> {controlEditando?.requiereRevision ? 'Revisión por Actualización de Norma' : 'Gestión Interna del Control'}
          </Box>
          {controlEditando?.modificado && (
             <Button size="small" variant="contained" color="warning" startIcon={<UndoIcon />} onClick={descartarModificacionLocal} sx={{ borderRadius: 0 }}>
               Restaurar Oficial
             </Button>
          )}
        </DialogTitle>
        <DialogContent sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 3 }}>
          {controlEditando && (
            <>
              {controlEditando.requiereRevision && (
                <Alert severity="error" sx={{ borderRadius: 0 }}>
                  El texto oficial de este control cambió. Verifique las nuevas tareas de cumplimiento.
                </Alert>
              )}
              <Alert severity="info" sx={{ borderRadius: 0 }}>
                Cualquier cambio guardado invalidará aprobaciones previas y devolverá el estado a "Pendiente de Aprobación".
              </Alert>
              
              <TextField label="Dominio" fullWidth value={controlEditando.dominio} onChange={(e) => setControlEditando({ ...controlEditando, dominio: e.target.value })} disabled={controlEditando.origen === 'Repositorio Oficial'} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
              <TextField label="Descripción (editable localmente)" fullWidth multiline rows={3} value={controlEditando.descripcion} onChange={(e) => setControlEditando({ ...controlEditando, descripcion: e.target.value })} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
              <TextField label="Campos y Tareas a Cumplir (Checklist interno)" fullWidth multiline rows={3} value={controlEditando.tareasCumplimiento} onChange={(e) => setControlEditando({ ...controlEditando, tareasCumplimiento: e.target.value })} placeholder="Ej: 1. Subir política de contraseñas." slotProps={{ input: { sx: { borderRadius: 0 } } }} />
              
              <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                <TextField select label="Estado de Implementación" fullWidth value={controlEditando.estado} onChange={(e) => setControlEditando({ ...controlEditando, estado: e.target.value as any })} slotProps={{ input: { sx: { borderRadius: 0 } } }}>
                  {['Implementado', 'En Proceso', 'No Implementado', 'N/A'].map(est => (
                    <MenuItem key={est} value={est}>{est}</MenuItem>
                  ))}
                </TextField>
                
                <Box sx={{ minWidth: 200, display: 'flex', alignItems: 'center', pl: 2 }}>
                  <Checkbox checked={controlEditando.requiereEvidencia} onChange={(e) => setControlEditando({ ...controlEditando, requiereEvidencia: e.target.checked })} />
                  <Typography variant="body2">Exigir Evidencia / Archivos</Typography>
                </Box>
              </Box>
            </>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 3, bgcolor: '#f9f9f9' }}>
          <Button onClick={() => setModalEditAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cancelar</Button>
          <Button onClick={guardarEdicion} variant="contained" color="primary" sx={{ borderRadius: 0 }}>Guardar y Enviar a Aprobación</Button>
        </DialogActions>
      </Dialog>

      {/* MODAL DE IMPORTACIÓN (Sync) */}
      <Dialog open={modalSyncAbierto} onClose={() => setModalSyncAbierto(false)} maxWidth="lg" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: '#101F33', color: 'white', display: 'flex', alignItems: 'center', gap: 1 }}>
          <SyncIcon /> Validación y Aplicación de Actualizaciones
        </DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
          {sincronizando ? <Typography>Comparando repositorios...</Typography> : (
            <>
              <Alert severity="info" sx={{ mb: 2, borderRadius: 0 }}>Los cambios aplicados entrarán en estado "Pendiente de Aprobación" para revisión de la jefatura.</Alert>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell><strong>Aplicar</strong></TableCell>
                    <TableCell><strong>ID</strong></TableCell>
                    <TableCell><strong>Cambio</strong></TableCell>
                    <TableCell><strong>Resumen</strong></TableCell>
                    <TableCell align="center"><strong>Detalle</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {analisis.map(cambio => (
                    <TableRow key={cambio.id}>
                      <TableCell><Checkbox checked={cambio.seleccionado} onChange={() => setAnalisis(prev => prev.map(a => a.id === cambio.id ? { ...a, seleccionado: !a.seleccionado } : a))} disabled={cambio.tipo === 'Igual'} /></TableCell>
                      <TableCell><strong>{cambio.id}</strong></TableCell>
                      <TableCell><Chip label={cambio.tipo} color={getTipoCambioColor(cambio.tipo)} size="small" variant={cambio.tipo === 'Igual' ? 'outlined' : 'filled'} sx={{ borderRadius: 0 }}/></TableCell>
                      <TableCell sx={{ fontSize: '0.85rem' }}>{cambio.tipo === 'Modificado' && cambio.camposCambiados ? `Modificado(s): ${cambio.camposCambiados.join(', ')}` : cambio.tipo === 'Nuevo' ? 'Nueva regla' : 'Sin alteraciones'}</TableCell>
                      <TableCell align="center">
                        {cambio.tipo === 'Modificado' && (
                          <IconButton color="info" size="small" onClick={() => setCambioDetalleEnVista(cambio)} sx={{ borderRadius: 1 }}><CompareArrowsIcon /></IconButton>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setModalSyncAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cancelar</Button>
          <Button onClick={aplicarCambiosSeleccionados} variant="contained" color="primary" disabled={sincronizando} sx={{ borderRadius: 0 }}>Aplicar Cambios</Button>
        </DialogActions>
      </Dialog>

      {/* SUB-MODAL DE COMPARACIÓN DETALLADA */}
      <Dialog open={!!cambioDetalleEnVista} onClose={() => setCambioDetalleEnVista(null)} maxWidth="lg" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: 'info.main', color: 'white', display: 'flex', alignItems: 'center', gap: 1 }}>
          <CompareArrowsIcon /> Detalle de Diferencias: {cambioDetalleEnVista?.id}
        </DialogTitle>
        <DialogContent sx={{ mt: 3 }}>
          <Box sx={{ display: 'flex', gap: 3 }}>
            <Paper elevation={0} sx={{ flex: 1, p: 3, border: '1px solid #e0e0e0', bgcolor: 'rgba(255, 0, 0, 0.02)', borderRadius: 0 }}>
              <Typography variant="subtitle1" color="error" sx={{ mb: 2, fontWeight: 'bold' }}>Versión Local (Actual)</Typography>
              <Typography variant="body2" sx={{ mb: 3, p: 1, bgcolor: 'white', border: '1px solid #ddd' }}>{cambioDetalleEnVista?.local?.dominio}</Typography>
              <Typography variant="body2" sx={{ p: 1, bgcolor: 'white', border: '1px solid #ddd', whiteSpace: 'pre-wrap' }}>{cambioDetalleEnVista?.local?.descripcion}</Typography>
            </Paper>
            <Paper elevation={0} sx={{ flex: 1, p: 3, border: '1px solid #e0e0e0', bgcolor: 'rgba(0, 128, 0, 0.02)', borderRadius: 0 }}>
              <Typography variant="subtitle1" color="success.main" sx={{ mb: 2, fontWeight: 'bold' }}>Versión Oficial (Repositorio)</Typography>
              <Typography variant="body2" sx={{ mb: 3, p: 1, bgcolor: 'white', border: '1px solid #ddd' }}>{cambioDetalleEnVista?.remoto?.dominio}</Typography>
              <Typography variant="body2" sx={{ p: 1, bgcolor: 'white', border: '1px solid #ddd', whiteSpace: 'pre-wrap' }}>{cambioDetalleEnVista?.remoto?.descripcion}</Typography>
            </Paper>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setCambioDetalleEnVista(null)} variant="outlined" sx={{ borderRadius: 0 }}>Cerrar Detalle</Button>
        </DialogActions>
      </Dialog>

      {/* DRAWER DE LOGS / TRAZABILIDAD */}
      <Drawer 
        anchor="right" 
        open={drawerAbierto} 
        onClose={() => setDrawerAbierto(false)}
        // 1. FORZAMOS EL ANCHO DIRECTAMENTE EN EL CONTENEDOR NATIVO DEL DRAWER
        sx={{ '& .MuiDrawer-paper': { width: { xs: '100%', sm: 600 }, maxWidth: '100%' } }}
      >
        {/* 2. LA CAJA INTERNA AHORA TOMA EL 100% DEL ESPACIO DISPONIBLE */}
        <Box sx={{ width: '100%', p: 4, bgcolor: '#101F33', color: 'white', height: '100%', overflowY: 'auto' }}>
          {controlSeleccionado && (
            <>
              <Typography variant="h6" color="primary.light" sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
                <HistoryIcon /> Seguimiento de Cumplimiento
              </Typography>
              <Chip label={controlSeleccionado.id} color="primary" sx={{ mb: 2, borderRadius: 0 }} />
              
              <Divider sx={{ mb: 3, borderColor: 'rgba(255,255,255,0.2)' }} />
              <Typography variant="subtitle2" sx={{ mb: 2, color: 'rgba(255,255,255,0.7)', textTransform: 'uppercase', letterSpacing: 1 }}>
                Historial de Eventos (Logs)
              </Typography>
              
              <List sx={{ p: 0 }}>
                {[...controlSeleccionado.logs].sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime()).map((log, idx) => (
                  <ListItem key={idx} alignItems="flex-start" sx={{ pb: 2, px: 0, borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <ListItemIcon sx={{ minWidth: 40 }}>
                      <AssignmentTurnedInIcon sx={{ color: 'rgba(255,255,255,0.7)', fontSize: 20 }} />
                    </ListItemIcon>
                    
                    <ListItemText 
                      primary={
                        // 3. ENVOLVEMOS EL TEXTO Y FORZAMOS EL QUIEBRE DE PALABRAS LARGAS
                        <Typography variant="body2" sx={{ fontWeight: 'bold', color: 'white', wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>
                          {log.accion}
                        </Typography>
                      } 
                      secondary={
                        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', display: 'block', mt: 0.5, wordBreak: 'break-word' }}>
                          {log.fecha} — Por: {log.usuario}
                        </Typography>
                      } 
                    />
                  </ListItem>
                ))}
              </List>
            </>
          )}
        </Box>
      </Drawer>
    </Box>
  );
}