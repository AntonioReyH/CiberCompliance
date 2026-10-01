import { Drawer, List, Box, ListItem, ListItemButton, ListItemIcon, ListItemText, Divider } from '@mui/material';
import type { DrawerProps } from '@mui/material/Drawer';
import HomeIcon from '@mui/icons-material/Home';
import GavelIcon from '@mui/icons-material/Gavel';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import BugReportIcon from '@mui/icons-material/BugReport';
import PrivacyTipIcon from '@mui/icons-material/PrivacyTip';
import PeopleIcon from '@mui/icons-material/People';
import AssessmentIcon from '@mui/icons-material/Assessment';
import { useLocation, useNavigate } from 'react-router-dom';

const categories = [
  {
    id: 'Monitoreo Global',
    children: [ { id: 'Dashboard Principal', icon: <HomeIcon />, path: '/dashboard' } ],
  },
  {
    id: 'Compliance y Normativas',
    children: [
      // FUSIÓN Y REORDENAMIENTO DE MÓDULOS
      { id: 'Documentación o Fuentes', icon: <GavelIcon />, path: '/fuentes' },
      { id: 'Evaluación y Seguimiento', icon: <FactCheckIcon />, path: '/seguimiento' },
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

const item = { py: '2px', px: 3, color: 'rgba(255, 255, 255, 0.7)', '&:hover, &:focus': { bgcolor: 'rgba(255, 255, 255, 0.08)' } };
const itemCategory = { boxShadow: '0 -1px 0 rgb(255,255,255,0.1) inset', py: 1.5, px: 3 };

export default function Navigator(props: DrawerProps) {
  const { ...other } = props;
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <Drawer variant="permanent" {...other}>
      <List disablePadding>
        <ListItem sx={{ ...item, ...itemCategory, fontSize: 22, color: '#fff' }}>Sistema Base</ListItem>
        {categories.map(({ id, children }) => (
          <Box key={id} sx={{ bgcolor: '#101F33' }}>
            <ListItem sx={{ py: 2, px: 3 }}><ListItemText sx={{ color: '#fff' }}>{id}</ListItemText></ListItem>
            {children.map(({ id: childId, icon, path }) => (
              <ListItem disablePadding key={childId}>
                <ListItemButton selected={location.pathname === path} sx={item} onClick={() => navigate(path)}>
                  <ListItemIcon>{icon}</ListItemIcon>
                  <ListItemText>{childId}</ListItemText>
                </ListItemButton>
              </ListItem>
            ))}
            <Divider sx={{ mt: 2 }} />
          </Box>
        ))}
      </List>
    </Drawer>
  );
}