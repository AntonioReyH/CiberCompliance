import { useState } from 'react';
import { Box, Paper, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Chip, IconButton, Tooltip, TextField, InputAdornment, Button } from '@mui/material';
import PeopleIcon from '@mui/icons-material/People';
import SearchIcon from '@mui/icons-material/Search';
import SecurityIcon from '@mui/icons-material/Security';
import ManageAccountsIcon from '@mui/icons-material/ManageAccounts';

export default function UsuariosView() {
  const [searchTerm, setSearchTerm] = useState('');

  const mockUsers = [
    { id: 'USR-001', nombre: 'Admin_Sistema', email: 'admin@empresa.cl', policy: 'Policy_SuperAdmin', mfa: true, estado: 'Activo' },
    { id: 'USR-002', nombre: 'María González', email: 'mgonzalez@empresa.cl', policy: 'Policy_Auditor', mfa: true, estado: 'Activo' }
  ];

  return (
    <Box sx={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Paper elevation={0} sx={{ p: 3, flexGrow: 1, borderRadius: 0, border: '1px solid #e0e0e0', display: 'flex', flexDirection: 'column' }}>
        
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
          <Box>
            <Typography variant="h5" color="primary" sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 'bold' }}>
              <PeopleIcon sx={{ borderRadius: 0 }} /> Administración de Usuarios y Políticas
            </Typography>
            <Typography variant="body2" color="text.secondary">Control de acceso basado en Policies y gestión de MFA.</Typography>
          </Box>
          <Button variant="contained" color="primary" sx={{ borderRadius: 0 }}>Crear Usuario</Button>
        </Box>

        <Box sx={{ display: 'flex', mb: 3 }}>
          <TextField size="small" placeholder="Buscar por nombre o correo..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} sx={{ flexGrow: 1, maxWidth: 500, '& .MuiOutlinedInput-root': { borderRadius: 0 } }} slotProps={{ input: { startAdornment: (<InputAdornment position="start"><SearchIcon color="action" /></InputAdornment>) } }} />
        </Box>

        <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid rgba(0,0,0,0.1)', borderRadius: 0, flexGrow: 1 }}>
          <Table stickyHeader>
            <TableHead>
              <TableRow>
                <TableCell><strong>Nombre</strong></TableCell>
                <TableCell><strong>Correo Electrónico</strong></TableCell>
                <TableCell><strong>Policy Asignada</strong></TableCell>
                <TableCell><strong>Estado MFA</strong></TableCell>
                <TableCell><strong>Estado</strong></TableCell>
                <TableCell align="center"><strong>Acciones</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {mockUsers.map((usr) => (
                <TableRow key={usr.id} hover>
                  <TableCell><Typography variant="body2" sx={{ fontWeight: 'bold' }}>{usr.nombre}</Typography></TableCell>
                  <TableCell>{usr.email}</TableCell>
                  <TableCell><Chip label={usr.policy} size="small" color="primary" variant="outlined" sx={{ borderRadius: 0 }} /></TableCell>
                  <TableCell>
                    {usr.mfa ? <Chip icon={<SecurityIcon />} label="Activo" color="success" size="small" sx={{ borderRadius: 0 }} /> : <Chip label="Inactivo" color="error" size="small" sx={{ borderRadius: 0 }} />}
                  </TableCell>
                  <TableCell><Chip label={usr.estado} color="success" size="small" sx={{ borderRadius: 0 }} /></TableCell>
                  <TableCell align="center">
                    <Tooltip title="Gestionar Permisos"><IconButton color="secondary" sx={{ borderRadius: 1 }}><ManageAccountsIcon /></IconButton></Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </Box>
  );
}