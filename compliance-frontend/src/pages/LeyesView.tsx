import { useState, useEffect } from 'react';
import { 
  Box, Paper, Typography, Table, TableBody, TableCell, TableContainer, 
  TableHead, TableRow, Chip, IconButton, Tooltip, TextField, 
  InputAdornment, Button, Alert, Dialog, DialogTitle, DialogContent, 
  DialogActions, Checkbox, Drawer, List, ListItem, 
  ListItemIcon, ListItemText, Divider, Tabs, Tab, MenuItem 
} from '@mui/material';
import GavelIcon from '@mui/icons-material/Gavel';
import SearchIcon from '@mui/icons-material/Search';
import SyncIcon from '@mui/icons-material/Sync';
import HistoryIcon from '@mui/icons-material/History';
import ManageSearchIcon from '@mui/icons-material/ManageSearch';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import AssignmentTurnedInIcon from '@mui/icons-material/AssignmentTurnedIn';
import TimelineIcon from '@mui/icons-material/Timeline';
import ThumbUpAltIcon from '@mui/icons-material/ThumbUpAlt';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';

interface LogItem {
  fecha: string;
  usuario: string;
  accion: string;
  version?: string;
}

interface ArchivoPDF {
  nombre: string;
  tamano: string;
}

interface Normativa {
  id: string;
  titulo: string;
  descripcion?: string; // NUEVO CAMPO: Detalle de la norma
  tipo: string; 
  alcance: string;
  estado: 'Vigente' | 'Espera a entrada en vigencia' | 'Promulgada' | 'Derogada';
  origen: 'Repositorio Oficial' | 'Interna';
  version: string;
  archivoPDF?: ArchivoPDF | null; // NUEVO CAMPO: Documento de respaldo
  
  estadoAprobacion: 'Aprobado' | 'Pendiente de Aprobación';
  aprobadoPor?: string;
  logs: LogItem[];
}

interface HistorialOficial {
  sha: string;
  autor: string;
  fecha: string;
  mensaje: string;
}

type TipoCambio = 'Nuevo' | 'Eliminado' | 'Modificado' | 'Igual';
interface AnalisisCambio {
  id: string;
  tipo: TipoCambio;
  remoto: any | null;
  local: Normativa | null;
  seleccionado: boolean;
}

const BD_LOCAL_MOCK: Normativa[] = [
  { 
    id: 'Ley 21.663', titulo: 'Ley Marco de Ciberseguridad', tipo: 'Ley', 
    descripcion: 'Ley que establece la institucionalidad, principios y normativas generales para estructurar, regular y coordinar las acciones de ciberseguridad de los organismos del Estado.',
    alcance: 'Servicios Esenciales y OIV', estado: 'Promulgada',  
    origen: 'Repositorio Oficial', version: '1.0',
    archivoPDF: { nombre: 'Ley_21663_Oficial.pdf', tamano: '1.2 MB' },
    estadoAprobacion: 'Aprobado', aprobadoPor: 'Fiscalía_Interna',
    logs: [{ fecha: '2026-09-01 09:00', usuario: 'Admin_Sistema', accion: 'Importación inicial y validada', version: '1.0' }] 
  },
  { 
    id: 'POL-INT-001', titulo: 'Política Interna de Uso de Dispositivos Móviles (BYOD)', tipo: 'Norma Interna', 
    descripcion: 'Reglamento corporativo que define las restricciones y medidas de seguridad obligatorias para teléfonos personales conectados a la red corporativa.',
    alcance: 'Todos los colaboradores', estado: 'Vigente', 
    origen: 'Interna', version: '1.0',
    archivoPDF: null,
    estadoAprobacion: 'Aprobado', aprobadoPor: 'Comité_Directivo',
    logs: [{ fecha: '2026-09-05 11:30', usuario: 'Admin_Sistema', accion: 'Norma interna corporativa aprobada', version: '1.0' }] 
  }
];

