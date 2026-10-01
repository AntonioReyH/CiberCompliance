import { useState } from 'react';
import { 
  Box, Paper, Typography, Table, TableBody, TableCell, TableContainer, 
  TableHead, TableRow, Chip, IconButton, Tooltip, TextField, Alert,
  InputAdornment, Button, Dialog, DialogTitle, DialogContent, 
  DialogActions, MenuItem, Divider, Drawer, List, ListItem, ListItemText, Checkbox 
} from '@mui/material';
import BugReportIcon from '@mui/icons-material/BugReport';
import SearchIcon from '@mui/icons-material/Search';
import EditIcon from '@mui/icons-material/Edit';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import SendTimeExtensionIcon from '@mui/icons-material/SendTimeExtension';
import LockPersonIcon from '@mui/icons-material/LockPerson';
import FilterListIcon from '@mui/icons-material/FilterList';
import HistoryIcon from '@mui/icons-material/History';
import PlaylistAddCheckIcon from '@mui/icons-material/PlaylistAddCheck';

interface LogItem { fecha: string; usuario: string; accion: string; }

interface PasoMitigacion {
  id: string;
  descripcion: string;
  completada: boolean;
}

interface Incidente {
  id: string;
  tipo: string;
  descripcion: string;
  nivel: 'Crítico' | 'Alto' | 'Medio' | 'Bajo';
  estado: 'Registrado' | 'En Mitigación' | 'Reportado ANCI' | 'Cerrado';
  fechaDeteccion: string;
  reporteOficial?: boolean;
  pasosMitigacion: PasoMitigacion[]; // NUEVO: Checklist de seguimiento
  logs: LogItem[];
}

const MOCK_INCIDENTES: Incidente[] = [
  {
    id: 'INC-2026-001', tipo: 'Intento de Intrusión', descripcion: 'Múltiples intentos de acceso fallidos mediante fuerza bruta.',
    nivel: 'Alto', estado: 'En Mitigación', fechaDeteccion: '2026-10-01 14:30', reporteOficial: false,
    pasosMitigacion: [
      { id: 'P1', descripcion: 'Bloquear IP atacante en el Firewall', completada: true },
      { id: 'P2', descripcion: 'Forzar rotación de contraseñas de cuentas afectadas', completada: false }
    ],
    logs: [{ fecha: '2026-10-01 14:30', usuario: 'SIEM_Automatizado', accion: 'Detección automática de anomalía.' }]
  },
  {
    id: 'INC-2026-002', tipo: 'Phishing', descripcion: 'Campaña suplantando a la gerencia enviada al departamento de finanzas.',
    nivel: 'Medio', estado: 'Reportado ANCI', fechaDeteccion: '2026-09-28 09:15', reporteOficial: true,
    pasosMitigacion: [
      { id: 'P3', descripcion: 'Eliminar correos maliciosos de los buzones', completada: true },
      { id: 'P4', descripcion: 'Notificar a los usuarios involucrados', completada: true }
    ],
    logs: [{ fecha: '2026-09-28 09:15', usuario: 'Usuario_Reporta', accion: 'Incidente declarado manualmente.' }]
  }
];

