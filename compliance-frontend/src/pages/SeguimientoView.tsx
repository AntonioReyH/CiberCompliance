import { useState } from 'react';
import { 
  Box, Paper, Typography, Table, TableBody, TableCell, TableContainer, 
  TableHead, TableRow, Chip, IconButton, Tooltip, TextField, 
  Drawer, Tabs, Tab, MenuItem, List, ListItem, ListItemText, Divider,
  Dialog, DialogTitle, DialogContent, DialogActions, Button, Alert, InputAdornment, Checkbox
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
import AssignmentIndIcon from '@mui/icons-material/AssignmentInd';
import SaveIcon from '@mui/icons-material/Save';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';

const obtenerFechaFormateada = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

interface HitoTarea { id: string; descripcion: string; completada: boolean; origenValidacion?: 'Manual' | 'API_Automatizada'; metadata?: { quien: string; cuando: string; dondeIP: string }; subtareas?: HitoTarea[]; }
interface LogAccion { fecha: string; usuario: string; accion: string; automatizado?: boolean; notaContexto?: string; }
interface ControlSeguimiento { id: string; descripcion: string; estado: 'Implementado' | 'En Proceso' | 'No Implementado' | 'Pendiente'; hitos: HitoTarea[]; requiereEnvioANCI: boolean; logsAcciones: LogAccion[]; activo: boolean; }
interface Evaluacion { id: string; reglaEvaluar: string; estadoAuditoria: 'Pendiente de Revisión' | 'Aprobado' | 'Rechazado'; hitosComprobables: HitoTarea[]; logs: LogAccion[]; activo: boolean; }

type TipoCambio = 'Nuevo' | 'Eliminado' | 'Modificado' | 'Igual';
interface AnalisisCambio { id: string; tipo: TipoCambio; remoto: any | null; local: ControlSeguimiento | null; seleccionado: boolean; }

const MOCK_CONTROLES: ControlSeguimiento[] = [
  {
    id: 'DOC-001', descripcion: 'Diseño de red compartimentada y Firewall.', estado: 'En Proceso', requiereEnvioANCI: true, activo: true,
    hitos: [
      { 
        id: 'H1', descripcion: 'Limpiar reglas de red', completada: false, origenValidacion: 'Manual',
        subtareas: [
          { id: 'H1.1', descripcion: 'Respaldar config', completada: true, origenValidacion: 'Manual' },
          { id: 'H1.2', descripcion: 'Verificar puertos cerrados en Firewall', completada: false, origenValidacion: 'Manual' }
        ] 
      }
    ],
    logsAcciones: [{ fecha: '2026-10-01 10:00', usuario: 'Admin_Sistema', accion: "Creación de control 'DOC-001'.", notaContexto: 'Iniciativa inicial', automatizado: false }]
  }
];

export default function SeguimientoView() {
  const [tabPrincipal, setTabPrincipal] = useState(0);
  const [filtroEstado, setFiltroEstado] = useState('Todos');
  const [drawerAbierto, setDrawerAbierto] = useState(false);
  
  const [controles, setControles] = useState<ControlSeguimiento[]>(MOCK_CONTROLES);
  const [evaluaciones, setEvaluaciones] = useState<Evaluacion[]>([]);
  const [historialVisualizando, setHistorialVisualizando] = useState<{ id: string, logs: LogAccion[] } | null>(null);

  // ESTADOS MODAL CONTROLES
  const [modalControlAbierto, setModalControlAbierto] = useState(false);
  const [modoControl, setModoControl] = useState<'Crear' | 'Editar'>('Crear');
  const [formControl, setFormControl] = useState<Partial<ControlSeguimiento>>({});
  const [controlOriginal, setControlOriginal] = useState<Partial<ControlSeguimiento>>({});
  const [nuevoHitoTexto, setNuevoHitoTexto] = useState('');
  const [nuevaSubtareaTexto, setNuevaSubtareaTexto] = useState<{[key:string]: string}>({});

  // ESTADOS MODAL EVALUACIONES
  const [modalEvalAbierto, setModalEvalAbierto] = useState(false);
  const [modoEval, setModoEval] = useState<'Crear' | 'Editar'>('Crear');
  const [formEval, setFormEval] = useState<Partial<Evaluacion>>({});
  const [evalOriginal, setEvalOriginal] = useState<Partial<Evaluacion>>({});
  const [nuevoHitoEvalTexto, setNuevoHitoEvalTexto] = useState('');

  // ESTADOS MODAL LOG Y ASIGNACIÓN (CONTEXTO)
  const [modalLogAbierto, setModalLogAbierto] = useState(false);
  const [notaContexto, setNotaContexto] = useState('');
  const [requiereVerificacionModal, setRequiereVerificacionModal] = useState(false);
  const [asignadoAModal, setAsignadoAModal] = useState('');
  const [entidadGuardando, setEntidadGuardando] = useState<'Control' | 'Evaluacion'>('Control');

  // ESTADOS GITHUB
  const [modalSyncAbierto, setModalSyncAbierto] = useState(false);
  const [analisis, setAnalisis] = useState<AnalisisCambio[]>([]);
  const [sincronizando, setSincronizando] = useState(false);
  const [cambioDetalleEnVista, setCambioDetalleEnVista] = useState<AnalisisCambio | null>(null);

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
    const fechaLog = obtenerFechaFormateada();
    analisis.filter(a => a.seleccionado).forEach(cambio => {
      if (cambio.tipo === 'Nuevo' && cambio.remoto) {
        nuevosControles.push({ ...cambio.remoto, estado: 'Pendiente', hitos: [], requiereEnvioANCI: false, activo: true, logsAcciones: [{ fecha: fechaLog, usuario: 'Sistema_Sync', accion: 'Control importado de Repositorio.', automatizado: true }] });
      } else if (cambio.tipo === 'Modificado' && cambio.remoto) {
        nuevosControles = nuevosControles.map(c => c.id === cambio.id ? { ...c, descripcion: cambio.remoto.descripcion, logsAcciones: [{ fecha: fechaLog, usuario: 'Sistema_Sync', accion: 'Descripción actualizada de Repositorio.', automatizado: true }, ...c.logsAcciones] } : c);
      }
    });
    setControles(nuevosControles); setModalSyncAbierto(false);
  };

  const abrirCreacionControl = () => { 
    const nuevo = { id: `CTRL-${Math.floor(Math.random()*1000)}`, descripcion: '', estado: 'Pendiente', requiereEnvioANCI: false, hitos: [], logsAcciones: [], activo: true } as ControlSeguimiento;
    setModoControl('Crear'); setFormControl(nuevo); setControlOriginal(nuevo); setNuevoHitoTexto(''); setNuevaSubtareaTexto({}); setModalControlAbierto(true); 
  };
  const abrirEdicionControl = (control: ControlSeguimiento) => { 
    setModoControl('Editar'); setFormControl(JSON.parse(JSON.stringify(control))); setControlOriginal(JSON.parse(JSON.stringify(control))); setNuevoHitoTexto(''); setNuevaSubtareaTexto({}); setModalControlAbierto(true); 
  };

  const calcularAutoEstadoControl = (hitosActuales: HitoTarea[]) => {
    let comp = 0; let total = 0;
    hitosActuales.forEach(h => { total++; if (h.completada) comp++; h.subtareas?.forEach(s => { total++; if (s.completada) comp++; }); });
    let nuevoEstado = formControl.estado;
    if (total > 0) { if (comp === total) nuevoEstado = 'Implementado'; else if (comp > 0) nuevoEstado = 'En Proceso'; else nuevoEstado = 'No Implementado'; }
    setFormControl({ ...formControl, hitos: hitosActuales, estado: nuevoEstado as any });
  };

  const agregarHitoControl = () => {
    if (!nuevoHitoTexto.trim()) return;
    const nuevoHito: HitoTarea = { id: `H-${Math.floor(Math.random()*1000)}`, descripcion: nuevoHitoTexto, completada: false, origenValidacion: 'Manual', subtareas: [] };
    calcularAutoEstadoControl([...(formControl.hitos || []), nuevoHito]); setNuevoHitoTexto('');
  };

  const agregarSubtareaControl = (hitoId: string) => {
    const texto = nuevaSubtareaTexto[hitoId];
    if (!texto?.trim()) return;
    const subt: HitoTarea = { id: `S-${Math.floor(Math.random()*1000)}`, descripcion: texto, completada: false, origenValidacion: 'Manual' };
    const hitosMod = formControl.hitos?.map(h => {
      if (h.id === hitoId) {
        const nuevasSubtareas = [...(h.subtareas || []), subt];
        const todasCompletas = nuevasSubtareas.length > 0 && nuevasSubtareas.every(s => s.completada);
        return { ...h, subtareas: nuevasSubtareas, completada: todasCompletas };
      }
      return h;
    });
    calcularAutoEstadoControl(hitosMod || []); setNuevaSubtareaTexto({ ...nuevaSubtareaTexto, [hitoId]: '' });
  };

  const toggleHito = (id: string, checked: boolean) => {
    const hitosMod = formControl.hitos?.map(h => {
      if (h.id === id) return { ...h, completada: checked, subtareas: h.subtareas?.map(s => ({ ...s, completada: checked })) };
      return h;
    }) || [];
    calcularAutoEstadoControl(hitosMod);
  };

  const toggleSubtarea = (hitoId: string, subId: string, checked: boolean) => {
    const hitosMod = formControl.hitos?.map(h => {
      if (h.id === hitoId) {
        const nuevasSubtareas = h.subtareas?.map(s => s.id === subId ? { ...s, completada: checked } : s) || [];
        const todasCompletas = nuevasSubtareas.length > 0 && nuevasSubtareas.every(s => s.completada);
        return { ...h, subtareas: nuevasSubtareas, completada: todasCompletas };
      }
      return h;
    }) || [];
    calcularAutoEstadoControl(hitosMod);
  };

  const eliminarControl = (id: string) => {
    if(confirm('¿Eliminar registro de la matriz?')) setControles(prev => prev.map(c => c.id === id ? { ...c, activo: false, logsAcciones: [{ fecha: obtenerFechaFormateada(), usuario: 'Admin_Sistema', accion: `Eliminación lógica de control '${c.id}'.`, automatizado: false }, ...c.logsAcciones] } : c));
  };

  const abrirCreacionEval = () => { 
    const nueva = { id: `EVAL-${Math.floor(Math.random()*1000)}`, reglaEvaluar: '', estadoAuditoria: 'Pendiente de Revisión', hitosComprobables: [], logs: [], activo: true } as Evaluacion;
    setModoEval('Crear'); setFormEval(nueva); setEvalOriginal(nueva); setNuevoHitoEvalTexto(''); setModalEvalAbierto(true); 
  };
  const abrirEdicionEval = (evalu: Evaluacion) => { setModoEval('Editar'); setFormEval(JSON.parse(JSON.stringify(evalu))); setEvalOriginal(JSON.parse(JSON.stringify(evalu))); setNuevoHitoEvalTexto(''); setModalEvalAbierto(true); };

  const agregarHitoEval = () => {
    if (!nuevoHitoEvalTexto.trim()) return;
    const nuevoHito: HitoTarea = { id: `HE-${Math.floor(Math.random()*1000)}`, descripcion: nuevoHitoEvalTexto, completada: false };
    setFormEval({ ...formEval, hitosComprobables: [...(formEval.hitosComprobables || []), nuevoHito] }); setNuevoHitoEvalTexto('');
  };

  const eliminarEval = (id: string) => {
    if(confirm('¿Eliminar evaluación?')) setEvaluaciones(prev => prev.map(e => e.id === id ? { ...e, activo: false, logs: [{ fecha: obtenerFechaFormateada(), usuario: 'Admin_Sistema', accion: `Eliminación lógica de evaluación '${e.id}'.`, automatizado: false }, ...e.logs] } : e));
  };

  const preGuardarEntidad = (entidad: 'Control' | 'Evaluacion') => {
    setEntidadGuardando(entidad); setNotaContexto(''); setRequiereVerificacionModal(false); setAsignadoAModal(''); setModalLogAbierto(true);
  };

  const confirmarGuardado = () => {
    const fechaAct = obtenerFechaFormateada();
    let accionDetallada = '';

    if (entidadGuardando === 'Control') {
      if (modoControl === 'Crear') {
        const hitosNombres = formControl.hitos?.map(h => `'${h.descripcion}'`).join(', ');
        accionDetallada = `Creación de control '${formControl.id}' con hitos: ${hitosNombres || 'Ninguno'}.`;
      } else {
        let cambios = [];
        if (formControl.estado !== controlOriginal.estado) cambios.push(`Estado cambió a [${formControl.estado}]`);
        formControl.hitos?.forEach(hn => {
            const hAnt = controlOriginal.hitos?.find(h => h.id === hn.id);
            if (!hAnt) cambios.push(`Se añadió el hito '${hn.descripcion}'`);
            else if (hAnt.completada !== hn.completada) cambios.push(`Se marcó el hito '${hn.descripcion}' como ${hn.completada ? 'completado' : 'pendiente'}`);
            hn.subtareas?.forEach(sn => {
                const sAnt = hAnt?.subtareas?.find(s => s.id === sn.id);
                if (!sAnt) cambios.push(`Se añadió subtarea '${sn.descripcion}' al hito '${hn.descripcion}'`);
                else if (sAnt.completada !== sn.completada) cambios.push(`Se marcó subtarea '${sn.descripcion}' como ${sn.completada ? 'completada' : 'pendiente'}`);
            });
        });
        accionDetallada = cambios.length > 0 ? cambios.join('. ') + '.' : `Edición general de propiedades del control '${formControl.id}'.`;
      }

      if (requiereVerificacionModal) accionDetallada += ` Se asignó revisión a '${asignadoAModal || 'Indefinido'}'.`;

      const logCompleto: LogAccion = { fecha: fechaAct, usuario: 'Admin_Sistema', accion: accionDetallada, notaContexto: notaContexto || 'Sin nota de contexto proporcionada', automatizado: false };
      
      if (modoControl === 'Crear') setControles([{ ...formControl, logsAcciones: [logCompleto] } as ControlSeguimiento, ...controles]);
      else setControles(prev => prev.map(c => c.id === formControl.id ? { ...formControl, logsAcciones: [logCompleto, ...c.logsAcciones] } as ControlSeguimiento : c));
      setModalControlAbierto(false);

    } else {
      if (modoEval === 'Crear') {
        const hitosNombres = formEval.hitosComprobables?.map(h => `'${h.descripcion}'`).join(', ');
        accionDetallada = `Apertura de Evaluación '${formEval.id}' con comprobaciones: ${hitosNombres || 'Ninguna'}.`;
      } else {
        let cambios = [];
        if (formEval.estadoAuditoria !== evalOriginal.estadoAuditoria) cambios.push(`Estado cambió a [${formEval.estadoAuditoria}]`);
        formEval.hitosComprobables?.forEach(hn => {
            const hAnt = evalOriginal.hitosComprobables?.find(h => h.id === hn.id);
            if (!hAnt) cambios.push(`Se añadió comprobación '${hn.descripcion}'`);
            else if (hAnt.completada !== hn.completada) cambios.push(`Se marcó comprobación '${hn.descripcion}' como ${hn.completada ? 'completada' : 'pendiente'}`);
        });
        accionDetallada = cambios.length > 0 ? cambios.join('. ') + '.' : `Edición general de la evaluación '${formEval.id}'.`;
      }

      if (requiereVerificacionModal) accionDetallada += ` Se asignó revisión a '${asignadoAModal || 'Indefinido'}'.`;

      const logCompleto: LogAccion = { fecha: fechaAct, usuario: 'Admin_Sistema', accion: accionDetallada, notaContexto: notaContexto || 'Sin nota de contexto proporcionada', automatizado: false };
      if (modoEval === 'Crear') setEvaluaciones([{ ...formEval, logs: [logCompleto] } as Evaluacion, ...evaluaciones]);
      else setEvaluaciones(prev => prev.map(e => e.id === formEval.id ? { ...formEval, logs: [logCompleto, ...e.logs] } as Evaluacion : e));
      setModalEvalAbierto(false);
    }
    setModalLogAbierto(false);
  };

  const renderJerarquiaTabla = (tareas: HitoTarea[], nivel = 0, hitoPadreId?: string) => {
    return tareas.map(t => (
      <Box key={t.id}>
        <ListItem sx={{ pl: nivel * 4, borderBottom: '1px solid #eee', py: 0.5 }}>
          {nivel > 0 && <SubdirectoryArrowRightIcon fontSize="small" sx={{ color: 'text.secondary', mr: 1 }} />}
          {t.completada ? <CheckCircleIcon color="success" sx={{ fontSize: 18, mr: 1, cursor: 'pointer' }} onClick={() => hitoPadreId ? toggleSubtarea(hitoPadreId, t.id, !t.completada) : toggleHito(t.id, !t.completada)} /> : <CancelIcon color="error" sx={{ fontSize: 18, mr: 1, cursor: 'pointer' }} onClick={() => hitoPadreId ? toggleSubtarea(hitoPadreId, t.id, !t.completada) : toggleHito(t.id, !t.completada)} />}
          <Typography variant="body2" sx={{ textDecoration: t.completada ? 'line-through' : 'none' }}>{t.descripcion}</Typography>
        </ListItem>
        {t.subtareas && renderJerarquiaTabla(t.subtareas, nivel + 1, t.id)}
      </Box>
    ));
  };

  const controlesVisibles = controles.filter(c => c.activo && (filtroEstado === 'Todos' || c.estado === filtroEstado));
  const evaluacionesVisibles = evaluaciones.filter(e => e.activo);

  return (
    <Box sx={{ width: '100%', height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Paper elevation={0} sx={{ flexGrow: 1, borderRadius: 0, display: 'flex', flexDirection: 'column' }}>
        
        <Box sx={{ p: 3, borderBottom: '1px solid #e0e0e0', bgcolor: 'background.paper' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
            <Typography variant="h5" color="primary" sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 'bold' }}>
              <FactCheckIcon sx={{ borderRadius: 0 }} /> Evaluación y Seguimiento de Normas
            </Typography>
            <Box sx={{ display: 'flex', gap: 2 }}>
              {tabPrincipal === 0 && (
                <Button variant="contained" color="secondary" startIcon={<SyncIcon />} onClick={iniciarSincronizacion} sx={{ borderRadius: 0 }}>
                  Sincronizar Oficial
                </Button>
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
                          <Tooltip title="Editar y Asignar Hitos"><IconButton color="secondary" onClick={() => abrirEdicionControl(control)} sx={{ borderRadius: 0 }}><EditIcon /></IconButton></Tooltip>
                          <Tooltip title="Ver Trazabilidad Forense"><IconButton color="primary" onClick={() => { setHistorialVisualizando({ id: control.id, logs: control.logsAcciones }); setDrawerAbierto(true); }} sx={{ borderRadius: 0 }}><HistoryIcon /></IconButton></Tooltip>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </>
          )}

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

      {/* MODAL CRUD: MATRIZ DE CONTROLES */}
      <Dialog open={modalControlAbierto} onClose={() => setModalControlAbierto(false)} maxWidth="md" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: '#101F33', color: 'white' }}>{modoControl} Control y Delegación de Hitos</DialogTitle>
        <DialogContent sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 3 }}>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <TextField label="ID Control" value={formControl.id || ''} onChange={e => setFormControl({...formControl, id: e.target.value})} disabled={modoControl === 'Editar'} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
            <TextField select label="Estado (Autocalculado)" fullWidth value={formControl.estado || 'Pendiente'} onChange={(e) => setFormControl({ ...formControl, estado: e.target.value as any })} slotProps={{ input: { sx: { borderRadius: 0 } } }}>
              {['Implementado', 'En Proceso', 'No Implementado', 'Pendiente'].map(est => <MenuItem key={est} value={est}>{est}</MenuItem>)}
            </TextField>
          </Box>
          <TextField label="Descripción de la Regla" fullWidth multiline rows={2} value={formControl.descripcion || ''} onChange={e => setFormControl({...formControl, descripcion: e.target.value})} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
          
          <Divider />
          <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: 'primary.main' }}>Hitos de Implementación y Subtareas</Typography>
          <Box sx={{ bgcolor: 'rgba(0,0,0,0.02)', p: 2, border: '1px solid #e0e0e0' }}>
            {formControl.hitos?.map(hito => (
              <Box key={hito.id} sx={{ mb: 2, p: 1, bgcolor: '#fff', borderLeft: '3px solid #1976d2', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  {hito.completada ? <CheckCircleIcon color="success" sx={{ fontSize: 20, mr: 1, cursor: 'pointer' }} onClick={() => toggleHito(hito.id, !hito.completada)} /> : <CancelIcon color="error" sx={{ fontSize: 20, mr: 1, cursor: 'pointer' }} onClick={() => toggleHito(hito.id, !hito.completada)} />}
                  <TextField fullWidth size="small" variant="standard" value={hito.descripcion} onChange={e => setFormControl({...formControl, hitos: formControl.hitos?.map(h => h.id === hito.id ? {...h, descripcion: e.target.value} : h)})} InputProps={{ disableUnderline: true, sx: { textDecoration: hito.completada ? 'line-through' : 'none', fontWeight: 'bold' } }} />
                </Box>
                {/* SUBTAREAS */}
                <Box sx={{ ml: 4, mt: 1 }}>
                  {hito.subtareas?.map(sub => (
                    <Box key={sub.id} sx={{ display: 'flex', alignItems: 'center' }}>
                      <SubdirectoryArrowRightIcon fontSize="small" sx={{ color: 'text.secondary', mr: 1 }} />
                      {sub.completada ? <CheckCircleIcon color="success" sx={{ fontSize: 18, mr: 1, cursor: 'pointer' }} onClick={() => toggleSubtarea(hito.id, sub.id, !sub.completada)} /> : <CancelIcon color="error" sx={{ fontSize: 18, mr: 1, cursor: 'pointer' }} onClick={() => toggleSubtarea(hito.id, sub.id, !sub.completada)} />}
                      <TextField fullWidth size="small" variant="standard" value={sub.descripcion} onChange={e => setFormControl({...formControl, hitos: formControl.hitos?.map(h => h.id === hito.id ? {...h, subtareas: h.subtareas?.map(s => s.id === sub.id ? {...s, descripcion: e.target.value} : s)} : h)})} InputProps={{ disableUnderline: true, sx: { textDecoration: sub.completada ? 'line-through' : 'none', fontSize: '0.85rem' } }} />
                    </Box>
                  ))}
                  <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
                    <TextField size="small" placeholder="Agregar subtarea..." value={nuevaSubtareaTexto[hito.id] || ''} onChange={e => setNuevaSubtareaTexto({...nuevaSubtareaTexto, [hito.id]: e.target.value})} sx={{ flexGrow: 1, '& .MuiOutlinedInput-root': { borderRadius: 0 } }} />
                    <Button variant="outlined" size="small" onClick={() => agregarSubtareaControl(hito.id)} sx={{ borderRadius: 0 }}>Añadir</Button>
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
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setModalControlAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cancelar</Button>
          <Button onClick={() => preGuardarEntidad('Control')} variant="contained" color="primary" startIcon={<SaveIcon />} sx={{ borderRadius: 0 }}>Guardar Matriz</Button>
        </DialogActions>
      </Dialog>

      {/* MODAL CRUD: AUTOEVALUACIONES */}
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
                {hito.completada ? <CheckCircleIcon color="success" sx={{ fontSize: 20, mr: 1, cursor: 'pointer' }} onClick={() => setFormEval({...formEval, hitosComprobables: formEval.hitosComprobables?.map(h => h.id === hito.id ? {...h, completada: !h.completada} : h)})} /> : <CancelIcon color="error" sx={{ fontSize: 20, mr: 1, cursor: 'pointer' }} onClick={() => setFormEval({...formEval, hitosComprobables: formEval.hitosComprobables?.map(h => h.id === hito.id ? {...h, completada: !h.completada} : h)})} />}
                <Typography variant="body2" sx={{ textDecoration: hito.completada ? 'line-through' : 'none' }}>{hito.descripcion}</Typography>
              </Box>
            ))}
            <Box sx={{ display: 'flex', gap: 1, mt: 2 }}>
              <TextField size="small" placeholder="Ej: Verificar documento PDF firmado..." value={nuevoHitoEvalTexto} onChange={e => setNuevoHitoEvalTexto(e.target.value)} sx={{ flexGrow: 1, '& .MuiOutlinedInput-root': { borderRadius: 0 } }} />
              <Button variant="contained" color="info" onClick={agregarHitoEval} sx={{ borderRadius: 0 }}>Añadir Comprobación</Button>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setModalEvalAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cancelar</Button>
          <Button onClick={() => preGuardarEntidad('Evaluacion')} variant="contained" color="primary" startIcon={<SaveIcon />} sx={{ borderRadius: 0 }}>Guardar Evaluación</Button>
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

      {/* MODAL CONTEXTO (LOG DE AUDITORÍA Y ASIGNACIÓN) COMPARTIDO */}
      <Dialog open={modalLogAbierto} onClose={() => setModalLogAbierto(false)} maxWidth="sm" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: 'warning.main', color: 'white', display: 'flex', alignItems: 'center', gap: 1 }}>
          <HistoryIcon /> Añadir Contexto del Cambio
        </DialogTitle>
        <DialogContent sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Alert severity="warning" sx={{ borderRadius: 0 }}>
            Para garantizar la trazabilidad forense, detalla el motivo del cambio y si requieres que otra jefatura revise este avance.
          </Alert>
          <TextField label="Nota de Contexto (Opcional)" fullWidth multiline rows={3} value={notaContexto} onChange={e => setNotaContexto(e.target.value)} placeholder="Ej: Se finalizó la configuración en servidores. Hito verificado por TI." slotProps={{ input: { sx: { borderRadius: 0 } } }} />
          
          <Box sx={{ mt: 2, p: 2, border: '1px solid #e0e0e0', bgcolor: 'rgba(0,0,0,0.02)' }}>
            <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 'bold' }}>Validación y Asignación de Revisión</Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }} onClick={() => setRequiereVerificacionModal(!requiereVerificacionModal)}>
                {requiereVerificacionModal ? <CheckCircleIcon color="primary" sx={{ fontSize: 20, mr: 1 }} /> : <CancelIcon color="action" sx={{ fontSize: 20, mr: 1 }} />}
                <Typography variant="body2">Requiere Verificación</Typography>
              </Box>
              {requiereVerificacionModal && (
                <TextField size="small" placeholder="Asignar revisión a..." value={asignadoAModal} onChange={e => setAsignadoAModal(e.target.value)} sx={{ flexGrow: 1, '& .MuiOutlinedInput-root': { borderRadius: 0 } }} InputProps={{ startAdornment: (<InputAdornment position="start"><AssignmentIndIcon fontSize="small" /></InputAdornment>) }} />
              )}
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setModalLogAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cancelar</Button>
          <Button onClick={confirmarGuardado} variant="contained" color="warning" sx={{ borderRadius: 0 }}>Confirmar y Guardar Registro</Button>
        </DialogActions>
      </Dialog>

      {/* DRAWER COMPARTIDO DE TRAZABILIDAD */}
      <Drawer anchor="right" open={drawerAbierto} onClose={() => setDrawerAbierto(false)} sx={{ '& .MuiDrawer-paper': { width: { xs: '100%', sm: 600 }, maxWidth: '100%' } }}>
        <Box sx={{ width: '100%', p: 4, bgcolor: '#101F33', color: 'white', height: '100%', overflowY: 'auto' }}>
          {historialVisualizando && (
            <>
              <Typography variant="h6" color="primary.light" sx={{ mb: 3 }}><HistoryIcon sx={{ verticalAlign: 'middle', mr: 1 }} /> Log de Auditoría y Trazabilidad</Typography>
              <Typography variant="body2" sx={{ mb: 4, wordBreak: 'break-word' }}><strong>Registro ID:</strong> {historialVisualizando.id}</Typography>
              <Divider sx={{ mb: 3, borderColor: 'rgba(255,255,255,0.2)' }} />
              <List disablePadding>
                {historialVisualizando.logs.map((log, i) => (
                  <ListItem key={i} sx={{ px: 0, borderBottom: '1px solid rgba(255,255,255,0.05)', flexDirection: 'column', alignItems: 'flex-start' }}>
                    <ListItemText 
                      primary={<Typography variant="body2" sx={{ fontWeight: 'bold', color: 'white', wordBreak: 'break-word' }}>{log.accion}</Typography>}
                      secondary={<Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', display: 'block', mt: 0.5 }}>{log.fecha} — Por: {log.usuario}</Typography>}
                    />
                    {log.notaContexto && (
                      <Box sx={{ mt: 1, p: 1.5, bgcolor: 'rgba(255,255,255,0.05)', borderLeft: '3px solid #ff9800', width: '100%' }}>
                        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.8)', display: 'block', fontStyle: 'italic' }}>" {log.notaContexto} "</Typography>
                      </Box>
                    )}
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