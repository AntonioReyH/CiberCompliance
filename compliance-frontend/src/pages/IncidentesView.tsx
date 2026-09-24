import { useState } from 'react';
import { 
  Box, Paper, Typography, Table, TableBody, TableCell, TableContainer, 
  TableHead, TableRow, Chip, IconButton, Tooltip, TextField, 
  InputAdornment, Button, Drawer, List, ListItem, 
  ListItemText, Divider, Dialog, DialogTitle, DialogContent, DialogActions,
  MenuItem
} from '@mui/material';
import BugReportIcon from '@mui/icons-material/BugReport';
import SearchIcon from '@mui/icons-material/Search';
import ManageSearchIcon from '@mui/icons-material/ManageSearch';
import EditIcon from '@mui/icons-material/Edit';
import SendIcon from '@mui/icons-material/Send';
import HistoryIcon from '@mui/icons-material/History';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';

interface Incidente {
  id: string;
  tipo: string;
  descripcion: string;
  nivel: 'Crítico' | 'Muy Alto' | 'Alto' | 'Medio' | 'Bajo';
  estado: 'Registrado' | 'En Mitigación' | 'Reportado ANCI' | 'Cerrado';
  fechaDeteccion: string;
  logs: { fecha: string; usuario: string; accion: string }[];
}

const MOCK_INCIDENTES: Incidente[] = [
  {
    id: 'INC-2026-001', tipo: 'Intento de Intrusión (Fuerza Bruta)', descripcion: 'Múltiples intentos de acceso fallidos al servidor principal.',
    nivel: 'Alto', estado: 'En Mitigación', fechaDeteccion: '2026-09-20 14:30',
    logs: [{ fecha: '2026-09-20 14:30', usuario: 'SIEM_Auto', accion: 'Incidente detectado automáticamente' }]
  },
  {
    id: 'INC-2026-002', tipo: 'Phishing', descripcion: 'Envío de correos fraudulentos suplantando a la gerencia.',
    nivel: 'Medio', estado: 'Reportado ANCI', fechaDeteccion: '2026-09-18 09:15',
    logs: [{ fecha: '2026-09-18 10:00', usuario: 'Admin_Sistema', accion: 'Reporte enviado a la ANCI' }]
  }
];

