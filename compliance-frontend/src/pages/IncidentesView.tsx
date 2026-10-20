import { useState } from 'react';
import { 
  Box, Paper, Typography, Table, TableBody, TableCell, TableContainer, 
  TableHead, TableRow, Chip, IconButton, Tooltip, TextField, Alert,
  InputAdornment, Button, Dialog, DialogTitle, DialogContent, 
  DialogActions, MenuItem, Divider, Drawer, List, ListItem, ListItemText, Tabs, Tab
} from '@mui/material';
import BugReportIcon from '@mui/icons-material/BugReport';
import SearchIcon from '@mui/icons-material/Search';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import SendTimeExtensionIcon from '@mui/icons-material/SendTimeExtension';
import LockPersonIcon from '@mui/icons-material/LockPerson';
import FilterListIcon from '@mui/icons-material/FilterList';
import HistoryIcon from '@mui/icons-material/History';
import PlaylistAddCheckIcon from '@mui/icons-material/PlaylistAddCheck';
import AddIcon from '@mui/icons-material/Add';
import SaveIcon from '@mui/icons-material/Save';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import AssignmentIndIcon from '@mui/icons-material/AssignmentInd';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import SendIcon from '@mui/icons-material/Send';

const obtenerFechaFormateada = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

interface LogItem { fecha: string; usuario: string; accion: string; notaContexto?: string; }
interface PasoMitigacion { id: string; descripcion: string; completada: boolean; }

// Modelo de Reporte ANCI para lista
interface ReporteANCI {
  id: string; version: number; fechaGeneracion: string; estado: 'Borrador' | 'Enviado' | 'Anulado'; archivo: string;
}

interface Incidente {
  id: string; tipo: string; descripcion: string; nivel: 'Crítico' | 'Alto' | 'Medio' | 'Bajo';
  estado: 'Registrado' | 'En Mitigación' | 'Reportado ANCI' | 'Cerrado';
  fechaDeteccion: string; 
  estadoReporteANCI: 'No Generado' | 'Borrador Generado' | 'Enviado' | 'Anulado';
  reportesGenerados: ReporteANCI[]; 
  pasosMitigacion: PasoMitigacion[]; 
  logs: LogItem[]; activa: boolean;
}

const MOCK_INCIDENTES: Incidente[] = [
  {
    id: 'INC-2026-001', tipo: 'Intento de Intrusión', descripcion: 'Intentos de acceso fallidos.',
    nivel: 'Alto', estado: 'En Mitigación', fechaDeteccion: '2026-10-01 14:30', estadoReporteANCI: 'No Generado', reportesGenerados: [],
    pasosMitigacion: [{ id: 'P1', descripcion: 'Bloquear IP en Firewall', completada: true }],
    logs: [{ fecha: '2026-10-01 14:30', usuario: 'SIEM', accion: "Detección automática." }], activa: true
  },
  {
    id: 'INC-2026-002', tipo: 'Phishing', descripcion: 'Campaña suplantando gerencia.',
    nivel: 'Medio', estado: 'Reportado ANCI', fechaDeteccion: '2026-09-28 09:15', estadoReporteANCI: 'Enviado',
    reportesGenerados: [
      { id: 'REP-001', version: 1, fechaGeneracion: '2026-09-28 10:00', estado: 'Enviado', archivo: 'Reporte_ANCI_INC-2026-002_v1.pdf' }
    ],
    pasosMitigacion: [{ id: 'P3', descripcion: 'Eliminar correos maliciosos', completada: true }],
    logs: [{ fecha: '2026-09-28 09:15', usuario: 'Usuario_Reporta', accion: 'Incidente declarado.' }], activa: true
  }
];

