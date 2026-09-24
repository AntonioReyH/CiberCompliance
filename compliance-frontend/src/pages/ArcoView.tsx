import { useState } from 'react';
import { Box, Paper, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Chip, IconButton, Tooltip, TextField, InputAdornment, Button } from '@mui/material';
import PrivacyTipIcon from '@mui/icons-material/PrivacyTip';
import SearchIcon from '@mui/icons-material/Search';
import ManageSearchIcon from '@mui/icons-material/ManageSearch';
import RuleIcon from '@mui/icons-material/Rule';

export default function ArcoView() {
  const [searchTerm, setSearchTerm] = useState('');

  const mockArco = [
    { id: 'ARCO-042', tipo: 'Cancelación', solicitante: 'Juan Pérez', plazo: '2026-10-01', estado: 'En Plazo Legal' },
    { id: 'ARCO-043', tipo: 'Acceso', solicitante: 'María Gómez', plazo: '2026-09-22', estado: 'Vencida' }
  ];

  return (
    <Box sx={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Paper elevation={0} sx={{ p: 3, flexGrow: 1, borderRadius: 0, border: '1px solid #e0e0e0', display: 'flex', flexDirection: 'column' }}>
        
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
          <Box>
            <Typography variant="h5" color="primary" sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 'bold' }}>
              <PrivacyTipIcon sx={{ borderRadius: 0 }} /> Solicitudes de Derechos ARCO
            </Typography>
            <Typography variant="body2" color="text.secondary">Gestión de Acceso, Rectificación, Cancelación y Oposición de datos personales.</Typography>
          </Box>
          <Button variant="outlined" color="primary" sx={{ borderRadius: 0 }}>Registrar Solicitud Manual</Button>
        </Box>

        <Box sx={{ display: 'flex', mb: 3 }}>
          <TextField size="small" placeholder="Buscar por ID o solicitante..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} sx={{ flexGrow: 1, maxWidth: 500, '& .MuiOutlinedInput-root': { borderRadius: 0 } }} slotProps={{ input: { startAdornment: (<InputAdornment position="start"><SearchIcon color="action" /></InputAdornment>) } }} />
        </Box>

        <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid rgba(0,0,0,0.1)', borderRadius: 0, flexGrow: 1 }}>
          <Table stickyHeader>
            <TableHead>
              <TableRow>
                <TableCell><strong>ID Solicitud</strong></TableCell>
                <TableCell><strong>Tipo de Derecho</strong></TableCell>
                <TableCell><strong>Solicitante</strong></TableCell>
                <TableCell><strong>Plazo de Respuesta</strong></TableCell>
                <TableCell><strong>Estado</strong></TableCell>
                <TableCell align="center"><strong>Acciones</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {mockArco.map((req) => (
                <TableRow key={req.id} hover>
                  <TableCell><Typography variant="body2" sx={{ fontWeight: 'bold' }}>{req.id}</Typography></TableCell>
                  <TableCell>{req.tipo}</TableCell>
                  <TableCell>{req.solicitante}</TableCell>
                  <TableCell>{req.plazo}</TableCell>
                  <TableCell>
                    <Chip label={req.estado} color={req.estado === 'Vencida' ? 'error' : 'warning'} size="small" sx={{ borderRadius: 0, fontWeight: 'bold' }} />
                  </TableCell>
                  <TableCell align="center">
                    <Tooltip title="Evaluar y Responder"><IconButton color="secondary" sx={{ borderRadius: 1 }}><RuleIcon /></IconButton></Tooltip>
                    <Tooltip title="Ver Detalles"><IconButton color="primary" sx={{ borderRadius: 1 }}><ManageSearchIcon /></IconButton></Tooltip>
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