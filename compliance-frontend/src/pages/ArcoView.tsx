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
import PrivacyTipIcon from '@mui/icons-material/PrivacyTip';
import VisibilityIcon from '@mui/icons-material/Visibility';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import SearchIcon from '@mui/icons-material/Search';
import FilterListIcon from '@mui/icons-material/FilterList';

// Interfaz para definir la estructura de una solicitud ARCO
interface SolicitudARCO {
  id: string;
  rut: string;
  tipoDerecho: 'Acceso' | 'Rectificación' | 'Cancelación' | 'Oposición';
  fechaIngreso: string;
  fechaVencimiento: string;
  estado: 'Pendiente' | 'En Revisión' | 'Respondida' | 'Rechazada';
}

// Datos de prueba (Mock)
const SOLICITUDES_MOCK: SolicitudARCO[] = [
  { id: 'REQ-2026-001', rut: '15.234.567-8', tipoDerecho: 'Acceso', fechaIngreso: '2026-08-25', fechaVencimiento: '2026-09-15', estado: 'Pendiente' },
  { id: 'REQ-2026-002', rut: '9.876.543-2', tipoDerecho: 'Cancelación', fechaIngreso: '2026-08-28', fechaVencimiento: '2026-09-18', estado: 'En Revisión' },
  { id: 'REQ-2026-003', rut: '22.345.678-9', tipoDerecho: 'Rectificación', fechaIngreso: '2026-08-10', fechaVencimiento: '2026-08-30', estado: 'Respondida' },
  { id: 'REQ-2026-004', rut: '18.765.432-1', tipoDerecho: 'Oposición', fechaIngreso: '2026-09-01', fechaVencimiento: '2026-09-21', estado: 'Pendiente' },
];

export default function ArcoView() {
  const [searchTerm, setSearchTerm] = useState('');

  // Función para determinar el color del Chip de Estado
  const getEstadoColor = (estado: SolicitudARCO['estado']) => {
    switch (estado) {
      case 'Pendiente': return 'error';
      case 'En Revisión': return 'warning';
      case 'Respondida': return 'success';
      case 'Rechazada': return 'default';
      default: return 'default';
    }
  };

  // Filtrar solicitudes por RUT o ID
  const solicitudesFiltradas = SOLICITUDES_MOCK.filter(solicitud => 
    solicitud.rut.includes(searchTerm) || solicitud.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Box sx={{ maxWidth: 1200, margin: 'auto' }}>
      <Paper elevation={2} sx={{ p: 4 }}>
        
        {/* Cabecera de la vista */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box>
            <Typography variant="h5" color="primary" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <PrivacyTipIcon /> Gestión de Derechos ARCO
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Administración de solicitudes de protección de datos personales. Ley N° 19.628.
            </Typography>
          </Box>
          <Button variant="contained" color="primary">
            Nueva Solicitud Manual
          </Button>
        </Box>

        {/* Barra de Búsqueda y Filtros */}
        <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
          <TextField
            size="small"
            placeholder="Buscar por RUT o ID de Solicitud..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            sx={{ flexGrow: 1 }}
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
          <Button variant="outlined" startIcon={<FilterListIcon />}>
            Filtrar por Estado
          </Button>
        </Box>

        {/* Tabla de Solicitudes */}
        <TableContainer component={Paper} variant="outlined">
          <Table aria-label="Tabla de solicitudes ARCO">
            <TableHead sx={{ bgcolor: 'rgba(0, 0, 0, 0.04)' }}>
              <TableRow>
                <TableCell><strong>ID Solicitud</strong></TableCell>
                <TableCell><strong>RUT Titular</strong></TableCell>
                <TableCell><strong>Tipo de Derecho</strong></TableCell>
                <TableCell><strong>Fecha Ingreso</strong></TableCell>
                <TableCell><strong>Vencimiento Legal</strong></TableCell>
                <TableCell><strong>Estado</strong></TableCell>
                <TableCell align="center"><strong>Acciones</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {solicitudesFiltradas.length > 0 ? (
                solicitudesFiltradas.map((solicitud) => (
                  <TableRow key={solicitud.id} hover>
                    <TableCell>{solicitud.id}</TableCell>
                    <TableCell>{solicitud.rut}</TableCell>
                    <TableCell>{solicitud.tipoDerecho}</TableCell>
                    <TableCell>{solicitud.fechaIngreso}</TableCell>
                    <TableCell sx={{ color: solicitud.estado === 'Pendiente' ? 'error.main' : 'inherit' }}>
                      {solicitud.fechaVencimiento}
                    </TableCell>
                    <TableCell>
                      <Chip 
                        label={solicitud.estado} 
                        color={getEstadoColor(solicitud.estado)} 
                        size="small" 
                        variant={solicitud.estado === 'Respondida' ? 'filled' : 'outlined'}
                      />
                    </TableCell>
                    <TableCell align="center">
                      <Tooltip title="Ver Detalles">
                        <IconButton size="small" color="primary">
                          <VisibilityIcon />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Marcar como Respondida">
                        <IconButton size="small" color="success" disabled={solicitud.estado === 'Respondida'}>
                          <CheckCircleIcon />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 3 }}>
                    <Typography variant="body1" color="text.secondary">
                      No se encontraron solicitudes que coincidan con la búsqueda.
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