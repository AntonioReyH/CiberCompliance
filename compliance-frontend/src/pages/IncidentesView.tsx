import { useState, useEffect } from 'react';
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
import FilterListIcon from '@mui/icons-material/FilterList';
import HistoryIcon from '@mui/icons-material/History';
import PlaylistAddCheckIcon from '@mui/icons-material/PlaylistAddCheck';
import AddIcon from '@mui/icons-material/Add';
import SaveIcon from '@mui/icons-material/Save';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import AssignmentIndIcon from '@mui/icons-material/AssignmentInd';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';

const obtenerFechaFormateada = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

const formatParaInputDate = () => {
  const d = new Date();
  return d.toISOString().slice(0, 16); 
};

interface LogItem { fecha: string; usuario: string; accion: string; notaContexto?: string; }
interface PasoMitigacion { id: number; codigo: string; descripcion: string; completada: boolean; }
interface ReporteANCI { id: number; codigo: string; version: number; fechaGeneracion: string; archivo: string; }

interface Incidente {
  id: number; 
  codigo: string; 
  tipo: string; 
  descripcion: string; 
  nivel: 'Crítico' | 'Alto' | 'Medio' | 'Bajo';
  estado: 'Registrado' | 'En Mitigación' | 'Cerrado';
  fechaCreacion: string;      
  fechaUltimaEdicion: string; 
  fechaOcurrencia: string;    
  reportesGenerados: ReporteANCI[]; 
  pasosMitigacion: PasoMitigacion[]; 
  logs: LogItem[]; 
  isActive: boolean;
}

