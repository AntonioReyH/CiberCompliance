import { useState } from 'react';
import { Box, Paper, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Chip, TextField, InputAdornment, Button } from '@mui/material';
import AssessmentIcon from '@mui/icons-material/Assessment';
import SearchIcon from '@mui/icons-material/Search';
import DownloadIcon from '@mui/icons-material/Download';

export default function AuditoriasView() {
  const [searchTerm, setSearchTerm] = useState('');

  const mockLogs = [
    { id: 1042, timestamp: '2026-09-24 14:10:05', usuario: 'Admin_Sistema', modulo: 'Controles DOC', accion: 'Evaluación actualizada a: Implementado en DOC-001' },
    { id: 1041, timestamp: '2026-09-24 13:45:12', usuario: 'SIEM_Auto', modulo: 'Incidentes', accion: 'Nuevo incidente detectado: INC-2026-001' },
    { id: 1040, timestamp: '2026-09-24 09:00:00', usuario: 'María González', modulo: 'Autenticación', accion: 'Inicio de sesión exitoso (MFA Validado)' }
  ];

  return (
    <Box sx={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Paper elevation={0} sx={{ p: 3, flexGrow: 1, borderRadius: 0, border: '1px solid #e0e0e0', display: 'flex', flexDirection: 'column' }}>
        
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
          <Box>
            <Typography variant="h5" color="primary" sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 'bold' }}>
              <AssessmentIcon sx={{ borderRadius: 0 }} /> Registro Global de Auditoría
            </Typography>
            <Typography variant="body2" color="text.secondary">Historial inmutable de todas las transacciones y accesos en el sistema.</Typography>
          </Box>
          <Button variant="outlined" color="primary" startIcon={<DownloadIcon />} sx={{ borderRadius: 0 }}>Exportar Log</Button>
        </Box>

        <Box sx={{ display: 'flex', mb: 3 }}>
          <TextField size="small" placeholder="Buscar por acción, usuario o módulo..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} sx={{ flexGrow: 1, maxWidth: 500, '& .MuiOutlinedInput-root': { borderRadius: 0 } }} slotProps={{ input: { startAdornment: (<InputAdornment position="start"><SearchIcon color="action" /></InputAdornment>) } }} />
        </Box>

        <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid rgba(0,0,0,0.1)', borderRadius: 0, flexGrow: 1 }}>
          <Table stickyHeader size="small">
            <TableHead>
              <TableRow>
                <TableCell width="10%"><strong>ID Log</strong></TableCell>
                <TableCell width="20%"><strong>Timestamp</strong></TableCell>
                <TableCell width="20%"><strong>Usuario / Actor</strong></TableCell>
                <TableCell width="15%"><strong>Módulo</strong></TableCell>
                <TableCell width="35%"><strong>Acción Registrada</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {mockLogs.map((log) => (
                <TableRow key={log.id} hover>
                  <TableCell><Typography variant="caption" sx={{ color: 'text.secondary', fontFamily: 'monospace' }}>#{log.id}</Typography></TableCell>
                  <TableCell><Typography variant="body2" sx={{ fontWeight: 'bold' }}>{log.timestamp}</Typography></TableCell>
                  <TableCell>{log.usuario}</TableCell>
                  <TableCell><Chip label={log.modulo} size="small" sx={{ borderRadius: 0 }} /></TableCell>
                  <TableCell>{log.accion}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </Box>
  );
}