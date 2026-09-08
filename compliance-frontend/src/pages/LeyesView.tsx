import { useState, useEffect } from 'react';
import { 
  Box, Paper, Typography, Table, TableBody, TableCell, TableContainer, 
  TableHead, TableRow, Chip, IconButton, Tooltip, TextField, 
  InputAdornment, Button, CircularProgress, Alert
} from '@mui/material';
import GavelIcon from '@mui/icons-material/Gavel';
import SearchIcon from '@mui/icons-material/Search';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import ArticleIcon from '@mui/icons-material/Article';
import HistoryIcon from '@mui/icons-material/History';

interface Normativa {
  id: string;
  titulo: string;
  tipo: 'Ley' | 'Decreto Supremo' | 'Normativa CMF' | 'Resolución ANCI';
  alcance: string;
  estado: 'Vigente' | 'En Reforma' | 'En Consulta' | 'Derogada';
  fechaPublicacion: string;
}

interface HistorialModificacion {
  autor: string;
  fecha: string;
  mensaje: string;
  url: string;
}

export default function LeyesView() {
  const [searchTerm, setSearchTerm] = useState('');
  const [normativas, setNormativas] = useState<Normativa[]>([]);
  const [historial, setHistorial] = useState<HistorialModificacion | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // CONFIGURACIÓN GITHUB DEL USUARIO
  const GITHUB_USER = 'AntonioReyH'; 
  const GITHUB_REPO = 'cibercompliance-datos-abiertos'; 
  const FILE_PATH = 'leyes_normativas.json'; // Archivo JSON específico para las leyes

  useEffect(() => {
    const fetchDatosDesdeGitHub = async () => {
      try {
        // 1. PRIMERO: Descargar el historial de auditoría de la API
        const apiCommitsUrl = `https://api.github.com/repos/${GITHUB_USER}/${GITHUB_REPO}/commits?path=${FILE_PATH}&per_page=1`;
        // Agregamos un timestamp para forzar al navegador a ignorar su caché local
        const resCommits = await fetch(`${apiCommitsUrl}&t=${new Date().getTime()}`);
        const dataCommits = await resCommits.json();

        let commitSha = 'main'; // Fallback por defecto

        if (dataCommits.length > 0) {
          const ultimoCommit = dataCommits[0];
          commitSha = ultimoCommit.sha; // Extraemos el hash único criptográfico

          setHistorial({
            autor: ultimoCommit.commit.author.name,
            fecha: new Date(ultimoCommit.commit.author.date).toLocaleString('es-CL'),
            mensaje: ultimoCommit.commit.message,
            url: ultimoCommit.html_url
          });
        }

        // 2. SEGUNDO: Descargar el JSON usando el HASH exacto (evita el caché de GitHub y no genera CORS)
        const rawUrl = `https://raw.githubusercontent.com/${GITHUB_USER}/${GITHUB_REPO}/${commitSha}/${FILE_PATH}`;
        
        // Petición simple sin headers personalizados para que GitHub lo permita
        const resLeyes = await fetch(rawUrl);
        
        if (!resLeyes.ok) throw new Error('No se pudo conectar con el repositorio legal público.');
        const dataLeyes = await resLeyes.json();
        setNormativas(dataLeyes);

      } catch (err: any) {
        setError(err.message);
      } finally {
        setCargando(false);
      }
    };

    fetchDatosDesdeGitHub();
  }, []);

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

  const normativasFiltradas = normativas.filter(norma => 
    norma.titulo.toLowerCase().includes(searchTerm.toLowerCase()) || 
    norma.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Box sx={{ width: '100%' }}>
      <Paper elevation={2} sx={{ p: 4, width: '100%' }}>
        
        {/* Cabecera */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
          <Box>
            <Typography variant="h5" color="primary" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <GavelIcon /> Biblioteca Legal y Normativa
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Repositorio centralizado de los marcos regulatorios aplicables. Sincronizado en tiempo real.
            </Typography>
          </Box>
          <Button variant="outlined" startIcon={<ArticleIcon />}>
            Proponer Nueva Normativa
          </Button>
        </Box>

        {/* Panel de Trazabilidad y Auditoría */}
        {!cargando && historial && (
          <Alert severity="info" icon={<HistoryIcon />} sx={{ mb: 3 }}>
            <strong>Última actualización legal:</strong> {historial.fecha} por <strong>{historial.autor}</strong>.<br/>
            <strong>Justificación (Commit):</strong> "{historial.mensaje}". <br/>
            <a href={historial.url} target="_blank" rel="noreferrer">Ver registro de cambios criptográficos en GitHub</a>.
          </Alert>
        )}

        {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

        {/* Buscador */}
        <Box sx={{ display: 'flex', mb: 3 }}>
          <TextField
            size="small"
            placeholder="Buscar por nombre de ley, decreto o ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            sx={{ flexGrow: 1, maxWidth: 500 }}
            slotProps={{ input: { startAdornment: (<InputAdornment position="start"><SearchIcon color="action" /></InputAdornment>) } }}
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
              {cargando ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 5 }}>
                    <CircularProgress />
                    <Typography variant="body2" sx={{ mt: 2 }}>Sincronizando con repositorio legal auditable...</Typography>
                  </TableCell>
                </TableRow>
              ) : normativasFiltradas.length > 0 ? (
                normativasFiltradas.map((norma) => (
                  <TableRow key={norma.id} hover>
                    <TableCell sx={{ fontWeight: 'bold' }}>{norma.id}</TableCell>
                    <TableCell>{norma.titulo}</TableCell>
                    <TableCell>
                      <Chip label={norma.tipo} color={getTipoColor(norma.tipo)} size="small" variant="outlined" />
                    </TableCell>
                    <TableCell>{norma.alcance}</TableCell>
                    <TableCell>
                      <Chip label={norma.estado} color={getEstadoColor(norma.estado)} size="small" />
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
                      No se encontraron normativas.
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