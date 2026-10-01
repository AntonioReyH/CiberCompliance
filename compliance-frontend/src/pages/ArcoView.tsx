import { useState } from 'react';
import { 
  Box, Paper, Typography, Table, TableBody, TableCell, TableContainer, 
  TableHead, TableRow, Chip, IconButton, Tooltip, TextField, 
  InputAdornment, Button, Drawer, List, ListItem, ListItemText, 
  Divider, Dialog, DialogTitle, DialogContent, DialogActions, MenuItem
} from '@mui/material';
import PrivacyTipIcon from '@mui/icons-material/PrivacyTip';
import SearchIcon from '@mui/icons-material/Search';
import RuleIcon from '@mui/icons-material/Rule';
import FilterListIcon from '@mui/icons-material/FilterList';
import HistoryIcon from '@mui/icons-material/History';
import AddIcon from '@mui/icons-material/Add';

interface LogItem { fecha: string; usuario: string; accion: string; }

interface SolicitudARCO {
  id: string;
  tipo: 'Acceso' | 'Rectificación' | 'Cancelación' | 'Oposición';
  solicitante: string;
  fechaIngreso: string;
  plazo: string;
  estado: 'Nueva Solicitud' | 'En Plazo Legal' | 'Vencida' | 'Cerrada';
  logs: LogItem[];
}

const MOCK_ARCO: SolicitudARCO[] = [
  { 
    id: 'ARCO-042', tipo: 'Cancelación', solicitante: 'Juan Pérez (RUT 18.XXX.XXX-X)', 
    fechaIngreso: '2026-09-20', plazo: '2026-10-05', estado: 'En Plazo Legal',
    logs: [{ fecha: '2026-09-20 10:00', usuario: 'Portal_Ciudadano', accion: 'Ingreso automático de solicitud.' }]
  },
  { 
    id: 'ARCO-043', tipo: 'Acceso', solicitante: 'María Gómez (RUT 15.XXX.XXX-X)', 
    fechaIngreso: '2026-08-10', plazo: '2026-08-25', estado: 'Vencida',
    logs: [{ fecha: '2026-08-10 11:30', usuario: 'Admin_Sistema', accion: 'Solicitud manual ingresada por call center.' }]
  }
];

