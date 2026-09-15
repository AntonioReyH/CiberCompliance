import { useState } from 'react';
import { 
  Box, Paper, Typography, Table, TableBody, TableCell, TableContainer, 
  TableHead, TableRow, Chip, IconButton, Tooltip, Drawer, List, ListItem, 
  ListItemIcon, ListItemText, Divider 
} from '@mui/material';
import GroupIcon from '@mui/icons-material/Group';
import ManageSearchIcon from '@mui/icons-material/ManageSearch';
import HistoryIcon from '@mui/icons-material/History';
import PersonIcon from '@mui/icons-material/Person';
import AssignmentIndIcon from '@mui/icons-material/AssignmentInd';

interface UserLog {
  fecha: string;
  accion: string;
  modulo: string;
}

interface Usuario {
  id: string;
  nombre: string;
  rol: string;
  estado: 'Activo' | 'Suspendido';
  ultimoAcceso: string;
  logs: UserLog[];
}

const USUARIOS_MOCK: Usuario[] = [
  {
    id: 'USR-001', nombre: 'Admin_Sistema', rol: 'Administrador CSIRT', estado: 'Activo', ultimoAcceso: '2026-09-15 08:30',
    logs: [
      { fecha: '2026-09-15 08:30', accion: 'Inicio de sesión exitoso (MFA)', modulo: 'Autenticación' },
      { fecha: '2026-09-14 16:45', accion: 'Evaluación guardada: Ampliamente observado en ART-05', modulo: 'Autoevaluación' },
      { fecha: '2026-09-14 11:20', accion: 'Cuerpo legal importado desde repositorio oficial', modulo: 'Leyes' },
    ]
  },
  {
    id: 'USR-002', nombre: 'María González', rol: 'Analista de Cumplimiento', estado: 'Activo', ultimoAcceso: '2026-09-14 09:15',
    logs: [
      { fecha: '2026-09-14 09:15', accion: 'Inicio de sesión exitoso (MFA)', modulo: 'Autenticación' },
      { fecha: '2026-09-13 10:00', accion: 'Control local añadido: INT-882', modulo: 'Matriz Controles' },
    ]
  }
];

export default function UsuariosView() {
  const [usuarios] = useState<Usuario[]>(USUARIOS_MOCK);
  const [drawerAbierto, setDrawerAbierto] = useState(false);
  const [usrSeleccionado, setUsrSeleccionado] = useState<Usuario | null>(null);

  const abrirLogs = (usuario: Usuario) => {
    setUsrSeleccionado(usuario);
    setDrawerAbierto(true);
  };

  return (
    <Box sx={{ width: '100%' }}>
      <Paper elevation={2} sx={{ p: 4, width: '100%' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
          <Box>
            <Typography variant="h5" color="primary" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <GroupIcon /> Gestión de Usuarios y Trazabilidad
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Control de acceso y registro forense de actividades por persona.
            </Typography>
          </Box>
        </Box>

        <TableContainer component={Paper} variant="outlined">
          <Table aria-label="Tabla de usuarios">
            <TableHead sx={{ bgcolor: 'rgba(0, 0, 0, 0.04)' }}>
              <TableRow>
                <TableCell><strong>ID</strong></TableCell>
                <TableCell><strong>Nombre</strong></TableCell>
                <TableCell><strong>Rol / Policy</strong></TableCell>
                <TableCell><strong>Estado</strong></TableCell>
                <TableCell><strong>Último Acceso</strong></TableCell>
                <TableCell align="center"><strong>Trazabilidad</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {usuarios.map((usr) => (
                <TableRow key={usr.id} hover>
                  <TableCell><strong>{usr.id}</strong></TableCell>
                  <TableCell>{usr.nombre}</TableCell>
                  <TableCell><Chip label={usr.rol} size="small" color="primary" variant="outlined" /></TableCell>
                  <TableCell><Chip label={usr.estado} size="small" color={usr.estado === 'Activo' ? 'success' : 'error'} /></TableCell>
                  <TableCell>{usr.ultimoAcceso}</TableCell>
                  <TableCell align="center">
                    <Tooltip title="Ver Trazabilidad de Acciones">
                      <IconButton color="primary" onClick={() => abrirLogs(usr)}>
                        <ManageSearchIcon />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* DRAWER DE SEGUIMIENTO (LOGS POR USUARIO) */}
      <Drawer anchor="right" open={drawerAbierto} onClose={() => setDrawerAbierto(false)}>
        <Box sx={{ width: 450, p: 3, bgcolor: '#101F33', color: 'white', height: '100%', overflowY: 'auto' }}>
          {usrSeleccionado && (
            <>
              <Typography variant="h6" color="primary.light" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                <AssignmentIndIcon /> Auditoría de Usuario
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
                <PersonIcon sx={{ fontSize: 40, color: 'rgba(255,255,255,0.7)' }} />
                <Box>
                  <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>{usrSeleccionado.nombre}</Typography>
                  <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)' }}>ID: {usrSeleccionado.id} | {usrSeleccionado.rol}</Typography>
                </Box>
              </Box>
              
              <Divider sx={{ mb: 2, borderColor: 'rgba(255,255,255,0.2)' }} />
              <Typography variant="subtitle2" sx={{ mb: 2, color: 'rgba(255,255,255,0.7)' }}>
                Historial de Actividades (Más reciente primero)
              </Typography>
              
              <List sx={{ bgcolor: 'rgba(255,255,255,0.05)', borderRadius: 1 }}>
                {/* ORDENAMOS LOS LOGS POR FECHA DESCENDENTE */}
                {[...usrSeleccionado.logs].sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime()).map((log, idx) => (
                  <ListItem key={idx} alignItems="flex-start" sx={{ pb: 2, borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <ListItemIcon sx={{ minWidth: 35 }}>
                      <HistoryIcon sx={{ color: 'rgba(255,255,255,0.5)', fontSize: 20 }} />
                    </ListItemIcon>
                    <ListItemText 
                      primary={<Typography variant="body2" sx={{ fontWeight: 'bold', color: 'white' }}>{log.accion}</Typography>}
                      secondary={
                        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', display: 'block', mt: 0.5 }}>
                          {log.fecha} — Módulo: {log.modulo}
                        </Typography>
                      }
                    />
                  </ListItem>
                ))}
              </List>
            </>
          )}
        </Box>
      </Drawer>
    </Box>
  );
}