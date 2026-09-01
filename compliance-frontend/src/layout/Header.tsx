import * as React from 'react';
import AppBar from '@mui/material/AppBar';
import Avatar from '@mui/material/Avatar';
import Button from '@mui/material/Button';
import Grid from '@mui/material/Grid';
import HelpIcon from '@mui/icons-material/Help';
import IconButton from '@mui/material/IconButton';
import MenuIcon from '@mui/icons-material/Menu';
import NotificationsIcon from '@mui/icons-material/Notifications';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Toolbar from '@mui/material/Toolbar';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import SecurityIcon from '@mui/icons-material/Security';
// Importamos useLocation para saber en qué página estamos
import { useLocation } from 'react-router-dom';

const lightColor = 'rgba(255, 255, 255, 0.7)';

interface HeaderProps {
  onDrawerToggle: () => void;
}

export default function Header(props: HeaderProps) {
  const { onDrawerToggle } = props;
  const location = useLocation();

  // Función para determinar el título principal según la URL
  const getHeaderTitle = () => {
    switch (location.pathname) {
      case '/dashboard': return 'Dashboard Principal';
      case '/leyes': return 'Leyes y Decretos';
      case '/controles': return 'Matriz de Controles (DOC)';
      case '/evaluacion': return 'Autoevaluación de Cumplimiento';
      case '/incidentes': return 'Gestión de Incidentes ANCI';
      case '/arco': return 'Solicitudes Derechos ARCO';
      case '/usuarios': return 'Administración de Usuarios';
      case '/auditorias': return 'Registro de Auditorías';
      default: return 'CiberCompliance';
    }
  };

  // Función para renderizar las pestañas secundarias según la URL
  const renderTabs = () => {
    switch (location.pathname) {
      case '/incidentes':
        return (
          <Tabs value={0} textColor="inherit">
            <Tab label="Registrar Incidente" />
            <Tab label="Historial de Reportes" />
            <Tab label="En Mitigación" />
            <Tab label="Cerrados" />
          </Tabs>
        );
      case '/leyes':
        return (
          <Tabs value={0} textColor="inherit">
            <Tab label="Leyes Marco" />
            <Tab label="Decretos Supremos" />
            <Tab label="Resoluciones Exentas" />
          </Tabs>
        );
      case '/evaluacion':
        return (
          <Tabs value={0} textColor="inherit">
            <Tab label="Pendientes" />
            <Tab label="Completadas" />
            <Tab label="Histórico Anual" />
          </Tabs>
        );
      case '/arco':
        return (
          <Tabs value={0} textColor="inherit">
            <Tab label="Nuevas Solicitudes" />
            <Tab label="En Plazo Legal" />
            <Tab label="Vencidas" />
          </Tabs>
        );
      default:
        // Si no es ninguna de las anteriores, no mostramos pestañas extra
        return null; 
    }
  };

  // Función para renderizar botones de acción rápida según la URL
  const renderActionButtons = () => {
    if (location.pathname === '/incidentes') {
      return (
        <Button sx={{ borderColor: lightColor }} variant="outlined" color="inherit" size="small">
          Generar Reporte a ANCI
        </Button>
      );
    }
    if (location.pathname === '/evaluacion') {
      return (
        <Button sx={{ borderColor: lightColor }} variant="outlined" color="inherit" size="small">
          Exportar PDF CMF
        </Button>
      );
    }
    return null;
  };

  return (
    <React.Fragment>
      {/* PRIMERA BARRA: Logo y Perfil */}
      <AppBar color="primary" position="sticky" elevation={0}>
        <Toolbar>
          <Grid container spacing={1} sx={{ alignItems: 'center' }}>
            <Grid sx={{ display: { sm: 'none', xs: 'block' } }}>
              <IconButton color="inherit" aria-label="open drawer" onClick={onDrawerToggle} edge="start">
                <MenuIcon />
              </IconButton>
            </Grid>
            
            <Grid>
              <Typography variant="body1" sx={{ color: 'white', fontWeight: 'bold', mr: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                <SecurityIcon fontSize="small" /> CiberCompliance
              </Typography>
            </Grid>
            <Grid>
              <Tooltip title="Alertas del Sistema">
                <IconButton color="inherit">
                  <NotificationsIcon />
                </IconButton>
              </Tooltip>
            </Grid>
            
            <Grid size="grow" />
            
            <Grid>
              <Typography variant="body2" sx={{ color: lightColor, mr: 2 }}>
                Admin_Sistema
              </Typography>
            </Grid>
            <Grid>
              <IconButton color="inherit" sx={{ p: 0.5 }}>
                <Avatar src="/static/images/avatar/1.jpg" alt="Usuario" />
              </IconButton>
            </Grid>
          </Grid>
        </Toolbar>
      </AppBar>

      {/* SEGUNDA BARRA: Título dinámico de la sección */}
      <AppBar component="div" color="primary" position="static" elevation={0} sx={{ zIndex: 0 }}>
        <Toolbar>
          <Grid container spacing={1} sx={{ alignItems: 'center' }}>
            <Grid size="grow">
              <Typography variant="h5" component="h1" sx={{ color: 'inherit' }}>
                {getHeaderTitle()}
              </Typography>
            </Grid>
            <Grid>
              {renderActionButtons()}
            </Grid>
            <Grid>
              <Tooltip title="Ayuda sobre este módulo">
                <IconButton color="inherit">
                  <HelpIcon />
                </IconButton>
              </Tooltip>
            </Grid>
          </Grid>
        </Toolbar>
      </AppBar>

      {/* TERCERA BARRA: Pestañas dinámicas (solo si aplican) */}
      {renderTabs() && (
        <AppBar component="div" position="static" elevation={0} sx={{ zIndex: 0 }}>
          {renderTabs()}
        </AppBar>
      )}
    </React.Fragment>
  );
}