import { useState } from 'react';
import { 
  Box, Paper, Typography, Table, TableBody, TableCell, TableContainer, 
  TableHead, TableRow, Chip, IconButton, Tooltip, TextField, 
  Drawer, Tabs, Tab, MenuItem, List, ListItem, ListItemText, Checkbox, Divider,
  Dialog, DialogTitle, DialogContent, DialogActions, Button, Alert
} from '@mui/material';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import FilterListIcon from '@mui/icons-material/FilterList';
import HistoryIcon from '@mui/icons-material/History';
import SubdirectoryArrowRightIcon from '@mui/icons-material/SubdirectoryArrowRight';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import SyncIcon from '@mui/icons-material/Sync';
import CompareArrowsIcon from '@mui/icons-material/CompareArrows';
import ApiIcon from '@mui/icons-material/Api';
import PersonIcon from '@mui/icons-material/Person';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import CheckIcon from '@mui/icons-material/Check';

interface HitoTarea { 
  id: string; 
  descripcion: string; 
  completada: boolean; 
  origenValidacion?: 'Manual' | 'API_Automatizada'; 
  metadata?: { quien: string; cuando: string; dondeIP: string };
  subtareas?: HitoTarea[]; 
}

interface LogAccion { 
  fecha: string; 
  usuario: string; 
  accion: string; 
  automatizado?: boolean; 
}

interface ControlSeguimiento {
  id: string; 
  descripcion: string; 
  estado: 'Implementado' | 'En Proceso' | 'No Implementado' | 'Pendiente';
  hitos: HitoTarea[]; 
  requiereEnvioANCI: boolean; 
  logsAcciones: LogAccion[]; 
  activo: boolean;
}

interface Evaluacion {
  id: string; 
  reglaEvaluar: string; 
  estadoAuditoria: 'Pendiente de Revisión' | 'Aprobado' | 'Rechazado';
  hitosComprobables: HitoTarea[]; 
  logs: LogAccion[]; 
  activo: boolean;
}

type TipoCambio = 'Nuevo' | 'Eliminado' | 'Modificado' | 'Igual';
interface AnalisisCambio { id: string; tipo: TipoCambio; remoto: any | null; local: ControlSeguimiento | null; seleccionado: boolean; }

const MOCK_CONTROLES: ControlSeguimiento[] = [
  {
    id: 'DOC-001', descripcion: 'Diseño de red compartimentada y Firewall.', estado: 'En Proceso', requiereEnvioANCI: true, activo: true,
    hitos: [
      { 
        id: 'H1', descripcion: 'Limpiar reglas de red', completada: false, origenValidacion: 'Manual',
        subtareas: [
          { id: 'H1.1', descripcion: 'Respaldar config', completada: true, origenValidacion: 'Manual', metadata: { quien: 'Admin_Sistema', cuando: '2026-10-01 10:00', dondeIP: '192.168.1.45' } },
          { id: 'H1.2', descripcion: 'Verificar puertos cerrados en Firewall', completada: true, origenValidacion: 'API_Automatizada', metadata: { quien: 'SIEM_Fortinet_API', cuando: '2026-10-01 10:05', dondeIP: 'Servicio_Interno' } }
        ] 
      }
    ],
    logsAcciones: [
      { fecha: '2026-10-01 10:00', usuario: 'Admin_Sistema', accion: 'Creación de control y subtarea H1.1.', automatizado: false },
      { fecha: '2026-10-01 10:05', usuario: 'SIEM_Fortinet_API', accion: 'Validación pasiva: Puertos confirmados cerrados.', automatizado: true }
    ]
  }
];

const MOCK_EVALUACIONES: Evaluacion[] = [
  {
    id: 'EVAL-2026', reglaEvaluar: 'Evaluación anual de madurez de infraestructura.', estadoAuditoria: 'Pendiente de Revisión', activo: true,
    hitosComprobables: [{ id: 'HE-1', descripcion: 'Evidencia documental de Firewall recopilada', completada: false }],
    logs: [{ fecha: '2026-10-02 08:00', usuario: 'Auditor_Interno', accion: 'Apertura de proceso.' }]
  }
];

