import { useState, useEffect } from 'react';
import {
  Box, AppBar, Avatar, IconButton, Toolbar, Tooltip, Typography,
  Menu, MenuItem, ListItemText, ListItemIcon, Badge, Dialog,
  DialogTitle, DialogContent, DialogActions, Button, Divider
} from '@mui/material';
import HelpIcon from '@mui/icons-material/Help';
import MenuIcon from '@mui/icons-material/Menu';
import NotificationsIcon from '@mui/icons-material/Notifications';
import SecurityIcon from '@mui/icons-material/Security';
import AssignmentTurnedInIcon from '@mui/icons-material/AssignmentTurnedIn';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import LogoutIcon from '@mui/icons-material/Logout';
import { useLocation, useNavigate } from 'react-router-dom';

const API_BASE = `http://${window.location.hostname}:3001`;
const lightColor = 'rgba(255, 255, 255, 0.7)';

interface HeaderProps {
  onDrawerToggle: () => void;
}

interface PageMeta {
  titulo: string;
  descripcion: string;
  ayudaTitulo: string;
  ayudaContenido: string[];
}

const PAGE_INFO: Record<string, PageMeta> = {
  '/dashboard': {
    titulo: 'Dashboard Principal',
    descripcion: 'Resumen ejecutivo del estado de cumplimiento, incidentes activos y tareas asignadas.',
    ayudaTitulo: 'Guía del Dashboard Principal',
    ayudaContenido: [
      'Visualiza métricas en tiempo real de incidentes activos, controles implementados y normas vigentes.',
      'Revisa la bandeja de notificaciones y tareas asignadas a tu usuario.',
      'Marca tus tareas pendientes como completadas agregando una nota de cierre para dejar constancia en auditoría.'
    ]
  },
  '/fuentes': {
    titulo: 'Documentación o Fuentes',
    descripcion: 'Repositorio centralizado de leyes oficiales sincronizadas y políticas internas de la organización.',
    ayudaTitulo: 'Guía de Documentación y Fuentes',
    ayudaContenido: [
      'Leyes Oficiales: Sincroniza el marco normativo desde el repositorio oficial y guarda los cambios localmente con justificación.',
      'Normas y Políticas Internas: Crea, edita y versiona reglamentos internos adjuntando respaldos en formato PDF.',
      'Visor y Trazabilidad: Haz clic en el ícono de historial para visualizar el PDF vigente en pantalla, descargarlo o revisar el registro de actividad.'
    ]
  },
  '/seguimiento': {
    titulo: 'Evaluación y Seguimiento',
    descripcion: 'Gestión de controles normativos, autoevaluaciones, hitos comprobables y verificación técnica.',
    ayudaTitulo: 'Guía de Evaluación y Seguimiento',
    ayudaContenido: [
      'Matriz de Controles: Sincroniza controles base o crea controles internos asociándolos a leyes o normas.',
      'Hitos y Subtareas: Define condiciones de cumplimiento con operadores lógicos (AND/OR), adjunta evidencias y registra comentarios.',
      'Verificación: Marca hitos como implementados y valídalos mediante el escudo de verificación.'
    ]
  },
  '/incidentes': {
    titulo: 'Gestión de Incidentes',
    descripcion: 'Registro, contención, seguimiento de mitigación y emisión de reportes en Markdown según normativa ANCI.',
    ayudaTitulo: 'Guía de Gestión de Incidentes',
    ayudaContenido: [
      'Declaración: Registra incidentes indicando severidad, tipo de ataque y fecha de ocurrencia.',
      'Mitigación y Comentarios: Gestiona los pasos de contención y añade notas técnicas tanto al incidente como a cada paso.',
      'Reportes ANCI: Genera reportes estructurados en formato Markdown (.md) listos para su despacho oficial.'
    ]
  },
  '/usuarios': {
    titulo: 'Usuarios y Roles',
    descripcion: 'Administración de cuentas del sistema, asignación de políticas de permisos y control de acceso.',
    ayudaTitulo: 'Guía de Usuarios y Roles',
    ayudaContenido: [
      'Directorio de Usuarios: Crea cuentas, asigna políticas de permisos, consulta su último ingreso al sistema y revisa su historial.',
      'Gestor de Políticas: Agrupa capacidades granulares en perfiles reutilizables o archiva políticas que ya no estén en uso.'
    ]
  },
  '/auditorias': {
    titulo: 'Registro de Auditorías',
    descripcion: 'Historial inmutable de todas las acciones, cambios y eventos ocurridos en la plataforma.',
    ayudaTitulo: 'Guía del Registro de Auditorías',
    ayudaContenido: [
      'Consulta la bitácora detallada de modificaciones en controles, incidentes, documentos y usuarios.',
      'Filtra por palabra clave y exporta reportes en formato CSV acotados por módulo y rango de fechas.'
    ]
  }
};