export default function IncidentesView() {
  const [searchTerm, setSearchTerm] = useState('');
  const [incidentes, setIncidentes] = useState<Incidente[]>(MOCK_INCIDENTES);
  
  const [drawerAbierto, setDrawerAbierto] = useState(false);
  const [incidenteSel, setIncidenteSel] = useState<Incidente | null>(null);

  const [modalAbierto, setModalAbierto] = useState(false);
  const [incidenteEdit, setIncidenteEdit] = useState<Incidente | null>(null);

  const guardarEdicion = () => {
    if (incidenteEdit) {
      setIncidentes(prev => prev.map(i => i.id === incidenteEdit.id ? {
        ...incidenteEdit,
        logs: [...i.logs, { fecha: new Date().toLocaleString('es-CL'), usuario: 'Admin_Sistema', accion: `Estado actualizado a: ${incidenteEdit.estado}` }]
      } : i));
      setModalAbierto(false);
    }
  };

  const getNivelColor = (nivel: string) => {
    switch (nivel) {
      case 'Crítico': return 'error';
      case 'Muy Alto': return 'error';
      case 'Alto': return 'warning';
      case 'Medio': return 'info';
      case 'Bajo': return 'success';
      default: return 'default';
    }
  };

  return (
    <Box sx={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Paper elevation={0} sx={{ p: 3, flexGrow: 1, borderRadius: 0, border: '1px solid #e0e0e0', display: 'flex', flexDirection: 'column' }}>
        
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
          <Box>
            <Typography variant="h5" color="primary" sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 'bold' }}>
              <BugReportIcon sx={{ borderRadius: 0 }} /> Gestión de Incidentes de Ciberseguridad
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Registro, mitigación y trazabilidad para reportes a la ANCI.
            </Typography>
          </Box>
          <Button variant="contained" color="error" startIcon={<WarningAmberIcon />} sx={{ borderRadius: 0 }}>
            Declarar Nuevo Incidente
          </Button>
        </Box>

        <Box sx={{ display: 'flex', mb: 3 }}>
          <TextField size="small" placeholder="Buscar incidente..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} sx={{ flexGrow: 1, maxWidth: 500, '& .MuiOutlinedInput-root': { borderRadius: 0 } }} slotProps={{ input: { startAdornment: (<InputAdornment position="start"><SearchIcon color="action" /></InputAdornment>) } }} />
        </Box>

        <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid rgba(0,0,0,0.1)', borderRadius: 0, flexGrow: 1 }}>
          <Table stickyHeader>
            <TableHead>
              <TableRow>
                <TableCell width="15%"><strong>ID / Fecha</strong></TableCell>
                <TableCell width="30%"><strong>Tipo de Incidente</strong></TableCell>
                <TableCell width="15%"><strong>Nivel de Impacto</strong></TableCell>
                <TableCell width="20%"><strong>Estado Actual</strong></TableCell>
                <TableCell width="20%" align="center"><strong>Acciones</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {incidentes.map((inc) => (
                <TableRow key={inc.id} hover>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 'bold' }}>{inc.id}</Typography>
                    <Typography variant="caption" color="text.secondary">{inc.fechaDeteccion}</Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 'bold' }}>{inc.tipo}</Typography>
                    <Typography variant="caption" sx={{ display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 300 }}>{inc.descripcion}</Typography>
                  </TableCell>
                  <TableCell>
                    <Chip label={inc.nivel} color={getNivelColor(inc.nivel) as any} size="small" sx={{ borderRadius: 0, fontWeight: 'bold' }} />
                  </TableCell>
                  <TableCell>
                    <Chip label={inc.estado} variant={inc.estado === 'Cerrado' ? 'outlined' : 'filled'} size="small" sx={{ borderRadius: 0 }} />
                  </TableCell>
                  <TableCell align="center">
                    <Tooltip title="Actualizar Estado">
                      <IconButton color="secondary" onClick={() => { setIncidenteEdit({ ...inc }); setModalAbierto(true); }} sx={{ borderRadius: 1 }}>
                        <EditIcon />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Ver Trazabilidad Forense">
                      <IconButton color="primary" onClick={() => { setIncidenteSel(inc); setDrawerAbierto(true); }} sx={{ borderRadius: 1 }}>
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

      {/* Modal de Edición */}
      <Dialog open={modalAbierto} onClose={() => setModalAbierto(false)} maxWidth="sm" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: '#101F33', color: 'white' }}>Actualizar Estado del Incidente</DialogTitle>
        <DialogContent sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 3 }}>
          {incidenteEdit && (
            <>
              <TextField select label="Estado" fullWidth value={incidenteEdit.estado} onChange={(e) => setIncidenteEdit({ ...incidenteEdit, estado: e.target.value as any })} slotProps={{ input: { sx: { borderRadius: 0 } } }}>
                {['Registrado', 'En Mitigación', 'Reportado ANCI', 'Cerrado'].map(est => (
                  <MenuItem key={est} value={est}>{est}</MenuItem>
                ))}
              </TextField>
              <TextField label="Notas de Mitigación" fullWidth multiline rows={3} placeholder="Describa las acciones tomadas..." slotProps={{ input: { sx: { borderRadius: 0 } } }} />
            </>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 3, bgcolor: '#f9f9f9' }}>
          <Button onClick={() => setModalAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cancelar</Button>
          <Button onClick={guardarEdicion} variant="contained" color="primary" startIcon={<SendIcon />} sx={{ borderRadius: 0 }}>Guardar y Registrar</Button>
        </DialogActions>
      </Dialog>

      {/* Drawer de Trazabilidad */}
      <Drawer anchor="right" open={drawerAbierto} onClose={() => setDrawerAbierto(false)}>
        <Box sx={{ width: 450, p: 4, bgcolor: '#101F33', color: 'white', height: '100%' }}>
          {incidenteSel && (
            <>
              <Typography variant="h6" color="primary.light" sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}><HistoryIcon /> Trazabilidad Forense</Typography>
              <Chip label={incidenteSel.id} color="error" sx={{ mb: 2, borderRadius: 0 }} />
              <Typography variant="body2" sx={{ mb: 3 }}><strong>Tipo:</strong> {incidenteSel.tipo}</Typography>
              <Divider sx={{ mb: 3, borderColor: 'rgba(255,255,255,0.2)' }} />
              <List sx={{ p: 0 }}>
                {[...incidenteSel.logs].reverse().map((log, idx) => (
                  <ListItem key={idx} sx={{ borderBottom: '1px solid rgba(255,255,255,0.05)', px: 0, pb: 2 }}>
                    <ListItemText primary={<Typography variant="body2" sx={{ fontWeight: 'bold' }}>{log.accion}</Typography>} secondary={<Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)' }}>{log.fecha} — {log.usuario}</Typography>} />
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