export default function LeyesView() {
  const [tabActual, setTabActual] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [normativas, setNormativas] = useState<Normativa[]>(BD_LOCAL_MOCK);
  const [historialInmutable, setHistorialInmutable] = useState<HistorialOficial[]>([]);
  
  const [modalSyncAbierto, setModalSyncAbierto] = useState(false);
  const [analisis, setAnalisis] = useState<AnalisisCambio[]>([]);
  const [sincronizando, setSincronizando] = useState(false);

  // Estados Unificados para Crear/Editar Norma Interna
  const [modalFormAbierto, setModalFormAbierto] = useState(false);
  const [modoFormulario, setModoFormulario] = useState<'Crear' | 'Editar'>('Crear');
  const [normaForm, setNormaForm] = useState<Partial<Normativa>>({});

  const [drawerAbierto, setDrawerAbierto] = useState(false);
  const [normaSeleccionada, setNormaSeleccionada] = useState<Normativa | null>(null);

  const GITHUB_USER = 'AntonioReyH'; 
  const GITHUB_REPO = 'cibercompliance-datos-abiertos'; 
  const FILE_PATH = 'leyes_normativas.json';

  useEffect(() => {
    const fetchHistorialOficial = async () => {
      try {
        const resCommits = await fetch(`https://api.github.com/repos/${GITHUB_USER}/${GITHUB_REPO}/commits?path=${FILE_PATH}&per_page=10`);
        const dataCommits = await resCommits.json();
        if (Array.isArray(dataCommits)) {
          setHistorialInmutable(dataCommits.map((c: any) => ({
            sha: c.sha.substring(0, 7), autor: c.commit.author.name,
            fecha: new Date(c.commit.author.date).toLocaleString('es-CL'), mensaje: c.commit.message
          })));
        }
      } catch (err) { console.error("Error cargando historial inmutable", err); }
    };
    fetchHistorialOficial();
  }, []);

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

      datosRemotos.forEach(remoto => {
        idsProcesados.add(remoto.id);
        const local = normativas.find(n => n.id === remoto.id);
        if (!local) nuevosAnalisis.push({ id: remoto.id, tipo: 'Nuevo', remoto, local: null, seleccionado: true });
        else {
          const esIgual = local.titulo === remoto.titulo && local.estado === remoto.estado;
          nuevosAnalisis.push({ id: remoto.id, tipo: esIgual ? 'Igual' : 'Modificado', remoto, local, seleccionado: !esIgual });
        }
      });

      normativas.forEach(local => {
        if (local.origen === 'Repositorio Oficial' && !idsProcesados.has(local.id)) {
          nuevosAnalisis.push({ id: local.id, tipo: 'Eliminado', remoto: null, local, seleccionado: false });
        }
      });

      setAnalisis(nuevosAnalisis);
    } catch (err) {
      alert("Error conectando con repositorio.");
      setModalSyncAbierto(false);
    } finally { setSincronizando(false); }
  };

  const aplicarCambiosSeleccionados = () => {
    let nuevasNormativas = [...normativas];
    const fechaLog = new Date().toLocaleString('es-CL');

    analisis.filter(a => a.seleccionado).forEach(cambio => {
      if (cambio.tipo === 'Nuevo' && cambio.remoto) {
        nuevasNormativas.push({
          ...cambio.remoto, origen: 'Repositorio Oficial', version: '1.0',
          estadoAprobacion: 'Pendiente de Aprobación', aprobadoPor: undefined,
          logs: [{ fecha: fechaLog, usuario: 'Admin_Sistema', accion: 'Ley importada. Enviada a revisión.', version: '1.0' }]
        });
      } else if (cambio.tipo === 'Modificado' && cambio.remoto) {
        nuevasNormativas = nuevasNormativas.map(n => n.id === cambio.id ? { 
          ...n, ...cambio.remoto, 
          version: (parseFloat(n.version) + 0.1).toFixed(1),
          estadoAprobacion: 'Pendiente de Aprobación', aprobadoPor: undefined,
          logs: [...n.logs, { fecha: fechaLog, usuario: 'Admin_Sistema', accion: 'Actualización sincronizada. Requiere revisión.', version: (parseFloat(n.version) + 0.1).toFixed(1) }] 
        } : n);
      } else if (cambio.tipo === 'Eliminado') {
        nuevasNormativas = nuevasNormativas.filter(n => n.id !== cambio.id);
      }
    });
    setNormativas(nuevasNormativas);
    setModalSyncAbierto(false);
  };

  // --- LÓGICA DE FORMULARIO DE NORMAS INTERNAS (CREAR/EDITAR) ---
  
  const abrirCreacionInterna = () => {
    setModoFormulario('Crear');
    setNormaForm({
      id: `INT-${Math.floor(Math.random() * 1000)}`, titulo: '', descripcion: '', 
      tipo: 'Norma Interna', alcance: '', estado: 'Vigente', origen: 'Interna', 
      version: '1.0', archivoPDF: null, logs: []
    });
    setModalFormAbierto(true);
  };

  const abrirEdicionInterna = (norma: Normativa) => {
    setModoFormulario('Editar');
    setNormaForm({ ...norma });
    setModalFormAbierto(true);
  };

  const simularSubidaPDF = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setNormaForm({ ...normaForm, archivoPDF: { nombre: file.name, tamano: `${(file.size / 1024 / 1024).toFixed(2)} MB` } });
    }
  };

  const guardarNormaInterna = () => {
    if (!normaForm.titulo || !normaForm.descripcion) {
      alert("El título y la descripción son obligatorios.");
      return;
    }

    const fechaAct = new Date().toLocaleString('es-CL');

    if (modoFormulario === 'Crear') {
      const nuevaNorma = {
        ...normaForm,
        estadoAprobacion: 'Pendiente de Aprobación', aprobadoPor: undefined,
        logs: [{ fecha: fechaAct, usuario: 'Admin_Sistema', accion: 'Norma interna creada con documentación adjunta. Esperando validación.', version: '1.0' }]
      } as Normativa;
      setNormativas([nuevaNorma, ...normativas]);
    } else {
      const nuevaVersion = (parseFloat(normaForm.version || '1.0') + 0.1).toFixed(1);
      setNormativas(prev => prev.map(n => n.id === normaForm.id ? {
        ...(normaForm as Normativa), 
        version: nuevaVersion,
        estadoAprobacion: 'Pendiente de Aprobación', aprobadoPor: undefined,
        logs: [...n.logs, { fecha: fechaAct, usuario: 'Admin_Sistema', accion: 'Norma interna editada y re-documentada. Requiere nueva validación.', version: nuevaVersion }]
      } : n));
    }
    setModalFormAbierto(false);
  };

  // --- FIN LÓGICA FORMULARIO ---

  const aprobarNormativa = (norma: Normativa) => {
    if(confirm(`¿Confirma la lectura y validación definitiva de la norma ${norma.id}? Se marcará como activa en el sistema.`)) {
      setNormativas(prev => prev.map(n => n.id === norma.id ? {
        ...n, estadoAprobacion: 'Aprobado', aprobadoPor: 'Comité_Directivo',
        logs: [...n.logs, { fecha: new Date().toLocaleString('es-CL'), usuario: 'Comité_Directivo', accion: 'Normativa revisada y validada oficialmente.' }]
      } : n));
    }
  };

  const eliminarNormaInterna = (id: string) => {
    if (confirm("¿Está seguro de eliminar esta norma interna?")) {
      setNormativas(normativas.filter(n => n.id !== id));
    }
  };

  const getEstadoColor = (estado: string) => {
    switch (estado) {
      case 'Vigente': return 'success';
      case 'Promulgada': return 'info';
      case 'Espera a entrada en vigencia': return 'warning';
      case 'Derogada': return 'error';
      default: return 'default';
    }
  };

  const normativasFiltradas = normativas.filter(n => 
    n.titulo.toLowerCase().includes(searchTerm.toLowerCase()) || n.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Box sx={{ width: '100%', height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Paper elevation={0} sx={{ flexGrow: 1, borderRadius: 0, display: 'flex', flexDirection: 'column' }}>
        
        <Box sx={{ p: 3, borderBottom: '1px solid #e0e0e0', bgcolor: 'background.paper' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
            <Box>
              <Typography variant="h5" color="primary" sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 'bold' }}>
                <GavelIcon sx={{ borderRadius: 0 }} /> Biblioteca Legal y Normativa
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Gestión estricta de leyes, políticas internas y control de lectura/aprobación.
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', gap: 2 }}>
              <Button variant="outlined" color="primary" startIcon={<AddIcon />} onClick={abrirCreacionInterna} sx={{ borderRadius: 0 }}>
                Añadir Norma Interna
              </Button>
              <Button variant="contained" color="secondary" startIcon={<SyncIcon />} onClick={iniciarSincronizacion} sx={{ borderRadius: 0 }}>
                Sincronizar Oficial
              </Button>
            </Box>
          </Box>

          <Tabs value={tabActual} onChange={(_e, val) => setTabActual(val)} textColor="primary" indicatorColor="primary">
            <Tab label="Normativas y Políticas" sx={{ fontWeight: 'bold', borderRadius: 0 }} />
            <Tab label="Historial Inmutable (Repositorio)" icon={<TimelineIcon />} iconPosition="start" sx={{ fontWeight: 'bold', borderRadius: 0 }} />
          </Tabs>
        </Box>

        {tabActual === 0 && (
          <Box sx={{ p: 3, flexGrow: 1, bgcolor: '#fbfbfb' }}>
            <Box sx={{ display: 'flex', mb: 3 }}>
              <TextField size="small" placeholder="Buscar norma o ID..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} sx={{ flexGrow: 1, maxWidth: 500, '& .MuiOutlinedInput-root': { borderRadius: 0 } }} slotProps={{ input: { startAdornment: (<InputAdornment position="start"><SearchIcon color="action" /></InputAdornment>) } }} />
            </Box>
            <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid rgba(0,0,0,0.1)', borderRadius: 0 }}>
              <Table aria-label="Tabla de normativas">
                <TableHead sx={{ bgcolor: '#f5f5f5' }}>
                  <TableRow>
                    <TableCell width="12%"><strong>ID / Versión</strong></TableCell>
                    <TableCell width="25%"><strong>Título de la Norma</strong></TableCell>
                    <TableCell width="10%" align="center"><strong>Docs</strong></TableCell>
                    <TableCell width="15%"><strong>Aprobación</strong></TableCell>
                    <TableCell width="15%"><strong>Estado / Origen</strong></TableCell>
                    <TableCell width="15%" align="center"><strong>Acciones</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {normativasFiltradas.map((norma) => (
                    <TableRow key={norma.id} hover>
                      <TableCell>
                        <Typography variant="body2" sx={{ fontWeight: 'bold' }}>{norma.id}</Typography>
                        <Chip label={`v${norma.version}`} size="small" variant="outlined" sx={{ borderRadius: 0, mt: 0.5 }} />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" sx={{ fontWeight: 'bold' }}>{norma.titulo}</Typography>
                        <Typography variant="caption" sx={{ display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 250, color: 'text.secondary', mt: 0.5 }}>
                          {norma.descripcion || 'Sin descripción detallada.'}
                        </Typography>
                      </TableCell>
                      
                      <TableCell align="center">
                        {norma.archivoPDF ? (
                          <Tooltip title={`Documento Adjunto: ${norma.archivoPDF.nombre}`}>
                            <PictureAsPdfIcon color="error" />
                          </Tooltip>
                        ) : (
                           <Typography variant="caption" color="text.secondary">-</Typography>
                        )}
                      </TableCell>

                      <TableCell>
                        {norma.estadoAprobacion === 'Aprobado' ? (
                          <Box>
                            <Chip label="Leído y Validado" color="success" size="small" sx={{ borderRadius: 0, fontWeight: 'bold', mb: 0.5 }} />
                            <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary' }}>Por: {norma.aprobadoPor}</Typography>
                          </Box>
                        ) : (
                          <Chip label="Pendiente Revisión" color="warning" size="small" variant="outlined" sx={{ borderRadius: 0, fontWeight: 'bold' }} />
                        )}
                      </TableCell>

                      <TableCell>
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, alignItems: 'flex-start' }}>
                          <Chip label={norma.estado} color={getEstadoColor(norma.estado) as any} size="small" sx={{ borderRadius: 0 }} />
                          <Chip label={norma.origen} size="small" variant="outlined" sx={{ borderRadius: 0, border: 'none', color: 'text.secondary' }} />
                        </Box>
                      </TableCell>

                      <TableCell align="center">
                        {norma.estadoAprobacion === 'Pendiente de Aprobación' && (
                          <Tooltip title="Aprobar y Oficializar">
                            <IconButton size="small" color="success" onClick={() => aprobarNormativa(norma)} sx={{ borderRadius: 1 }}>
                              <ThumbUpAltIcon />
                            </IconButton>
                          </Tooltip>
                        )}
                        <Tooltip title="Ver Documento y Trazabilidad">
                          <IconButton size="small" color="primary" onClick={() => { setNormaSeleccionada(norma); setDrawerAbierto(true); }} sx={{ borderRadius: 1 }}>
                            <ManageSearchIcon />
                          </IconButton>
                        </Tooltip>
                        {norma.origen === 'Interna' && (
                          <>
                            <Tooltip title="Editar Norma">
                              <IconButton size="small" color="secondary" onClick={() => abrirEdicionInterna(norma)} sx={{ borderRadius: 1 }}>
                                <EditIcon />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Eliminar">
                              <IconButton size="small" color="error" onClick={() => eliminarNormaInterna(norma.id)} sx={{ borderRadius: 1 }}>
                                <DeleteIcon />
                              </IconButton>
                            </Tooltip>
                          </>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        )}

        {tabActual === 1 && (
          <Box sx={{ p: 4, flexGrow: 1, bgcolor: '#fbfbfb' }}>
            <Alert severity="info" sx={{ mb: 3, borderRadius: 0 }}>Registro inmutable de modificaciones legales. Estos datos provienen directamente del repositorio externo.</Alert>
            <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid rgba(0,0,0,0.1)', borderRadius: 0 }}>
              <Table size="small">
                <TableHead sx={{ bgcolor: '#e3f2fd' }}>
                  <TableRow>
                    <TableCell width="15%"><strong>Firma (SHA)</strong></TableCell>
                    <TableCell width="20%"><strong>Fecha de Emisión</strong></TableCell>
                    <TableCell width="20%"><strong>Autoridad / Emisor</strong></TableCell>
                    <TableCell width="45%"><strong>Detalle de la Actualización Oficial</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {historialInmutable.map((item) => (
                    <TableRow key={item.sha} hover>
                      <TableCell><Typography variant="body2" sx={{ fontFamily: 'monospace', fontWeight: 'bold' }}>{item.sha}</Typography></TableCell>
                      <TableCell>{item.fecha}</TableCell>
                      <TableCell>{item.autor}</TableCell>
                      <TableCell>{item.mensaje}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        )}
      </Paper>

      {/* MODAL UNIFICADO: CREAR Y EDITAR NORMA INTERNA */}
      <Dialog open={modalFormAbierto} onClose={() => setModalFormAbierto(false)} maxWidth="md" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: '#101F33', color: 'white' }}>
          {modoFormulario === 'Crear' ? 'Registrar Nueva Norma Interna' : `Modificar Norma Interna (${normaForm.id})`}
        </DialogTitle>
        <DialogContent sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 3 }}>
          {modoFormulario === 'Editar' && (
            <Alert severity="warning" sx={{ borderRadius: 0 }}>
              La edición creará la versión v{(parseFloat(normaForm.version || '1.0') + 0.1).toFixed(1)} y requerirá nueva aprobación.
            </Alert>
          )}

          <TextField label="Título de la Política / Norma" fullWidth required value={normaForm.titulo || ''} onChange={(e) => setNormaForm({ ...normaForm, titulo: e.target.value })} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
          
          <TextField label="Alcance (A quiénes aplica)" fullWidth value={normaForm.alcance || ''} onChange={(e) => setNormaForm({ ...normaForm, alcance: e.target.value })} slotProps={{ input: { sx: { borderRadius: 0 } } }} />

          <TextField label="Descripción y Detalles" fullWidth required multiline rows={4} placeholder="Ingrese el texto completo, resumen o puntos clave de la normativa..." value={normaForm.descripcion || ''} onChange={(e) => setNormaForm({ ...normaForm, descripcion: e.target.value })} slotProps={{ input: { sx: { borderRadius: 0 } } }} />

          <Box sx={{ display: 'flex', gap: 2 }}>
            <TextField select label="Estado" fullWidth value={normaForm.estado || 'Vigente'} onChange={(e) => setNormaForm({ ...normaForm, estado: e.target.value as any })} slotProps={{ input: { sx: { borderRadius: 0 } } }}>
              {['Vigente', 'Espera a entrada en vigencia', 'Derogada'].map(est => (
                <MenuItem key={est} value={est}>{est}</MenuItem>
              ))}
            </TextField>
            
            {/* ZONA DE SUBIDA DE PDF */}
            <Box sx={{ flexGrow: 1, border: '1px dashed #ccc', p: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', bgcolor: 'rgba(0,0,0,0.02)' }}>
              <Button component="label" variant="outlined" startIcon={<CloudUploadIcon />} size="small" sx={{ borderRadius: 0 }}>
                {normaForm.archivoPDF ? 'Reemplazar PDF' : 'Adjuntar Documento Oficial (PDF)'}
                <input type="file" hidden accept="application/pdf" onChange={simularSubidaPDF} />
              </Button>
              {normaForm.archivoPDF && (
                <Typography variant="caption" sx={{ mt: 1, color: 'success.main', fontWeight: 'bold' }}>
                  Adjunto: {normaForm.archivoPDF.nombre} ({normaForm.archivoPDF.tamano})
                </Typography>
              )}
            </Box>
          </Box>

        </DialogContent>
        <DialogActions sx={{ p: 3, bgcolor: '#f9f9f9' }}>
          <Button onClick={() => setModalFormAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cancelar</Button>
          <Button onClick={guardarNormaInterna} variant="contained" color="primary" sx={{ borderRadius: 0 }}>
            {modoFormulario === 'Crear' ? 'Crear y Enviar a Revisión' : 'Guardar Edición'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* MODAL DE IMPORTACIÓN OFICIAL (Mantenido sin cambios estructurales) */}
      <Dialog open={modalSyncAbierto} onClose={() => setModalSyncAbierto(false)} maxWidth="md" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: '#101F33', color: 'white', display: 'flex', alignItems: 'center', gap: 1 }}>
          <SyncIcon /> Gestión de Importación Legal
        </DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
          {sincronizando ? <Typography>Verificando hashes...</Typography> : (
            <>
              <Alert severity="info" sx={{ mb: 2, borderRadius: 0 }}>Las nuevas leyes se importarán en estado "Pendiente de Aprobación" para revisión obligatoria.</Alert>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell><strong>Aplicar</strong></TableCell>
                    <TableCell><strong>ID</strong></TableCell>
                    <TableCell><strong>Cambio Detectado</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {analisis.map(cambio => (
                    <TableRow key={cambio.id}>
                      <TableCell><Checkbox checked={cambio.seleccionado} onChange={() => setAnalisis(prev => prev.map(a => a.id === cambio.id ? { ...a, seleccionado: !a.seleccionado } : a))} disabled={cambio.tipo === 'Igual'} /></TableCell>
                      <TableCell><strong>{cambio.id}</strong></TableCell>
                      <TableCell><Chip label={cambio.tipo} size="small" variant={cambio.tipo === 'Igual' ? 'outlined' : 'filled'} sx={{ borderRadius: 0 }}/></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 3, bgcolor: '#f9f9f9' }}>
          <Button onClick={() => setModalSyncAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cancelar</Button>
          <Button onClick={aplicarCambiosSeleccionados} variant="contained" color="primary" disabled={sincronizando} sx={{ borderRadius: 0 }}>Importar a Revisión</Button>
        </DialogActions>
      </Dialog>

      {/* DRAWER DE LOGS Y DOCUMENTACIÓN */}
      <Drawer 
        anchor="right" 
        open={drawerAbierto} 
        onClose={() => setDrawerAbierto(false)}
        sx={{ '& .MuiDrawer-paper': { width: { xs: '100%', sm: 600 }, maxWidth: '100%' } }}
      >
        <Box sx={{ width: '100%', p: 4, bgcolor: '#101F33', color: 'white', height: '100%', overflowY: 'auto' }}>
          {normaSeleccionada && (
            <>
              <Typography variant="h6" color="primary.light" sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
                <HistoryIcon /> Trazabilidad y Documentación Legal
              </Typography>
              <Chip label={normaSeleccionada.id} color="primary" sx={{ mb: 2, borderRadius: 0 }} />
              
              {/* SECCIÓN DE DATOS DE LA NORMA */}
              <Box sx={{ bgcolor: 'rgba(255,255,255,0.05)', p: 2, mb: 3, borderLeft: '4px solid #1976d2' }}>
                <Typography variant="body2" sx={{ mb: 1, wordBreak: 'break-word' }}>
                  <strong>Título:</strong> {normaSeleccionada.titulo}
                </Typography>
                <Typography variant="body2" sx={{ mb: 1 }}>
                  <strong>Origen:</strong> {normaSeleccionada.origen} | <strong>Alcance:</strong> {normaSeleccionada.alcance}
                </Typography>
                <Typography variant="body2" sx={{ wordBreak: 'break-word', mt: 2, color: 'rgba(255,255,255,0.8)', whiteSpace: 'pre-wrap' }}>
                  {normaSeleccionada.descripcion || 'Sin descripción detallada ingresada en el sistema.'}
                </Typography>
                
                {/* BOTÓN DE DESCARGA PDF */}
                {normaSeleccionada.archivoPDF && (
                  <Button variant="contained" color="error" startIcon={<PictureAsPdfIcon />} size="small" sx={{ mt: 3, borderRadius: 0, width: '100%' }}>
                    Descargar Documento Original ({normaSeleccionada.archivoPDF.tamano})
                  </Button>
                )}
              </Box>

              <Divider sx={{ mb: 3, borderColor: 'rgba(255,255,255,0.2)' }} />
              
              {/* SECCIÓN DE LOGS INMUTABLES */}
              <Typography variant="subtitle2" sx={{ mb: 2, color: 'rgba(255,255,255,0.7)', textTransform: 'uppercase', letterSpacing: 1 }}>
                Historial de Modificaciones y Aprobaciones
              </Typography>

              <List sx={{ p: 0 }}>
                {[...normaSeleccionada.logs].sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime()).map((log, idx) => (
                  <ListItem key={idx} alignItems="flex-start" sx={{ pb: 2, px: 0, borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <ListItemIcon sx={{ minWidth: 40 }}>
                      <AssignmentTurnedInIcon sx={{ color: 'rgba(255,255,255,0.7)', fontSize: 20 }} />
                    </ListItemIcon>
                    <ListItemText 
                      primary={
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
                          <Typography variant="body2" sx={{ fontWeight: 'bold', color: 'white', wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>
                            {log.accion}
                          </Typography>
                          <Chip label={`v${log.version}`} size="small" color="primary" sx={{ height: 20, fontSize: '0.7rem', borderRadius: 0, flexShrink: 0 }} />
                        </Box>
                      }
                      secondary={
                        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', display: 'block', mt: 0.5, wordBreak: 'break-word' }}>
                          {log.fecha} — Por: {log.usuario}
                        </Typography>
                      } 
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