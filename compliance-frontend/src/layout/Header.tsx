import Box from '@mui/material/Box';
import AppBar from '@mui/material/AppBar';
import Avatar from '@mui/material/Avatar';
import Button from '@mui/material/Button';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import Toolbar from '@mui/material/Toolbar';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';

import HelpIcon from '@mui/icons-material/Help';
import MenuIcon from '@mui/icons-material/Menu';
import NotificationsIcon from '@mui/icons-material/Notifications';
import SecurityIcon from '@mui/icons-material/Security';

import { useLocation } from 'react-router-dom';

const lightColor = 'rgba(255, 255, 255, 0.7)';

interface HeaderProps {
  onDrawerToggle: () => void;
}

export default function Header({ onDrawerToggle }: HeaderProps) {
  const location = useLocation();

  // =========================================================
  // TÍTULOS ACTUALIZADOS A LAS NUEVAS RUTAS
  // =========================================================
  const getHeaderTitle = () => {
    switch (location.pathname) {
      case '/dashboard':
        return 'Dashboard Principal';
      case '/fuentes':
        return 'Documentación o Fuentes';
      case '/seguimiento':
        return 'Evaluación y Seguimiento de Normas';
      case '/incidentes':
        return 'Gestión de Incidentes ANCI';
      case '/arco':
        return 'Solicitudes Derechos ARCO';
      case '/usuarios':
        return 'Administración de Usuarios';
      case '/auditorias':
        return 'Registro de Auditorías';
      default:
        return 'CiberCompliance';
    }
  };

  // =========================================================
  // BOTONES CONTEXTUALES (Exportación de PDF)
  // =========================================================
  const renderActionButtons = () => {
    if (location.pathname === '/seguimiento') {
      return (
        <Button
          sx={{ borderColor: lightColor }}
          variant="outlined"
          color="inherit"
          size="small"
        >
          Exportar PDF de Cumplimiento
        </Button>
      );
    }
    return null;
  };

  return (
    <Box
      sx={{
        width: '100%', maxWidth: '100%', minWidth: 0, m: 0, p: 0, flexShrink: 0
      }}
    >
      {/* =====================================================
          PRIMERA BARRA (Logo y Usuario)
      ====================================================== */}
      <AppBar
        color="primary" position="static" elevation={0}
        sx={{ width: '100%', maxWidth: '100%', minWidth: 0, m: 0, p: 0, flexShrink: 0, boxSizing: 'border-box' }}
      >
        <Toolbar sx={{ width: '100%', maxWidth: '100%', minWidth: 0, boxSizing: 'border-box', px: { xs: 1, sm: 2 } }}>
          <Grid container spacing={1} sx={{ width: '100%', minWidth: 0, alignItems: 'center' }}>
            <Grid sx={{ display: { xs: 'block', sm: 'none' } }}>
              <IconButton color="inherit" aria-label="open drawer" onClick={onDrawerToggle} edge="start">
                <MenuIcon />
              </IconButton>
            </Grid>
            <Grid>
              <Typography variant="body1" sx={{ color: 'white', fontWeight: 'bold', mr: 2, display: 'flex', alignItems: 'center', gap: 1, whiteSpace: 'nowrap' }}>
                <SecurityIcon fontSize="small" /> CiberCompliance
              </Typography>
            </Grid>
            <Grid>
              <Tooltip title="Alertas del Sistema">
                <IconButton color="inherit"><NotificationsIcon /></IconButton>
              </Tooltip>
            </Grid>
            <Grid size="grow" sx={{ minWidth: 0 }} />
            <Grid>
              <Typography variant="body2" sx={{ color: lightColor, mr: 2, whiteSpace: 'nowrap' }}>Admin_Sistema</Typography>
            </Grid>
            <Grid>
              <IconButton color="inherit" sx={{ p: 0.5 }}>
                <Avatar src="/static/images/avatar/1.jpg" alt="Usuario" />
              </IconButton>
            </Grid>
          </Grid>
        </Toolbar>
      </AppBar>

      {/* =====================================================
          SEGUNDA BARRA (Título Dinámico y Acciones)
      ====================================================== */}
      <AppBar
        component="div" color="primary" position="static" elevation={0}
        sx={{ width: '100%', maxWidth: '100%', minWidth: 0, m: 0, p: 0, boxSizing: 'border-box', zIndex: 0 }}
      >
        <Toolbar sx={{ width: '100%', maxWidth: '100%', minWidth: 0, boxSizing: 'border-box', px: { xs: 2, sm: 3 } }}>
          <Grid container spacing={1} sx={{ width: '100%', minWidth: 0, alignItems: 'center' }}>
            <Grid size="grow" sx={{ minWidth: 0 }}>
              <Typography variant="h5" component="h1" sx={{ color: 'inherit', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {getHeaderTitle()}
              </Typography>
            </Grid>
            <Grid>{renderActionButtons()}</Grid>
            <Grid>
              <Tooltip title="Ayuda sobre este módulo">
                <IconButton color="inherit"><HelpIcon /></IconButton>
              </Tooltip>
            </Grid>
          </Grid>
        </Toolbar>
      </AppBar>
    </Box>
  );
}