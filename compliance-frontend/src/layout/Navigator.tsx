import Divider from '@mui/material/Divider';
import Drawer from '@mui/material/Drawer';
import type { DrawerProps } from '@mui/material/Drawer';
import List from '@mui/material/List';
import Box from '@mui/material/Box';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import HomeIcon from '@mui/icons-material/Home';
import GavelIcon from '@mui/icons-material/Gavel';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import ShieldIcon from '@mui/icons-material/Shield';
import BugReportIcon from '@mui/icons-material/BugReport';
import PrivacyTipIcon from '@mui/icons-material/PrivacyTip';
import PeopleIcon from '@mui/icons-material/People';
import AssessmentIcon from '@mui/icons-material/Assessment';

// IMPORTACIONES NUEVAS PARA NAVEGACIÓN
import { useLocation, useNavigate } from 'react-router-dom';

const categories = [
  {
    id: 'Monitoreo Global',
    children: [
      // Eliminamos el "active: true" que causaba el error
      { id: 'Dashboard Principal', icon: <HomeIcon />, path: '/dashboard' },
    ],
  },
  {
    id: 'Compliance y Normativas',
    children: [
      { id: 'Leyes y Decretos', icon: <GavelIcon />, path: '/leyes' },
      { id: 'Matriz de Controles (DOC)', icon: <ShieldIcon />, path: '/controles' },
      { id: 'Autoevaluación', icon: <FactCheckIcon />, path: '/evaluacion' },
    ],
  },
  {
    id: 'Operaciones (CSIRT)',
    children: [
      { id: 'Gestión de Incidentes', icon: <BugReportIcon />, path: '/incidentes' },
      { id: 'Derechos ARCO', icon: <PrivacyTipIcon />, path: '/arco' },
    ],
  },
  {
    id: 'Administración',
    children: [
      { id: 'Usuarios y Roles', icon: <PeopleIcon />, path: '/usuarios' },
      { id: 'Auditorías', icon: <AssessmentIcon />, path: '/auditorias' },
    ],
  },
];

const item = {
  py: '2px',
  px: 3,
  color: 'rgba(255, 255, 255, 0.7)',
  '&:hover, &:focus': {
    bgcolor: 'rgba(255, 255, 255, 0.08)',
  },
};

const itemCategory = {
  boxShadow: '0 -1px 0 rgb(255,255,255,0.1) inset',
  py: 1.5,
  px: 3,
};

export default function Navigator(props: DrawerProps) {
  const { ...other } = props;
  
  // HOOKS DE NAVEGACIÓN
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <Drawer variant="permanent" {...other}>
      <List disablePadding>
        <ListItem sx={{ ...item, ...itemCategory, fontSize: 22, color: '#fff' }}>
          Sistema Base
        </ListItem>
        
        {categories.map(({ id, children }) => (
          <Box key={id} sx={{ bgcolor: '#101F33' }}>
            <ListItem sx={{ py: 2, px: 3 }}>
              <ListItemText sx={{ color: '#fff' }}>{id}</ListItemText>
            </ListItem>
            
            {/* Solo extraemos id, icon y path */}
            {children.map(({ id: childId, icon, path }) => {
              // CALCULAMOS EL "ACTIVE" DINÁMICAMENTE SEGÚN LA URL ACTUAL
              const active = location.pathname === path;
              
              return (
                <ListItem disablePadding key={childId}>
                  {/* Agregamos el evento onClick para navegar */}
                  <ListItemButton selected={active} sx={item} onClick={() => navigate(path)}>
                    <ListItemIcon>{icon}</ListItemIcon>
                    <ListItemText>{childId}</ListItemText>
                  </ListItemButton>
                </ListItem>
              );
            })}
            <Divider sx={{ mt: 2 }} />
          </Box>
        ))}
      </List>
    </Drawer>
  );
}