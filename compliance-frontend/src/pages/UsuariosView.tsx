import { useState } from 'react';
import { 
  Box, 
  Paper, 
  Typography, 
  Table, 
  TableBody, 
  TableCell, 
  TableContainer, 
  TableHead, 
  TableRow,
  Chip,
  IconButton,
  Tooltip,
  Button,
  TextField,
  InputAdornment
} from '@mui/material';
import PeopleIcon from '@mui/icons-material/People';
import SearchIcon from '@mui/icons-material/Search';
import EditIcon from '@mui/icons-material/Edit';
import BlockIcon from '@mui/icons-material/Block';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import SecurityIcon from '@mui/icons-material/Security';
import PersonIcon from '@mui/icons-material/Person';
import FactCheckIcon from '@mui/icons-material/FactCheck';

// Interfaz para definir la estructura de un Usuario
interface UsuarioIAM {
  id: string;
  nombreCompleto: string;
  email: string;
  rol: 'Admin_Sistema' | 'Encargado_CSIRT' | 'Auditor' | 'Usuario_Base';
  estado: 'Activo' | 'Inactivo' | 'Bloqueado';
  ultimoAcceso: string;
}

// Datos de prueba (Mock) alineados a tus reglas CASL
const USUARIOS_MOCK: UsuarioIAM[] = [
  { id: 'USR-001', nombreCompleto: 'Antonio Rey', email: 'antonio.rey@usm.cl', rol: 'Admin_Sistema', estado: 'Activo', ultimoAcceso: '2026-09-01 06:30' },
  { id: 'USR-002', nombreCompleto: 'María González', email: 'maria.g@empresa.cl', rol: 'Encargado_CSIRT', estado: 'Activo', ultimoAcceso: '2026-08-31 18:45' },
  { id: 'USR-003', nombreCompleto: 'Carlos Pérez', email: 'carlos.p@auditoria.cl', rol: 'Auditor', estado: 'Activo', ultimoAcceso: '2026-08-20 10:15' },
  { id: 'USR-004', nombreCompleto: 'Juan Soto', email: 'juan.soto@empresa.cl', rol: 'Usuario_Base', estado: 'Inactivo', ultimoAcceso: '2026-07-15 09:00' },
];

export default function UsuariosView() {
  const [searchTerm, setSearchTerm] = useState('');

  // Iconos y colores por Rol (Vinculado a Policies CASL)
  const getRolUI = (rol: UsuarioIAM['rol']) => {
    switch (rol) {
      case 'Admin_Sistema': 
        return { color: 'error', icon: <AdminPanelSettingsIcon fontSize="small" />, label: 'Admin Sistema' };
      case 'Encargado_CSIRT': 
        return { color: 'warning', icon: <SecurityIcon fontSize="small" />, label: 'Encargado CSIRT' };
      case 'Auditor': 
        return { color: 'info', icon: <FactCheckIcon fontSize="small" />, label: 'Auditor' };
      default: 
        return { color: 'default', icon: <PersonIcon fontSize="small" />, label: 'Usuario Base' };
    }
  };

  const getEstadoColor = (estado: UsuarioIAM['estado']) => {
    switch (estado) {
      case 'Activo': return 'success';
      case 'Inactivo': return 'default';
      case 'Bloqueado': return 'error';
      default: return 'default';
    }
  };

  const usuariosFiltrados = USUARIOS_MOCK.filter(user => 
    user.nombreCompleto.toLowerCase().includes(searchTerm.toLowerCase()) || 
    user.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Box sx={{ maxWidth: 1200, margin: 'auto' }}>
      <Paper elevation={2} sx={{ p: 4 }}>
        
        {/* Cabecera de la vista */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box>
            <Typography variant="h5" color="primary" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <PeopleIcon /> Gestión de Identidad y Accesos (IAM)
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Administración de usuarios y asignación de roles mediante políticas de acceso (Policies).
            </Typography>
          </Box>
          <Button variant="contained" color="primary" startIcon={<PersonIcon />}>
            Crear Nuevo Usuario
          </Button>
        </Box>

        {/* Barra de Búsqueda */}
        <Box sx={{ display: 'flex', mb: 3 }}>
          <TextField
            size="small"
            placeholder="Buscar por nombre o correo electrónico..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            sx={{ flexGrow: 1, maxWidth: 500 }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon color="action" />
                  </InputAdornment>
                ),
              }
            }}
          />
        </Box>

        {/* Tabla de Usuarios */}
        <TableContainer component={Paper} variant="outlined">
          <Table aria-label="Tabla de usuarios y roles">
            <TableHead sx={{ bgcolor: 'rgba(0, 0, 0, 0.04)' }}>
              <TableRow>
                <TableCell><strong>Nombre Completo</strong></TableCell>
                <TableCell><strong>Email</strong></TableCell>
                <TableCell><strong>Rol (Policy)</strong></TableCell>
                <TableCell><strong>Último Acceso</strong></TableCell>
                <TableCell><strong>Estado</strong></TableCell>
                <TableCell align="center"><strong>Acciones</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {usuariosFiltrados.length > 0 ? (
                usuariosFiltrados.map((user) => {
                  const rolUI = getRolUI(user.rol);
                  return (
                    <TableRow key={user.id} hover>
                      <TableCell>{user.nombreCompleto}</TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>
                        <Chip 
                          icon={rolUI.icon} 
                          label={rolUI.label} 
                          color={rolUI.color as any} 
                          size="small" 
                          variant="outlined" 
                        />
                      </TableCell>
                      <TableCell>{user.ultimoAcceso}</TableCell>
                      <TableCell>
                        <Chip 
                          label={user.estado} 
                          color={getEstadoColor(user.estado)} 
                          size="small" 
                        />
                      </TableCell>
                      <TableCell align="center">
                        <Tooltip title="Editar Rol o Permisos">
                          <IconButton size="small" color="primary">
                            <EditIcon />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Suspender Acceso">
                          <IconButton size="small" color="error" disabled={user.id === 'USR-001'}>
                            <BlockIcon />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 3 }}>
                    <Typography variant="body1" color="text.secondary">
                      No se encontraron usuarios que coincidan con la búsqueda.
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>

      </Paper>
    </Box>
  );
}