export default function Header({ onDrawerToggle }: HeaderProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [anchorElNotif, setAnchorElNotif] = useState<null | HTMLElement>(null);
  const [ayudaAbierta, setAyudaAbierta] = useState(false);
  const [notificaciones, setNotificaciones] = useState<any[]>([]);

  const username = localStorage.getItem('username') || 'Admin_Sistema';
  const usuarioId = localStorage.getItem('usuario_id');

  const metaActual: PageMeta = PAGE_INFO[location.pathname] || {
    titulo: 'CiberCompliance',
    descripcion: 'Plataforma de gestión de cumplimiento normativo y ciberseguridad.',
    ayudaTitulo: 'Ayuda del Sistema',
    ayudaContenido: ['Selecciona un módulo en el menú lateral para comenzar.']
  };

  useEffect(() => {
    const cargarNotif = async () => {
      try {
        const query = usuarioId ? `?usuarioId=${usuarioId}` : '';
        const res = await fetch(`${API_BASE}/notificaciones${query}`);
        if (res.ok) {
          const data = await res.json();
          setNotificaciones(data.filter((n: any) => !n.completada));
        }
      } catch (e) {
        console.error('Error cargando notificaciones:', e);
      }
    };
    cargarNotif();
  }, [location.pathname, usuarioId]);

  const cerrarSesion = () => {
    localStorage.clear();
    navigate('/');
  };

  return (
    <Box sx={{ width: '100%', m: 0, p: 0, flexShrink: 0 }}>
      {/* BARRA SUPERIOR PRINCIPAL */}
      <AppBar color="primary" position="static" elevation={0} sx={{ width: '100%', boxSizing: 'border-box' }}>
        <Toolbar sx={{ px: { xs: 1, sm: 2 } }}>
          <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
            <Box sx={{ display: { xs: 'block', sm: 'none' }, mr: 1 }}>
              <IconButton color="inherit" onClick={onDrawerToggle} edge="start">
                <MenuIcon />
              </IconButton>
            </Box>

            <Typography variant="body1" sx={{ color: 'white', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: 1 }}>
              <SecurityIcon fontSize="small" /> CiberCompliance
            </Typography>

            <Box sx={{ flexGrow: 1 }} />

            <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 0.5, sm: 1 } }}>
              <Tooltip title="Notificaciones Pendientes">
                <IconButton color="inherit" onClick={(e) => setAnchorElNotif(e.currentTarget)}>
                  <Badge badgeContent={notificaciones.length} color="error">
                    <NotificationsIcon />
                  </Badge>
                </IconButton>
              </Tooltip>

              <Typography variant="body2" sx={{ color: lightColor, display: { xs: 'none', sm: 'block' }, ml: 1, mr: 0.5 }}>
                {username}
              </Typography>

              <Tooltip title="Ir al Dashboard">
                <IconButton color="inherit" sx={{ p: 0.5 }} onClick={() => navigate('/dashboard')}>
                  <Avatar alt={username}>{username.charAt(0).toUpperCase()}</Avatar>
                </IconButton>
              </Tooltip>

              <Tooltip title="Cerrar Sesión">
                <IconButton color="inherit" onClick={cerrarSesion}>
                  <LogoutIcon fontSize="small" />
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
        slotProps={{ paper: { sx: { mt: 1.5, width: 350, borderRadius: 0, border: '1px solid #e0e0e0' } } }}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
      >
        <Box sx={{ px: 2, py: 1.5, borderBottom: '1px solid #e0e0e0', bgcolor: '#f5f5f5' }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 'bold' }}>
            Tareas y Notificaciones Pendientes ({notificaciones.length})
          </Typography>
        </Box>
        {notificaciones.length === 0 ? (
          <Box sx={{ p: 2.5, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">No tienes notificaciones pendientes.</Typography>
          </Box>
        ) : (
          notificaciones.map((notif) => (
            <MenuItem
              key={notif.id}
              onClick={() => {
                navigate(notif.rutaDestino || '/dashboard');
                setAnchorElNotif(null);
              }}
              sx={{ py: 1.5, borderBottom: '1px solid #f0f0f0', whiteSpace: 'normal' }}
            >
              <ListItemIcon sx={{ mt: 0.5, alignSelf: 'flex-start' }}>
                <AssignmentTurnedInIcon fontSize="small" color="primary" />
              </ListItemIcon>
              <ListItemText
                primary={<Typography variant="body2" sx={{ fontWeight: 500 }}>{notif.titulo}</Typography>}
                secondary={
                  <Typography variant="caption" color="text.secondary">
                    {notif.modulo} • {new Date(notif.fechaCreacion).toLocaleDateString('es-CL')}
                  </Typography>
                }
              />
            </MenuItem>
          ))
        )}
      </Menu>

      {/* SEGUNDA BARRA: TÍTULO ÚNICO + DESCRIPCIÓN + BOTÓN DE AYUDA */}
      <AppBar component="div" color="primary" position="static" elevation={0} sx={{ zIndex: 0, pb: 1.5 }}>
        <Toolbar sx={{ px: { xs: 2, sm: 3 }, alignItems: 'flex-start', pt: 1 }}>
          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Typography variant="h5" component="h1" sx={{ color: 'inherit', fontWeight: 'bold' }}>
              {metaActual.titulo}
            </Typography>
            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.85)', mt: 0.5 }}>
              {metaActual.descripcion}
            </Typography>
          </Box>
          <Tooltip title="Ayuda sobre esta sección">
            <IconButton color="inherit" onClick={() => setAyudaAbierta(true)} sx={{ mt: 0.5 }}>
              <HelpIcon />
            </IconButton>
          </Tooltip>
        </Toolbar>
      </AppBar>

      {/* MODAL DE AYUDA CONTEXTUAL */}
      <Dialog
        open={ayudaAbierta}
        onClose={() => setAyudaAbierta(false)}
        maxWidth="sm"
        fullWidth
        sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}
      >
        <DialogTitle sx={{ bgcolor: '#101F33', color: 'white', display: 'flex', alignItems: 'center', gap: 1 }}>
          <InfoOutlinedIcon /> {metaActual.ayudaTitulo}
        </DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {metaActual.descripcion}
          </Typography>
          <Divider sx={{ mb: 2 }} />
          <Box component="ul" sx={{ pl: 2.5, m: 0, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {metaActual.ayudaContenido.map((item, idx) => (
              <Box component="li" key={idx}>
                <Typography variant="body2">{item}</Typography>
              </Box>
            ))}
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2, bgcolor: '#f5f5f5' }}>
          <Button onClick={() => setAyudaAbierta(false)} variant="contained" color="primary" sx={{ borderRadius: 0 }}>
            Entendido
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