export default function IncidentesView() {
  const [incidentes, setIncidentes] = useState<Incidente[]>(MOCK_INCIDENTES);
  
  // ESTADOS DE FILTRO Y BÚSQUEDA
  const [searchTerm, setSearchTerm] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('Todos');
  
  // ESTADOS MODAL CRUD Y CHECKLIST (NUEVO)
  const [modalIncidenteAbierto, setModalIncidenteAbierto] = useState(false);
  const [modoIncidente, setModoIncidente] = useState<'Crear' | 'Editar'>('Crear');
  const [formIncidente, setFormIncidente] = useState<Partial<Incidente>>({});
  const [nuevoPasoTexto, setNuevoPasoTexto] = useState('');

  // ESTADOS MODAL ANCI
  const [modalANCIAbierto, setModalANCIAbierto] = useState(false);
  const [incidenteANCI, setIncidenteANCI] = useState<Incidente | null>(null);
  const [formANCI, setFormANCI] = useState({ ioc: '', vulnerabilidad: '', impacto: '' });

  // ESTADOS DRAWER TRAZABILIDAD
  const [drawerAbierto, setDrawerAbierto] = useState(false);
  const [incidenteSel, setIncidenteSel] = useState<Incidente | null>(null);

  // --- LÓGICA CRUD Y CHECKLIST INCIDENTES ---
  const abrirCreacionIncidente = () => {
    setModoIncidente('Crear');
    setFormIncidente({
      id: `INC-${new Date().getFullYear()}-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`,
      tipo: '', descripcion: '', nivel: 'Medio', estado: 'Registrado',
      fechaDeteccion: new Date().toLocaleString('es-CL'),
      reporteOficial: false, pasosMitigacion: [], logs: []
    });
    setNuevoPasoTexto('');
    setModalIncidenteAbierto(true);
  };

  const abrirEdicionIncidente = (inc: Incidente) => {
    setModoIncidente('Editar');
    setFormIncidente(JSON.parse(JSON.stringify(inc)));
    setNuevoPasoTexto('');
    setModalIncidenteAbierto(true);
  };

  const agregarPasoMitigacion = () => {
    if (!nuevoPasoTexto.trim()) return;
    const nuevoPaso: PasoMitigacion = { id: `P-${Math.floor(Math.random() * 1000)}`, descripcion: nuevoPasoTexto, completada: false };
    setFormIncidente({ ...formIncidente, pasosMitigacion: [...(formIncidente.pasosMitigacion || []), nuevoPaso] });
    setNuevoPasoTexto('');
  };

  const guardarIncidente = () => {
    const fechaAct = new Date().toLocaleString('es-CL');
    if (modoIncidente === 'Crear') {
      const nuevoIncidente = {
        ...formIncidente,
        logs: [{ fecha: fechaAct, usuario: 'Admin_Sistema', accion: 'Incidente y checklist inicial declarados manualmente.' }]
      } as Incidente;
      setIncidentes([nuevoIncidente, ...incidentes]);
    } else {
      setIncidentes(prev => prev.map(i => i.id === formIncidente.id ? {
        ...formIncidente,
        logs: [{ fecha: fechaAct, usuario: 'Admin_Sistema', accion: `Edición de incidente o progreso en checklist. Estado: ${formIncidente.estado}` }, ...i.logs]
      } as Incidente : i));
    }
    setModalIncidenteAbierto(false);
  };

  // --- LÓGICA REPORTE ANCI ---
  const abrirReporteANCI = (inc: Incidente) => {
    setIncidenteANCI(inc);
    setFormANCI({ ioc: '', vulnerabilidad: '', impacto: '' });
    setModalANCIAbierto(true);
  };

  const firmarYEnviarANCI = () => {
    if (incidenteANCI) {
      setIncidentes(prev => prev.map(i => i.id === incidenteANCI.id ? { 
        ...i, estado: 'Reportado ANCI', reporteOficial: true, 
        logs: [{ fecha: new Date().toLocaleString('es-CL'), usuario: 'Oficial_Ciberseguridad', accion: 'Reporte generado y firmado criptográficamente hacia ANCI.' }, ...i.logs]
      } : i));
      setModalANCIAbierto(false);
    }
  };

  const getNivelColor = (nivel: string) => {
    switch (nivel) {
      case 'Crítico': return 'error';
      case 'Alto': return 'warning';
      case 'Medio': return 'info';
      case 'Bajo': return 'success';
      default: return 'default';
    }
  };

  // FILTRADO COMBINADO
  const incidentesFiltrados = incidentes.filter(inc => {
    const coincideEstado = filtroEstado === 'Todos' || inc.estado === filtroEstado;
    const coincideBusqueda = inc.id.toLowerCase().includes(searchTerm.toLowerCase()) || inc.tipo.toLowerCase().includes(searchTerm.toLowerCase());
    return coincideEstado && coincideBusqueda;
  });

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
              <Typography variant="body2" color="text.secondary">
                Registro de eventos, checklists de mitigación y generación de reportes oficiales.
              </Typography>
            </Box>
            <Button variant="contained" color="error" startIcon={<WarningAmberIcon />} onClick={abrirCreacionIncidente} sx={{ borderRadius: 0 }}>
              Declarar Nuevo Incidente
            </Button>
          </Box>
        </Box>

        {/* ÁREA DE TRABAJO */}
        <Box sx={{ p: 3, flexGrow: 1, bgcolor: '#fbfbfb' }}>
          
          <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
            <TextField 
              size="small" placeholder="Buscar por ID o tipo de incidente..." 
              value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} 
              sx={{ flexGrow: 1, maxWidth: 500, '& .MuiOutlinedInput-root': { borderRadius: 0 } }} 
              slotProps={{ input: { startAdornment: (<InputAdornment position="start"><SearchIcon color="action" /></InputAdornment>) } }} 
            />
            <TextField 
              select size="small" value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)} 
              sx={{ width: 250, '& .MuiOutlinedInput-root': { borderRadius: 0 } }} 
              slotProps={{ input: { startAdornment: (<FilterListIcon sx={{ mr: 1, color: 'action.active' }} />) } }}
            >
              {['Todos', 'Registrado', 'En Mitigación', 'Reportado ANCI', 'Cerrado'].map(est => <MenuItem key={est} value={est}>{est}</MenuItem>)}
            </TextField>
          </Box>

          <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid rgba(0,0,0,0.1)', borderRadius: 0 }}>
            <Table size="small">
              <TableHead sx={{ bgcolor: '#f5f5f5' }}>
                <TableRow>
                  <TableCell><strong>ID / Fecha</strong></TableCell>
                  <TableCell><strong>Tipo, Descripción y Checklist</strong></TableCell>
                  <TableCell><strong>Nivel</strong></TableCell>
                  <TableCell><strong>Estado Interno</strong></TableCell>
                  <TableCell align="center"><strong>Gestión y Acciones</strong></TableCell>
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
                        <Typography variant="caption" sx={{ display: 'block', maxWidth: 350, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', mb: 0.5 }}>{inc.descripcion}</Typography>
                        {totalPasos > 0 && (
                          <Chip 
                            icon={<PlaylistAddCheckIcon />} 
                            label={`Mitigación: ${pasosCompletados}/${totalPasos} completados`} 
                            size="small" 
                            color={pasosCompletados === totalPasos ? 'success' : 'info'} 
                            variant="outlined" 
                            sx={{ borderRadius: 0, height: 20, fontSize: '0.65rem' }} 
                          />
                        )}
                      </TableCell>
                      <TableCell><Chip label={inc.nivel} color={getNivelColor(inc.nivel) as any} size="small" sx={{ borderRadius: 0 }} /></TableCell>
                      <TableCell><Chip label={inc.estado} variant={inc.estado === 'Cerrado' ? 'outlined' : 'filled'} color={inc.estado === 'Cerrado' ? 'default' : 'warning'} size="small" sx={{ borderRadius: 0 }} /></TableCell>
                      <TableCell align="center">
                        <Tooltip title="Editar y Gestionar Mitigación">
                          <IconButton color="secondary" size="small" onClick={() => abrirEdicionIncidente(inc)} sx={{ borderRadius: 0, mr: 1 }}><EditIcon /></IconButton>
                        </Tooltip>
                        {inc.reporteOficial ? (
                          <Tooltip title="Reporte Oficial ya Enviado">
                            <Chip icon={<LockPersonIcon />} label="Reportado" color="success" size="small" sx={{ borderRadius: 0, mr: 1 }} />
                          </Tooltip>
                        ) : (
                          <Tooltip title="Generar Reporte Ley Marco">
                            <IconButton color="error" size="small" onClick={() => abrirReporteANCI(inc)} sx={{ borderRadius: 0, mr: 1 }}><SendTimeExtensionIcon /></IconButton>
                          </Tooltip>
                        )}
                        <Tooltip title="Ver Trazabilidad Forense">
                          <IconButton color="primary" size="small" onClick={() => { setIncidenteSel(inc); setDrawerAbierto(true); }} sx={{ borderRadius: 0 }}><HistoryIcon /></IconButton>
                        </Tooltip>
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
        <DialogTitle sx={{ bgcolor: '#101F33', color: 'white' }}>
          {modoIncidente === 'Crear' ? 'Declarar Nuevo Incidente' : `Gestión de Incidente: ${formIncidente.id}`}
        </DialogTitle>
        <DialogContent sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 3 }}>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <TextField label="Tipo de Incidente" fullWidth placeholder="Ej: Ransomware, Phishing, Filtración..." value={formIncidente.tipo || ''} onChange={e => setFormIncidente({...formIncidente, tipo: e.target.value})} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
            <TextField select label="Nivel de Severidad" fullWidth value={formIncidente.nivel || 'Medio'} onChange={(e) => setFormIncidente({ ...formIncidente, nivel: e.target.value as any })} slotProps={{ input: { sx: { borderRadius: 0 } } }}>
              {['Bajo', 'Medio', 'Alto', 'Crítico'].map(lvl => <MenuItem key={lvl} value={lvl}>{lvl}</MenuItem>)}
            </TextField>
          </Box>
          <TextField label="Descripción y Contexto" fullWidth multiline rows={3} value={formIncidente.descripcion || ''} onChange={e => setFormIncidente({...formIncidente, descripcion: e.target.value})} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
          
          <Box sx={{ display: 'flex', gap: 2 }}>
            <TextField select label="Estado Interno" fullWidth value={formIncidente.estado || 'Registrado'} onChange={(e) => setFormIncidente({ ...formIncidente, estado: e.target.value as any })} slotProps={{ input: { sx: { borderRadius: 0 } } }}>
              {['Registrado', 'En Mitigación', 'Reportado ANCI', 'Cerrado'].map(est => <MenuItem key={est} value={est}>{est}</MenuItem>)}
            </TextField>
            <TextField label="Fecha de Detección" fullWidth value={formIncidente.fechaDeteccion || ''} disabled slotProps={{ input: { sx: { borderRadius: 0 } } }} />
          </Box>

          <Divider />
          
          <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: 'primary.main' }}>
            Checklist de Mitigación / Playbook
          </Typography>
          <Alert severity="info" sx={{ borderRadius: 0 }}>
            Enumera y marca las acciones técnicas tomadas para resolver este incidente. Esto sirve como prueba pericial en caso de auditoría.
          </Alert>

          <Box sx={{ bgcolor: 'rgba(0,0,0,0.02)', p: 2, border: '1px solid #e0e0e0' }}>
            {formIncidente.pasosMitigacion?.map(paso => (
              <Box key={paso.id} sx={{ display: 'flex', alignItems: 'center', mb: 1, p: 1, bgcolor: '#fff', border: '1px solid #ddd' }}>
                <Checkbox 
                  checked={paso.completada} 
                  onChange={e => setFormIncidente({
                    ...formIncidente, 
                    pasosMitigacion: formIncidente.pasosMitigacion?.map(p => p.id === paso.id ? {...p, completada: e.target.checked} : p)
                  })} 
                  size="small" 
                />
                <Typography variant="body2" sx={{ textDecoration: paso.completada ? 'line-through' : 'none' }}>
                  {paso.descripcion}
                </Typography>
              </Box>
            ))}
            
            <Box sx={{ display: 'flex', gap: 1, mt: 2 }}>
              <TextField 
                size="small" placeholder="Agregar nueva acción correctiva..." 
                value={nuevoPasoTexto} onChange={e => setNuevoPasoTexto(e.target.value)} 
                sx={{ flexGrow: 1, '& .MuiOutlinedInput-root': { borderRadius: 0 } }} 
              />
              <Button variant="contained" color="primary" onClick={agregarPasoMitigacion} sx={{ borderRadius: 0 }}>Agregar Paso</Button>
            </Box>
          </Box>

        </DialogContent>
        <DialogActions sx={{ p: 3, bgcolor: '#f9f9f9' }}>
          <Button onClick={() => setModalIncidenteAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cancelar</Button>
          <Button onClick={guardarIncidente} variant="contained" color="primary" sx={{ borderRadius: 0 }}>Guardar Incidente</Button>
        </DialogActions>
      </Dialog>

      {/* MODAL: ASISTENTE DE REPORTE ANCI */}
      <Dialog open={modalANCIAbierto} onClose={() => setModalANCIAbierto(false)} maxWidth="md" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: 'error.main', color: 'white', display: 'flex', alignItems: 'center', gap: 1 }}>
          <SendTimeExtensionIcon /> Asistente de Reporte Oficial ANCI
        </DialogTitle>
        <DialogContent sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 3 }}>
          <Alert severity="error" sx={{ borderRadius: 0 }}>
            Obligación Legal: Complete los indicadores técnicos para notificar a la Agencia Nacional de Ciberseguridad.
          </Alert>
          <TextField label="Indicadores de Compromiso (IOCs)" placeholder="Ej: Hashes, dominios, IPs atacantes..." fullWidth multiline rows={2} value={formANCI.ioc} onChange={e => setFormANCI({...formANCI, ioc: e.target.value})} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
          <TextField label="Vulnerabilidad Explotada / Vector de Ataque" fullWidth value={formANCI.vulnerabilidad} onChange={e => setFormANCI({...formANCI, vulnerabilidad: e.target.value})} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
          <TextField select label="Evaluación Inicial de Impacto" fullWidth value={formANCI.impacto} onChange={e => setFormANCI({...formANCI, impacto: e.target.value})} slotProps={{ input: { sx: { borderRadius: 0 } } }}>
            {['Sin impacto a operaciones', 'Degradación de servicios', 'Caída total de infraestructura'].map(opt => <MenuItem key={opt} value={opt}>{opt}</MenuItem>)}
          </TextField>
        </DialogContent>
        <DialogActions sx={{ p: 3, bgcolor: '#f9f9f9', justifyContent: 'space-between' }}>
          <Button onClick={() => setModalANCIAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cancelar</Button>
          <Button onClick={firmarYEnviarANCI} variant="contained" color="error" startIcon={<LockPersonIcon />} sx={{ borderRadius: 0 }}>Firmar y Enviar a ANCI</Button>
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
                  <ListItem key={i} sx={{ px: 0, borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <ListItemText 
                      primary={<Typography variant="body2" sx={{ fontWeight: 'bold', color: 'white', wordBreak: 'break-word' }}>{log.accion}</Typography>}
                      secondary={<Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', display: 'block', mt: 0.5 }}>{log.fecha} — Por: {log.usuario}</Typography>}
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