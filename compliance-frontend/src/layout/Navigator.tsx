import { Drawer, List, Box, ListItem, ListItemButton, ListItemIcon, ListItemText, Divider } from '@mui/material';
import type { DrawerProps } from '@mui/material/Drawer';
import HomeIcon from '@mui/icons-material/Home';
import GavelIcon from '@mui/icons-material/Gavel';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import BugReportIcon from '@mui/icons-material/BugReport';
import PeopleIcon from '@mui/icons-material/People';
import AssessmentIcon from '@mui/icons-material/Assessment';
import { useLocation, useNavigate } from 'react-router-dom';
import { usePermissions, CAPACIDADES } from '../hooks/usePermissions';

const categories = [
  {
    id: 'Monitoreo Global',
    children: [
      { id: 'Dashboard Principal', icon: <HomeIcon />, path: '/dashboard', requiredAny: [] },
    ],
  },
  {
    id: 'Compliance y Normativas',
    children: [
      {
        id: 'Documentación o Fuentes',
        icon: <GavelIcon />,
        path: '/fuentes',
        requiredAny: [CAPACIDADES.LEYES_LEER, CAPACIDADES.NORMAS_LEER],
      },
      {
        id: 'Evaluación y Seguimiento',
        icon: <FactCheckIcon />,
        path: '/seguimiento',
        requiredAny: [CAPACIDADES.MATRIZ_LEER],
      },
    ],
  },
  {
    id: 'Operaciones (CSIRT)',
    children: [
      {
        id: 'Gestión de Incidentes',
        icon: <BugReportIcon />,
        path: '/incidentes',
        requiredAny: [CAPACIDADES.INCIDENTES_LEER],
      },
    ],
  },
  {
    id: 'Administración',
    children: [
      {
        id: 'Usuarios y Roles',
        icon: <PeopleIcon />,
        path: '/usuarios',
        requiredAny: [CAPACIDADES.USUARIOS_GESTIONAR],
      },
      {
        id: 'Auditorías',
        icon: <AssessmentIcon />,
        path: '/auditorias',
        requiredAny: [CAPACIDADES.AUDITORIA_VER_LOGS],
      },
    ],
  },
];

const item = { py: '2px', px: 3, color: 'rgba(255, 255, 255, 0.7)', '&:hover, &:focus': { bgcolor: 'rgba(255, 255, 255, 0.08)' } };
const itemCategory = { boxShadow: '0 -1px 0 rgb(255,255,255,0.1) inset', py: 1.5, px: 3 };

export default function Navigator(props: DrawerProps) {
  const { ...other } = props;
  const location = useLocation();
  const navigate = useNavigate();
  const { canAny } = usePermissions();

  return (
    <Drawer variant="permanent" {...other}>
      <List disablePadding>
        <ListItem sx={{ ...item, ...itemCategory, fontSize: 20, color: '#fff', fontWeight: 'bold' }}>
          CiberCompliance
        </ListItem>
        {categories.map(({ id, children }) => {
          const visibles = children.filter(
            (child) => child.requiredAny.length === 0 || canAny(child.requiredAny),
          );
          if (visibles.length === 0) return null;

          return (
            <Box key={id} sx={{ bgcolor: '#101F33' }}>
              <ListItem sx={{ py: 2, px: 3 }}>
                <ListItemText sx={{ color: '#fff' }}>{id}</ListItemText>
              </ListItem>
              {visibles.map(({ id: childId, icon, path }) => (
                <ListItem disablePadding key={childId}>
                  <ListItemButton selected={location.pathname === path} sx={item} onClick={() => navigate(path)}>
                    <ListItemIcon>{icon}</ListItemIcon>
                    <ListItemText>{childId}</ListItemText>
                  </ListItemButton>
                </ListItem>
              ))}
              <Divider sx={{ mt: 2 }} />
            </Box>
          );
        })}
      </List>
    </Drawer>
  );
}