export default function SeguimientoView() {
  const [tabPrincipal, setTabPrincipal] = useState(0);
  const [filtroEstado, setFiltroEstado] = useState('Todos');
  const [drawerAbierto, setDrawerAbierto] = useState(false);
  
  const [controles, setControles] = useState<ControlSeguimiento[]>(MOCK_CONTROLES);
  const [evaluaciones, setEvaluaciones] = useState<Evaluacion[]>(MOCK_EVALUACIONES);
  const [historialVisualizando, setHistorialVisualizando] = useState<{ id: string, logs: LogAccion[] } | null>(null);

  // ESTADOS MODAL CONTROLES Y EDICIÓN DE HITOS
  const [modalControlAbierto, setModalControlAbierto] = useState(false);
  const [modoControl, setModoControl] = useState<'Crear' | 'Editar'>('Crear');
  const [formControl, setFormControl] = useState<Partial<ControlSeguimiento>>({});
  const [nuevoHitoTexto, setNuevoHitoTexto] = useState('');
  const [nuevaSubtareaTexto, setNuevaSubtareaTexto] = useState<{[key:string]: string}>({});

  // ESTADOS MODAL EVALUACIONES
  const [modalEvalAbierto, setModalEvalAbierto] = useState(false);
  const [modoEval, setModoEval] = useState<'Crear' | 'Editar'>('Crear');
  const [formEval, setFormEval] = useState<Partial<Evaluacion>>({});
  const [nuevoHitoEvalTexto, setNuevoHitoEvalTexto] = useState('');

  // ESTADOS SINCRONIZACIÓN GITHUB
  const [modalSyncAbierto, setModalSyncAbierto] = useState(false);
  const [analisis, setAnalisis] = useState<AnalisisCambio[]>([]);
  const [sincronizando, setSincronizando] = useState(false);
  const [cambioDetalleEnVista, setCambioDetalleEnVista] = useState<AnalisisCambio | null>(null);

  // ESTADOS MODAL API Y TOKENS
  const [modalAPIAbierto, setModalAPIAbierto] = useState(false);
  const [modalTokenAbierto, setModalTokenAbierto] = useState(false);
  const [tokenGenerado, setTokenGenerado] = useState('');
  const [tokenCopiado, setTokenCopiado] = useState(false);

  // --- LÓGICA SINCRONIZACIÓN ---
  const iniciarSincronizacion = async () => {
    setSincronizando(true); setModalSyncAbierto(true);
    try {
      const resCommits = await fetch(`https://api.github.com/repos/AntonioReyH/cibercompliance-datos-abiertos/commits?path=matriz_controles.json&per_page=1&t=${new Date().getTime()}`);
      const dataCommits = await resCommits.json();
      const commitSha = dataCommits.length > 0 ? dataCommits[0].sha : 'main';
      const resData = await fetch(`https://raw.githubusercontent.com/AntonioReyH/cibercompliance-datos-abiertos/${commitSha}/matriz_controles.json`);
      const datosRemotos: any[] = await resData.json();

      const nuevosAnalisis: AnalisisCambio[] = [];
      datosRemotos.forEach(remoto => {
        const local = controles.find(c => c.id === remoto.id);
        if (!local) nuevosAnalisis.push({ id: remoto.id, tipo: 'Nuevo', remoto, local: null, seleccionado: true });
        else nuevosAnalisis.push({ id: remoto.id, tipo: (local.descripcion === remoto.descripcion) ? 'Igual' : 'Modificado', remoto, local, seleccionado: local.descripcion !== remoto.descripcion });
      });
      setAnalisis(nuevosAnalisis);
    } catch (err) { alert("Error al sincronizar matriz oficial."); setModalSyncAbierto(false); } finally { setSincronizando(false); }
  };

  const aplicarCambiosSeleccionados = () => {
    let nuevosControles = [...controles];
    const fechaLog = new Date().toLocaleString('es-CL');
    analisis.filter(a => a.seleccionado).forEach(cambio => {
      if (cambio.tipo === 'Nuevo' && cambio.remoto) {
        nuevosControles.push({ ...cambio.remoto, estado: 'Pendiente', hitos: [], requiereEnvioANCI: false, activo: true, logsAcciones: [{ fecha: fechaLog, usuario: 'Sistema_Sync', accion: 'Control importado de Repositorio.', automatizado: true }] });
      } else if (cambio.tipo === 'Modificado' && cambio.remoto) {
        nuevosControles = nuevosControles.map(c => c.id === cambio.id ? { ...c, descripcion: cambio.remoto.descripcion, logsAcciones: [{ fecha: fechaLog, usuario: 'Sistema_Sync', accion: 'Descripción actualizada de Repositorio.', automatizado: true }, ...c.logsAcciones] } : c);
      }
    });
    setControles(nuevosControles); setModalSyncAbierto(false);
  };

  // --- LÓGICA MATRIZ DE CONTROLES ---
  const abrirCreacionControl = () => { setModoControl('Crear'); setFormControl({ id: '', descripcion: '', estado: 'Pendiente', requiereEnvioANCI: false, hitos: [], logsAcciones: [], activo: true }); setNuevoHitoTexto(''); setNuevaSubtareaTexto({}); setModalControlAbierto(true); };
  const abrirEdicionControl = (control: ControlSeguimiento) => { setModoControl('Editar'); setFormControl(JSON.parse(JSON.stringify(control))); setNuevoHitoTexto(''); setNuevaSubtareaTexto({}); setModalControlAbierto(true); };
  
  const agregarHitoControl = () => {
    if (!nuevoHitoTexto.trim()) return;
    const nuevoHito: HitoTarea = { id: `H-${Math.floor(Math.random()*1000)}`, descripcion: nuevoHitoTexto, completada: false, origenValidacion: 'Manual', subtareas: [] };
    setFormControl({ ...formControl, hitos: [...(formControl.hitos || []), nuevoHito] });
    setNuevoHitoTexto('');
  };

  const agregarSubtareaControl = (hitoId: string) => {
    const texto = nuevaSubtareaTexto[hitoId];
    if (!texto?.trim()) return;
    const subt: HitoTarea = { id: `S-${Math.floor(Math.random()*1000)}`, descripcion: texto, completada: false, origenValidacion: 'Manual' };
    const hitosActualizados = formControl.hitos?.map(h => h.id === hitoId ? { ...h, subtareas: [...(h.subtareas || []), subt] } : h);
    setFormControl({ ...formControl, hitos: hitosActualizados });
    setNuevaSubtareaTexto({ ...nuevaSubtareaTexto, [hitoId]: '' });
  };

  const guardarControl = () => {
    const fechaAct = new Date().toLocaleString('es-CL');
    if (modoControl === 'Crear') {
      setControles([{ ...formControl, logsAcciones: [{ fecha: fechaAct, usuario: 'Admin_Sistema', accion: 'Creación de control y estructura de hitos.', automatizado: false }] } as ControlSeguimiento, ...controles]);
    } else {
      setControles(prev => prev.map(c => c.id === formControl.id ? { ...formControl, logsAcciones: [{ fecha: fechaAct, usuario: 'Admin_Sistema', accion: `Edición de propiedades/hitos`, automatizado: false }, ...(formControl.logsAcciones || [])] } as ControlSeguimiento : c));
    }
    setModalControlAbierto(false);
  };

  const eliminarControl = (id: string) => {
    if(confirm('¿Eliminar registro de la matriz?')) setControles(prev => prev.map(c => c.id === id ? { ...c, activo: false, logsAcciones: [{ fecha: new Date().toLocaleString('es-CL'), usuario: 'Admin_Sistema', accion: 'Eliminación lógica.', automatizado: false }, ...c.logsAcciones] } : c));
  };

  // --- LÓGICA AUTOEVALUACIONES ---
  const abrirCreacionEval = () => { setModoEval('Crear'); setFormEval({ id: '', reglaEvaluar: '', estadoAuditoria: 'Pendiente de Revisión', hitosComprobables: [], logs: [], activo: true }); setNuevoHitoEvalTexto(''); setModalEvalAbierto(true); };
  const abrirEdicionEval = (evalu: Evaluacion) => { setModoEval('Editar'); setFormEval(JSON.parse(JSON.stringify(evalu))); setNuevoHitoEvalTexto(''); setModalEvalAbierto(true); };

  const agregarHitoEval = () => {
    if (!nuevoHitoEvalTexto.trim()) return;
    const nuevoHito: HitoTarea = { id: `HE-${Math.floor(Math.random()*1000)}`, descripcion: nuevoHitoEvalTexto, completada: false, origenValidacion: 'Manual' };
    setFormEval({ ...formEval, hitosComprobables: [...(formEval.hitosComprobables || []), nuevoHito] });
    setNuevoHitoEvalTexto('');
  };

  const guardarEval = () => {
    const fechaAct = new Date().toLocaleString('es-CL');
    if (modoEval === 'Crear') {
      setEvaluaciones([{ ...formEval, logs: [{ fecha: fechaAct, usuario: 'Admin_Sistema', accion: 'Apertura de Evaluación y lista de comprobación.', automatizado: false }] } as Evaluacion, ...evaluaciones]);
    } else {
      setEvaluaciones(prev => prev.map(e => e.id === formEval.id ? { ...formEval, logs: [{ fecha: fechaAct, usuario: 'Admin_Sistema', accion: `Actualización de evaluación`, automatizado: false }, ...(formEval.logs || [])] } as Evaluacion : e));
    }
    setModalEvalAbierto(false);
  };

  const eliminarEval = (id: string) => {
    if(confirm('¿Eliminar evaluación?')) setEvaluaciones(prev => prev.map(e => e.id === id ? { ...e, activo: false, logs: [{ fecha: new Date().toLocaleString('es-CL'), usuario: 'Admin_Sistema', accion: 'Eliminación lógica.', automatizado: false }, ...e.logs] } : e));
  };

  // --- LÓGICA DE TOKENS API ---
  const handleGenerarNuevoToken = () => {
    // Generación simulada de un token criptográfico
    const randomString = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    setTokenGenerado(`cc_live_${randomString}`);
    setTokenCopiado(false);
    setModalTokenAbierto(true);
  };

  const copiarAlPortapapeles = () => {
    navigator.clipboard.writeText(tokenGenerado);
    setTokenCopiado(true);
  };

  // --- RENDERIZADO DE JERARQUÍA CON SOPORTE API ---
  const renderJerarquiaTabla = (tareas: HitoTarea[], nivel = 0) => {
    return tareas.map(t => (
      <Box key={t.id}>
        <ListItem sx={{ pl: nivel * 4, borderBottom: '1px solid #eee', py: 0.5, bgcolor: t.origenValidacion === 'API_Automatizada' ? 'rgba(33, 150, 243, 0.04)' : 'transparent' }}>
          {nivel > 0 && <SubdirectoryArrowRightIcon fontSize="small" sx={{ color: 'text.secondary', mr: 1 }} />}
          <Checkbox checked={t.completada} size="small" disabled />
          <Box sx={{ flexGrow: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box>
              <Typography variant="body2" sx={{ textDecoration: t.completada ? 'line-through' : 'none', display: 'flex', alignItems: 'center', gap: 1 }}>
                {t.descripcion}
                {t.completada && t.origenValidacion === 'API_Automatizada' && <Tooltip title="Validado automáticamente por SIEM/API"><ApiIcon color="info" fontSize="small" /></Tooltip>}
                {t.completada && t.origenValidacion === 'Manual' && <Tooltip title="Validado manualmente"><PersonIcon color="action" fontSize="small" /></Tooltip>}
              </Typography>
              {t.metadata && (
                <Typography variant="caption" color={t.origenValidacion === 'API_Automatizada' ? "info.main" : "success.main"} sx={{ display: 'block', fontWeight: t.origenValidacion === 'API_Automatizada' ? 'bold' : 'normal' }}>
                  Validado por: {t.metadata.quien} ({t.metadata.cuando})
                </Typography>
              )}
            </Box>
          </Box>
        </ListItem>
        {t.subtareas && renderJerarquiaTabla(t.subtareas, nivel + 1)}
      </Box>
    ));
  };

  const controlesVisibles = controles.filter(c => c.activo && (filtroEstado === 'Todos' || c.estado === filtroEstado));
  const evaluacionesVisibles = evaluaciones.filter(e => e.activo);

  return (
    <Box sx={{ width: '100%', height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Paper elevation={0} sx={{ flexGrow: 1, borderRadius: 0, display: 'flex', flexDirection: 'column' }}>
        
        {/* HEADER Y PESTAÑAS */}
        <Box sx={{ p: 3, borderBottom: '1px solid #e0e0e0', bgcolor: 'background.paper' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
            <Typography variant="h5" color="primary" sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 'bold' }}>
              <FactCheckIcon sx={{ borderRadius: 0 }} /> Evaluación y Seguimiento de Normas
            </Typography>
            <Box sx={{ display: 'flex', gap: 2 }}>
              {tabPrincipal === 0 && (
                <>
                  <Button variant="outlined" color="info" startIcon={<ApiIcon />} onClick={() => setModalAPIAbierto(true)} sx={{ borderRadius: 0 }}>
                    Gestionar Endpoints API SIEM
                  </Button>
                  <Button variant="contained" color="secondary" startIcon={<SyncIcon />} onClick={iniciarSincronizacion} sx={{ borderRadius: 0 }}>
                    Sincronizar Oficial
                  </Button>
                </>
              )}
              <Button variant="contained" startIcon={<AddIcon />} onClick={tabPrincipal === 0 ? abrirCreacionControl : abrirCreacionEval} sx={{ borderRadius: 0 }}>
                {tabPrincipal === 0 ? 'Nuevo Control' : 'Nueva Evaluación'}
              </Button>
            </Box>
          </Box>
          <Tabs value={tabPrincipal} onChange={(_e, val) => setTabPrincipal(val)} textColor="primary">
            <Tab label="Matriz de Controles" sx={{ fontWeight: 'bold', borderRadius: 0 }} />
            <Tab label="Autoevaluaciones" sx={{ fontWeight: 'bold', borderRadius: 0 }} />
          </Tabs>
        </Box>

        <Box sx={{ p: 3, flexGrow: 1, bgcolor: '#fbfbfb' }}>
          
          {/* MATRIZ DE CONTROLES */}
          {tabPrincipal === 0 && (
            <>
              <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
                <TextField select size="small" value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)} sx={{ width: 200, '& .MuiOutlinedInput-root': { borderRadius: 0 } }} slotProps={{ input: { startAdornment: (<FilterListIcon sx={{ mr: 1, color: 'action.active' }} />) } }}>
                  {['Todos', 'Pendiente', 'En Proceso', 'Implementado'].map(est => <MenuItem key={est} value={est}>{est}</MenuItem>)}
                </TextField>
              </Box>
              <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid rgba(0,0,0,0.1)', borderRadius: 0 }}>
                <Table size="small">
                  <TableHead sx={{ bgcolor: '#f5f5f5' }}>
                    <TableRow>
                      <TableCell><strong>ID Control y Descripción</strong></TableCell>
                      <TableCell><strong>Hitos de Implementación</strong></TableCell>
                      <TableCell><strong>Estado</strong></TableCell>
                      <TableCell align="center"><strong>Acciones</strong></TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {controlesVisibles.map(control => (
                      <TableRow key={control.id} hover>
                        <TableCell>
                          <Typography variant="body2" sx={{ fontWeight: 'bold' }}>{control.id}</Typography>
                          <Typography variant="caption">{control.descripcion}</Typography>
                        </TableCell>
                        <TableCell><List disablePadding>{control.hitos && control.hitos.length > 0 ? renderJerarquiaTabla(control.hitos) : <Typography variant="caption" color="text.secondary">Sin hitos definidos.</Typography>}</List></TableCell>
                        <TableCell><Chip label={control.estado} color={control.estado === 'Implementado' ? 'success' : 'warning'} size="small" sx={{ borderRadius: 0 }} /></TableCell>
                        <TableCell align="center">
                          <Tooltip title="Editar y Agregar Hitos"><IconButton color="secondary" onClick={() => abrirEdicionControl(control)} sx={{ borderRadius: 0 }}><EditIcon /></IconButton></Tooltip>
                          <Tooltip title="Eliminar"><IconButton color="error" onClick={() => eliminarControl(control.id)} sx={{ borderRadius: 0 }}><DeleteIcon /></IconButton></Tooltip>
                          <Tooltip title="Ver Trazabilidad"><IconButton color="primary" onClick={() => { setHistorialVisualizando({ id: control.id, logs: control.logsAcciones }); setDrawerAbierto(true); }} sx={{ borderRadius: 0 }}><HistoryIcon /></IconButton></Tooltip>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </>
          )}

          {/* AUTOEVALUACIONES */}
          {tabPrincipal === 1 && (
            <>
              <Alert severity="info" sx={{ borderRadius: 0, mb: 3 }}>
                Este módulo permite agrupar la revisión con "Hitos Comprobables" para generar entregables formales de cumplimiento.
              </Alert>
              <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid rgba(0,0,0,0.1)', borderRadius: 0 }}>
                <Table size="small">
                  <TableHead sx={{ bgcolor: '#e3f2fd' }}>
                    <TableRow>
                      <TableCell><strong>ID Evaluación</strong></TableCell>
                      <TableCell><strong>Descripción / Hitos Comprobables</strong></TableCell>
                      <TableCell align="center"><strong>Estado de Auditoría</strong></TableCell>
                      <TableCell align="center"><strong>Acciones</strong></TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {evaluacionesVisibles.map(evalu => (
                      <TableRow key={evalu.id} hover>
                        <TableCell><Typography variant="body2" sx={{ fontWeight: 'bold' }}>{evalu.id}</Typography></TableCell>
                        <TableCell>
                          <Typography variant="body2">{evalu.reglaEvaluar}</Typography>
                          <List disablePadding sx={{ mt: 1 }}>{renderJerarquiaTabla(evalu.hitosComprobables || [])}</List>
                        </TableCell>
                        <TableCell align="center"><Chip label={evalu.estadoAuditoria} color={evalu.estadoAuditoria === 'Aprobado' ? 'success' : 'error'} size="small" sx={{ borderRadius: 0 }} /></TableCell>
                        <TableCell align="center">
                          <Tooltip title="Editar y Comprobar Hitos"><IconButton color="secondary" onClick={() => abrirEdicionEval(evalu)} sx={{ borderRadius: 0 }}><EditIcon /></IconButton></Tooltip>
                          <Tooltip title="Eliminar"><IconButton color="error" onClick={() => eliminarEval(evalu.id)} sx={{ borderRadius: 0 }}><DeleteIcon /></IconButton></Tooltip>
                          <Tooltip title="Ver Trazabilidad"><IconButton color="primary" onClick={() => { setHistorialVisualizando({ id: evalu.id, logs: evalu.logs }); setDrawerAbierto(true); }} sx={{ borderRadius: 0 }}><HistoryIcon /></IconButton></Tooltip>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </>
          )}
        </Box>
      </Paper>

      {/* MODAL GESTIÓN DE ENDPOINTS API Y SIEM */}
      <Dialog open={modalAPIAbierto} onClose={() => setModalAPIAbierto(false)} maxWidth="md" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: '#0288d1', color: 'white', display: 'flex', alignItems: 'center', gap: 1 }}>
          <ApiIcon /> Configuración de Integración SIEM (Recolección Pasiva)
        </DialogTitle>
        <DialogContent sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 3 }}>
          <Alert severity="info" sx={{ borderRadius: 0 }}>
            Esta sección formaliza la arquitectura API del sistema. Permite conectar herramientas externas (Fortinet, Splunk, Wazuh) mediante Webhooks y Tokens JWT para validar automáticamente las tareas de cumplimiento sin intervención humana.
          </Alert>
          <Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1 }}>1. Credenciales de Acceso al Monolito (Webhook / API)</Typography>
            <TextField fullWidth label="Endpoint URL de Recepción (POST)" defaultValue="https://api.cibercompliance.cl/v1/webhooks/siem-ingest" slotProps={{ input: { readOnly: true, sx: { borderRadius: 0, fontFamily: 'monospace' } } }} />
            <TextField fullWidth label="Token de Autorización Activo (Bearer / Policy)" defaultValue="cc_live_8f92j3n4k2m4n5b6v7c8x9z0" type="password" sx={{ mt: 2 }} slotProps={{ input: { readOnly: true, sx: { borderRadius: 0, fontFamily: 'monospace' } } }} />
          </Box>
          <Divider />
          <Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 2 }}>2. Mapeo Relacional de Tareas Automatizadas</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>El sistema externo debe enviar un JSON con la propiedad "trigger" coincidente para marcar la tarea como Completada.</Typography>
            <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #e0e0e0', borderRadius: 0 }}>
              <Table size="small">
                <TableHead sx={{ bgcolor: '#f5f5f5' }}>
                  <TableRow>
                    <TableCell><strong>ID Tarea Local</strong></TableCell>
                    <TableCell><strong>Regla SIEM Asociada (Trigger)</strong></TableCell>
                    <TableCell><strong>Última Sincronización</strong></TableCell>
                    <TableCell align="center"><strong>Estado de Conexión</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  <TableRow>
                    <TableCell><Typography variant="body2" sx={{ fontWeight: 'bold' }}>H1.2</Typography></TableCell>
                    <TableCell><Chip label="fortinet_port_scan_ok" size="small" variant="outlined" color="primary" sx={{ borderRadius: 0, fontFamily: 'monospace' }}/></TableCell>
                    <TableCell>2026-10-01 10:05</TableCell>
                    <TableCell align="center"><Chip label="Activo" color="success" size="small" sx={{ borderRadius: 0 }} /></TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell><Typography variant="body2" sx={{ fontWeight: 'bold' }}>H2.1</Typography></TableCell>
                    <TableCell><Chip label="wazuh_vuln_scan_pass" size="small" variant="outlined" color="primary" sx={{ borderRadius: 0, fontFamily: 'monospace' }}/></TableCell>
                    <TableCell color="text.secondary">Sin conexión previa</TableCell>
                    <TableCell align="center"><Chip label="Inactivo" color="error" size="small" sx={{ borderRadius: 0 }} /></TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3, bgcolor: '#f9f9f9', justifyContent: 'space-between' }}>
          <Button onClick={() => setModalAPIAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cerrar Panel</Button>
          <Button onClick={handleGenerarNuevoToken} variant="contained" color="info" sx={{ borderRadius: 0 }}>Generar Nuevo Token de Policy</Button>
        </DialogActions>
      </Dialog>

      {/* NUEVO MODAL: REVELACIÓN DE NUEVO TOKEN */}
      <Dialog open={modalTokenAbierto} onClose={() => setModalTokenAbierto(false)} maxWidth="sm" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: 'warning.main', color: 'white' }}>Nuevo Token API Generado</DialogTitle>
        <DialogContent sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Alert severity="warning" sx={{ borderRadius: 0 }}>
            Copia este token de acceso ahora. Por motivos de seguridad, no se volverá a mostrar. Cualquier token de integración anterior ha sido revocado.
          </Alert>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 2 }}>
            <TextField 
              fullWidth 
              value={tokenGenerado} 
              slotProps={{ input: { readOnly: true, sx: { borderRadius: 0, fontFamily: 'monospace', fontWeight: 'bold', bgcolor: 'rgba(0,0,0,0.04)' } } }} 
            />
            <Tooltip title={tokenCopiado ? "Copiado!" : "Copiar al portapapeles"}>
              <Button 
                variant={tokenCopiado ? "contained" : "outlined"} 
                color={tokenCopiado ? "success" : "primary"}
                onClick={copiarAlPortapapeles}
                sx={{ height: 56, borderRadius: 0, minWidth: 120 }}
                startIcon={tokenCopiado ? <CheckIcon /> : <ContentCopyIcon />}
              >
                {tokenCopiado ? "Copiado" : "Copiar"}
              </Button>
            </Tooltip>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setModalTokenAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cerrar y Continuar</Button>
        </DialogActions>
      </Dialog>

      {/* MODAL DE SINCRONIZACIÓN MATRIZ (DIFF) */}
      <Dialog open={modalSyncAbierto} onClose={() => setModalSyncAbierto(false)} maxWidth="md" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: '#101F33', color: 'white', display: 'flex', alignItems: 'center', gap: 1 }}><SyncIcon /> Sincronizar Matriz de Controles</DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
          {sincronizando ? <Typography>Verificando hashes...</Typography> : (
            <Table size="small">
              <TableHead>
                <TableRow><TableCell><strong>Aplicar</strong></TableCell><TableCell><strong>ID</strong></TableCell><TableCell><strong>Cambio Detectado</strong></TableCell><TableCell align="center"><strong>Diff</strong></TableCell></TableRow>
              </TableHead>
              <TableBody>
                {analisis.map(cambio => (
                  <TableRow key={cambio.id}>
                    <TableCell><Checkbox checked={cambio.seleccionado} onChange={() => setAnalisis(prev => prev.map(a => a.id === cambio.id ? { ...a, seleccionado: !a.seleccionado } : a))} disabled={cambio.tipo === 'Igual'} /></TableCell>
                    <TableCell><strong>{cambio.id}</strong></TableCell>
                    <TableCell><Chip label={cambio.tipo} size="small" variant={cambio.tipo === 'Igual' ? 'outlined' : 'filled'} sx={{ borderRadius: 0 }}/></TableCell>
                    <TableCell align="center">
                      {cambio.tipo === 'Modificado' && <IconButton color="info" size="small" onClick={() => setCambioDetalleEnVista(cambio)} sx={{ borderRadius: 0 }}><CompareArrowsIcon /></IconButton>}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setModalSyncAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cancelar</Button>
          <Button onClick={aplicarCambiosSeleccionados} variant="contained" color="secondary" disabled={sincronizando} sx={{ borderRadius: 0 }}>Importar Cambios</Button>
        </DialogActions>
      </Dialog>

      {/* SUB-MODAL DIFF */}
      <Dialog open={!!cambioDetalleEnVista} onClose={() => setCambioDetalleEnVista(null)} maxWidth="lg" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: 'info.main', color: 'white' }}>Diferencias: {cambioDetalleEnVista?.id}</DialogTitle>
        <DialogContent sx={{ mt: 3 }}>
          <Box sx={{ display: 'flex', gap: 3 }}>
            <Paper elevation={0} sx={{ flex: 1, p: 3, border: '1px solid #e0e0e0', bgcolor: 'rgba(255, 0, 0, 0.02)', borderRadius: 0 }}>
              <Typography variant="subtitle1" color="error" sx={{ mb: 2, fontWeight: 'bold' }}>Versión Local Actual</Typography>
              <Typography variant="body2" sx={{ p: 1, bgcolor: 'white', border: '1px solid #ddd', whiteSpace: 'pre-wrap' }}>{cambioDetalleEnVista?.local?.descripcion}</Typography>
            </Paper>
            <Paper elevation={0} sx={{ flex: 1, p: 3, border: '1px solid #e0e0e0', bgcolor: 'rgba(0, 128, 0, 0.02)', borderRadius: 0 }}>
              <Typography variant="subtitle1" color="success.main" sx={{ mb: 2, fontWeight: 'bold' }}>Versión Oficial Repositorio</Typography>
              <Typography variant="body2" sx={{ p: 1, bgcolor: 'white', border: '1px solid #ddd', whiteSpace: 'pre-wrap' }}>{cambioDetalleEnVista?.remoto?.descripcion}</Typography>
            </Paper>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}><Button onClick={() => setCambioDetalleEnVista(null)} variant="outlined" sx={{ borderRadius: 0 }}>Cerrar</Button></DialogActions>
      </Dialog>

      {/* MODAL CRUD: MATRIZ DE CONTROLES CON HITOS */}
      <Dialog open={modalControlAbierto} onClose={() => setModalControlAbierto(false)} maxWidth="md" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: '#101F33', color: 'white' }}>{modoControl} Control y Estructura de Implementación</DialogTitle>
        <DialogContent sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 3 }}>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <TextField label="ID Control" value={formControl.id || ''} onChange={e => setFormControl({...formControl, id: e.target.value})} disabled={modoControl === 'Editar'} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
            <TextField select label="Estado" fullWidth value={formControl.estado || 'Pendiente'} onChange={(e) => setFormControl({ ...formControl, estado: e.target.value as any })} slotProps={{ input: { sx: { borderRadius: 0 } } }}>
              {['Implementado', 'En Proceso', 'No Implementado', 'Pendiente'].map(est => <MenuItem key={est} value={est}>{est}</MenuItem>)}
            </TextField>
          </Box>
          <TextField label="Descripción de la Regla" fullWidth multiline rows={2} value={formControl.descripcion || ''} onChange={e => setFormControl({...formControl, descripcion: e.target.value})} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
          
          <Divider />
          <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: 'primary.main' }}>Árbol de Implementación (Hitos y Subtareas)</Typography>
          <Box sx={{ bgcolor: 'rgba(0,0,0,0.02)', p: 2, border: '1px solid #e0e0e0' }}>
            {formControl.hitos?.map(hito => (
              <Box key={hito.id} sx={{ mb: 2, p: 1, borderLeft: '3px solid #1976d2', bgcolor: '#fff' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                  <Checkbox checked={hito.completada} onChange={e => setFormControl({...formControl, hitos: formControl.hitos?.map(h => h.id === hito.id ? {...h, completada: e.target.checked} : h)})} size="small" />
                  <Typography variant="body2" sx={{ fontWeight: 'bold' }}>{hito.descripcion}</Typography>
                </Box>
                {/* SUBTAREAS */}
                <Box sx={{ ml: 4 }}>
                  {hito.subtareas?.map(sub => (
                    <Box key={sub.id} sx={{ display: 'flex', alignItems: 'center' }}>
                      <SubdirectoryArrowRightIcon fontSize="small" sx={{ color: 'text.secondary', mr: 1 }} />
                      <Checkbox checked={sub.completada} onChange={e => setFormControl({...formControl, hitos: formControl.hitos?.map(h => h.id === hito.id ? {...h, subtareas: h.subtareas?.map(s => s.id === sub.id ? {...s, completada: e.target.checked} : s)} : h)})} size="small" />
                      <Typography variant="body2">{sub.descripcion}</Typography>
                    </Box>
                  ))}
                  <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
                    <TextField size="small" placeholder="Agregar nueva subtarea..." value={nuevaSubtareaTexto[hito.id] || ''} onChange={e => setNuevaSubtareaTexto({...nuevaSubtareaTexto, [hito.id]: e.target.value})} sx={{ flexGrow: 1, '& .MuiOutlinedInput-root': { borderRadius: 0 } }} />
                    <Button variant="outlined" size="small" onClick={() => agregarSubtareaControl(hito.id)} sx={{ borderRadius: 0 }}>Agregar</Button>
                  </Box>
                </Box>
              </Box>
            ))}
            <Box sx={{ display: 'flex', gap: 1, mt: 2 }}>
              <TextField size="small" placeholder="Definir nuevo hito principal..." value={nuevoHitoTexto} onChange={e => setNuevoHitoTexto(e.target.value)} sx={{ flexGrow: 1, '& .MuiOutlinedInput-root': { borderRadius: 0 } }} />
              <Button variant="contained" onClick={agregarHitoControl} sx={{ borderRadius: 0 }}>Añadir Hito Mayor</Button>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}><Button onClick={() => setModalControlAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cancelar</Button><Button onClick={guardarControl} variant="contained" color="primary" sx={{ borderRadius: 0 }}>Guardar Matriz</Button></DialogActions>
      </Dialog>

      {/* MODAL CRUD: AUTOEVALUACIONES CON HITOS COMPROBABLES */}
      <Dialog open={modalEvalAbierto} onClose={() => setModalEvalAbierto(false)} maxWidth="md" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: '#0288d1', color: 'white' }}>{modoEval} Proceso de Evaluación y Comprobación</DialogTitle>
        <DialogContent sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 3 }}>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <TextField label="ID de Evaluación" value={formEval.id || ''} onChange={e => setFormEval({...formEval, id: e.target.value})} disabled={modoEval === 'Editar'} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
            <TextField select label="Estado de Auditoría" fullWidth value={formEval.estadoAuditoria || 'Pendiente de Revisión'} onChange={(e) => setFormEval({ ...formEval, estadoAuditoria: e.target.value as any })} slotProps={{ input: { sx: { borderRadius: 0 } } }}>
              {['Pendiente de Revisión', 'Aprobado', 'Rechazado'].map(est => <MenuItem key={est} value={est}>{est}</MenuItem>)}
            </TextField>
          </Box>
          <TextField label="Alcance / Reglas a Evaluar" fullWidth multiline rows={2} value={formEval.reglaEvaluar || ''} onChange={e => setFormEval({...formEval, reglaEvaluar: e.target.value})} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
          
          <Divider />
          <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: 'info.main' }}>Lista de Hitos Comprobables para Cumplimiento</Typography>
          <Box sx={{ bgcolor: 'rgba(0,0,0,0.02)', p: 2, border: '1px solid #e0e0e0' }}>
            {formEval.hitosComprobables?.map(hito => (
              <Box key={hito.id} sx={{ display: 'flex', alignItems: 'center', mb: 1, p: 1, bgcolor: '#fff', border: '1px solid #ddd' }}>
                <Checkbox checked={hito.completada} onChange={e => setFormEval({...formEval, hitosComprobables: formEval.hitosComprobables?.map(h => h.id === hito.id ? {...h, completada: e.target.checked} : h)})} size="small" />
                <Typography variant="body2">{hito.descripcion}</Typography>
              </Box>
            ))}
            <Box sx={{ display: 'flex', gap: 1, mt: 2 }}>
              <TextField size="small" placeholder="Ej: Verificar documento PDF firmado..." value={nuevoHitoEvalTexto} onChange={e => setNuevoHitoEvalTexto(e.target.value)} sx={{ flexGrow: 1, '& .MuiOutlinedInput-root': { borderRadius: 0 } }} />
              <Button variant="contained" color="info" onClick={agregarHitoEval} sx={{ borderRadius: 0 }}>Añadir Comprobación</Button>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}><Button onClick={() => setModalEvalAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cancelar</Button><Button onClick={guardarEval} variant="contained" color="primary" sx={{ borderRadius: 0 }}>Guardar Evaluación</Button></DialogActions>
      </Dialog>

      {/* DRAWER COMPARTIDO DE TRAZABILIDAD (CON INDICADORES DE API) */}
      <Drawer anchor="right" open={drawerAbierto} onClose={() => setDrawerAbierto(false)} sx={{ '& .MuiDrawer-paper': { width: { xs: '100%', sm: 600 }, maxWidth: '100%' } }}>
        <Box sx={{ width: '100%', p: 4, bgcolor: '#101F33', color: 'white', height: '100%', overflowY: 'auto' }}>
          {historialVisualizando && (
            <>
              <Typography variant="h6" color="primary.light" sx={{ mb: 3 }}><HistoryIcon sx={{ verticalAlign: 'middle', mr: 1 }} /> Log de Auditoría y Trazabilidad</Typography>
              <Typography variant="body2" sx={{ mb: 4, wordBreak: 'break-word' }}><strong>Registro ID:</strong> {historialVisualizando.id}</Typography>
              <Divider sx={{ mb: 3, borderColor: 'rgba(255,255,255,0.2)' }} />
              <List disablePadding>
                {historialVisualizando.logs.map((log, i) => (
                  <ListItem key={i} sx={{ px: 0, borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <ListItemText 
                      primary={
                        <Typography variant="body2" sx={{ fontWeight: 'bold', color: 'white', display: 'flex', alignItems: 'center', gap: 1 }}>
                          {log.automatizado && <ApiIcon color="info" fontSize="small" />} {log.accion}
                        </Typography>
                      }
                      secondary={
                        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', display: 'block', mt: 0.5 }}>
                          {log.fecha} — {log.automatizado ? 'SISTEMA EXTERNO:' : 'Por:'} {log.usuario}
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