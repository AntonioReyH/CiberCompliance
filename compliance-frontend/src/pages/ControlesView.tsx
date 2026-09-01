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
import ShieldIcon from '@mui/icons-material/Shield';
import SearchIcon from '@mui/icons-material/Search';
import EditIcon from '@mui/icons-material/Edit';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import FilterListIcon from '@mui/icons-material/FilterList';

// Interfaz que refleja los requerimientos de la DOC y el Instructivo
interface ControlDOC {
  id: string;
  dominio: string;
  controlNorma: string; // Ej: A.9.1.1
  descripcion: string;
  medioVerificacion: string;
  estado: 'Implementado' | 'En Proceso' | 'No Implementado' | 'N/A';
}

// Datos de prueba extraídos directamente de tus apuntes
const CONTROLES_MOCK: ControlDOC[] = [
  { 
    id: 'DOC-001', 
    dominio: 'Seguridad de la Arquitectura', 
    controlNorma: 'Art. 9 (Ley 21.663)', 
    descripcion: 'Diseño de red compartimentada y con privilegios mínimos.', 
    medioVerificacion: 'Planos de arquitectura de red y reglas de Firewall', 
    estado: 'Implementado' 
  },
  { 
    id: 'DOC-002', 
    dominio: 'Control de acceso', 
    controlNorma: 'A.9.1.1 Política de control de acceso', 
    descripcion: 'Contar con controles de acceso lógico basados en identificador único y contraseña. Uso de MFA para sistemas críticos.', 
    medioVerificacion: 'Evidencia de medidas de seguridad aplicadas (encriptación, restricciones de conexión)', 
    estado: 'En Proceso' 
  },
  { 
    id: 'DOC-003', 
    dominio: 'Control de acceso', 
    controlNorma: 'A.9.2.1 Registro de usuario', 
    descripcion: 'Procedimientos de gestión de acceso lógico para alta, baja y modificación de usuarios.', 
    medioVerificacion: 'Evidencia de aplicación del procedimiento en los distintos sistemas.', 
    estado: 'Implementado' 
  },
  { 
    id: 'DOC-004', 
    dominio: 'Gestión de Incidentes', 
    controlNorma: 'Res. 087 ANCI', 
    descripcion: 'Plan de respuesta rápida a incidentes que afecten servicios esenciales.', 
    medioVerificacion: 'Documento formalizado del plan de respuesta a incidentes.', 
    estado: 'No Implementado' 
  }
];

export default function ControlesView() {
  const [searchTerm, setSearchTerm] = useState('');

  const getEstadoColor = (estado: ControlDOC['estado']) => {
    switch (estado) {
      case 'Implementado': return 'success';
      case 'En Proceso': return 'warning';
      case 'No Implementado': return 'error';
      case 'N/A': return 'default';
      default: return 'default';
    }
  };

  const controlesFiltrados = CONTROLES_MOCK.filter(control => 
    control.dominio.toLowerCase().includes(searchTerm.toLowerCase()) || 
    control.descripcion.toLowerCase().includes(searchTerm.toLowerCase()) ||
    control.controlNorma.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Box sx={{ maxWidth: 1200, margin: 'auto' }}>
      <Paper elevation={2} sx={{ p: 4 }}>
        
        {/* Cabecera */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box>
            <Typography variant="h5" color="primary" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <ShieldIcon /> Declaración Obligatoria de Controles (DOC)
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Matriz de controles técnicos mitigadores para el Sistema de Gestión de Seguridad y Ciberseguridad.
            </Typography>
          </Box>
          <Button variant="contained" color="primary" startIcon={<UploadFileIcon />}>
            Exportar DOC Oficial
          </Button>
        </Box>

        {/* Buscador y Filtros */}
        <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
          <TextField
            size="small"
            placeholder="Buscar por dominio, norma o descripción..."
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
            Filtrar por Dominio
          </Button>
        </Box>

        {/* Tabla de Controles */}
        <TableContainer component={Paper} variant="outlined">
          <Table aria-label="Matriz de Controles">
            <TableHead sx={{ bgcolor: 'rgba(0, 0, 0, 0.04)' }}>
              <TableRow>
                <TableCell width="15%"><strong>Dominio / Categoría</strong></TableCell>
                <TableCell width="15%"><strong>Norma u Objetivo</strong></TableCell>
                <TableCell width="30%"><strong>Descripción de la Implementación</strong></TableCell>
                <TableCell width="20%"><strong>Medio de Verificación</strong></TableCell>
                <TableCell width="10%"><strong>Estado</strong></TableCell>
                <TableCell width="10%" align="center"><strong>Acciones</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {controlesFiltrados.length > 0 ? (
                controlesFiltrados.map((control) => (
                  <TableRow key={control.id} hover>
                    <TableCell><strong>{control.dominio}</strong></TableCell>
                    <TableCell>{control.controlNorma}</TableCell>
                    <TableCell sx={{ fontSize: '0.875rem' }}>
                      {control.descripcion}
                    </TableCell>
                    <TableCell sx={{ fontSize: '0.875rem', color: 'text.secondary' }}>
                      {control.medioVerificacion}
                    </TableCell>
                    <TableCell>
                      <Chip 
                        label={control.estado} 
                        color={getEstadoColor(control.estado)} 
                        size="small" 
                        variant={control.estado === 'Implementado' ? 'filled' : 'outlined'}
                      />
                    </TableCell>
                    <TableCell align="center">
                      <Tooltip title="Actualizar estado del control">
                        <IconButton size="small" color="primary">
                          <EditIcon />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Subir Evidencia">
                        <IconButton size="small" color="secondary">
                          <UploadFileIcon />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 3 }}>
                    <Typography variant="body1" color="text.secondary">
                      No se encontraron controles que coincidan con la búsqueda.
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