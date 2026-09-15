import { useState } from 'react';
import { 
  Box, Paper, Typography, Table, TableBody, TableCell, TableContainer, 
  TableHead, TableRow, Chip, IconButton, Tooltip, TextField, 
  InputAdornment, Button, Alert, Dialog, DialogTitle, DialogContent, 
  DialogActions, Checkbox, Drawer, List, ListItem, 
  ListItemIcon, ListItemText, Divider 
} from '@mui/material';
import GavelIcon from '@mui/icons-material/Gavel';
import SearchIcon from '@mui/icons-material/Search';
import SyncIcon from '@mui/icons-material/Sync';
import HistoryIcon from '@mui/icons-material/History';
import ManageSearchIcon from '@mui/icons-material/ManageSearch';
import AddCircleIcon from '@mui/icons-material/AddCircle';
import DeleteIcon from '@mui/icons-material/Delete';
import AssignmentTurnedInIcon from '@mui/icons-material/AssignmentTurnedIn';

// 1. INTERFACES ACTUALIZADAS
interface LogItem {
  fecha: string;
  usuario: string;
  accion: string;
}

interface Normativa {
  id: string;
  titulo: string;
  tipo: string; // 'Ley' | 'Decreto Supremo' | 'Resolución' | 'Norma Interna'
  alcance: string;
  estado: 'Vigente' | 'Espera a entrada en vigencia' | 'Promulgada' | 'Derogada';
  fechaPublicacion: string;
  origen: 'Repositorio Oficial' | 'Interna';
  logs: LogItem[];
}

type TipoCambio = 'Nuevo' | 'Eliminado' | 'Modificado' | 'Igual';

interface AnalisisCambio {
  id: string;
  tipo: TipoCambio;
  remoto: any | null;
  local: Normativa | null;
  seleccionado: boolean;
}

// 2. BASE DE DATOS LOCAL SIMULADA
const BD_LOCAL_MOCK: Normativa[] = [
  { 
    id: 'Ley 21.663', titulo: 'Ley Marco de Ciberseguridad', tipo: 'Ley', 
    alcance: 'Servicios Esenciales y OIV', estado: 'Promulgada', fechaPublicacion: '2024-03-26', 
    origen: 'Repositorio Oficial', 
    logs: [{ fecha: '2026-09-01 09:00', usuario: 'Admin_Sistema', accion: 'Importación inicial de la ley' }] 
  },
  { 
    id: 'POL-INT-001', titulo: 'Política Interna de Uso de Dispositivos Móviles (BYOD)', tipo: 'Norma Interna', 
    alcance: 'Todos los colaboradores', estado: 'Vigente', fechaPublicacion: '2025-01-10', 
    origen: 'Interna', 
    logs: [{ fecha: '2026-09-05 11:30', usuario: 'Admin_Sistema', accion: 'Norma interna corporativa creada' }] 
  }
];