export default function IncidentesView() {
  const [incidentes, setIncidentes] = useState<Incidente[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('Todos');
  
  // --- CONEXIÓN API ---
  const fetchIncidentes = async () => {
    try {
      const res = await fetch('http://localhost:3001/incidentes');
      if(res.ok) {
        const data = await res.json();
        const parsed = data.map((inc: any) => ({
          ...inc,
          // Adaptamos las fechas de la DB (ISO) al formato visual del frontend
          fechaOcurrencia: new Date(inc.fechaOcurrencia).toISOString().slice(0, 16),
          fechaCreacion: new Date(inc.fechaCreacion).toISOString().slice(0, 16).replace('T', ' '),
          fechaUltimaEdicion: new Date(inc.fechaUltimaEdicion).toISOString().slice(0, 16).replace('T', ' '),
          reportesGenerados: inc.reportesGenerados.map((r: any) => ({
            ...r, archivo: r.archivoUrl, fechaGeneracion: new Date(r.fechaGeneracion).toISOString().slice(0,16).replace('T',' ')
          })),
          logs: [] // Los logs locales se llenarán en la Fase 2 (Motor de Auditoría)
        }));
        setIncidentes(parsed);
      }
    } catch (e) {
      console.error("Error al traer incidentes:", e);
    }
  };

  useEffect(() => {
    fetchIncidentes();
  }, []);
  
  const [modalIncidenteAbierto, setModalIncidenteAbierto] = useState(false);
  const [modoIncidente, setModoIncidente] = useState<'Crear' | 'Editar'>('Crear');
  const [formIncidente, setFormIncidente] = useState<Partial<Incidente>>({});
  const [nuevoPasoTexto, setNuevoPasoTexto] = useState('');

  const [modalLogAbierto, setModalLogAbierto] = useState(false);
  const [notaContexto, setNotaContexto] = useState('');
  const [requiereVerificacionModal, setRequiereVerificacionModal] = useState(false);
  const [asignadoAModal, setAsignadoAModal] = useState('');
  const [accionPendienteLog, setAccionPendienteLog] = useState<'GuardarIncidente' | 'GenerarReporteANCI'>('GuardarIncidente');

  const [drawerAbierto, setDrawerAbierto] = useState(false);
  const [incidenteSel, setIncidenteSel] = useState<Incidente | null>(null);

  const [modalANCIAbierto, setModalANCIAbierto] = useState(false);
  const [tabANCI, setTabANCI] = useState(0);
  const [incidenteANCI, setIncidenteANCI] = useState<Incidente | null>(null);
  const [formANCI, setFormANCI] = useState({ responsable: '', ioc: '', vulnerabilidad: '', impacto: '', medidas: '' });

  const abrirCreacionIncidente = () => {
    setModoIncidente('Crear');
    const fDate = obtenerFechaFormateada();
    const fHtml5 = formatParaInputDate();
    const nuevo = { 
      id: 0, codigo: `INC-${new Date().getFullYear()}-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`, 
      tipo: '', descripcion: '', nivel: 'Medio', estado: 'Registrado', 
      fechaCreacion: fDate, fechaUltimaEdicion: fDate, fechaOcurrencia: fHtml5, 
      reportesGenerados: [], pasosMitigacion: [], logs: [], isActive: true 
    } as Incidente;
    setFormIncidente(nuevo); setNuevoPasoTexto(''); setModalIncidenteAbierto(true);
  };

  const abrirEdicionIncidente = (inc: Incidente) => {
    setModoIncidente('Editar'); setFormIncidente(JSON.parse(JSON.stringify(inc))); setNuevoPasoTexto(''); setModalIncidenteAbierto(true);
  };

  const agregarPasoMitigacion = () => {
    if (!nuevoPasoTexto.trim()) return;
    const nuevoPaso: PasoMitigacion = { id: Date.now(), codigo: `P-${Math.floor(Math.random() * 1000)}`, descripcion: nuevoPasoTexto, completada: false };
    calcularAutoEstado([...(formIncidente.pasosMitigacion || []), nuevoPaso]); setNuevoPasoTexto('');
  };

  const calcularAutoEstado = (pasos: PasoMitigacion[]) => {
    const total = pasos.length;
    const comp = pasos.filter(p => p.completada).length;
    let nuevoEstado = formIncidente.estado;
    if (total > 0 && comp === total) nuevoEstado = 'Cerrado';
    else if (comp > 0) nuevoEstado = 'En Mitigación';
    else nuevoEstado = 'Registrado';
    
    setFormIncidente({ ...formIncidente, pasosMitigacion: pasos, estado: nuevoEstado as any });
  };

  const togglePasoCompletado = (id: number, checked: boolean) => {
    const pasosModificados = formIncidente.pasosMitigacion?.map(p => p.id === id ? { ...p, completada: checked } : p) || [];
    calcularAutoEstado(pasosModificados);
  };

  const preGuardarIncidente = () => { setAccionPendienteLog('GuardarIncidente'); setNotaContexto(''); setRequiereVerificacionModal(false); setAsignadoAModal(''); setModalLogAbierto(true); };

  const abrirGestorANCI = (inc: Incidente) => {
    setIncidenteANCI(inc); setTabANCI(inc.reportesGenerados.length > 0 ? 1 : 0);
    setFormANCI({ responsable: 'Admin_Sistema', ioc: '', vulnerabilidad: '', impacto: '', medidas: '' });
    setModalANCIAbierto(true);
  };

  const preGenerarReporteANCI = () => {
    if (!formANCI.ioc.trim() || !formANCI.vulnerabilidad.trim()) { alert("Los indicadores de compromiso y vector de ataque son obligatorios."); return; }
    setAccionPendienteLog('GenerarReporteANCI'); setNotaContexto(''); setRequiereVerificacionModal(false); setAsignadoAModal(''); setModalLogAbierto(true);
  };

  // --- EJECUTAMOS LAS LLAMADAS A LA API REAL ---
  const confirmarGuardadoLog = async () => {
    const fechaAct = obtenerFechaFormateada();

    if (accionPendienteLog === 'GuardarIncidente') {
      // Optimizamos UI
      const incToSave = { ...formIncidente, fechaUltimaEdicion: fechaAct } as Incidente;
      if (modoIncidente === 'Crear') setIncidentes([incToSave, ...incidentes]);
      else setIncidentes(prev => prev.map(i => i.id === incToSave.id ? incToSave : i));

      // Guardamos en Base de Datos
      try {
        const url = modoIncidente === 'Crear' ? 'http://localhost:3001/incidentes' : `http://localhost:3001/incidentes/${formIncidente.id}`;
        const method = modoIncidente === 'Crear' ? 'POST' : 'PATCH';
        await fetch(url, {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(incToSave)
        });
        fetchIncidentes();
      } catch (e) { console.error("Error guardando incidente", e); }
      
      setModalIncidenteAbierto(false);

    } else if (accionPendienteLog === 'GenerarReporteANCI' && incidenteANCI) {
      const v = incidenteANCI.reportesGenerados.length + 1;
      const nuevoRep: ReporteANCI = { id: Date.now(), codigo: `REP-${Math.floor(Math.random()*1000)}`, version: v, fechaGeneracion: fechaAct, archivo: `Reporte_ANCI_${incidenteANCI.codigo}_v${v}.pdf` };
      
      const payloadActualizado = { ...incidenteANCI, reportesGenerados: [nuevoRep, ...incidenteANCI.reportesGenerados] };
      setIncidentes(prev => prev.map(i => i.id === incidenteANCI.id ? payloadActualizado : i));

      try {
        await fetch(`http://localhost:3001/incidentes/${incidenteANCI.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payloadActualizado)
        });
        fetchIncidentes();
      } catch (e) { console.error("Error guardando reporte", e); }
      
      setModalANCIAbierto(false); 
    }
    setModalLogAbierto(false);
  };

  const eliminarIncidente = async (id: number) => {
    if(confirm('¿Eliminar incidente? (Soft-delete)')) {
      setIncidentes(prev => prev.map(i => i.id === id ? { ...i, isActive: false } : i));
      try {
        await fetch(`http://localhost:3001/incidentes/${id}`, { method: 'DELETE' });
      } catch (e) { console.error("Error eliminando", e); }
    }
  };

  const getNivelColor = (nivel: string) => { switch (nivel) { case 'Crítico': return 'error'; case 'Alto': return 'warning'; case 'Medio': return 'info'; case 'Bajo': return 'success'; default: return 'default'; } };
  const incidentesFiltrados = incidentes.filter(inc => inc.isActive && (filtroEstado === 'Todos' || inc.estado === filtroEstado) && (inc.codigo.toLowerCase().includes(searchTerm.toLowerCase()) || inc.tipo.toLowerCase().includes(searchTerm.toLowerCase())));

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
              {['Todos', 'Registrado', 'En Mitigación', 'Cerrado'].map(est => <MenuItem key={est} value={est}>{est}</MenuItem>)}
            </TextField>
          </Box>

          <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid rgba(0,0,0,0.1)', borderRadius: 0 }}>
            <Table size="small">
              <TableHead sx={{ bgcolor: '#f5f5f5' }}>
                <TableRow>
                  <TableCell width="15%"><strong>ID / Ocurrencia</strong></TableCell>
                  <TableCell width="35%"><strong>Tipo, Descripción y Checklist</strong></TableCell>
                  <TableCell width="10%"><strong>Nivel</strong></TableCell>
                  <TableCell width="15%"><strong>Estado Interno</strong></TableCell>
                  <TableCell width="25%" align="center"><strong>Acciones y Reportes</strong></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {incidentesFiltrados.map((inc) => {
                  const pasosCompletados = inc.pasosMitigacion.filter(p => p.completada).length;
                  const totalPasos = inc.pasosMitigacion.length;
                  return (
                    <TableRow key={inc.id} hover>
                      <TableCell>
                        <Typography variant="body2" sx={{ fontWeight: 'bold' }}>{inc.codigo}</Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>Ocurrió: {inc.fechaOcurrencia.replace('T', ' ')}</Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" sx={{ fontWeight: 'bold' }}>{inc.tipo}</Typography>
                        <Typography variant="caption" sx={{ display: 'block', maxWidth: 350, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', mb: 0.5 }}>{inc.descripcion}</Typography>
                        {totalPasos > 0 && <Chip icon={<PlaylistAddCheckIcon />} label={`Mitigación: ${pasosCompletados}/${totalPasos} completados`} size="small" color={pasosCompletados === totalPasos ? 'success' : 'info'} variant="outlined" sx={{ borderRadius: 0, height: 20, fontSize: '0.65rem' }} />}
                      </TableCell>
                      <TableCell><Chip label={inc.nivel} color={getNivelColor(inc.nivel) as any} size="small" sx={{ borderRadius: 0 }} /></TableCell>
                      <TableCell><Chip label={inc.estado} variant={inc.estado === 'Cerrado' ? 'outlined' : 'filled'} color={inc.estado === 'Cerrado' ? 'default' : 'warning'} size="small" sx={{ borderRadius: 0 }} /></TableCell>
                      <TableCell align="center">
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5 }}>
                          <Tooltip title="Editar y Mitigar"><IconButton color="secondary" size="small" onClick={() => abrirEdicionIncidente(inc)} sx={{ borderRadius: 0 }}><EditIcon fontSize="small" /></IconButton></Tooltip>
                          <Tooltip title="Eliminar"><IconButton color="error" size="small" onClick={() => eliminarIncidente(inc.id)} sx={{ borderRadius: 0, mr: 1, borderRight: '1px solid #ccc' }}><DeleteIcon fontSize="small" /></IconButton></Tooltip>
                          <Tooltip title="Gestor de Versiones ANCI"><IconButton color={inc.reportesGenerados.length > 0 ? "success" : "info"} size="small" onClick={() => abrirGestorANCI(inc)} sx={{ borderRadius: 0 }}><PictureAsPdfIcon fontSize="small" /></IconButton></Tooltip>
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

      <Dialog open={modalIncidenteAbierto} onClose={() => setModalIncidenteAbierto(false)} maxWidth="md" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: '#101F33', color: 'white' }}>{modoIncidente === 'Crear' ? 'Declarar Nuevo Incidente' : `Gestión de Incidente: ${formIncidente.codigo}`}</DialogTitle>
        <DialogContent sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 3 }}>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <TextField label="Tipo de Incidente" fullWidth value={formIncidente.tipo || ''} onChange={e => setFormIncidente({...formIncidente, tipo: e.target.value})} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
            <TextField select label="Nivel de Severidad" fullWidth value={formIncidente.nivel || 'Medio'} onChange={(e) => setFormIncidente({ ...formIncidente, nivel: e.target.value as any })} slotProps={{ input: { sx: { borderRadius: 0 } } }}>
              {['Bajo', 'Medio', 'Alto', 'Crítico'].map(lvl => <MenuItem key={lvl} value={lvl}>{lvl}</MenuItem>)}
            </TextField>
          </Box>
          <TextField label="Descripción y Contexto" fullWidth multiline rows={3} value={formIncidente.descripcion || ''} onChange={e => setFormIncidente({...formIncidente, descripcion: e.target.value})} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
          
          <Divider />
          <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: 'primary.main' }}>Gestión de Fechas y Tiempos</Typography>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <TextField label="Fecha de Registro (Inmutable)" fullWidth value={formIncidente.fechaCreacion || ''} disabled slotProps={{ input: { sx: { borderRadius: 0 } } }} />
            <TextField label="Última Modificación (Auto)" fullWidth value={formIncidente.fechaUltimaEdicion || ''} disabled slotProps={{ input: { sx: { borderRadius: 0 } } }} />
            <TextField type="datetime-local" label="Fecha Real de Ocurrencia" fullWidth value={formIncidente.fechaOcurrencia || ''} onChange={e => setFormIncidente({...formIncidente, fechaOcurrencia: e.target.value})} slotProps={{ inputLabel: { shrink: true }, input: { sx: { borderRadius: 0 } } }} />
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

      <Dialog open={modalANCIAbierto} onClose={() => setModalANCIAbierto(false)} maxWidth="md" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0, minHeight: 400 } }}>
        <DialogTitle sx={{ bgcolor: 'info.main', color: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}><PictureAsPdfIcon /> Gestor de Versiones de Reportes ANCI</Box>
          <Typography variant="body2">ID: {incidenteANCI?.codigo}</Typography>
        </DialogTitle>
        <Box sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: '#f9f9f9' }}>
          <Tabs value={tabANCI} onChange={(_e, v) => setTabANCI(v)} textColor="primary">
            <Tab label="Generar Nueva Versión" sx={{ textTransform: 'none', fontWeight: 'bold' }} />
            <Tab label={`Historial de Reportes (${incidenteANCI?.reportesGenerados.length})`} sx={{ textTransform: 'none', fontWeight: 'bold' }} />
          </Tabs>
        </Box>
        <DialogContent sx={{ mt: 1, display: 'flex', flexDirection: 'column', gap: 3 }}>
          {tabANCI === 0 && (
            <>
              <Alert severity="info" sx={{ borderRadius: 0 }}>Llene el formulario para generar un nuevo documento PDF con los hallazgos actuales del incidente.</Alert>
              <TextField label="Indicadores de Compromiso (IOCs)" fullWidth multiline rows={2} required value={formANCI.ioc} onChange={e => setFormANCI({...formANCI, ioc: e.target.value})} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
              <TextField label="Vulnerabilidad Explotada / Vector de Ataque" fullWidth required value={formANCI.vulnerabilidad} onChange={e => setFormANCI({...formANCI, vulnerabilidad: e.target.value})} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
              <Button onClick={preGenerarReporteANCI} variant="contained" color="info" startIcon={<PictureAsPdfIcon />} sx={{ borderRadius: 0, mt: 2, alignSelf: 'flex-end' }}>Generar Versión y PDF</Button>
            </>
          )}
          {tabANCI === 1 && (
            <List disablePadding>
              {incidenteANCI?.reportesGenerados.length === 0 ? <Typography variant="body2" sx={{ textAlign: 'center', mt: 4 }}>No se han generado reportes para este incidente.</Typography> : 
                incidenteANCI?.reportesGenerados.map(rep => (
                  <ListItem key={rep.id} sx={{ border: '1px solid #e0e0e0', mb: 1, p: 2, display: 'flex', justifyContent: 'space-between', bgcolor: '#fff' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                      <PictureAsPdfIcon color="error" />
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 'bold' }}>{rep.archivo}</Typography>
                        <Typography variant="caption" color="text.secondary">Versión: {rep.version} | Creado: {rep.fechaGeneracion}</Typography>
                      </Box>
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                      <Button size="small" variant="outlined" sx={{ borderRadius: 0 }}>Descargar PDF</Button>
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

      <Dialog open={modalLogAbierto} onClose={() => setModalLogAbierto(false)} maxWidth="sm" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: 'warning.main', color: 'white', display: 'flex', alignItems: 'center', gap: 1 }}>
          <HistoryIcon /> Añadir Contexto del Cambio
        </DialogTitle>
        <DialogContent sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Alert severity="warning" sx={{ borderRadius: 0 }}>
            Para garantizar la trazabilidad forense, detalla el motivo del cambio o hallazgo.
          </Alert>
          <TextField label="Nota de Contexto (Opcional)" fullWidth multiline rows={3} value={notaContexto} onChange={e => setNotaContexto(e.target.value)} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
          {accionPendienteLog === 'GuardarIncidente' && (
            <Box sx={{ mt: 2, p: 2, border: '1px solid #e0e0e0', bgcolor: 'rgba(0,0,0,0.02)' }}>
              <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 'bold' }}>Validación y Asignación de Revisión</Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }} onClick={() => setRequiereVerificacionModal(!requiereVerificacionModal)}>
                  {requiereVerificacionModal ? <CheckCircleIcon color="primary" sx={{ fontSize: 20, mr: 1 }} /> : <CancelIcon color="action" sx={{ fontSize: 20, mr: 1 }} />}
                  <Typography variant="body2">Requiere Verificación Externa</Typography>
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

      <Drawer anchor="right" open={drawerAbierto} onClose={() => setDrawerAbierto(false)} sx={{ '& .MuiDrawer-paper': { width: { xs: '100%', sm: 600 }, maxWidth: '100%' } }}>
        <Box sx={{ width: '100%', p: 4, bgcolor: '#101F33', color: 'white', height: '100%', overflowY: 'auto' }}>
          {incidenteSel && (
            <>
              <Typography variant="h6" color="primary.light" sx={{ mb: 3 }}><HistoryIcon sx={{ verticalAlign: 'middle', mr: 1 }} /> Trazabilidad del Incidente</Typography>
              <Typography variant="body2" sx={{ mb: 4, wordBreak: 'break-word' }}><strong>Registro ID:</strong> {incidenteSel.codigo}</Typography>
              <Divider sx={{ mb: 3, borderColor: 'rgba(255,255,255,0.2)' }} />
              <List disablePadding>
                {incidenteSel.logs.map((log, i) => (
                  <ListItem key={i} sx={{ px: 0, borderBottom: '1px solid rgba(255,255,255,0.05)', flexDirection: 'column', alignItems: 'flex-start' }}>
                    <ListItemText primary={<Typography variant="body2" sx={{ fontWeight: 'bold', color: 'white', wordBreak: 'break-word' }}>{log.accion}</Typography>} secondary={<Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', display: 'block', mt: 0.5 }}>{log.fecha} — Por: {log.usuario}</Typography>} />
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