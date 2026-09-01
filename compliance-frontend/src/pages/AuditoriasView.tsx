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
  TextField,
  InputAdornment,
  Button
} from '@mui/material';
import AssessmentIcon from '@mui/icons-material/Assessment';
import SearchIcon from '@mui/icons-material/Search';
import FilterListIcon from '@mui/icons-material/FilterList';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import AssignmentLateIcon from '@mui/icons-material/AssignmentLate';
import AddTaskIcon from '@mui/icons-material/AddTask';

// Interfaz que refleja las exigencias normativas de auditoría
interface Auditoria {
  id: string;
  tipo: 'Interna' | 'Externa' | 'Seguimiento';
  alcance: string;
  fechaProgramada: string;
  estado: 'Planificada' | 'En Ejecución' | 'Finalizada';
  hallazgosAbiertos: number;
  planAccion: 'Pendiente' | 'Aprobado' | 'N/A';
}

// Datos de prueba basados en el ciclo de auditoría exigido
const AUDITORIAS_MOCK: Auditoria[] = [
  { 
    id: 'AUD-2026-001', 
    tipo: 'Interna', 
    alcance: 'Revisión Sistema de Gestión (ISO 27001)', 
    fechaProgramada: '2026-10-15', 
    estado: 'Planificada', 
    hallazgosAbiertos: 0, 
    planAccion: 'N/A' 
  },
  { 
    id: 'AUD-2026-002', 
    tipo: 'Externa', 
    alcance: 'Hacking Ético Anual y Pruebas de Penetración', 
    fechaProgramada: '2026-08-01', 
    estado: 'Finalizada', 
    hallazgosAbiertos: 3, 
    planAccion: 'Pendiente' 
  },
  { 
    id: 'AUD-2026-003', 
    tipo: 'Seguimiento', 
    alcance: 'Revisión de Controles CMF y Brechas Anteriores', 
    fechaProgramada: '2026-07-10', 
    estado: 'Finalizada', 
    hallazgosAbiertos: 0, 
    planAccion: 'Aprobado' 
  }
];

export default function AuditoriasView() {
  const [searchTerm, setSearchTerm] = useState('');

  const getEstadoColor = (estado: Auditoria['estado']) => {
    switch (estado) {
      case 'Finalizada': return 'success';
      case 'En Ejecución': return 'warning';
      case 'Planificada': return 'info';
      default: return 'default';
    }
  };

  const getTipoColor = (tipo: Auditoria['tipo']) => {
    switch (tipo) {
      case 'Externa': return 'secondary';
      case 'Interna': return 'primary';
      case 'Seguimiento': return 'default';
      default: return 'default';
    }
  };

  const auditoriasFiltradas = AUDITORIAS_MOCK.filter(auditoria => 
    auditoria.alcance.toLowerCase().includes(searchTerm.toLowerCase()) || 
    auditoria.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Box sx={{ maxWidth: 1200, margin: 'auto' }}>
      <Paper elevation={2} sx={{ p: 4 }}>
        
        {/* Cabecera */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box>
            <Typography variant="h5" color="primary" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <AssessmentIcon /> Plan Anual de Auditorías y Hallazgos
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Gestión de la tercera línea de defensa: revisión objetiva, seguimiento de hallazgos y planes de acción.
            </Typography>
          </Box>
          <Button variant="contained" color="primary" startIcon={<AddTaskIcon />}>
            Programar Auditoría
          </Button>
        </Box>

        {/* Buscador y Filtros */}
        <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
          <TextField
            size="small"
            placeholder="Buscar por código o alcance..."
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

        {/* Tabla de Auditorías */}
        <TableContainer component={Paper} variant="outlined">
          <Table aria-label="Tabla de Auditorías">
            <TableHead sx={{ bgcolor: 'rgba(0, 0, 0, 0.04)' }}>
              <TableRow>
                <TableCell><strong>ID Auditoría</strong></TableCell>
                <TableCell><strong>Tipo</strong></TableCell>
                <TableCell><strong>Alcance / Objetivo</strong></TableCell>
                <TableCell><strong>Fecha Prog.</strong></TableCell>
                <TableCell><strong>Estado</strong></TableCell>
                <TableCell align="center"><strong>Hallazgos</strong></TableCell>
                <TableCell align="center"><strong>Acciones</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {auditoriasFiltradas.length > 0 ? (
                auditoriasFiltradas.map((auditoria) => (
                  <TableRow key={auditoria.id} hover>
                    <TableCell sx={{ fontWeight: 'bold' }}>{auditoria.id}</TableCell>
                    <TableCell>
                      <Chip 
                        label={auditoria.tipo} 
                        color={getTipoColor(auditoria.tipo)} 
                        size="small" 
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell>{auditoria.alcance}</TableCell>
                    <TableCell>{auditoria.fechaProgramada}</TableCell>
                    <TableCell>
                      <Chip 
                        label={auditoria.estado} 
                        color={getEstadoColor(auditoria.estado)} 
                        size="small" 
                      />
                    </TableCell>
                    <TableCell align="center">
                      {auditoria.hallazgosAbiertos > 0 ? (
                        <Chip 
                          label={`${auditoria.hallazgosAbiertos} Abiertos`} 
                          color="error" 
                          size="small" 
                        />
                      ) : (
                        <Typography variant="body2" color="text.secondary">Ninguno</Typography>
                      )}
                    </TableCell>
                    <TableCell align="center">
                      <Tooltip title="Ver Plan de Acción Correctiva">
                        <IconButton size="small" color={auditoria.planAccion === 'Pendiente' ? 'error' : 'primary'}>
                          <AssignmentLateIcon />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Descargar Informe para Directorio">
                        <IconButton size="small" color="secondary" disabled={auditoria.estado !== 'Finalizada'}>
                          <PictureAsPdfIcon />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 3 }}>
                    <Typography variant="body1" color="text.secondary">
                      No se encontraron auditorías que coincidan con la búsqueda.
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