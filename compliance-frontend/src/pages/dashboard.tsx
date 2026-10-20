
import { 
  Box, Paper, Typography, Grid, Button, Alert, Chip, 
  List, ListItem, ListItemText, Divider, Tooltip 
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import AssignmentLateIcon from '@mui/icons-material/AssignmentLate';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import BugReportIcon from '@mui/icons-material/BugReport';
import FactCheckIcon from '@mui/icons-material/FactCheck';

const MOCK_VERIFICACIONES = [
  {
    id: 'V-001', modulo: 'Gestión de Incidentes', referencia: 'INC-2026-001',
    tarea: 'Bloquear IP atacante en el Firewall',
    solicitante: 'Admin_Sistema', fechaAsignacion: '2026-10-15 09:30',
    urgencia: 'Alta', icono: <BugReportIcon color="error" />
  },
  {
    id: 'V-002', modulo: 'Matriz DOC', referencia: 'DOC-001',
    tarea: 'Verificar puertos cerrados en reglas de Firewall perimetral',
    solicitante: 'Oficial_Ciberseguridad', fechaAsignacion: '2026-10-14 16:00',
    urgencia: 'Media', icono: <FactCheckIcon color="warning" />
  }
];

const MOCK_NOTIFICACIONES = [
  { id: 1, texto: 'Nueva Ley Marco de Ciberseguridad sincronizada. Requiere revisión.', tiempo: 'Hace 2 horas', tipo: 'info' },
  { id: 2, texto: 'El reporte ANCI del incidente INC-2026-002 fue enviado con éxito.', tiempo: 'Hace 5 horas', tipo: 'success' },
  { id: 3, texto: 'Alerta SIEM: 3 Tareas validadas automáticamente.', tiempo: 'Ayer', tipo: 'info' }
];

export default function Dashboard() {
  const navigate = useNavigate();
  const username = localStorage.getItem('username') || 'Usuario Activo';
  const role = localStorage.getItem('role_asignado') || 'Operador_Desconocido';
  
  const handleLogout = () => {
    localStorage.clear();
    navigate('/');
  };

  const getUrgenciaColor = (urgencia: string) => urgencia === 'Alta' ? 'error.main' : 'warning.main';

  return (
    <Box sx={{ width: '100%', height: '100vh', display: 'flex', flexDirection: 'column', overflowY: 'auto', bgcolor: '#f4f6f8' }}>
      <Box sx={{ p: 4, bgcolor: '#101F33', color: 'white' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 1 }}>Hola, {username}</Typography>
            <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.7)' }}>
              Bienvenido al Centro de Comando. Tu nivel de acceso actual es: <strong>{role}</strong>
            </Typography>
          </Box>
          <Button variant="outlined" color="error" onClick={handleLogout} sx={{ borderRadius: 0, borderColor: 'rgba(211,47,47,0.5)', color: '#ffcdd2' }}>
            Cerrar Sesión
          </Button>
        </Box>
      </Box>

      <Box sx={{ p: 4, flexGrow: 1 }}>
        <Grid container spacing={4}>
          <Grid size={{ xs: 12, md: 8 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
              <AssignmentLateIcon color="error" fontSize="large" />
              <Typography variant="h6" sx={{ fontWeight: 'bold' }}>Centro de Verificaciones Asignadas</Typography>
            </Box>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Tareas, controles e incidentes que requieren tu validación y firma técnica para poder avanzar.
            </Typography>

            {MOCK_VERIFICACIONES.length === 0 ? (
              <Alert severity="success" sx={{ borderRadius: 0 }}>No tienes verificaciones pendientes en este momento.</Alert>
            ) : (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {MOCK_VERIFICACIONES.map((verif) => (
                  <Paper key={verif.id} elevation={0} sx={{ p: 3, borderRadius: 0, border: '1px solid #e0e0e0', borderLeft: `5px solid`, borderLeftColor: getUrgenciaColor(verif.urgencia), display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start' }}>
                      <Box sx={{ mt: 0.5 }}>{verif.icono}</Box>
                      <Box>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                          <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>{verif.referencia}</Typography>
                          <Chip label={verif.modulo} size="small" variant="outlined" sx={{ borderRadius: 0, height: 20, fontSize: '0.7rem' }} />
                          <Chip label={`Urgencia: ${verif.urgencia}`} size="small" color={verif.urgencia === 'Alta' ? 'error' : 'warning'} sx={{ borderRadius: 0, height: 20, fontSize: '0.7rem' }} />
                        </Box>
                        <Typography variant="body1" sx={{ mb: 1 }}><strong>Acción Requerida:</strong> {verif.tarea}</Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                          Solicitado por: <strong>{verif.solicitante}</strong> — {verif.fechaAsignacion}
                        </Typography>
                      </Box>
                    </Box>
                    <Box>
                      <Tooltip title={`Ir al módulo de ${verif.modulo} para revisar`}>
                        <Button variant="contained" color="primary" endIcon={<ArrowForwardIcon />} sx={{ borderRadius: 0, whiteSpace: 'nowrap' }} onClick={() => navigate(verif.modulo === 'Gestión de Incidentes' ? '/incidentes' : '/seguimiento')}>
                          Ir a Revisar
                        </Button>
                      </Tooltip>
                    </Box>
                  </Paper>
                ))}
              </Box>
            )}
          </Grid>

          <Grid size={{ xs: 12, md: 4 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
              <NotificationsActiveIcon color="primary" fontSize="medium" />
              <Typography variant="h6" sx={{ fontWeight: 'bold' }}>Notificaciones Generales</Typography>
            </Box>
            <Paper elevation={0} sx={{ borderRadius: 0, border: '1px solid #e0e0e0', mb: 4 }}>
              <List disablePadding>
                {MOCK_NOTIFICACIONES.map((notif, index) => (
                  <Box key={notif.id}>
                    <ListItem sx={{ py: 2, px: 3, alignItems: 'flex-start' }}>
                      <ListItemText 
                        primary={<Typography variant="body2" sx={{ fontWeight: '500' }}>{notif.texto}</Typography>}
                        secondary={<Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>{notif.tiempo}</Typography>}
                      />
                    </ListItem>
                    {index < MOCK_NOTIFICACIONES.length - 1 && <Divider />}
                  </Box>
                ))}
              </List>
              <Box sx={{ p: 1, bgcolor: '#f9f9f9', textAlign: 'center', borderTop: '1px solid #e0e0e0' }}>
                <Button size="small" color="primary" sx={{ borderRadius: 0 }}>Ver todo el historial</Button>
              </Box>
            </Paper>
          </Grid>

        </Grid>
      </Box>
    </Box>
  );
}