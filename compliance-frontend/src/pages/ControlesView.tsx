import { useState, useEffect } from 'react';
import { 
  Box, Paper, Typography, Table, TableBody, TableCell, TableContainer, 
  TableHead, TableRow, Chip, IconButton, Tooltip, TextField, 
  InputAdornment, Button, CircularProgress, Alert
} from '@mui/material';
import ShieldIcon from '@mui/icons-material/Shield';
import SearchIcon from '@mui/icons-material/Search';
import EditIcon from '@mui/icons-material/Edit';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import HistoryIcon from '@mui/icons-material/History';
import FilterListIcon from '@mui/icons-material/FilterList';

interface ControlDOC {
  id: string;
  dominio: string;
  controlNorma: string;
  descripcion: string;
  medioVerificacion: string;
  estado: 'Implementado' | 'En Proceso' | 'No Implementado' | 'N/A';
}

// Interfaz para el historial de GitHub
interface HistorialModificacion {
  autor: string;
  fecha: string;
  mensaje: string;
  url: string;
}

export default function ControlesView() {
  const [searchTerm, setSearchTerm] = useState('');
  const [controles, setControles] = useState<ControlDOC[]>([]);
  const [historial, setHistorial] = useState<HistorialModificacion | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // CONFIGURACIÓN GITHUB 
  const GITHUB_USER = 'AntonioReyH'; 
  const GITHUB_REPO = 'cibercompliance-datos-abiertos'; 
  const FILE_PATH = 'matriz_controles.json';

  useEffect(() => {
    const fetchDatosDesdeGitHub = async () => {
      try {
        // 1. PRIMERO: Descargar el historial de auditoría de la API
        const apiCommitsUrl = `https://api.github.com/repos/${GITHUB_USER}/${GITHUB_REPO}/commits?path=${FILE_PATH}&per_page=1`;
        // Agregamos un timestamp a la API para evitar caché local del navegador
        const resCommits = await fetch(`${apiCommitsUrl}&t=${new Date().getTime()}`);
        const dataCommits = await resCommits.json();

        let commitSha = 'main'; // Fallback por defecto

        if (dataCommits.length > 0) {
          const ultimoCommit = dataCommits[0];
          commitSha = ultimoCommit.sha; // <-- ¡El secreto! Extraemos el hash único criptográfico

          setHistorial({
            autor: ultimoCommit.commit.author.name,
            fecha: new Date(ultimoCommit.commit.author.date).toLocaleString('es-CL'),
            mensaje: ultimoCommit.commit.message,
            url: ultimoCommit.html_url
          });
        }

        // 2. SEGUNDO: Descargar el JSON usando el HASH exacto en lugar de 'main'
        // Como el hash cambia en cada actualización, la URL es nueva y GitHub NUNCA usa caché.
        const rawUrl = `https://raw.githubusercontent.com/${GITHUB_USER}/${GITHUB_REPO}/${commitSha}/${FILE_PATH}`;
        
        const resControles = await fetch(rawUrl);
        
        if (!resControles.ok) throw new Error('No se pudo conectar con el repositorio normativo público.');
        const dataControles = await resControles.json();
        setControles(dataControles);

      } catch (err: any) {
        setError(err.message);
      } finally {
        setCargando(false);
      }
    };

    fetchDatosDesdeGitHub();
  }, []);

  const controlesFiltrados = controles.filter(control => 
    control.dominio.toLowerCase().includes(searchTerm.toLowerCase()) || 
    control.descripcion.toLowerCase().includes(searchTerm.toLowerCase()) ||
    control.controlNorma.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getEstadoColor = (estado: ControlDOC['estado']) => {
    switch (estado) {
      case 'Implementado': return 'success';
      case 'En Proceso': return 'warning';
      case 'No Implementado': return 'error';
      default: return 'default';
    }
  };

  return (
    <Box sx={{ width: '100%' }}>
      <Paper elevation={2} sx={{ p: 4, width: '100%' }}>
        
        {/* Cabecera */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
          <Box>
            <Typography variant="h5" color="primary" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <ShieldIcon /> Declaración Obligatoria de Controles (DOC)
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Matriz de controles técnicos. Fuente de datos: Repositorio normativo abierto y auditable.
            </Typography>
          </Box>
          <Button variant="contained" color="primary" startIcon={<UploadFileIcon />}>
            Exportar DOC Oficial
          </Button>
        </Box>

        {/* Panel de Trazabilidad y Auditoría */}
        {!cargando && historial && (
          <Alert severity="info" icon={<HistoryIcon />} sx={{ mb: 3 }}>
            <strong>Última actualización de la matriz:</strong> {historial.fecha} por <strong>{historial.autor}</strong>.<br/>
            <strong>Justificación (Commit):</strong> "{historial.mensaje}". <br/>
            <a href={historial.url} target="_blank" rel="noreferrer">Ver registro criptográfico y cambios exactos en GitHub</a>.
          </Alert>
        )}

        {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

        {/* Buscador */}
        <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
          <TextField
            size="small"
            placeholder="Buscar por dominio, norma o descripción..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            sx={{ flexGrow: 1 }}
            slotProps={{ input: { startAdornment: (<InputAdornment position="start"><SearchIcon color="action" /></InputAdornment>) } }}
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
                <TableCell width="15%"><strong>Dominio</strong></TableCell>
                <TableCell width="15%"><strong>Norma u Objetivo</strong></TableCell>
                <TableCell width="30%"><strong>Descripción de la Implementación</strong></TableCell>
                <TableCell width="20%"><strong>Medio de Verificación</strong></TableCell>
                <TableCell width="10%"><strong>Estado</strong></TableCell>
                <TableCell width="10%" align="center"><strong>Acciones</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {cargando ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 5 }}>
                    <CircularProgress />
                    <Typography variant="body2" sx={{ mt: 2 }}>Sincronizando con repositorio auditable externo...</Typography>
                  </TableCell>
                </TableRow>
              ) : controlesFiltrados.length > 0 ? (
                controlesFiltrados.map((control) => (
                  <TableRow key={control.id} hover>
                    <TableCell><strong>{control.dominio}</strong></TableCell>
                    <TableCell>{control.controlNorma}</TableCell>
                    <TableCell sx={{ fontSize: '0.875rem' }}>{control.descripcion}</TableCell>
                    <TableCell sx={{ fontSize: '0.875rem', color: 'text.secondary' }}>{control.medioVerificacion}</TableCell>
                    <TableCell>
                      <Chip label={control.estado} color={getEstadoColor(control.estado)} size="small" variant={control.estado === 'Implementado' ? 'filled' : 'outlined'} />
                    </TableCell>
                    <TableCell align="center">
                      <Tooltip title="Actualizar estado localmente">
                        <IconButton size="small" color="primary"><EditIcon /></IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 3 }}>
                    <Typography variant="body1" color="text.secondary">No se encontraron controles.</Typography>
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