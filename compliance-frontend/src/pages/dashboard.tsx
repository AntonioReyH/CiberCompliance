import { useState } from 'react';
import { 
  Box, Paper, Typography, Grid, Button, Alert, Chip, 
  List, ListItem, ListItemText, ListItemIcon, Divider, IconButton, Tooltip 
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import AssignmentLateIcon from '@mui/icons-material/AssignmentLate';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import BugReportIcon from '@mui/icons-material/BugReport';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import ApiIcon from '@mui/icons-material/Api';
import api from '../api/axios'; // Manteniendo tu importación original

// Mocks de verificaciones delegadas al usuario actual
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

// Mocks de notificaciones generales del sistema
const MOCK_NOTIFICACIONES = [
  { id: 1, texto: 'Nueva Ley Marco de Ciberseguridad sincronizada. Requiere revisión.', tiempo: 'Hace 2 horas', tipo: 'info' },
  { id: 2, texto: 'El reporte ANCI del incidente INC-2026-002 fue enviado con éxito.', tiempo: 'Hace 5 horas', tipo: 'success' },
  { id: 3, texto: 'Alerta SIEM: 3 Tareas validadas automáticamente.', tiempo: 'Ayer', tipo: 'info' }
];

export default function Dashboard() {
  const navigate = useNavigate();
  
  // En un entorno real, estos valores vendrían del Contexto de Autenticación o JWT
  const username = localStorage.getItem('username') || 'Usuario Activo';
  const role = localStorage.getItem('role_asignado') || 'Operador_Desconocido';
  
  const [mensajeApi, setMensajeApi] = useState<string | null>(null);
  const [errorApi, setErrorApi] = useState<string | null>(null);

  const handleLogout = () => {
    localStorage.clear();
    navigate('/');
  };

  // --- MANTENIENDO TUS FUNCIONES ORIGINALES DE PRUEBA API ---
  const probarLeyes = async () => {
    try {
      const response = await api.get('/leyes/marcos');
      setMensajeApi(response.data.mensaje); setErrorApi(null);
    } catch (err: any) {
      setErrorApi('Error al obtener leyes. Verifique la conexión al backend.'); setMensajeApi(null);
    }
  };

  const probarIncidente = async () => {
    try {
      const response = await api.post('/incidentes/reportar');
      setMensajeApi(response.data.mensaje); setErrorApi(null);
    } catch (err: any) {
      if (err.response?.status === 403) setErrorApi('Acceso Denegado por CASL: Tu rol no tiene permisos para esto.');
      else setErrorApi('No autorizado. ¿Falta el token de sesión?');
      setMensajeApi(null);
    }
  };

  const getUrgenciaColor = (urgencia: string) => {
    return urgencia === 'Alta' ? 'error.main' : 'warning.main';
  };

  return (
    <Box sx={{ width: '100%', height: '100vh', display: 'flex', flexDirection: 'column', overflowY: 'auto', bgcolor: '#f4f6f8' }}>
      
      {/* HEADER DEL DASHBOARD */}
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

      {/* ÁREA DE CONTENIDO (GRID) */}
      <Box sx={{ p: 4, flexGrow: 1 }}>
        <Grid container spacing={4}>
          
          {/* COLUMNA IZQUIERDA: VERIFICACIONES REQUERIDAS (PRIORIDAD ALTA) */}
          <Grid item xs={12} md={8}>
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
                  <Paper key={verif.id} elevation={0} sx={{ p: 3, borderRadius: 0, border: '1px solid #e0e0e0', borderLeft: `5px solid`, borderLeftColor: getUrgenciaColor(verif.urgencia), display: 'flex', justifyContent: 'space-between', alignItems: 'center', transition: 'box-shadow 0.2s', '&:hover': { boxShadow: '0 4px 12px rgba(0,0,0,0.05)' } }}>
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
                        <Button 
                          variant="contained" 
                          color="primary" 
                          endIcon={<ArrowForwardIcon />} 
                          sx={{ borderRadius: 0, whiteSpace: 'nowrap' }}
                          onClick={() => navigate(verif.modulo === 'Gestión de Incidentes' ? '/incidentes' : '/seguimiento')}
                        >
                          Ir a Revisar
                        </Button>
                      </Tooltip>
                    </Box>
                  </Paper>
                ))}
              </Box>
            )}
          </Grid>

          {/* COLUMNA DERECHA: NOTIFICACIONES Y DIAGNÓSTICO */}
          <Grid item xs={12} md={4}>
            
            {/* PANEL DE NOTIFICACIONES GLOBALES */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
              <NotificationsActiveIcon color="primary" fontSize="medium" />
              <Typography variant="h6" sx={{ fontWeight: 'bold' }}>Notificaciones</Typography>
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

            {/* PANEL RESTAURADO: DIAGNÓSTICO API Y CASL */}
            <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: 'text.secondary', textTransform: 'uppercase', mb: 2 }}>
              Diagnóstico de Sistema (Dev)
            </Typography>
            
            <Paper elevation={0} sx={{ p: 3, borderRadius: 0, border: '1px dashed #ccc', bgcolor: 'rgba(0,0,0,0.02)' }}>
              <Typography variant="body2" sx={{ mb: 2 }}>
                Panel de pruebas para verificar la conectividad del Backend y las políticas de acceso (CASL).
              </Typography>
              
              {mensajeApi && <Alert severity="success" sx={{ mb: 2, borderRadius: 0, '& .MuiAlert-message': { fontSize: '0.85rem' } }}>{mensajeApi}</Alert>}
              {errorApi && <Alert severity="error" sx={{ mb: 2, borderRadius: 0, '& .MuiAlert-message': { fontSize: '0.85rem' } }}>{errorApi}</Alert>}

              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                <Button variant="outlined" color="primary" startIcon={<ApiIcon />} onClick={probarLeyes} sx={{ borderRadius: 0, justifyContent: 'flex-start' }}>
                  Test Ruta Pública (Leyes)
                </Button>
                <Button variant="outlined" color="warning" startIcon={<ApiIcon />} onClick={probarIncidente} sx={{ borderRadius: 0, justifyContent: 'flex-start' }}>
                  Test Ruta Protegida (Incidente)
                </Button>
              </Box>
            </Paper>

          </Grid>
        </Grid>
      </Box>
    </Box>
  );
}