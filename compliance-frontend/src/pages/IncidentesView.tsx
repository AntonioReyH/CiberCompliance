import { useState } from 'react';
import { 
  Box, Paper, Typography, Table, TableBody, TableCell, TableContainer, 
  TableHead, TableRow, Chip, IconButton, Tooltip, TextField, Alert,
  InputAdornment, Button, Dialog, DialogTitle, DialogContent, 
  DialogActions, MenuItem, Divider, Drawer, List, ListItem, ListItemText
} from '@mui/material';
import BugReportIcon from '@mui/icons-material/BugReport';
import SearchIcon from '@mui/icons-material/Search';
import EditIcon from '@mui/icons-material/Edit';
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

interface Incidente {
  id: string; tipo: string; descripcion: string;
  nivel: 'Crítico' | 'Alto' | 'Medio' | 'Bajo';
  estado: 'Registrado' | 'En Mitigación' | 'Reportado ANCI' | 'Cerrado';
  fechaDeteccion: string; 
  estadoReporteANCI: 'No Generado' | 'Borrador Generado' | 'Enviado' | 'Anulado';
  pasosMitigacion: PasoMitigacion[]; 
  logs: LogItem[];
}

const MOCK_INCIDENTES: Incidente[] = [
  {
    id: 'INC-2026-001', tipo: 'Intento de Intrusión', descripcion: 'Múltiples intentos de acceso fallidos mediante fuerza bruta.',
    nivel: 'Alto', estado: 'En Mitigación', fechaDeteccion: '2026-10-01 14:30', 
    estadoReporteANCI: 'No Generado',
    pasosMitigacion: [
      { id: 'P1', descripcion: 'Bloquear IP atacante en el Firewall', completada: true },
      { id: 'P2', descripcion: 'Forzar rotación de contraseñas de cuentas afectadas', completada: false }
    ],
    logs: [{ fecha: '2026-10-01 14:30', usuario: 'SIEM_Automatizado', accion: "Detección automática de anomalía en 'INC-2026-001'.", notaContexto: 'Alerta disparada por múltiples fallos de login en 5 minutos.' }]
  },
  {
    id: 'INC-2026-002', tipo: 'Phishing', descripcion: 'Campaña suplantando a la gerencia enviada al departamento de finanzas.',
    nivel: 'Medio', estado: 'Reportado ANCI', fechaDeteccion: '2026-09-28 09:15', 
    estadoReporteANCI: 'Enviado',
    pasosMitigacion: [
      { id: 'P3', descripcion: 'Eliminar correos maliciosos de los buzones', completada: true }
    ],
    logs: [{ fecha: '2026-09-28 09:15', usuario: 'Usuario_Reporta', accion: 'Incidente declarado manualmente.', notaContexto: 'Reporte de empleado por correo sospechoso.' }]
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
  const [incidenteOriginal, setIncidenteOriginal] = useState<Partial<Incidente>>({});
  const [nuevoPasoTexto, setNuevoPasoTexto] = useState('');

  // ESTADOS MODAL LOG (CONTEXTO Y VERIFICACIÓN)
  const [modalLogAbierto, setModalLogAbierto] = useState(false);
  const [notaContexto, setNotaContexto] = useState('');
  const [requiereVerificacionModal, setRequiereVerificacionModal] = useState(false);
  const [asignadoAModal, setAsignadoAModal] = useState('');
  const [accionPendienteLog, setAccionPendienteLog] = useState<'GuardarIncidente' | 'AnularReporte' | 'GuardarBorradorANCI' | 'EnviarOficialmenteANCI'>('GuardarIncidente');

  // ESTADOS DRAWER TRAZABILIDAD
  const [drawerAbierto, setDrawerAbierto] = useState(false);
  const [incidenteSel, setIncidenteSel] = useState<Incidente | null>(null);

  // MODAL ANCI
  const [modalANCIAbierto, setModalANCIAbierto] = useState(false);
  const [incidenteANCI, setIncidenteANCI] = useState<Incidente | null>(null);
  const [formANCI, setFormANCI] = useState({ responsable: '', ioc: '', vulnerabilidad: '', impacto: '', medidas: '' });

  const abrirCreacionIncidente = () => {
    setModoIncidente('Crear');
    const nuevo = {
      id: `INC-${new Date().getFullYear()}-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`,
      tipo: '', descripcion: '', nivel: 'Medio', estado: 'Registrado',
      fechaDeteccion: obtenerFechaFormateada(), estadoReporteANCI: 'No Generado', pasosMitigacion: [], logs: []
    } as Incidente;
    setFormIncidente(nuevo); setIncidenteOriginal(nuevo); setNuevoPasoTexto(''); setModalIncidenteAbierto(true);
  };

  const abrirEdicionIncidente = (inc: Incidente) => {
    setModoIncidente('Editar'); setFormIncidente(JSON.parse(JSON.stringify(inc))); setIncidenteOriginal(JSON.parse(JSON.stringify(inc))); setNuevoPasoTexto(''); setModalIncidenteAbierto(true);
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

  const preGuardarIncidente = () => {
    setAccionPendienteLog('GuardarIncidente'); setNotaContexto(''); setRequiereVerificacionModal(false); setAsignadoAModal(''); setModalLogAbierto(true);
  };

  // --- LÓGICA DE REPORTES ANCI (PRE-GUARDADO CON LOG) ---
  const abrirAsistenteANCI = (inc: Incidente) => {
    setIncidenteANCI(inc);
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

  // --- LÓGICA DE GUARDADO FINAL DEL LOG ---
  const confirmarGuardadoLog = () => {
    const fechaAct = obtenerFechaFormateada();

    if (accionPendienteLog === 'GuardarIncidente') {
      let accionDetallada = '';
      if (modoIncidente === 'Crear') {
        const pasosNombres = formIncidente.pasosMitigacion?.map(p => `'${p.descripcion}'`).join(', ');
        accionDetallada = `Creación de incidente '${formIncidente.id}' con pasos: ${pasosNombres || 'Ninguno'}.`;
      } else {
        let cambios = [];
        if (formIncidente.estado !== incidenteOriginal.estado) cambios.push(`Estado cambió a [${formIncidente.estado}]`);
        formIncidente.pasosMitigacion?.forEach(pn => {
          const pAnt = incidenteOriginal.pasosMitigacion?.find(p => p.id === pn.id);
          if (!pAnt) cambios.push(`Se añadió el paso '${pn.descripcion}'`);
          else if (pAnt.completada !== pn.completada) cambios.push(`Se marcó el paso '${pn.descripcion}' como ${pn.completada ? 'completado' : 'pendiente'}`);
        });
        accionDetallada = cambios.length > 0 ? cambios.join('. ') + '.' : `Edición general del incidente '${formIncidente.id}'.`;
      }

      if (requiereVerificacionModal) accionDetallada += ` Se asignó revisión a '${asignadoAModal || 'Indefinido'}'.`;

      const logCompleto: LogItem = { fecha: fechaAct, usuario: 'Admin_Sistema', accion: accionDetallada, notaContexto: notaContexto || 'Sin nota de contexto proporcionada.' };
      if (modoIncidente === 'Crear') setIncidentes([{ ...formIncidente, logs: [logCompleto] } as Incidente, ...incidentes]);
      else setIncidentes(prev => prev.map(i => i.id === formIncidente.id ? { ...formIncidente, logs: [logCompleto, ...i.logs] } as Incidente : i));
      setModalIncidenteAbierto(false);

    } else if (accionPendienteLog === 'GuardarBorradorANCI' && incidenteANCI) {
      const esCorreccion = incidenteANCI.estadoReporteANCI === 'Enviado';
      let accionDetallada = esCorreccion ? `Se editó el reporte de '${incidenteANCI.id}' creando un nuevo borrador de corrección.` : `Se generó el borrador del reporte legal PDF para '${incidenteANCI.id}'.`;
      if (requiereVerificacionModal) accionDetallada += ` Se asignó revisión a '${asignadoAModal || 'Indefinido'}'.`;
      
      const logCompleto: LogItem = { fecha: fechaAct, usuario: 'Oficial_Ciberseguridad', accion: accionDetallada, notaContexto: notaContexto || 'Sin nota de contexto proporcionada.' };
      setIncidentes(prev => prev.map(i => i.id === incidenteANCI.id ? { ...i, estadoReporteANCI: 'Borrador Generado', logs: [logCompleto, ...i.logs] } : i));
      setModalANCIAbierto(false);
      alert("Borrador guardado. Puede visualizar el PDF antes de realizar el envío oficial.");

    } else if (accionPendienteLog === 'EnviarOficialmenteANCI' && incidenteANCI) {
      let accionDetallada = `Envío oficial de reporte ANCI completado. El estado del incidente cambió a 'Reportado ANCI'.`;
      if (requiereVerificacionModal) accionDetallada += ` Se asignó revisión a '${asignadoAModal || 'Indefinido'}'.`;

      const logCompleto: LogItem = { fecha: fechaAct, usuario: 'Oficial_Ciberseguridad', accion: accionDetallada, notaContexto: notaContexto || 'Sin nota de contexto proporcionada.' };
      setIncidentes(prev => prev.map(i => i.id === incidenteANCI.id ? { ...i, estado: 'Reportado ANCI', estadoReporteANCI: 'Enviado', logs: [logCompleto, ...i.logs] } : i));

    } else if (accionPendienteLog === 'AnularReporte' && incidenteANCI) {
      if (!notaContexto.trim()) { alert("La nota de contexto es estrictamente obligatoria para anular un reporte oficial."); return; }
      let accionDetallada = `Anulación de reporte oficial enviado a la ANCI para '${incidenteANCI.id}'.`;
      if (requiereVerificacionModal) accionDetallada += ` Se asignó revisión a '${asignadoAModal || 'Indefinido'}'.`;

      const logCompleto: LogItem = { fecha: fechaAct, usuario: 'Oficial_Ciberseguridad', accion: accionDetallada, notaContexto: notaContexto };
      setIncidentes(prev => prev.map(i => i.id === incidenteANCI.id ? { ...i, estadoReporteANCI: 'Anulado', estado: 'En Mitigación', logs: [logCompleto, ...i.logs] } : i));
    }
    
    setModalLogAbierto(false);
  };

  const getNivelColor = (nivel: string) => {
    switch (nivel) { case 'Crítico': return 'error'; case 'Alto': return 'warning'; case 'Medio': return 'info'; case 'Bajo': return 'success'; default: return 'default'; }
  };

  const incidentesFiltrados = incidentes.filter(inc => (filtroEstado === 'Todos' || inc.estado === filtroEstado) && (inc.id.toLowerCase().includes(searchTerm.toLowerCase()) || inc.tipo.toLowerCase().includes(searchTerm.toLowerCase())));

  return (
    <Box sx={{ width: '100%', height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Paper elevation={0} sx={{ flexGrow: 1, borderRadius: 0, display: 'flex', flexDirection: 'column' }}>
        
        {/* HEADER */}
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

        {/* ÁREA DE TRABAJO */}
        <Box sx={{ p: 3, flexGrow: 1, bgcolor: '#fbfbfb' }}>
          <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
            <TextField size="small" placeholder="Buscar por ID o tipo de incidente..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} sx={{ flexGrow: 1, maxWidth: 500, '& .MuiOutlinedInput-root': { borderRadius: 0 } }} slotProps={{ input: { startAdornment: (<InputAdornment position="start"><SearchIcon color="action" /></InputAdornment>) } }} />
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
                      <TableCell>
                        <Typography variant="body2" sx={{ fontWeight: 'bold' }}>{inc.id}</Typography>
                        <Typography variant="caption" color="text.secondary">{inc.fechaDeteccion}</Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" sx={{ fontWeight: 'bold' }}>{inc.tipo}</Typography>
                        <List disablePadding sx={{ mt: 1 }}>
                          {inc.pasosMitigacion.map(p => (
                            <Box key={p.id} sx={{ display: 'flex', alignItems: 'center', mb: 0.5 }}>
                              {p.completada ? <CheckCircleIcon color="success" sx={{ fontSize: 16, mr: 1 }} /> : <CancelIcon color="error" sx={{ fontSize: 16, mr: 1 }} />}
                              <Typography variant="caption" sx={{ textDecoration: p.completada ? 'line-through' : 'none', color: p.completada ? 'text.secondary' : 'text.primary' }}>{p.descripcion}</Typography>
                            </Box>
                          ))}
                        </List>
                        {totalPasos > 0 && (
                          <Chip icon={<PlaylistAddCheckIcon />} label={`Mitigación: ${pasosCompletados}/${totalPasos} completados`} size="small" color={pasosCompletados === totalPasos ? 'success' : 'info'} variant="outlined" sx={{ mt: 1, borderRadius: 0, height: 20, fontSize: '0.65rem' }} />
                        )}
                      </TableCell>
                      <TableCell><Chip label={inc.nivel} color={getNivelColor(inc.nivel) as any} size="small" sx={{ borderRadius: 0 }} /></TableCell>
                      <TableCell><Chip label={inc.estado} variant={inc.estado === 'Cerrado' ? 'outlined' : 'filled'} color={inc.estado === 'Cerrado' ? 'default' : 'warning'} size="small" sx={{ borderRadius: 0 }} /></TableCell>
                      
                      <TableCell align="center">
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5 }}>
                          <Tooltip title="Editar y Gestionar Mitigación">
                            <IconButton color="secondary" size="small" onClick={() => abrirEdicionIncidente(inc)} sx={{ borderRadius: 0, mr: 1, borderRight: '1px solid #ccc' }}><EditIcon fontSize="small" /></IconButton>
                          </Tooltip>

                          {/* CICLO DE VIDA DEL REPORTE ANCI */}
                          {inc.estadoReporteANCI === 'No Generado' && (
                            <Tooltip title="Generar Reporte Ley Marco">
                              <IconButton color="error" size="small" onClick={() => abrirAsistenteANCI(inc)} sx={{ borderRadius: 0, mr: 1 }}><SendTimeExtensionIcon fontSize="small" /></IconButton>
                            </Tooltip>
                          )}
                          {inc.estadoReporteANCI === 'Borrador Generado' && (
                            <>
                              <Tooltip title="Visualizar / Editar Borrador PDF">
                                <IconButton color="info" size="small" onClick={() => abrirAsistenteANCI(inc)} sx={{ borderRadius: 0 }}><PictureAsPdfIcon fontSize="small" /></IconButton>
                              </Tooltip>
                              <Tooltip title="Enviar Reporte a ANCI Oficialmente">
                                <IconButton color="success" size="small" onClick={() => preEnviarOficialmenteANCI(inc)} sx={{ borderRadius: 0, mr: 1 }}><SendIcon fontSize="small" /></IconButton>
                              </Tooltip>
                            </>
                          )}
                          {inc.estadoReporteANCI === 'Enviado' && (
                            <>
                              <Tooltip title="Reporte ya Enviado Oficialmente">
                                <Chip icon={<LockPersonIcon />} label="Enviado" color="success" size="small" sx={{ borderRadius: 0, mr: 1, height: 24 }} />
                              </Tooltip>
                              <Tooltip title="Reenviar con Correcciones">
                                <IconButton color="secondary" size="small" onClick={() => abrirAsistenteANCI(inc)} sx={{ borderRadius: 0 }}><EditIcon fontSize="small" /></IconButton>
                              </Tooltip>
                              <Tooltip title="Anular Reporte por Error">
                                <IconButton color="error" size="small" onClick={() => preAnularReporte(inc)} sx={{ borderRadius: 0 }}><CancelIcon fontSize="small" /></IconButton>
                              </Tooltip>
                            </>
                          )}
                          {inc.estadoReporteANCI === 'Anulado' && (
                            <>
                              <Tooltip title="Reporte Previo Anulado">
                                <Chip label="Anulado" color="error" variant="outlined" size="small" sx={{ borderRadius: 0, mr: 1, height: 24 }} />
                              </Tooltip>
                              <Tooltip title="Generar Nuevo Reporte Rectificado">
                                <IconButton color="error" size="small" onClick={() => abrirAsistenteANCI(inc)} sx={{ borderRadius: 0 }}><SendTimeExtensionIcon fontSize="small" /></IconButton>
                              </Tooltip>
                            </>
                          )}

                          <Tooltip title="Ver Trazabilidad Forense">
                            <IconButton color="primary" size="small" onClick={() => { setIncidenteSel(inc); setDrawerAbierto(true); }} sx={{ borderRadius: 0, ml: 1, borderLeft: '1px solid #ccc' }}><HistoryIcon fontSize="small" /></IconButton>
                          </Tooltip>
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
                <TextField fullWidth size="small" variant="standard" value={paso.descripcion} onChange={e => setFormIncidente({...formIncidente, pasosMitigacion: formIncidente.pasosMitigacion?.map(p => p.id === paso.id ? {...p, descripcion: e.target.value} : p)})} InputProps={{ disableUnderline: true, sx: { textDecoration: paso.completada ? 'line-through' : 'none', fontWeight: 'bold' } }} />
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

      {/* MODAL: ASISTENTE DE REPORTE ANCI Y GENERACIÓN DE BORRADOR */}
      <Dialog open={modalANCIAbierto} onClose={() => setModalANCIAbierto(false)} maxWidth="md" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: 'info.main', color: 'white', display: 'flex', alignItems: 'center', gap: 1 }}>
          <PictureAsPdfIcon /> Asistente de Reporte Oficial ANCI
        </DialogTitle>
        <DialogContent sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 3 }}>
          <Alert severity="info" sx={{ borderRadius: 0 }}>
            Llene el formulario legal para generar un borrador (Draft). El reporte no será enviado automáticamente a la autoridad hasta que usted lo apruebe en la tabla principal.
          </Alert>
          <TextField label="Responsable del Reporte" fullWidth value={formANCI.responsable} onChange={e => setFormANCI({...formANCI, responsable: e.target.value})} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
          <TextField label="Indicadores de Compromiso (IOCs)" placeholder="Ej: Hashes, dominios, IPs atacantes..." fullWidth multiline rows={2} required value={formANCI.ioc} onChange={e => setFormANCI({...formANCI, ioc: e.target.value})} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
          <TextField label="Vulnerabilidad Explotada / Vector de Ataque" fullWidth required value={formANCI.vulnerabilidad} onChange={e => setFormANCI({...formANCI, vulnerabilidad: e.target.value})} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
          <TextField label="Medidas de mitigación tomadas" placeholder="Resumen de contención..." fullWidth multiline rows={2} value={formANCI.medidas} onChange={e => setFormANCI({...formANCI, medidas: e.target.value})} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
          <TextField select label="Evaluación Inicial de Impacto" fullWidth value={formANCI.impacto} onChange={e => setFormANCI({...formANCI, impacto: e.target.value})} slotProps={{ input: { sx: { borderRadius: 0 } } }}>
            {['Sin impacto a operaciones', 'Degradación de servicios', 'Caída total de infraestructura'].map(opt => <MenuItem key={opt} value={opt}>{opt}</MenuItem>)}
          </TextField>
        </DialogContent>
        <DialogActions sx={{ p: 3, bgcolor: '#f9f9f9', justifyContent: 'space-between' }}>
          <Button onClick={() => setModalANCIAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cancelar</Button>
          <Button onClick={preGuardarBorradorANCI} variant="contained" color="info" startIcon={<PictureAsPdfIcon />} sx={{ borderRadius: 0 }}>Guardar Borrador y PDF</Button>
        </DialogActions>
      </Dialog>

      {/* MODAL CONTEXTO (LOG DE AUDITORÍA Y ASIGNACIÓN) COMPARTIDO */}
      <Dialog open={modalLogAbierto} onClose={() => setModalLogAbierto(false)} maxWidth="sm" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: 'warning.main', color: 'white', display: 'flex', alignItems: 'center', gap: 1 }}>
          <HistoryIcon /> Añadir Contexto del Cambio
        </DialogTitle>
        <DialogContent sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Alert severity="warning" sx={{ borderRadius: 0 }}>
            {accionPendienteLog === 'AnularReporte' 
              ? 'ESTRICTAMENTE OBLIGATORIO: Especifique la justificación técnica o legal para anular un reporte oficial ya emitido a la autoridad.'
              : 'Para garantizar la trazabilidad forense, detalla el motivo del cambio y si requieres que otra jefatura revise este avance.'}
          </Alert>
          <TextField 
            label={accionPendienteLog === 'AnularReporte' ? "Razón de Anulación (Obligatoria)" : "Nota de Contexto (Opcional)"} 
            fullWidth multiline rows={3} 
            value={notaContexto} onChange={e => setNotaContexto(e.target.value)} 
            placeholder={accionPendienteLog === 'AnularReporte' ? "Ej: Se detectó un error en los indicadores..." : "Ej: Se finalizó el aislamiento del servidor afectado."}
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
                {requiereVerificacionModal && (
                  <TextField size="small" placeholder="Asignar revisión a..." value={asignadoAModal} onChange={e => setAsignadoAModal(e.target.value)} sx={{ flexGrow: 1, '& .MuiOutlinedInput-root': { borderRadius: 0 } }} InputProps={{ startAdornment: (<InputAdornment position="start"><AssignmentIndIcon fontSize="small" /></InputAdornment>) }} />
                )}
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setModalLogAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cancelar Guardado</Button>
          <Button onClick={confirmarGuardadoLog} variant="contained" color="warning" sx={{ borderRadius: 0 }}>Confirmar y Guardar Registro</Button>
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