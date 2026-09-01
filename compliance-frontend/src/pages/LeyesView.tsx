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
import GavelIcon from '@mui/icons-material/Gavel';
import SearchIcon from '@mui/icons-material/Search';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import ArticleIcon from '@mui/icons-material/Article';

// Interfaz para la estructura de las normativas
interface Normativa {
  id: string;
  titulo: string;
  tipo: 'Ley' | 'Decreto Supremo' | 'Normativa CMF' | 'Resolución ANCI';
  alcance: string;
  estado: 'Vigente' | 'En Reforma' | 'En Consulta' | 'Derogada';
  fechaPublicacion: string;
}

// Datos basados en tu investigación legal
const NORMATIVAS_MOCK: Normativa[] = [
  { 
    id: 'Ley 21.663', 
    titulo: 'Ley Marco de Ciberseguridad', 
    tipo: 'Ley', 
    alcance: 'Servicios Esenciales y OIV', 
    estado: 'Vigente', 
    fechaPublicacion: '2024-04-08' 
  },
  { 
    id: 'Ley 19.628', 
    titulo: 'Protección de la Vida Privada (Datos Personales)', 
    tipo: 'Ley', 
    alcance: 'Toda organización que trate datos personales', 
    estado: 'En Reforma', 
    fechaPublicacion: '1999-08-28' 
  },
  { 
    id: 'RAN 20-10', 
    titulo: 'Gestión de Riesgo Operacional y Ciberseguridad (CMF)', 
    tipo: 'Normativa CMF', 
    alcance: 'Bancos e Instituciones Financieras', 
    estado: 'Vigente', 
    fechaPublicacion: '2020-01-01' 
  },
  { 
    id: 'Reglamento OIV', 
    titulo: 'Calificación de Operadores de Importancia Vital', 
    tipo: 'Decreto Supremo', 
    alcance: 'Telecomunicaciones, Energía, Salud, Banca', 
    estado: 'En Consulta', 
    fechaPublicacion: '2025-09-16' 
  }
];

export default function LeyesView() {
  const [searchTerm, setSearchTerm] = useState('');

  const getTipoColor = (tipo: Normativa['tipo']) => {
    switch (tipo) {
      case 'Ley': return 'primary';
      case 'Decreto Supremo': return 'secondary';
      case 'Normativa CMF': return 'info';
      case 'Resolución ANCI': return 'warning';
      default: return 'default';
    }
  };

  const getEstadoColor = (estado: Normativa['estado']) => {
    switch (estado) {
      case 'Vigente': return 'success';
      case 'En Reforma': return 'warning';
      case 'En Consulta': return 'info';
      case 'Derogada': return 'error';
      default: return 'default';
    }
  };

  const normativasFiltradas = NORMATIVAS_MOCK.filter(norma => 
    norma.titulo.toLowerCase().includes(searchTerm.toLowerCase()) || 
    norma.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Box sx={{ maxWidth: 1200, margin: 'auto' }}>
      <Paper elevation={2} sx={{ p: 4 }}>
        
        {/* Cabecera */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box>
            <Typography variant="h5" color="primary" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <GavelIcon /> Biblioteca Legal y Normativa
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Repositorio centralizado de los marcos regulatorios aplicables a la institución.
            </Typography>
          </Box>
          <Button variant="outlined" startIcon={<ArticleIcon />}>
            Añadir Normativa
          </Button>
        </Box>

        {/* Buscador */}
        <Box sx={{ display: 'flex', mb: 3 }}>
          <TextField
            size="small"
            placeholder="Buscar por nombre de ley, decreto o ID..."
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

        {/* Tabla de Normativas */}
        <TableContainer component={Paper} variant="outlined">
          <Table aria-label="Tabla de normativas legales">
            <TableHead sx={{ bgcolor: 'rgba(0, 0, 0, 0.04)' }}>
              <TableRow>
                <TableCell><strong>Cuerpo Legal</strong></TableCell>
                <TableCell><strong>Título</strong></TableCell>
                <TableCell><strong>Tipo</strong></TableCell>
                <TableCell><strong>Alcance de Aplicación</strong></TableCell>
                <TableCell><strong>Estado</strong></TableCell>
                <TableCell align="center"><strong>Texto Oficial</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {normativasFiltradas.length > 0 ? (
                normativasFiltradas.map((norma) => (
                  <TableRow key={norma.id} hover>
                    <TableCell sx={{ fontWeight: 'bold' }}>{norma.id}</TableCell>
                    <TableCell>{norma.titulo}</TableCell>
                    <TableCell>
                      <Chip 
                        label={norma.tipo} 
                        color={getTipoColor(norma.tipo)} 
                        size="small" 
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell>{norma.alcance}</TableCell>
                    <TableCell>
                      <Chip 
                        label={norma.estado} 
                        color={getEstadoColor(norma.estado)} 
                        size="small" 
                      />
                    </TableCell>
                    <TableCell align="center">
                      <Tooltip title="Ver texto original (Diario Oficial / BCN)">
                        <IconButton size="small" color="primary">
                          <OpenInNewIcon />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 3 }}>
                    <Typography variant="body1" color="text.secondary">
                      No se encontraron normativas que coincidan con la búsqueda.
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