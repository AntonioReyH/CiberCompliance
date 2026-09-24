import { 
  Box, 
  Typography, 
  Card, 
  CardContent, 
  Alert, 
  AlertTitle, 
  List, 
  ListItem, 
  ListItemText, 
  ListItemIcon, 
  Divider, 
  Chip,
  Button
} from '@mui/material';
import Grid from '@mui/material/Grid';
import SecurityIcon from '@mui/icons-material/Security';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import NotificationImportantIcon from '@mui/icons-material/NotificationImportant';
import DnsIcon from '@mui/icons-material/Dns';
import BugReportIcon from '@mui/icons-material/BugReport';
import PrivacyTipIcon from '@mui/icons-material/PrivacyTip';

export default function Content() {
  return (
    <Box
      sx={{
        width: '100%',
        minWidth: 0,
        minHeight: '100%',
        boxSizing: 'border-box',
      }}
    >
      
      {/* 1. SECCIÓN DE ALERTAS Y RECORDATORIOS (Feedback del Profesor) */}
      <Box sx={{ mb: 4 }}>
        <Alert severity="warning" icon={<NotificationImportantIcon fontSize="inherit" />} sx={{ mb: 2 }}>
          <AlertTitle><strong>Recordatorio Normativo Automático</strong></AlertTitle>
          La <strong>Autoevaluación Anual de Cumplimiento (CMF)</strong> se encuentra en estado "Pendiente". El plazo legal de entrega vence en 15 días. 
          <Button color="inherit" size="small" sx={{ ml: 2, textDecoration: 'underline' }}>Ir a evaluar</Button>
        </Alert>

      </Box>

      {/* 2. MÉTRICAS GENERALES (Lo primero que se debe ver al entrar) */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card elevation={2} sx={{ borderTop: '4px solid #f44336' }}>
            <CardContent>
              <Typography color="text.secondary" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <BugReportIcon color="error"/> Incidentes Activos
              </Typography>
              <Typography variant="h3" component="div">
                2
              </Typography>
              <Typography variant="body2" sx={{ mt: 1, color: 'text.secondary' }}>
                1 requiere reporte a la ANCI en menos de 3 hrs.
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid size={{ xs: 12, md: 4 }}>
          <Card elevation={2} sx={{ borderTop: '4px solid #ff9800' }}>
            <CardContent>
              <Typography color="text.secondary" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <PrivacyTipIcon color="warning"/> Solicitudes ARCO
              </Typography>
              <Typography variant="h3" component="div">
                14
              </Typography>
              <Typography variant="body2" sx={{ mt: 1, color: 'text.secondary' }}>
                3 próximas a vencer su plazo legal.
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <Card elevation={2} sx={{ borderTop: '4px solid #4caf50' }}>
            <CardContent>
              <Typography color="text.secondary" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <CheckCircleIcon color="success"/> Controles DOC
              </Typography>
              <Typography variant="h3" component="div">
                85%
              </Typography>
              <Typography variant="body2" sx={{ mt: 1, color: 'text.secondary' }}>
                Implementación de la matriz actual.
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* 3. TIMELINE DE EVENTOS RECIENTES (Visión general estilo Jira) */}
      <Card elevation={2}>
        <CardContent>
          <Typography variant="h6" color="primary" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
            <SecurityIcon /> Eventos Recientes del Sistema
          </Typography>
          <Divider />
          <List>
            <ListItem>
              <ListItemIcon>
                <WarningAmberIcon color="error" />
              </ListItemIcon>
              <ListItemText 
                primary="Nuevo Incidente Registrado: Intento de acceso no autorizado (Fuerza Bruta)" 
                secondary="Hace 15 minutos — Reportado por: Sistema SIEM Automatizado" 
              />
              <Chip label="Crítico" color="error" size="small" />
            </ListItem>
            <Divider component="li" />
            
            <ListItem>
              <ListItemIcon>
                <FactCheckIcon color="primary" />
              </ListItemIcon>
              <ListItemText 
                primary="Matriz de Controles Actualizada desde GitHub" 
                secondary="Hace 2 horas — Sincronización automática de normativas" 
              />
              <Chip label="Sistema" color="primary" size="small" variant="outlined" />
            </ListItem>
            <Divider component="li" />

            <ListItem>
              <ListItemIcon>
                <PrivacyTipIcon color="warning" />
              </ListItemIcon>
              <ListItemText 
                primary="Solicitud ARCO (Cancelación de Datos) asignada a revisión legal" 
                secondary="Hace 5 horas — Asignado a: María González (Encargada CSIRT)" 
              />
              <Chip label="En Proceso" color="warning" size="small" />
            </ListItem>
          </List>
          
          <Box sx={{ textAlign: 'center', mt: 2 }}>
            <Button variant="outlined" size="small">Ver Registro Completo de Auditoría</Button>
          </Box>
        </CardContent>
      </Card>

      {/* 4. ALERTA DE ESTADO DE RESILIENCIA DEL SISTEMA (Feedback del Profesor) */}
      <Box>
        <Alert severity="info" icon={<DnsIcon fontSize="inherit" />}>
          <AlertTitle><strong>Estado de Resiliencia del Sistema</strong></AlertTitle>
        El nodo principal de CiberCompliance está <strong>Operativo (Alta Disponibilidad)</strong>. Los respaldos inmutables están sincronizados. Preparado para operar en modo "Isla" en caso de caída de la red corporativa.
        </Alert>
      </Box>
      
    </Box>
  );
}