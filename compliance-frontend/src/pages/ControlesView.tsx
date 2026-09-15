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
import AddCircleIcon from '@mui/icons-material/AddCircle';
import EditIcon from '@mui/icons-material/Edit';
import UndoIcon from '@mui/icons-material/Undo';
import CompareArrowsIcon from '@mui/icons-material/CompareArrows';
import WarningAmberIcon from '@mui/icons-material/WarningAmber'; // <-- NUEVO ÍCONO DE ALERTA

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
  requiereRevision?: boolean; // <-- NUEVO: Bandera de invalidación por actualización
  datosOriginales?: {
    dominio: string;
    descripcion: string;
    estado: 'Implementado' | 'En Proceso' | 'No Implementado' | 'N/A';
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
    datosOriginales: { dominio: 'Seguridad de la Arquitectura', descripcion: 'Diseño de red compartimentada original.', estado: 'Implementado' },
    logs: [{ fecha: '2026-09-01 10:00', usuario: 'Admin_Sistema', accion: 'Control importado del repositorio' }] 
  }
];

export default function ControlesView() {
  const [searchTerm, setSearchTerm] = useState('');
  const [controles, setControles] = useState<ControlDOC[]>(BD_LOCAL_MOCK);
  
  // Estados Sincronización
  const [modalSyncAbierto, setModalSyncAbierto] = useState(false);
  const [analisis, setAnalisis] = useState<AnalisisCambio[]>([]);
  const [sincronizando, setSincronizando] = useState(false);

  // Visor de Diferencias Detallado
  const [cambioDetalleEnVista, setCambioDetalleEnVista] = useState<AnalisisCambio | null>(null);

  // Estados Edición
  const [modalEditAbierto, setModalEditAbierto] = useState(false);
  const [controlEditando, setControlEditando] = useState<ControlDOC | null>(null);

  // Estados Drawer (Logs)
  const [drawerAbierto, setDrawerAbierto] = useState(false);
  const [controlSeleccionado, setControlSeleccionado] = useState<ControlDOC | null>(null);

  const GITHUB_USER = 'AntonioReyH'; 
  const GITHUB_REPO = 'cibercompliance-datos-abiertos'; 
  const FILE_PATH = 'matriz_controles.json';

  // --- 1. SINCRONIZACIÓN Y CÁLCULO DE DIFERENCIAS ---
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
          nuevosAnalisis.push({ 
            id: remoto.id, 
            tipo: esIgual ? 'Igual' : 'Modificado', 
            remoto, 
            local, 
            seleccionado: !esIgual,
            camposCambiados: camposAlterados
          });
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
          ...cambio.remoto, 
          estado: 'No Implementado', 
          origen: 'Repositorio Oficial',
          modificado: false,
          requiereRevision: false,
          datosOriginales: { dominio: cambio.remoto.dominio, descripcion: cambio.remoto.descripcion, estado: 'No Implementado' },
          logs: [{ fecha: fechaLog, usuario: 'Admin_Sistema', accion: 'Importado desde Repositorio Oficial' }]
        });
      } else if (cambio.tipo === 'Modificado' && cambio.remoto && cambio.local) {
        
        // LÓGICA DE ALERTA DE REVISIÓN
        // Si el control local ya estaba Implementado o En Proceso, y se alteró la norma, encendemos la alarma
        const necesitaRevision = cambio.local.estado === 'Implementado' || cambio.local.estado === 'En Proceso';
        const msjRevision = necesitaRevision ? ' (Alerta: Requiere revisión de cumplimiento por cambio de regla)' : '';

        nuevosControles = nuevosControles.map(c => c.id === cambio.id ? { 
          ...c, ...cambio.remoto, 
          modificado: false, 
          requiereRevision: necesitaRevision, // Encendemos la bandera
          datosOriginales: { dominio: cambio.remoto.dominio, descripcion: cambio.remoto.descripcion, estado: c.estado },
          logs: [...c.logs, { fecha: fechaLog, usuario: 'Admin_Sistema', accion: `Regla actualizada desde Repositorio${msjRevision}` }] 
        } : c);
      } else if (cambio.tipo === 'Eliminado') {
        nuevosControles = nuevosControles.filter(c => c.id !== cambio.id);
      }
    });
    setControles(nuevosControles);
    setModalSyncAbierto(false);
  };

  // --- 2. GESTIÓN LOCAL, EDICIÓN Y RESTAURACIÓN ---
  const agregarControlLocal = () => {
    const nuevoControl: ControlDOC = {
      id: `LOC-${Math.floor(Math.random() * 1000)}`,
      dominio: 'Normativa Interna',
      descripcion: 'Describa el control interno aquí...',
      estado: 'No Implementado',
      origen: 'Local',
      modificado: false,
      requiereRevision: false,
      logs: [{ fecha: new Date().toLocaleString('es-CL'), usuario: 'Admin_Sistema', accion: 'Control local creado manualmente' }]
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
            requiereRevision: false, // AL GUARDAR LA EDICIÓN/REVISIÓN, APAGAMOS LA ALARMA
            datosOriginales: esPrimeraVez ? { dominio: c.dominio, descripcion: c.descripcion, estado: c.estado } : c.datosOriginales,
            logs: [...c.logs, { fecha: new Date().toLocaleString('es-CL'), usuario: 'Admin_Sistema', accion: 'Control revisado/modificado localmente' }]
          };
        }
        return c;
      }));
    }
    setModalEditAbierto(false);
  };

  const descartarModificacionLocal = (control: ControlDOC) => {
    if(confirm(`¿Está seguro de descartar los cambios locales para el control ${control.id}? Los textos y el estado volverán a su versión oficial.`)) {
      setControles(prev => prev.map(c => {
        if (c.id === control.id && c.datosOriginales) {
          return {
            ...c,
            dominio: c.datosOriginales.dominio,
            descripcion: c.datosOriginales.descripcion,
            estado: c.datosOriginales.estado,
            modificado: false,
            requiereRevision: false,
            logs: [...c.logs, { fecha: new Date().toLocaleString('es-CL'), usuario: 'Admin_Sistema', accion: 'Cambios locales descartados. Restaurado a versión oficial.' }]
          };
        }
        return c;
      }));
    }
  };

  // --- UI HELPERS ---
  const getTipoCambioColor = (tipo: TipoCambio) => {
    switch(tipo){
      case 'Nuevo': return 'success';
      case 'Eliminado': return 'error';
      case 'Modificado': return 'warning';
      default: return 'default';
    }
  };

  const controlesFiltrados = controles.filter(c => 
    c.dominio.toLowerCase().includes(searchTerm.toLowerCase()) || 
    c.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.descripcion.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Box sx={{ width: '100%' }}>
      <Paper elevation={2} sx={{ p: 4, width: '100%' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
          <Box>
            <Typography variant="h5" color="primary" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <ShieldIcon /> Matriz de Controles
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Gestión de controles oficiales y extensión de reglas locales adaptadas a la empresa.
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <Button variant="outlined" color="primary" startIcon={<AddCircleIcon />} onClick={agregarControlLocal}>
              Añadir Control Local
            </Button>
            <Button variant="contained" color="secondary" startIcon={<SyncIcon />} onClick={iniciarSincronizacion}>
              Verificar Actualizaciones
            </Button>
          </Box>
        </Box>

        <Box sx={{ display: 'flex', mb: 3 }}>
          <TextField
            size="small"
            placeholder="Buscar controles por ID, dominio o descripción..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            sx={{ flexGrow: 1, maxWidth: 500 }}
            slotProps={{ input: { startAdornment: (<InputAdornment position="start"><SearchIcon color="action" /></InputAdornment>) } }}
          />
        </Box>

        <TableContainer component={Paper} variant="outlined">
          <Table aria-label="Matriz">
            <TableHead sx={{ bgcolor: 'rgba(0, 0, 0, 0.04)' }}>
              <TableRow>
                <TableCell width="15%"><strong>ID / Origen</strong></TableCell>
                <TableCell width="25%"><strong>Dominio (Título)</strong></TableCell>
                <TableCell width="30%"><strong>Descripción de Implementación</strong></TableCell>
                <TableCell width="15%"><strong>Estado</strong></TableCell>
                <TableCell width="15%" align="center"><strong>Acciones</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {controlesFiltrados.map((control) => (
                <TableRow key={control.id} hover sx={control.requiereRevision ? { bgcolor: 'rgba(211, 47, 47, 0.04)' } : {}}>
                  <TableCell>
                    <strong>{control.id}</strong>
                    <Chip label={control.origen} size="small" sx={{ display: 'block', mt: 1, width: 'max-content' }} color={control.origen === 'Repositorio Oficial' ? 'primary' : 'default'} variant={control.origen === 'Repositorio Oficial' ? 'filled' : 'outlined'} />
                  </TableCell>
                  <TableCell>
                    {control.dominio}
                    {control.modificado && (
                      <Tooltip title="Esta regla oficial ha sido modificada localmente por la empresa.">
                        <Typography component="span" sx={{ color: 'warning.main', fontWeight: 'bold', ml: 1, fontSize: '1.2rem' }}>*</Typography>
                      </Tooltip>
                    )}
                  </TableCell>
                  <TableCell sx={{ fontSize: '0.875rem' }}>{control.descripcion}</TableCell>
                  
                  <TableCell>
                    {/* CHIP DE ESTADO Y ALARMA VISUAL DE REVISIÓN */}
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Chip label={control.estado} size="small" color={control.estado === 'Implementado' ? 'success' : 'warning'} />
                      {control.requiereRevision && (
                        <Tooltip title="REVISIÓN REQUERIDA: La norma oficial cambió. Verifique si la implementación actual sigue siendo válida para la nueva versión de la regla.">
                          <WarningAmberIcon color="error" fontSize="small" sx={{ animation: 'pulse 2s infinite' }} />
                        </Tooltip>
                      )}
                    </Box>
                  </TableCell>
                  
                  <TableCell align="center">
                    {control.modificado && (
                      <Tooltip title="Descartar cambios locales y quitar marca">
                        <IconButton color="warning" onClick={() => descartarModificacionLocal(control)}>
                          <UndoIcon />
                        </IconButton>
                      </Tooltip>
                    )}
                    <Tooltip title={control.requiereRevision ? "Revisar y Validar Cumplimiento" : "Editar Implementación"}>
                      <IconButton color={control.requiereRevision ? "error" : "secondary"} onClick={() => abrirEdicion(control)}>
                        <EditIcon />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Ver Detalles y Logs">
                      <IconButton color="primary" onClick={() => { setControlSeleccionado(control); setDrawerAbierto(true); }}>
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
      <Dialog open={modalEditAbierto} onClose={() => setModalEditAbierto(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ bgcolor: '#101F33', color: 'white' }}>
          {controlEditando?.requiereRevision ? 'Revisión por Actualización de Norma' : 'Modificar Implementación'}
        </DialogTitle>
        <DialogContent sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 3 }}>
          {controlEditando && (
            <>
              {controlEditando.requiereRevision && (
                <Alert severity="error">
                  El texto oficial de este control cambió en el repositorio. Verifique los nuevos requerimientos y confirme si el estado de cumplimiento sigue siendo válido.
                </Alert>
              )}
              <TextField label="Dominio" fullWidth value={controlEditando.dominio} onChange={(e) => setControlEditando({ ...controlEditando, dominio: e.target.value })} disabled={controlEditando.origen === 'Repositorio Oficial'} helperText={controlEditando.origen === 'Repositorio Oficial' ? 'El dominio oficial no puede ser alterado' : ''} />
              <TextField label="Descripción de la Regla" fullWidth multiline rows={4} value={controlEditando.descripcion} onChange={(e) => setControlEditando({ ...controlEditando, descripcion: e.target.value })} />
              <TextField select label="Estado de Implementación" fullWidth value={controlEditando.estado} onChange={(e) => setControlEditando({ ...controlEditando, estado: e.target.value as any })}>
                {['Implementado', 'En Proceso', 'No Implementado', 'N/A'].map(est => (
                  <MenuItem key={est} value={est}>{est}</MenuItem>
                ))}
              </TextField>
            </>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setModalEditAbierto(false)} color="inherit">Cancelar</Button>
          <Button onClick={guardarEdicion} variant="contained" color="primary">Guardar y Confirmar Estado</Button>
        </DialogActions>
      </Dialog>

      {/* MODAL DE IMPORTACIÓN PRINCIPAL */}
      <Dialog open={modalSyncAbierto} onClose={() => setModalSyncAbierto(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ bgcolor: '#101F33', color: 'white', display: 'flex', alignItems: 'center', gap: 1 }}>
          <SyncIcon /> Gestión de Importación de Reglas
        </DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
          {sincronizando ? <Typography>Comparando repositorios...</Typography> : (
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell><strong>Aplicar</strong></TableCell>
                  <TableCell><strong>ID</strong></TableCell>
                  <TableCell><strong>Cambio Detectado</strong></TableCell>
                  <TableCell><strong>Resumen</strong></TableCell>
                  <TableCell align="center"><strong>Detalle</strong></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {analisis.map(cambio => (
                  <TableRow key={cambio.id}>
                    <TableCell>
                      <Checkbox 
                        checked={cambio.seleccionado} 
                        onChange={() => setAnalisis(prev => prev.map(a => a.id === cambio.id ? { ...a, seleccionado: !a.seleccionado } : a))}
                        disabled={cambio.tipo === 'Igual'}
                      />
                    </TableCell>
                    <TableCell><strong>{cambio.id}</strong></TableCell>
                    <TableCell>
                      <Chip label={cambio.tipo} color={getTipoCambioColor(cambio.tipo)} size="small" variant={cambio.tipo === 'Igual' ? 'outlined' : 'filled'}/>
                    </TableCell>
                    
                    <TableCell sx={{ fontSize: '0.85rem' }}>
                      {cambio.tipo === 'Modificado' && cambio.camposCambiados 
                        ? `Modificado(s): ${cambio.camposCambiados.join(', ')}` 
                        : cambio.tipo === 'Nuevo' ? 'Nueva regla del repositorio' 
                        : cambio.tipo === 'Eliminado' ? 'Regla retirada' 
                        : 'Sin alteraciones'}
                    </TableCell>

                    <TableCell align="center">
                      {cambio.tipo === 'Modificado' && (
                        <Tooltip title="Ver detalle de las diferencias">
                          <IconButton color="info" size="small" onClick={() => setCambioDetalleEnVista(cambio)}>
                            <CompareArrowsIcon />
                          </IconButton>
                        </Tooltip>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setModalSyncAbierto(false)} color="inherit">Cancelar</Button>
          <Button onClick={aplicarCambiosSeleccionados} variant="contained" color="primary" disabled={sincronizando}>
            Aplicar Cambios
          </Button>
        </DialogActions>
      </Dialog>

      {/* SUB-MODAL DE COMPARACIÓN DETALLADA (EL DIFF VISUAL) */}
      <Dialog open={!!cambioDetalleEnVista} onClose={() => setCambioDetalleEnVista(null)} maxWidth="lg" fullWidth>
        <DialogTitle sx={{ bgcolor: 'info.main', color: 'white', display: 'flex', alignItems: 'center', gap: 1 }}>
          <CompareArrowsIcon /> Detalle de Diferencias: {cambioDetalleEnVista?.id}
        </DialogTitle>
        <DialogContent sx={{ mt: 3 }}>
          <Box sx={{ display: 'flex', gap: 3 }}>
            
            {/* Columna Izquierda: Versión Local */}
            <Paper elevation={1} sx={{ flex: 1, p: 3, border: '1px solid #e0e0e0', bgcolor: 'rgba(255, 0, 0, 0.02)' }}>
              <Typography variant="subtitle1" color="error" sx={{ mb: 2, fontWeight: 'bold' }}>
                Versión Local (Actual)
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>Dominio:</Typography>
              <Typography variant="body2" sx={{ mb: 3, p: 1, bgcolor: 'white', borderRadius: 1 }}>
                {cambioDetalleEnVista?.local?.dominio}
              </Typography>

              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>Descripción de la Regla:</Typography>
              <Typography variant="body2" sx={{ p: 1, bgcolor: 'white', borderRadius: 1, whiteSpace: 'pre-wrap' }}>
                {cambioDetalleEnVista?.local?.descripcion}
              </Typography>
            </Paper>

            {/* Columna Derecha: Versión Remota */}
            <Paper elevation={1} sx={{ flex: 1, p: 3, border: '1px solid #e0e0e0', bgcolor: 'rgba(0, 128, 0, 0.02)' }}>
              <Typography variant="subtitle1" color="success.main" sx={{ mb: 2, fontWeight: 'bold' }}>
                Versión Oficial (Repositorio)
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>Dominio:</Typography>
              <Typography variant="body2" sx={{ mb: 3, p: 1, bgcolor: 'white', borderRadius: 1 }}>
                {cambioDetalleEnVista?.remoto?.dominio}
              </Typography>

              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>Descripción de la Regla:</Typography>
              <Typography variant="body2" sx={{ p: 1, bgcolor: 'white', borderRadius: 1, whiteSpace: 'pre-wrap' }}>
                {cambioDetalleEnVista?.remoto?.descripcion}
              </Typography>
            </Paper>

          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setCambioDetalleEnVista(null)} variant="outlined">Cerrar Detalle</Button>
        </DialogActions>
      </Dialog>

      {/* DRAWER DE SEGUIMIENTO (LOGS POR ÍTEM) - MODO OSCURO */}
      <Drawer anchor="right" open={drawerAbierto} onClose={() => setDrawerAbierto(false)}>
        <Box sx={{ width: 400, p: 3, bgcolor: '#101F33', color: 'white', height: '100%', overflowY: 'auto' }}>
          {controlSeleccionado && (
            <>
              <Typography variant="h6" color="primary.light" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                <HistoryIcon /> Seguimiento de Cumplimiento
              </Typography>
              <Chip label={controlSeleccionado.id} color="primary" sx={{ mb: 2 }} />
              <Typography variant="body2" sx={{ mb: 3 }}>
                <strong>Control:</strong> {controlSeleccionado.descripcion}
              </Typography>
              
              <Divider sx={{ mb: 2, borderColor: 'rgba(255,255,255,0.2)' }} />
              <Typography variant="subtitle2" sx={{ mb: 2, color: 'rgba(255,255,255,0.7)' }}>
                Historial de Eventos (Logs)
              </Typography>
              
              <List sx={{ bgcolor: 'rgba(255,255,255,0.05)', borderRadius: 1 }}>
                {[...controlSeleccionado.logs].sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime()).map((log, idx) => (
                  <ListItem key={idx} alignItems="flex-start" sx={{ pb: 2, borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <ListItemIcon sx={{ minWidth: 35 }}>
                      <AssignmentTurnedInIcon sx={{ color: 'rgba(255,255,255,0.7)', fontSize: 20 }} />
                    </ListItemIcon>
                    <ListItemText 
                      primary={<Typography variant="body2" sx={{ fontWeight: 'bold', color: 'white' }}>{log.accion}</Typography>}
                      secondary={<Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', display: 'block', mt: 0.5 }}>{log.fecha} — Por: {log.usuario}</Typography>}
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