import * as React from 'react';
import { useState } from 'react';

import Box from '@mui/material/Box';
import AppBar from '@mui/material/AppBar';
import Avatar from '@mui/material/Avatar';
import Button from '@mui/material/Button';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import Toolbar from '@mui/material/Toolbar';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import ListItemText from '@mui/material/ListItemText';
import ListItemIcon from '@mui/material/ListItemIcon';
import Badge from '@mui/material/Badge'; 

import HelpIcon from '@mui/icons-material/Help';
import MenuIcon from '@mui/icons-material/Menu';
import NotificationsIcon from '@mui/icons-material/Notifications';
import SecurityIcon from '@mui/icons-material/Security';
import BugReportIcon from '@mui/icons-material/BugReport';
import GavelIcon from '@mui/icons-material/Gavel';
import FactCheckIcon from '@mui/icons-material/FactCheck';

import { useLocation, useNavigate } from 'react-router-dom';

const lightColor = 'rgba(255, 255, 255, 0.7)';

interface HeaderProps {
  onDrawerToggle: () => void;
}

// MOCK: Notificaciones con rutas asignadas
const MOCK_NOTIFICACIONES = [
  { 
    id: 1, texto: 'Nueva Ley Marco sincronizada. Requiere revisión.', 
    modulo: 'Fuentes', path: '/fuentes', 
    icon: <GavelIcon fontSize="small" color="primary" />, tiempo: 'Hace 2 horas' 
  },
  { 
    id: 2, texto: 'El reporte ANCI del incidente INC-2026-002 fue enviado.', 
    modulo: 'Incidentes', path: '/incidentes', 
    icon: <BugReportIcon fontSize="small" color="error" />, tiempo: 'Hace 5 horas' 
  },
  { 
    id: 3, texto: 'Verificación pendiente en la Matriz DOC-001.', 
    modulo: 'Seguimiento', path: '/seguimiento', 
    icon: <FactCheckIcon fontSize="small" color="warning" />, tiempo: 'Ayer' 
  }
];

export default function Header({ onDrawerToggle }: HeaderProps) {
  const location = useLocation();
  const navigate = useNavigate();

  // ESTADO DEL MENÚ EMERGENTE DE NOTIFICACIONES
  const [anchorElNotif, setAnchorElNotif] = useState<null | HTMLElement>(null);

  const abrirNotificaciones = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorElNotif(event.currentTarget);
  };

  const cerrarNotificaciones = () => {
    setAnchorElNotif(null);
  };

  const irANotificacion = (path: string) => {
    navigate(path);
    cerrarNotificaciones();
  };

  // TÍTULOS DINÁMICOS DEPENDIENDO DE LA RUTA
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
      case '/usuarios':
        return 'Administración de Usuarios';
      case '/auditorias':
        return 'Registro de Auditorías';
      default:
        return 'CiberCompliance';
    }
  };

  const renderActionButtons = () => {
    // Se retiró el botón de Exportar PDF de la vista de Seguimiento. 
    // Queda preparado el espacio por si a futuro necesitamos agregar acciones dinámicas en otras vistas.
    return null;
  };

  return (
    <Box sx={{ width: '100%', maxWidth: '100%', minWidth: 0, m: 0, p: 0, flexShrink: 0 }}>
      {/* =====================================================
          PRIMERA BARRA (Logo, Notificaciones y Usuario)
      ====================================================== */}
      <AppBar color="primary" position="static" elevation={0} sx={{ width: '100%', maxWidth: '100%', minWidth: 0, m: 0, p: 0, flexShrink: 0, boxSizing: 'border-box' }}>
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
            
            {/* BOTÓN DE NOTIFICACIONES CON BADGE */}
            <Grid>
              <Tooltip title="Alertas del Sistema">
                <IconButton color="inherit" onClick={abrirNotificaciones}>
                  <Badge badgeContent={MOCK_NOTIFICACIONES.length} color="error">
                    <NotificationsIcon />
                  </Badge>
                </IconButton>
              </Tooltip>
            </Grid>
            
            <Grid size="grow" sx={{ minWidth: 0 }} />
            
            <Grid>
              <Typography variant="body2" sx={{ color: lightColor, mr: 2, whiteSpace: 'nowrap' }}>
                Admin_Sistema
              </Typography>
            </Grid>
            
            {/* AVATAR CLICKABLE QUE LLEVA AL DASHBOARD */}
            <Grid>
              <Tooltip title="Ir al Centro de Comando">
                <IconButton color="inherit" sx={{ p: 0.5 }} onClick={() => navigate('/dashboard')}>
                  <Avatar src="/static/images/avatar/1.jpg" alt="Usuario" />
                </IconButton>
              </Tooltip>
            </Grid>
          </Grid>
        </Toolbar>
      </AppBar>

      {/* =====================================================
          MENÚ EMERGENTE DE NOTIFICACIONES (POPOVER)
      ====================================================== */}
      <Menu
        anchorEl={anchorElNotif}
        open={Boolean(anchorElNotif)}
        onClose={cerrarNotificaciones}
        PaperProps={{
          elevation: 4,
          sx: { mt: 1.5, width: 340, borderRadius: 0, border: '1px solid #e0e0e0' }
        }}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
      >
        <Box sx={{ px: 2, py: 1.5, borderBottom: '1px solid #e0e0e0', bgcolor: '#f5f5f5' }}>
          <Typography variant="subtitle2" fontWeight="bold">Notificaciones Recientes</Typography>
        </Box>
        
        {MOCK_NOTIFICACIONES.map((notif) => (
          <MenuItem 
            key={notif.id} 
            onClick={() => irANotificacion(notif.path)} 
            sx={{ py: 1.5, borderBottom: '1px solid #f0f0f0', whiteSpace: 'normal' }}
          >
            <ListItemIcon sx={{ mt: 0.5, alignSelf: 'flex-start' }}>
              {notif.icon}
            </ListItemIcon>
            <ListItemText 
              primary={<Typography variant="body2" sx={{ fontWeight: '500', lineHeight: 1.3 }}>{notif.texto}</Typography>}
              secondary={<Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>{notif.tiempo}</Typography>}
            />
          </MenuItem>
        ))}
        
        <Box sx={{ p: 1, textAlign: 'center', bgcolor: '#fafafa' }}>
          <Button size="small" onClick={cerrarNotificaciones} sx={{ borderRadius: 0 }}>Cerrar Panel</Button>
        </Box>
      </Menu>

      {/* =====================================================
          SEGUNDA BARRA (Título Dinámico y Acciones)
      ====================================================== */}
      <AppBar component="div" color="primary" position="static" elevation={0} sx={{ width: '100%', maxWidth: '100%', minWidth: 0, m: 0, p: 0, boxSizing: 'border-box', zIndex: 0 }}>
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