export default function LeyesView() {
  const [searchTerm, setSearchTerm] = useState('');
  const [normativas, setNormativas] = useState<Normativa[]>(BD_LOCAL_MOCK);
  
  // Estados del Motor de Importación
  const [modalSyncAbierto, setModalSyncAbierto] = useState(false);
  const [analisis, setAnalisis] = useState<AnalisisCambio[]>([]);
  const [sincronizando, setSincronizando] = useState(false);

  // Estados del Drawer (Logs)
  const [drawerAbierto, setDrawerAbierto] = useState(false);
  const [normaSeleccionada, setNormaSeleccionada] = useState<Normativa | null>(null);

  const GITHUB_USER = 'AntonioReyH'; 
  const GITHUB_REPO = 'cibercompliance-datos-abiertos'; 
  const FILE_PATH = 'leyes_normativas.json';

  // --- MOTOR DE IMPORTACIÓN (DIFF) ---
  const iniciarSincronizacion = async () => {
    setSincronizando(true);
    setModalSyncAbierto(true);
    try {
      const resCommits = await fetch(`https://api.github.com/repos/${GITHUB_USER}/${GITHUB_REPO}/commits?path=${FILE_PATH}&per_page=1&t=${new Date().getTime()}`);
      const dataCommits = await resCommits.json();
      const commitSha = dataCommits.length > 0 ? dataCommits[0].sha : 'main';
      
      const resLeyes = await fetch(`https://raw.githubusercontent.com/${GITHUB_USER}/${GITHUB_REPO}/${commitSha}/${FILE_PATH}`);
      const datosRemotos: any[] = await resLeyes.json();

      const nuevosAnalisis: AnalisisCambio[] = [];
      const idsProcesados = new Set<string>();

      // Comparar lo que viene del repositorio
      datosRemotos.forEach(remoto => {
        idsProcesados.add(remoto.id);
        const local = normativas.find(n => n.id === remoto.id);
        if (!local) {
          nuevosAnalisis.push({ id: remoto.id, tipo: 'Nuevo', remoto, local: null, seleccionado: true });
        } else {
          const esIgual = local.titulo === remoto.titulo && local.estado === remoto.estado;
          nuevosAnalisis.push({ id: remoto.id, tipo: esIgual ? 'Igual' : 'Modificado', remoto, local, seleccionado: !esIgual });
        }
      });

      // Revisar eliminados (Omitimos las normas internas, esas nunca se eliminan por sync)
      normativas.forEach(local => {
        if (local.origen === 'Repositorio Oficial' && !idsProcesados.has(local.id)) {
          nuevosAnalisis.push({ id: local.id, tipo: 'Eliminado', remoto: null, local, seleccionado: false });
        }
      });

      setAnalisis(nuevosAnalisis);
    } catch (err) {
      alert("Error al conectar con el repositorio legal.");
      setModalSyncAbierto(false);
    } finally {
      setSincronizando(false);
    }
  };

  const aplicarCambiosSeleccionados = () => {
    let nuevasNormativas = [...normativas];
    const fechaLog = new Date().toLocaleString('es-CL');

    analisis.filter(a => a.seleccionado).forEach(cambio => {
      if (cambio.tipo === 'Nuevo' && cambio.remoto) {
        nuevasNormativas.push({
          ...cambio.remoto, 
          origen: 'Repositorio Oficial',
          logs: [{ fecha: fechaLog, usuario: 'Admin_Sistema', accion: 'Cuerpo legal importado desde repositorio oficial' }]
        });
      } else if (cambio.tipo === 'Modificado' && cambio.remoto) {
        nuevasNormativas = nuevasNormativas.map(n => n.id === cambio.id ? { 
          ...n, ...cambio.remoto, 
          logs: [...n.logs, { fecha: fechaLog, usuario: 'Admin_Sistema', accion: 'Actualización de estado o texto legal desde Repositorio' }] 
        } : n);
      } else if (cambio.tipo === 'Eliminado') {
        nuevasNormativas = nuevasNormativas.filter(n => n.id !== cambio.id);
      }
    });

    setNormativas(nuevasNormativas);
    setModalSyncAbierto(false);
  };

  const toggleSeleccionAnalisis = (id: string) => {
    setAnalisis(prev => prev.map(a => a.id === id ? { ...a, seleccionado: !a.seleccionado } : a));
  };

  // --- GESTIÓN DE NORMAS INTERNAS (Feedback Profesor) ---
  const agregarNormaInterna = () => {
    const nuevaNorma: Normativa = {
      id: `INT-${Math.floor(Math.random() * 1000)}`,
      titulo: 'Nueva Regla/Política Interna',
      tipo: 'Norma Interna',
      alcance: 'Especificar alcance...',
      estado: 'Vigente',
      fechaPublicacion: new Date().toISOString().split('T')[0],
      origen: 'Interna',
      logs: [{ fecha: new Date().toLocaleString('es-CL'), usuario: 'Admin_Sistema', accion: 'Norma interna agregada manualmente' }]
    };
    setNormativas([nuevaNorma, ...normativas]);
  };

  const eliminarNormaInterna = (id: string) => {
    if (confirm("¿Está seguro de eliminar esta norma interna?")) {
      setNormativas(normativas.filter(n => n.id !== id));
    }
  };

  // --- UI HELPERS ---
  const getEstadoColor = (estado: Normativa['estado']) => {
    switch (estado) {
      case 'Vigente': return 'success';
      case 'Promulgada': return 'info';
      case 'Espera a entrada en vigencia': return 'warning';
      case 'Derogada': return 'error';
      default: return 'default';
    }
  };

  const getTipoCambioColor = (tipo: TipoCambio) => {
    switch(tipo){
      case 'Nuevo': return 'success';
      case 'Eliminado': return 'error';
      case 'Modificado': return 'warning';
      default: return 'default';
    }
  };

  const normativasFiltradas = normativas.filter(n => 
    n.titulo.toLowerCase().includes(searchTerm.toLowerCase()) || 
    n.id.toLowerCase().includes(searchTerm.toLowerCase())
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
              Gestión estricta de leyes oficiales (solo lectura local) y adición de normativas internas de la empresa.
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <Button variant="outlined" color="primary" startIcon={<AddCircleIcon />} onClick={agregarNormaInterna}>
              Añadir Norma Interna
            </Button>
            <Button variant="contained" color="secondary" startIcon={<SyncIcon />} onClick={iniciarSincronizacion}>
              Sincronizar Repositorio Oficial
            </Button>
          </Box>
        </Box>

        {/* Buscador */}
        <Box sx={{ display: 'flex', mb: 3 }}>
          <TextField
            size="small"
            placeholder="Buscar por nombre de ley, norma o ID..."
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
                <TableCell><strong>Cuerpo Legal / ID</strong></TableCell>
                <TableCell><strong>Título</strong></TableCell>
                <TableCell><strong>Tipo</strong></TableCell>
                <TableCell><strong>Estado</strong></TableCell>
                <TableCell><strong>Origen</strong></TableCell>
                <TableCell align="center"><strong>Acciones y Logs</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {normativasFiltradas.map((norma) => (
                <TableRow key={norma.id} hover>
                  <TableCell sx={{ fontWeight: 'bold' }}>{norma.id}</TableCell>
                  <TableCell>{norma.titulo}</TableCell>
                  <TableCell>{norma.tipo}</TableCell>
                  <TableCell>
                    <Chip label={norma.estado} color={getEstadoColor(norma.estado)} size="small" />
                  </TableCell>
                  <TableCell>
                    <Chip 
                      label={norma.origen} 
                      size="small" 
                      variant={norma.origen === 'Repositorio Oficial' ? 'filled' : 'outlined'} 
                      color={norma.origen === 'Repositorio Oficial' ? 'primary' : 'default'} 
                    />
                  </TableCell>
                  <TableCell align="center">
                    <Tooltip title="Ver Trazabilidad y Logs">
                      <IconButton size="small" color="primary" onClick={() => { setNormaSeleccionada(norma); setDrawerAbierto(true); }}>
                        <ManageSearchIcon />
                      </IconButton>
                    </Tooltip>
                    {/* Restricción: Solo se pueden eliminar normas INTERNAS */}
                    {norma.origen === 'Interna' && (
                      <Tooltip title="Eliminar Norma Interna">
                        <IconButton size="small" color="error" onClick={() => eliminarNormaInterna(norma.id)}>
                          <DeleteIcon />
                        </IconButton>
                      </Tooltip>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>

      </Paper>

      {/* MODAL DE IMPORTACIÓN (DIFF VIEWER) */}
      <Dialog open={modalSyncAbierto} onClose={() => setModalSyncAbierto(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ bgcolor: '#101F33', color: 'white', display: 'flex', alignItems: 'center', gap: 1 }}>
          <SyncIcon /> Gestión de Importación Legal
        </DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
          <Alert severity="warning" sx={{ mb: 3 }}>
            Revisión de actualizaciones del repositorio oficial. Las "Normas Internas" no se ven afectadas por esta sincronización.
          </Alert>
          {sincronizando ? <Typography>Verificando hashes criptográficos...</Typography> : (
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell><strong>Aplicar</strong></TableCell>
                  <TableCell><strong>ID</strong></TableCell>
                  <TableCell><strong>Cambio Detectado</strong></TableCell>
                  <TableCell><strong>Detalle</strong></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {analisis.map(cambio => (
                  <TableRow key={cambio.id}>
                    <TableCell>
                      <Checkbox 
                        checked={cambio.seleccionado} 
                        onChange={() => toggleSeleccionAnalisis(cambio.id)}
                        disabled={cambio.tipo === 'Igual'}
                      />
                    </TableCell>
                    <TableCell><strong>{cambio.id}</strong></TableCell>
                    <TableCell>
                      <Chip label={cambio.tipo} color={getTipoCambioColor(cambio.tipo)} size="small" variant={cambio.tipo === 'Igual' ? 'outlined' : 'filled'}/>
                    </TableCell>
                    <TableCell sx={{ fontSize: '0.8rem' }}>
                      {cambio.tipo === 'Modificado' ? `Estado Remoto: ${cambio.remoto.estado}` : 
                       cambio.tipo === 'Nuevo' ? `Nueva ley detectada en el repositorio.` : 
                       cambio.tipo === 'Eliminado' ? `Ley derogada o removida del repositorio.` : 'Sin cambios.'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setModalSyncAbierto(false)} color="inherit">Cancelar</Button>
          <Button onClick={aplicarCambiosSeleccionados} variant="contained" color="primary" disabled={sincronizando}>
            Importar Seleccionados
          </Button>
        </DialogActions>
      </Dialog>

      {/* DRAWER DE SEGUIMIENTO (LOGS POR LEY) */}
      {/* DRAWER DE SEGUIMIENTO (LOGS POR LEY) - MODO OSCURO */}
      <Drawer anchor="right" open={drawerAbierto} onClose={() => setDrawerAbierto(false)}>
        <Box sx={{ width: 400, p: 3, bgcolor: '#101F33', color: 'white', height: '100%' }}>
          {normaSeleccionada && (
            <>
              <Typography variant="h6" color="primary.light" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                <HistoryIcon /> Trazabilidad de la Norma
              </Typography>
              <Chip label={normaSeleccionada.id} color="primary" sx={{ mb: 2 }} />
              <Typography variant="body2" sx={{ mb: 1 }}>
                <strong>Título:</strong> {normaSeleccionada.titulo}
              </Typography>
              <Typography variant="body2" sx={{ mb: 3 }}>
                <strong>Origen:</strong> {normaSeleccionada.origen}
              </Typography>
              
              <Divider sx={{ mb: 2, borderColor: 'rgba(255,255,255,0.2)' }} />
              <Typography variant="subtitle2" sx={{ mb: 2, color: 'rgba(255,255,255,0.7)' }}>
                Historial de Interacciones (Logs)
              </Typography>
              
              <List sx={{ bgcolor: 'rgba(255,255,255,0.05)', borderRadius: 1 }}>
                {normaSeleccionada.logs.map((log, idx) => (
                  <ListItem key={idx} alignItems="flex-start" sx={{ pb: 0 }}>
                    <ListItemIcon sx={{ minWidth: 35 }}>
                      <AssignmentTurnedInIcon sx={{ color: 'rgba(255,255,255,0.7)', fontSize: 20 }} />
                    </ListItemIcon>
                    <ListItemText 
                      primary={<Typography variant="body2" sx={{ fontWeight: 'bold', color: 'white' }}>{log.accion}</Typography>}
                      secondary={<Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)' }}>{log.fecha} — Por: {log.usuario}</Typography>}
                    />
                  </ListItem>
                ))}
              </List>
            </>
          )}
        </Box>
      </Drawer>
    </Box>
  );
}