export default function ArcoView() {
  const [solicitudes, setSolicitudes] = useState<SolicitudARCO[]>(MOCK_ARCO);
  
  // ESTADOS DE FILTRO Y BÚSQUEDA
  const [searchTerm, setSearchTerm] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('Todas');

  // ESTADOS DEL DRAWER
  const [drawerAbierto, setDrawerAbierto] = useState(false);
  const [solicitudSel, setSolicitudSel] = useState<SolicitudARCO | null>(null);

  // ESTADOS DEL MODAL DE EDICIÓN
  const [modalAbierto, setModalAbierto] = useState(false);
  const [formSol, setFormSol] = useState<Partial<SolicitudARCO>>({});

  const abrirEdicion = (sol: SolicitudARCO) => {
    setFormSol(JSON.parse(JSON.stringify(sol)));
    setModalAbierto(true);
  };

  const guardarEdicion = () => {
    if (formSol.id) {
      setSolicitudes(prev => prev.map(s => s.id === formSol.id ? { 
        ...formSol, 
        logs: [{ fecha: new Date().toLocaleString('es-CL'), usuario: 'Fiscalía_Interna', accion: `Estado actualizado a: ${formSol.estado}` }, ...(formSol.logs || [])] 
      } as SolicitudARCO : s));
      setModalAbierto(false);
    }
  };

  const getEstadoColor = (estado: string) => {
    switch (estado) {
      case 'Nueva Solicitud': return 'info';
      case 'En Plazo Legal': return 'warning';
      case 'Vencida': return 'error';
      case 'Cerrada': return 'success';
      default: return 'default';
    }
  };

  // LÓGICA DE FILTRADO COMBINADA
  const solicitudesFiltradas = solicitudes.filter(sol => {
    const coincideEstado = filtroEstado === 'Todas' || sol.estado === filtroEstado;
    const coincideBusqueda = sol.id.toLowerCase().includes(searchTerm.toLowerCase()) || sol.solicitante.toLowerCase().includes(searchTerm.toLowerCase());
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
                <PrivacyTipIcon sx={{ borderRadius: 0 }} /> Solicitudes de Derechos ARCO
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Gestión de Acceso, Rectificación, Cancelación y Oposición de datos personales.
              </Typography>
            </Box>
            <Button variant="outlined" color="primary" startIcon={<AddIcon />} sx={{ borderRadius: 0 }}>
              Registrar Solicitud Manual
            </Button>
          </Box>
        </Box>

        {/* ÁREA DE TRABAJO */}
        <Box sx={{ p: 3, flexGrow: 1, bgcolor: '#fbfbfb' }}>
          
          {/* BARRA DE BÚSQUEDA Y FILTROS UNIFICADA */}
          <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
            <TextField 
              size="small" placeholder="Buscar por ID o solicitante..." 
              value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} 
              sx={{ flexGrow: 1, maxWidth: 500, '& .MuiOutlinedInput-root': { borderRadius: 0 } }} 
              slotProps={{ input: { startAdornment: (<InputAdornment position="start"><SearchIcon color="action" /></InputAdornment>) } }} 
            />
            <TextField 
              select size="small" value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)} 
              sx={{ width: 250, '& .MuiOutlinedInput-root': { borderRadius: 0 } }} 
              slotProps={{ input: { startAdornment: (<FilterListIcon sx={{ mr: 1, color: 'action.active' }} />) } }}
            >
              {['Todas', 'Nueva Solicitud', 'En Plazo Legal', 'Vencida', 'Cerrada'].map(est => <MenuItem key={est} value={est}>{est}</MenuItem>)}
            </TextField>
          </Box>

          <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid rgba(0,0,0,0.1)', borderRadius: 0 }}>
            <Table size="small">
              <TableHead sx={{ bgcolor: '#f5f5f5' }}>
                <TableRow>
                  <TableCell><strong>ID Solicitud</strong></TableCell>
                  <TableCell><strong>Tipo de Derecho</strong></TableCell>
                  <TableCell><strong>Solicitante (Titular)</strong></TableCell>
                  <TableCell><strong>Plazo Legal (SLA)</strong></TableCell>
                  <TableCell><strong>Estado</strong></TableCell>
                  <TableCell align="center"><strong>Acciones</strong></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {solicitudesFiltradas.map((req) => (
                  <TableRow key={req.id} hover>
                    <TableCell><Typography variant="body2" sx={{ fontWeight: 'bold' }}>{req.id}</Typography></TableCell>
                    <TableCell>{req.tipo}</TableCell>
                    <TableCell>{req.solicitante}</TableCell>
                    <TableCell>
                      <Typography variant="body2" color={req.estado === 'Vencida' ? 'error' : 'text.primary'}>{req.plazo}</Typography>
                    </TableCell>
                    <TableCell>
                      <Chip label={req.estado} color={getEstadoColor(req.estado) as any} size="small" sx={{ borderRadius: 0, fontWeight: 'bold' }} />
                    </TableCell>
                    <TableCell align="center">
                      <Tooltip title="Evaluar y Cambiar Estado">
                        <IconButton color="secondary" onClick={() => abrirEdicion(req)} sx={{ borderRadius: 0 }}><RuleIcon /></IconButton>
                      </Tooltip>
                      <Tooltip title="Ver Trazabilidad ARCO">
                        <IconButton color="primary" onClick={() => { setSolicitudSel(req); setDrawerAbierto(true); }} sx={{ borderRadius: 0 }}><HistoryIcon /></IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      </Paper>

      {/* MODAL DE EDICIÓN DE ESTADO ARCO */}
      <Dialog open={modalAbierto} onClose={() => setModalAbierto(false)} maxWidth="sm" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: '#101F33', color: 'white' }}>Gestión de Solicitud: {formSol.id}</DialogTitle>
        <DialogContent sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 3 }}>
          <TextField label="Solicitante" fullWidth value={formSol.solicitante || ''} disabled slotProps={{ input: { sx: { borderRadius: 0 } } }} />
          <TextField select label="Estado de la Solicitud" fullWidth value={formSol.estado || 'Nueva Solicitud'} onChange={(e) => setFormSol({ ...formSol, estado: e.target.value as any })} slotProps={{ input: { sx: { borderRadius: 0 } } }}>
            {['Nueva Solicitud', 'En Plazo Legal', 'Vencida', 'Cerrada'].map(est => <MenuItem key={est} value={est}>{est}</MenuItem>)}
          </TextField>
        </DialogContent>
        <DialogActions sx={{ p: 3, bgcolor: '#f9f9f9' }}>
          <Button onClick={() => setModalAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cancelar</Button>
          <Button onClick={guardarEdicion} variant="contained" color="primary" sx={{ borderRadius: 0 }}>Guardar Estado</Button>
        </DialogActions>
      </Dialog>

      {/* DRAWER: TRAZABILIDAD ARCO */}
      <Drawer anchor="right" open={drawerAbierto} onClose={() => setDrawerAbierto(false)} sx={{ '& .MuiDrawer-paper': { width: { xs: '100%', sm: 600 }, maxWidth: '100%' } }}>
        <Box sx={{ width: '100%', p: 4, bgcolor: '#101F33', color: 'white', height: '100%', overflowY: 'auto' }}>
          {solicitudSel && (
            <>
              <Typography variant="h6" color="primary.light" sx={{ mb: 3 }}><HistoryIcon sx={{ verticalAlign: 'middle', mr: 1 }} /> Trazabilidad ARCO</Typography>
              <Typography variant="body2" sx={{ mb: 4, wordBreak: 'break-word' }}><strong>Registro ID:</strong> {solicitudSel.id}</Typography>
              <Divider sx={{ mb: 3, borderColor: 'rgba(255,255,255,0.2)' }} />
              <List disablePadding>
                {solicitudSel.logs.map((log, i) => (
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