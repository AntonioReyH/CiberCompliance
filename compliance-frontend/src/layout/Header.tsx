
import { useState } from 'react';

import Box from '@mui/material/Box';
import AppBar from '@mui/material/AppBar';
import Avatar from '@mui/material/Avatar';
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
import BuildIcon from '@mui/icons-material/Build';

import { useLocation, useNavigate } from 'react-router-dom';

const lightColor = 'rgba(255, 255, 255, 0.7)';

interface HeaderProps {
  onDrawerToggle: () => void;
}

const MOCK_NOTIFICACIONES = [
  { id: 1, texto: 'Nueva Ley Marco sincronizada. Requiere revisión.', path: '/fuentes', icon: <GavelIcon fontSize="small" color="primary" />, tiempo: 'Hace 2 horas' },
  { id: 2, texto: 'Reporte ANCI emitido listo para despacho manual.', path: '/incidentes', icon: <BugReportIcon fontSize="small" color="warning" />, tiempo: 'Hace 5 horas' },
  { id: 3, texto: 'Verificación técnica requerida en hito de Firewall DOC-001.', path: '/seguimiento', icon: <FactCheckIcon fontSize="small" color="error" />, tiempo: 'Ayer' }
];

export default function Header({ onDrawerToggle }: HeaderProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [anchorElNotif, setAnchorElNotif] = useState<null | HTMLElement>(null);

  const getHeaderTitle = () => {
    switch (location.pathname) {
      case '/dashboard': return 'Dashboard Principal';
      case '/fuentes': return 'Documentación o Fuentes';
      case '/seguimiento': return 'Evaluación y Seguimiento de Normas';
      case '/incidentes': return 'Gestión de Incidentes ANCI';
      case '/usuarios': return 'Administración de Usuarios y Policies';
      case '/auditorias': return 'Registro de Auditorías';
      case '/developer': return 'Herramientas de Desarrollador y Diagnóstico';
      default: return 'CiberCompliance';
    }
  };

  return (
    <Box sx={{ width: '100%', m: 0, p: 0, flexShrink: 0 }}>
      {/* =====================================================
          PRIMERA BARRA (Logo, Notificaciones y Usuario)
      ====================================================== */}
      <AppBar color="primary" position="static" elevation={0} sx={{ width: '100%', boxSizing: 'border-box' }}>
        <Toolbar sx={{ px: { xs: 1, sm: 2 } }}>
          <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
            
            {/* MENÚ HAMBURGUESA MÓVIL */}
            <Box sx={{ display: { xs: 'block', sm: 'none' }, mr: 1 }}>
              <IconButton color="inherit" onClick={onDrawerToggle} edge="start">
                <MenuIcon />
              </IconButton>
            </Box>

            {/* LOGO Y NOMBRE */}
            <Typography variant="body1" sx={{ color: 'white', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: 1 }}>
              <SecurityIcon fontSize="small" /> CiberCompliance
            </Typography>
            
            {/* ESTE ESPACIADOR EMPUJA TODO LO SIGUIENTE HACIA LA DERECHA */}
            <Box sx={{ flexGrow: 1 }} />
            
            {/* GRUPO DE ICONOS A LA DERECHA */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 0.5, sm: 1 } }}>
              <Tooltip title="Herramientas Developer">
                <IconButton color="inherit" onClick={() => navigate('/developer')}>
                  <BuildIcon fontSize="small" />
                </IconButton>
              </Tooltip>

              <Tooltip title="Alertas y Notificaciones">
                <IconButton color="inherit" onClick={(e) => setAnchorElNotif(e.currentTarget)}>
                  <Badge badgeContent={MOCK_NOTIFICACIONES.length} color="error">
                    <NotificationsIcon />
                  </Badge>
                </IconButton>
              </Tooltip>

              <Typography variant="body2" sx={{ color: lightColor, display: { xs: 'none', sm: 'block' }, ml: 1, mr: 0.5 }}>
                Admin_Sistema
              </Typography>

              <Tooltip title="Ir al Dashboard">
                <IconButton color="inherit" sx={{ p: 0.5 }} onClick={() => navigate('/dashboard')}>
                  <Avatar src="/static/images/avatar/1.jpg" alt="Usuario" />
                </IconButton>
              </Tooltip>
            </Box>

          </Box>
        </Toolbar>
      </AppBar>

      {/* MENÚ DESPLEGABLE DE NOTIFICACIONES */}
      <Menu
        anchorEl={anchorElNotif}
        open={Boolean(anchorElNotif)}
        onClose={() => setAnchorElNotif(null)}
        slotProps={{ paper: { sx: { mt: 1.5, width: 340, borderRadius: 0, border: '1px solid #e0e0e0' } } }}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
      >
        <Box sx={{ px: 2, py: 1.5, borderBottom: '1px solid #e0e0e0', bgcolor: '#f5f5f5' }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 'bold' }}>Notificaciones Recientes</Typography>
        </Box>
        {MOCK_NOTIFICACIONES.map((notif) => (
          <MenuItem key={notif.id} onClick={() => { navigate(notif.path); setAnchorElNotif(null); }} sx={{ py: 1.5, borderBottom: '1px solid #f0f0f0', whiteSpace: 'normal' }}>
            <ListItemIcon sx={{ mt: 0.5, alignSelf: 'flex-start' }}>{notif.icon}</ListItemIcon>
            <ListItemText primary={<Typography variant="body2" sx={{ fontWeight: '500' }}>{notif.texto}</Typography>} secondary={<Typography variant="caption" color="text.secondary">{notif.tiempo}</Typography>} />
          </MenuItem>
        ))}
      </Menu>

      {/* =====================================================
          SEGUNDA BARRA (Título Dinámico)
      ====================================================== */}
      <AppBar component="div" color="primary" position="static" elevation={0} sx={{ zIndex: 0 }}>
        <Toolbar sx={{ px: { xs: 2, sm: 3 } }}>
          <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
            <Typography variant="h5" component="h1" sx={{ color: 'inherit', fontWeight: 'bold', flexGrow: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {getHeaderTitle()}
            </Typography>
            <Tooltip title="Ayuda">
              <IconButton color="inherit"><HelpIcon /></IconButton>
            </Tooltip>
          </Box>
        </Toolbar>
      </AppBar>
    </Box>
  );
}