export default function IncidentesView() {
  const [incidentes, setIncidentes] = useState<Incidente[]>(MOCK_INCIDENTES);
  const [searchTerm, setSearchTerm] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('Todos');
  
  // ESTADOS MODAL CRUD Y CHECKLIST
  const [modalIncidenteAbierto, setModalIncidenteAbierto] = useState(false);
  const [modoIncidente, setModoIncidente] = useState<'Crear' | 'Editar'>('Crear');
  const [formIncidente, setFormIncidente] = useState<Partial<Incidente>>({});
  const [nuevoPasoTexto, setNuevoPasoTexto] = useState('');

  const [modalLogAbierto, setModalLogAbierto] = useState(false);
  const [notaContexto, setNotaContexto] = useState('');
  const [requiereVerificacionModal, setRequiereVerificacionModal] = useState(false);
  const [asignadoAModal, setAsignadoAModal] = useState('');
  const [accionPendienteLog, setAccionPendienteLog] = useState<'GuardarIncidente' | 'AnularReporte' | 'GuardarBorradorANCI' | 'EnviarOficialmenteANCI'>('GuardarIncidente');

  const [drawerAbierto, setDrawerAbierto] = useState(false);
  const [incidenteSel, setIncidenteSel] = useState<Incidente | null>(null);

  // MODAL ANCI MEJORADO
  const [modalANCIAbierto, setModalANCIAbierto] = useState(false);
  const [tabANCI, setTabANCI] = useState(0);
  const [incidenteANCI, setIncidenteANCI] = useState<Incidente | null>(null);
  const [formANCI, setFormANCI] = useState({ responsable: '', ioc: '', vulnerabilidad: '', impacto: '', medidas: '' });

  const abrirCreacionIncidente = () => {
    setModoIncidente('Crear');
    const nuevo = { id: `INC-${new Date().getFullYear()}-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`, tipo: '', descripcion: '', nivel: 'Medio', estado: 'Registrado', fechaDeteccion: obtenerFechaFormateada(), estadoReporteANCI: 'No Generado', reportesGenerados: [], pasosMitigacion: [], logs: [], activa: true } as Incidente;
    setFormIncidente(nuevo); setNuevoPasoTexto(''); setModalIncidenteAbierto(true);
  };

  const abrirEdicionIncidente = (inc: Incidente) => {
    setModoIncidente('Editar'); setFormIncidente(JSON.parse(JSON.stringify(inc))); setNuevoPasoTexto(''); setModalIncidenteAbierto(true);
  };

  const agregarPasoMitigacion = () => {
    if (!nuevoPasoTexto.trim()) return;
    const nuevoPaso: PasoMitigacion = { id: `P-${Math.floor(Math.random() * 1000)}`, descripcion: nuevoPasoTexto, completada: false };
    calcularAutoEstado([...(formIncidente.pasosMitigacion || []), nuevoPaso]); setNuevoPasoTexto('');
  };

  const calcularAutoEstado = (pasos: PasoMitigacion[]) => {
    const total = pasos.length;
    const comp = pasos.filter(p => p.completada).length;
    let nuevoEstado = formIncidente.estado;
    if (formIncidente.estado !== 'Reportado ANCI') {
      if (total > 0 && comp === total) nuevoEstado = 'Cerrado';
      else if (comp > 0) nuevoEstado = 'En Mitigación';
      else nuevoEstado = 'Registrado';
    }
    setFormIncidente({ ...formIncidente, pasosMitigacion: pasos, estado: nuevoEstado as any });
  };

  const togglePasoCompletado = (id: string, checked: boolean) => {
    const pasosModificados = formIncidente.pasosMitigacion?.map(p => p.id === id ? { ...p, completada: checked } : p) || [];
    calcularAutoEstado(pasosModificados);
  };

  const preGuardarIncidente = () => { setAccionPendienteLog('GuardarIncidente'); setNotaContexto(''); setRequiereVerificacionModal(false); setAsignadoAModal(''); setModalLogAbierto(true); };

  // --- LÓGICA DE REPORTES ANCI (HISTORIAL) ---
  const abrirGestorANCI = (inc: Incidente) => {
    setIncidenteANCI(inc); setTabANCI(inc.reportesGenerados.length > 0 ? 1 : 0);
    setFormANCI({ responsable: 'Admin_Sistema', ioc: '', vulnerabilidad: '', impacto: '', medidas: '' });
    setModalANCIAbierto(true);
  };

  const preGuardarBorradorANCI = () => {
    if (!formANCI.ioc.trim() || !formANCI.vulnerabilidad.trim()) { alert("Los indicadores de compromiso y vector de ataque son obligatorios."); return; }
    setAccionPendienteLog('GuardarBorradorANCI'); setNotaContexto(''); setRequiereVerificacionModal(false); setAsignadoAModal(''); setModalLogAbierto(true);
  };

  const preEnviarOficialmenteANCI = (inc: Incidente) => {
    if(confirm(`ATENCIÓN LEGAL: ¿Confirma el envío del reporte oficial a la ANCI para el incidente ${inc.id}?`)) {
      setIncidenteANCI(inc); setAccionPendienteLog('EnviarOficialmenteANCI'); setNotaContexto(''); setRequiereVerificacionModal(false); setAsignadoAModal(''); setModalLogAbierto(true);
    }
  };

  const preAnularReporte = (inc: Incidente) => {
    setIncidenteANCI(inc); setAccionPendienteLog('AnularReporte'); setNotaContexto(''); setRequiereVerificacionModal(false); setAsignadoAModal(''); setModalLogAbierto(true);
  };

  const confirmarGuardadoLog = () => {
    const fechaAct = obtenerFechaFormateada();

    if (accionPendienteLog === 'GuardarIncidente') {
      let accionDetallada = modoIncidente === 'Crear' ? `Creación de incidente '${formIncidente.id}'.` : `Edición general del incidente '${formIncidente.id}'.`;
      if (requiereVerificacionModal) accionDetallada += ` Asignada revisión a '${asignadoAModal}'.`;
      const logCompleto: LogItem = { fecha: fechaAct, usuario: 'Admin_Sistema', accion: accionDetallada, notaContexto: notaContexto || 'Sin nota' };
      if (modoIncidente === 'Crear') setIncidentes([{ ...formIncidente, logs: [logCompleto] } as Incidente, ...incidentes]);
      else setIncidentes(prev => prev.map(i => i.id === formIncidente.id ? { ...formIncidente, logs: [logCompleto, ...i.logs] } as Incidente : i));
      setModalIncidenteAbierto(false);

    } else if (accionPendienteLog === 'GuardarBorradorANCI' && incidenteANCI) {
      const v = incidenteANCI.reportesGenerados.length + 1;
      const nuevoRep: ReporteANCI = { id: `REP-${Math.floor(Math.random()*1000)}`, version: v, fechaGeneracion: fechaAct, estado: 'Borrador', archivo: `Reporte_ANCI_${incidenteANCI.id}_v${v}.pdf` };
      
      const logCompleto: LogItem = { fecha: fechaAct, usuario: 'Oficial_Ciberseguridad', accion: `Se generó Borrador v${v} del reporte legal PDF.`, notaContexto: notaContexto };
      setIncidentes(prev => prev.map(i => i.id === incidenteANCI.id ? { ...i, estadoReporteANCI: 'Borrador Generado', reportesGenerados: [nuevoRep, ...i.reportesGenerados], logs: [logCompleto, ...i.logs] } : i));
      setModalANCIAbierto(false); alert("Borrador guardado. Puede visualizarlo en el Historial de Reportes.");

    } else if (accionPendienteLog === 'EnviarOficialmenteANCI' && incidenteANCI) {
      const reportesMod = [...incidenteANCI.reportesGenerados];
      if (reportesMod.length > 0) reportesMod[0].estado = 'Enviado';

      const logCompleto: LogItem = { fecha: fechaAct, usuario: 'Oficial_Ciberseguridad', accion: `Envío oficial de reporte completado. Estado de incidente: 'Reportado ANCI'.`, notaContexto: notaContexto };
      setIncidentes(prev => prev.map(i => i.id === incidenteANCI.id ? { ...i, estado: 'Reportado ANCI', estadoReporteANCI: 'Enviado', reportesGenerados: reportesMod, logs: [logCompleto, ...i.logs] } : i));

    } else if (accionPendienteLog === 'AnularReporte' && incidenteANCI) {
      if (!notaContexto.trim()) { alert("La nota de contexto es obligatoria para anular un reporte oficial."); return; }
      
      const reportesMod = [...incidenteANCI.reportesGenerados];
      if (reportesMod.length > 0) reportesMod[0].estado = 'Anulado';

      const logCompleto: LogItem = { fecha: fechaAct, usuario: 'Oficial_Ciberseguridad', accion: `Anulación de reporte oficial enviado a la ANCI.`, notaContexto: notaContexto };
      setIncidentes(prev => prev.map(i => i.id === incidenteANCI.id ? { ...i, estadoReporteANCI: 'Anulado', estado: 'En Mitigación', reportesGenerados: reportesMod, logs: [logCompleto, ...i.logs] } : i));
    }
    setModalLogAbierto(false);
  };

  const eliminarIncidente = (id: string) => {
    if(confirm('¿Eliminar incidente? (Soft-delete)')) setIncidentes(prev => prev.map(i => i.id === id ? { ...i, activa: false, logs: [{ fecha: obtenerFechaFormateada(), usuario: 'Admin_Sistema', accion: 'Borrado lógico del incidente.' }, ...i.logs] } : i));
  };

  const getNivelColor = (nivel: string) => { switch (nivel) { case 'Crítico': return 'error'; case 'Alto': return 'warning'; case 'Medio': return 'info'; case 'Bajo': return 'success'; default: return 'default'; } };
  const incidentesFiltrados = incidentes.filter(inc => inc.activa && (filtroEstado === 'Todos' || inc.estado === filtroEstado) && (inc.id.toLowerCase().includes(searchTerm.toLowerCase()) || inc.tipo.toLowerCase().includes(searchTerm.toLowerCase())));

  return (
    <Box sx={{ width: '100%', height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Paper elevation={0} sx={{ flexGrow: 1, borderRadius: 0, display: 'flex', flexDirection: 'column' }}>
        <Box sx={{ p: 3, borderBottom: '1px solid #e0e0e0', bgcolor: 'background.paper' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
            <Box>
              <Typography variant="h5" color="primary" sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 'bold' }}>
                <BugReportIcon sx={{ borderRadius: 0 }} /> Gestión de Incidentes y Reportes ANCI
              </Typography>
            </Box>
            <Button variant="contained" color="primary" startIcon={<AddIcon />} onClick={abrirCreacionIncidente} sx={{ borderRadius: 0 }}>
              Declarar Nuevo Incidente
            </Button>
          </Box>
        </Box>

        <Box sx={{ p: 3, flexGrow: 1, bgcolor: '#fbfbfb' }}>
          <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
            <TextField size="small" placeholder="Buscar por ID o tipo..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} sx={{ flexGrow: 1, maxWidth: 500, '& .MuiOutlinedInput-root': { borderRadius: 0 } }} slotProps={{ input: { startAdornment: (<InputAdornment position="start"><SearchIcon color="action" /></InputAdornment>) } }} />
            <TextField select size="small" value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)} sx={{ width: 250, '& .MuiOutlinedInput-root': { borderRadius: 0 } }} slotProps={{ input: { startAdornment: (<FilterListIcon sx={{ mr: 1, color: 'action.active' }} />) } }}>
              {['Todos', 'Registrado', 'En Mitigación', 'Reportado ANCI', 'Cerrado'].map(est => <MenuItem key={est} value={est}>{est}</MenuItem>)}
            </TextField>
          </Box>

          <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid rgba(0,0,0,0.1)', borderRadius: 0 }}>
            <Table size="small">
              <TableHead sx={{ bgcolor: '#f5f5f5' }}>
                <TableRow>
                  <TableCell width="12%"><strong>ID / Fecha</strong></TableCell>
                  <TableCell width="35%"><strong>Tipo, Descripción y Checklist</strong></TableCell>
                  <TableCell width="10%"><strong>Nivel</strong></TableCell>
                  <TableCell width="15%"><strong>Estado Interno</strong></TableCell>
                  <TableCell width="28%" align="center"><strong>Gestión ANCI y Acciones</strong></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {incidentesFiltrados.map((inc) => {
                  const pasosCompletados = inc.pasosMitigacion.filter(p => p.completada).length;
                  const totalPasos = inc.pasosMitigacion.length;
                  return (
                    <TableRow key={inc.id} hover>
                      <TableCell><Typography variant="body2" sx={{ fontWeight: 'bold' }}>{inc.id}</Typography><Typography variant="caption" color="text.secondary">{inc.fechaDeteccion}</Typography></TableCell>
                      <TableCell>
                        <Typography variant="body2" sx={{ fontWeight: 'bold' }}>{inc.tipo}</Typography>
                        <Typography variant="caption" sx={{ display: 'block', maxWidth: 350, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', mb: 0.5 }}>{inc.descripcion}</Typography>
                        {totalPasos > 0 && <Chip icon={<PlaylistAddCheckIcon />} label={`Mitigación: ${pasosCompletados}/${totalPasos} completados`} size="small" color={pasosCompletados === totalPasos ? 'success' : 'info'} variant="outlined" sx={{ borderRadius: 0, height: 20, fontSize: '0.65rem' }} />}
                      </TableCell>
                      <TableCell><Chip label={inc.nivel} color={getNivelColor(inc.nivel) as any} size="small" sx={{ borderRadius: 0 }} /></TableCell>
                      <TableCell><Chip label={inc.estado} variant={inc.estado === 'Cerrado' ? 'outlined' : 'filled'} color={inc.estado === 'Cerrado' ? 'default' : 'warning'} size="small" sx={{ borderRadius: 0 }} /></TableCell>
                      <TableCell align="center">
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5 }}>
                          <Tooltip title="Editar Mitigación"><IconButton color="secondary" size="small" onClick={() => abrirEdicionIncidente(inc)} sx={{ borderRadius: 0 }}><EditIcon fontSize="small" /></IconButton></Tooltip>
                          <Tooltip title="Eliminar"><IconButton color="error" size="small" onClick={() => eliminarIncidente(inc.id)} sx={{ borderRadius: 0, mr: 1, borderRight: '1px solid #ccc' }}><DeleteIcon fontSize="small" /></IconButton></Tooltip>

                          {/* CICLO DE VIDA DEL REPORTE ANCI */}
                          {inc.estadoReporteANCI === 'No Generado' && <Tooltip title="Gestor de Reportes ANCI"><IconButton color="error" size="small" onClick={() => abrirGestorANCI(inc)} sx={{ borderRadius: 0, mr: 1 }}><PictureAsPdfIcon fontSize="small" /></IconButton></Tooltip>}
                          {inc.estadoReporteANCI === 'Borrador Generado' && (
                            <><Tooltip title="Visualizar Borradores"><IconButton color="info" size="small" onClick={() => abrirGestorANCI(inc)} sx={{ borderRadius: 0 }}><PictureAsPdfIcon fontSize="small" /></IconButton></Tooltip><Tooltip title="Enviar Oficialmente"><IconButton color="success" size="small" onClick={() => preEnviarOficialmenteANCI(inc)} sx={{ borderRadius: 0, mr: 1 }}><SendIcon fontSize="small" /></IconButton></Tooltip></>
                          )}
                          {inc.estadoReporteANCI === 'Enviado' && (
                            <><Tooltip title="Ver Historial de Enviados"><Chip icon={<LockPersonIcon />} label="Enviado" color="success" size="small" onClick={() => abrirGestorANCI(inc)} sx={{ borderRadius: 0, mr: 1, height: 24, cursor: 'pointer' }} /></Tooltip><Tooltip title="Anular Reporte"><IconButton color="error" size="small" onClick={() => preAnularReporte(inc)} sx={{ borderRadius: 0 }}><CancelIcon fontSize="small" /></IconButton></Tooltip></>
                          )}
                          {inc.estadoReporteANCI === 'Anulado' && (
                            <><Tooltip title="Ver Anulados"><Chip label="Anulado" color="error" variant="outlined" size="small" onClick={() => abrirGestorANCI(inc)} sx={{ borderRadius: 0, mr: 1, height: 24, cursor: 'pointer' }} /></Tooltip><Tooltip title="Generar Nuevo"><IconButton color="error" size="small" onClick={() => abrirGestorANCI(inc)} sx={{ borderRadius: 0 }}><SendTimeExtensionIcon fontSize="small" /></IconButton></Tooltip></>
                          )}

                          <Tooltip title="Ver Trazabilidad"><IconButton color="primary" size="small" onClick={() => { setIncidenteSel(inc); setDrawerAbierto(true); }} sx={{ borderRadius: 0, ml: 1, borderLeft: '1px solid #ccc' }}><HistoryIcon fontSize="small" /></IconButton></Tooltip>
                        </Box>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      </Paper>

      {/* MODAL CRUD Y CHECKLIST INCIDENTES */}
      <Dialog open={modalIncidenteAbierto} onClose={() => setModalIncidenteAbierto(false)} maxWidth="md" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: '#101F33', color: 'white' }}>{modoIncidente === 'Crear' ? 'Declarar Nuevo Incidente' : `Gestión de Incidente: ${formIncidente.id}`}</DialogTitle>
        <DialogContent sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 3 }}>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <TextField label="Tipo de Incidente" fullWidth value={formIncidente.tipo || ''} onChange={e => setFormIncidente({...formIncidente, tipo: e.target.value})} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
            <TextField select label="Nivel de Severidad" fullWidth value={formIncidente.nivel || 'Medio'} onChange={(e) => setFormIncidente({ ...formIncidente, nivel: e.target.value as any })} slotProps={{ input: { sx: { borderRadius: 0 } } }}>
              {['Bajo', 'Medio', 'Alto', 'Crítico'].map(lvl => <MenuItem key={lvl} value={lvl}>{lvl}</MenuItem>)}
            </TextField>
          </Box>
          <TextField label="Descripción y Contexto" fullWidth multiline rows={3} value={formIncidente.descripcion || ''} onChange={e => setFormIncidente({...formIncidente, descripcion: e.target.value})} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
          <Box sx={{ display: 'flex', gap: 2 }}>
            <TextField select label="Estado Interno (Autocalculado)" fullWidth value={formIncidente.estado || 'Registrado'} onChange={(e) => setFormIncidente({ ...formIncidente, estado: e.target.value as any })} slotProps={{ input: { sx: { borderRadius: 0 } } }}>
              {['Registrado', 'En Mitigación', 'Reportado ANCI', 'Cerrado'].map(est => <MenuItem key={est} value={est}>{est}</MenuItem>)}
            </TextField>
            <TextField label="Fecha de Detección" fullWidth value={formIncidente.fechaDeteccion || ''} disabled slotProps={{ input: { sx: { borderRadius: 0 } } }} />
          </Box>

          <Divider />
          <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: 'primary.main' }}>Checklist de Mitigación / Playbook</Typography>

          <Box sx={{ bgcolor: 'rgba(0,0,0,0.02)', p: 2, border: '1px solid #e0e0e0' }}>
            {formIncidente.pasosMitigacion?.map(paso => (
              <Box key={paso.id} sx={{ display: 'flex', alignItems: 'center', mb: 1, p: 1, bgcolor: '#fff', border: '1px solid #ddd' }}>
                {paso.completada ? <CheckCircleIcon color="success" sx={{ fontSize: 20, mr: 1, cursor: 'pointer' }} onClick={() => togglePasoCompletado(paso.id, !paso.completada)} /> : <CancelIcon color="error" sx={{ fontSize: 20, mr: 1, cursor: 'pointer' }} onClick={() => togglePasoCompletado(paso.id, !paso.completada)} />}
                <TextField fullWidth size="small" variant="standard" value={paso.descripcion} onChange={e => setFormIncidente({...formIncidente, pasosMitigacion: formIncidente.pasosMitigacion?.map(p => p.id === paso.id ? {...p, descripcion: e.target.value} : p)})} slotProps={{ input: { disableUnderline: true, sx: { textDecoration: paso.completada ? 'line-through' : 'none', fontWeight: 'bold' } } }} />
              </Box>
            ))}
            <Box sx={{ display: 'flex', gap: 1, mt: 2 }}>
              <TextField size="small" placeholder="Agregar nueva acción correctiva..." value={nuevoPasoTexto} onChange={e => setNuevoPasoTexto(e.target.value)} sx={{ flexGrow: 1, '& .MuiOutlinedInput-root': { borderRadius: 0 } }} />
              <Button variant="contained" color="primary" onClick={agregarPasoMitigacion} sx={{ borderRadius: 0 }}>Agregar Paso</Button>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3, bgcolor: '#f9f9f9' }}>
          <Button onClick={() => setModalIncidenteAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cancelar</Button>
          <Button onClick={preGuardarIncidente} variant="contained" color="primary" startIcon={<SaveIcon />} sx={{ borderRadius: 0 }}>Guardar Modificaciones</Button>
        </DialogActions>
      </Dialog>

      {/* MODAL: GESTOR DE REPORTES ANCI */}
      <Dialog open={modalANCIAbierto} onClose={() => setModalANCIAbierto(false)} maxWidth="md" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0, minHeight: 400 } }}>
        <DialogTitle sx={{ bgcolor: 'info.main', color: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}><PictureAsPdfIcon /> Gestor de Reportes ANCI</Box>
          <Typography variant="body2">ID: {incidenteANCI?.id}</Typography>
        </DialogTitle>
        <Box sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: '#f9f9f9' }}>
          <Tabs value={tabANCI} onChange={(_e, v) => setTabANCI(v)} textColor="primary">
            <Tab label="Generar Nuevo Reporte" sx={{ textTransform: 'none', fontWeight: 'bold' }} />
            <Tab label={`Historial de Reportes Generados (${incidenteANCI?.reportesGenerados.length})`} sx={{ textTransform: 'none', fontWeight: 'bold' }} />
          </Tabs>
        </Box>
        <DialogContent sx={{ mt: 1, display: 'flex', flexDirection: 'column', gap: 3 }}>
          {tabANCI === 0 && (
            <>
              <Alert severity="info" sx={{ borderRadius: 0 }}>Llene el formulario legal para generar un borrador (Draft). El reporte NO será enviado a la autoridad hasta que usted lo apruebe.</Alert>
              <TextField label="Indicadores de Compromiso (IOCs)" fullWidth multiline rows={2} required value={formANCI.ioc} onChange={e => setFormANCI({...formANCI, ioc: e.target.value})} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
              <TextField label="Vulnerabilidad Explotada / Vector de Ataque" fullWidth required value={formANCI.vulnerabilidad} onChange={e => setFormANCI({...formANCI, vulnerabilidad: e.target.value})} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
              <Button onClick={preGuardarBorradorANCI} variant="contained" color="info" startIcon={<PictureAsPdfIcon />} sx={{ borderRadius: 0, mt: 2, alignSelf: 'flex-end' }}>Generar Nuevo Borrador y PDF</Button>
            </>
          )}
          {tabANCI === 1 && (
            <List disablePadding>
              {incidenteANCI?.reportesGenerados.length === 0 ? <Typography variant="body2" sx={{ textAlign: 'center', mt: 4 }}>No se han generado reportes para este incidente.</Typography> : 
                incidenteANCI?.reportesGenerados.map(rep => (
                  <ListItem key={rep.id} sx={{ border: '1px solid #e0e0e0', mb: 1, p: 2, display: 'flex', justifyContent: 'space-between', bgcolor: rep.estado === 'Anulado' ? 'rgba(211,47,47,0.05)' : '#fff' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                      <PictureAsPdfIcon color={rep.estado === 'Anulado' ? 'disabled' : 'error'} />
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 'bold', textDecoration: rep.estado === 'Anulado' ? 'line-through' : 'none' }}>{rep.archivo}</Typography>
                        <Typography variant="caption" color="text.secondary">Versión: {rep.version} | Creado: {rep.fechaGeneracion}</Typography>
                      </Box>
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                      <Chip label={rep.estado} color={rep.estado === 'Enviado' ? 'success' : rep.estado === 'Borrador' ? 'info' : 'error'} size="small" variant="outlined" sx={{ borderRadius: 0 }} />
                      <Button size="small" variant="outlined" sx={{ borderRadius: 0 }}>Ver PDF</Button>
                    </Box>
                  </ListItem>
                ))
              }
            </List>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2, bgcolor: '#f9f9f9' }}>
          <Button onClick={() => setModalANCIAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cerrar Gestor</Button>
        </DialogActions>
      </Dialog>

      {/* MODAL CONTEXTO (LOG DE AUDITORÍA Y ASIGNACIÓN) COMPARTIDO */}
      <Dialog open={modalLogAbierto} onClose={() => setModalLogAbierto(false)} maxWidth="sm" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: 'warning.main', color: 'white', display: 'flex', alignItems: 'center', gap: 1 }}>
          <HistoryIcon /> Añadir Contexto del Cambio
        </DialogTitle>
        <DialogContent sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Alert severity="warning" sx={{ borderRadius: 0 }}>
            {accionPendienteLog === 'AnularReporte' ? 'ESTRICTAMENTE OBLIGATORIO: Justifique técnica o legalmente la anulación del reporte.' : 'Para garantizar la trazabilidad forense, detalla el motivo del cambio.'}
          </Alert>
          <TextField 
            label={accionPendienteLog === 'AnularReporte' ? "Razón de Anulación" : "Nota de Contexto (Opcional)"} 
            fullWidth multiline rows={3} value={notaContexto} onChange={e => setNotaContexto(e.target.value)} 
            slotProps={{ input: { sx: { borderRadius: 0 } } }} 
          />
          {accionPendienteLog !== 'AnularReporte' && (
            <Box sx={{ mt: 2, p: 2, border: '1px solid #e0e0e0', bgcolor: 'rgba(0,0,0,0.02)' }}>
              <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 'bold' }}>Validación y Asignación de Revisión</Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }} onClick={() => setRequiereVerificacionModal(!requiereVerificacionModal)}>
                  {requiereVerificacionModal ? <CheckCircleIcon color="primary" sx={{ fontSize: 20, mr: 1 }} /> : <CancelIcon color="action" sx={{ fontSize: 20, mr: 1 }} />}
                  <Typography variant="body2">Requiere Verificación</Typography>
                </Box>
                {requiereVerificacionModal && <TextField size="small" placeholder="Asignar revisión a..." value={asignadoAModal} onChange={e => setAsignadoAModal(e.target.value)} sx={{ flexGrow: 1, '& .MuiOutlinedInput-root': { borderRadius: 0 } }} slotProps={{ input: { startAdornment: (<InputAdornment position="start"><AssignmentIndIcon fontSize="small" /></InputAdornment>) } }} />}
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setModalLogAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cancelar</Button>
          <Button onClick={confirmarGuardadoLog} variant="contained" color="warning" sx={{ borderRadius: 0 }}>Sellar Registro</Button>
        </DialogActions>
      </Dialog>

      {/* DRAWER: TRAZABILIDAD DEL INCIDENTE */}
      <Drawer anchor="right" open={drawerAbierto} onClose={() => setDrawerAbierto(false)} sx={{ '& .MuiDrawer-paper': { width: { xs: '100%', sm: 600 }, maxWidth: '100%' } }}>
        <Box sx={{ width: '100%', p: 4, bgcolor: '#101F33', color: 'white', height: '100%', overflowY: 'auto' }}>
          {incidenteSel && (
            <>
              <Typography variant="h6" color="primary.light" sx={{ mb: 3 }}><HistoryIcon sx={{ verticalAlign: 'middle', mr: 1 }} /> Trazabilidad del Incidente</Typography>
              <Typography variant="body2" sx={{ mb: 4, wordBreak: 'break-word' }}><strong>Registro ID:</strong> {incidenteSel.id}</Typography>
              <Divider sx={{ mb: 3, borderColor: 'rgba(255,255,255,0.2)' }} />
              <List disablePadding>
                {incidenteSel.logs.map((log, i) => (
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