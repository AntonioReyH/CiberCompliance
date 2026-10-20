import { useState } from 'react';
import { 
  Box, Paper, Typography, Table, TableBody, TableCell, TableContainer, 
  TableHead, TableRow, Chip, IconButton, Tooltip, TextField, 
  InputAdornment, Button, Drawer, List, ListItem,
  ListItemText, Divider, Tabs, Tab, Dialog, DialogTitle, DialogContent, 
  DialogActions, MenuItem, Alert, Checkbox, Grid
} from '@mui/material';
import GavelIcon from '@mui/icons-material/Gavel';
import SearchIcon from '@mui/icons-material/Search';
import AddIcon from '@mui/icons-material/Add';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import HistoryIcon from '@mui/icons-material/History';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import CommentIcon from '@mui/icons-material/Comment';
import SyncIcon from '@mui/icons-material/Sync';
import CompareArrowsIcon from '@mui/icons-material/CompareArrows';
import SaveIcon from '@mui/icons-material/Save';
import RestoreIcon from '@mui/icons-material/Restore';
import AttachFileIcon from '@mui/icons-material/AttachFile';

const obtenerFechaFormateada = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

interface ArchivoPDF { id: string; nombre: string; fechaSubida: string; eliminado: boolean; }
interface LogItem { fecha: string; usuario: string; accion: string; notaContexto?: string; archivoVinculado?: string; }
interface Nota { id: string; texto: string; fecha: string; autor: string; }

interface FuenteNormativa {
  id: string; titulo: string; descripcion?: string; 
  tipo: 'Ley Oficial' | 'Norma Interna';
  leySectorialVinculada?: string; estado: string; versionActual: string;
  archivos: ArchivoPDF[]; 
  logs: LogItem[]; notas: Nota[]; activa: boolean; 
}

type TipoCambio = 'Nuevo' | 'Eliminado' | 'Modificado' | 'Igual';
interface AnalisisCambio { id: string; tipo: TipoCambio; remoto: any | null; local: FuenteNormativa | null; seleccionado: boolean; }

const MOCK_FUENTES: FuenteNormativa[] = [
  {
    id: 'Ley 21.663', titulo: 'Ley Marco de Ciberseguridad', descripcion: 'Ley que establece la institucionalidad de ciberseguridad.',
    tipo: 'Ley Oficial', leySectorialVinculada: 'Ley 19.799 (Firma Electrónica)', estado: 'Vigente', versionActual: '1.2',
    archivos: [{ id: 'A1', nombre: 'Ley_21663_v1.2.pdf', fechaSubida: '2026-10-01', eliminado: false }],
    logs: [{ fecha: '2026-10-01 09:00', usuario: 'Admin_Sistema', accion: 'Actualización de versión oficial a v1.2', notaContexto: 'Sync automático' }],
    notas: [{ id: 'N-001', texto: 'Revisar implicancias del Artículo 4.', fecha: '2026-10-01 10:15', autor: 'Fiscalía_Interna' }], activa: true
  },
  {
    id: 'POL-INT-001', titulo: 'Política de Uso de Dispositivos (BYOD)', descripcion: 'Reglamento corporativo.',
    tipo: 'Norma Interna', estado: 'Vigente', versionActual: '1.0', 
    archivos: [
      { id: 'A2', nombre: 'Politica_BYOD_v1.pdf', fechaSubida: '2026-09-15', eliminado: false },
      { id: 'A3', nombre: 'Manual_Instalacion_MDM.pdf', fechaSubida: '2026-09-16', eliminado: false }
    ],
    logs: [{ fecha: '2026-09-15 11:30', usuario: 'Comité_Seguridad', accion: 'Creación de política interna y documentos adjuntos.' }], notas: [], activa: true
  }
];

export default function DocumentacionView() {
  const [tabActual, setTabActual] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [fuentes, setFuentes] = useState<FuenteNormativa[]>(MOCK_FUENTES);
  
  const [drawerAbierto, setDrawerAbierto] = useState(false);
  const [normaSel, setNormaSel] = useState<FuenteNormativa | null>(null);

  const [modalAbierto, setModalAbierto] = useState(false);
  const [modoModal, setModoModal] = useState<'Crear' | 'Editar'>('Crear');
  const [formFuente, setFormFuente] = useState<Partial<FuenteNormativa>>({});
  
  const [accionesArchivosTemporales, setAccionesArchivosTemporales] = useState<LogItem[]>([]);

  const [modalLogAbierto, setModalLogAbierto] = useState(false);
  const [notaContexto, setNotaContexto] = useState('');

  const [modalNotasAbierto, setModalNotasAbierto] = useState(false);
  const [normaParaNotas, setNormaParaNotas] = useState<FuenteNormativa | null>(null);
  const [nuevaNotaTexto, setNuevaNotaTexto] = useState('');
  const [modalSyncAbierto, setModalSyncAbierto] = useState(false);
  const [analisis, setAnalisis] = useState<AnalisisCambio[]>([]);
  const [sincronizando, setSincronizando] = useState(false);
  const [cambioDetalleEnVista, setCambioDetalleEnVista] = useState<AnalisisCambio | null>(null);
  
  const iniciarSincronizacion = async () => {
    setSincronizando(true); setModalSyncAbierto(true);
    try {
      const resCommits = await fetch(`https://api.github.com/repos/AntonioReyH/cibercompliance-datos-abiertos/commits?path=leyes_normativas.json&per_page=1&t=${new Date().getTime()}`);
      const dataCommits = await resCommits.json();
      const commitSha = dataCommits.length > 0 ? dataCommits[0].sha : 'main';
      const resLeyes = await fetch(`https://raw.githubusercontent.com/AntonioReyH/cibercompliance-datos-abiertos/${commitSha}/leyes_normativas.json`);
      const datosRemotos: any[] = await resLeyes.json();

      const nuevosAnalisis: AnalisisCambio[] = [];
      const idsProcesados = new Set<string>();

      datosRemotos.forEach(remoto => {
        idsProcesados.add(remoto.id);
        const local = fuentes.find(n => n.id === remoto.id && n.tipo === 'Ley Oficial');
        if (!local) nuevosAnalisis.push({ id: remoto.id, tipo: 'Nuevo', remoto, local: null, seleccionado: true });
        else {
          const esIgual = local.titulo === remoto.titulo && local.estado === remoto.estado && local.descripcion === remoto.descripcion;
          nuevosAnalisis.push({ id: remoto.id, tipo: esIgual ? 'Igual' : 'Modificado', remoto, local, seleccionado: !esIgual });
        }
      });
      fuentes.forEach(local => {
        if (local.tipo === 'Ley Oficial' && !idsProcesados.has(local.id)) nuevosAnalisis.push({ id: local.id, tipo: 'Eliminado', remoto: null, local, seleccionado: false });
      });
      setAnalisis(nuevosAnalisis);
    } catch (err) { alert("Error conectando con el repositorio oficial."); setModalSyncAbierto(false); } finally { setSincronizando(false); }
  };

  const aplicarCambiosSeleccionados = () => {
    let nuevasFuentes = [...fuentes];
    const fechaLog = obtenerFechaFormateada();

    analisis.filter(a => a.seleccionado).forEach(cambio => {
      if (cambio.tipo === 'Nuevo' && cambio.remoto) {
        nuevasFuentes.push({ ...cambio.remoto, tipo: 'Ley Oficial', activa: true, versionActual: '1.0', notas: [], archivos: [], logs: [{ fecha: fechaLog, usuario: 'Sistema_Sync', accion: 'Ley importada desde repositorio oficial.' }] });
      } else if (cambio.tipo === 'Modificado' && cambio.remoto) {
        nuevasFuentes = nuevasFuentes.map(f => f.id === cambio.id ? { ...f, ...cambio.remoto, versionActual: (parseFloat(f.versionActual) + 0.1).toFixed(1), logs: [{ fecha: fechaLog, usuario: 'Sistema_Sync', accion: `Actualización oficial sincronizada a v${(parseFloat(f.versionActual) + 0.1).toFixed(1)}.` }, ...f.logs] } : f);
      } else if (cambio.tipo === 'Eliminado') {
        nuevasFuentes = nuevasFuentes.map(f => f.id === cambio.id ? { ...f, estado: 'Derogada', logs: [{ fecha: fechaLog, usuario: 'Sistema_Sync', accion: 'Ley derogada o eliminada del repositorio oficial.' }, ...f.logs] } : f);
      }
    });
    setFuentes(nuevasFuentes); setModalSyncAbierto(false);
  };

  const abrirCreacion = () => {
    const nueva = { id: `INT-${Math.floor(Math.random() * 1000)}`, titulo: '', descripcion: '', tipo: 'Norma Interna', estado: 'Vigente', versionActual: '1.0', archivos: [], logs: [], notas: [], activa: true } as FuenteNormativa;
    setModoModal('Crear'); setFormFuente(nueva); setModalAbierto(true);
  };
  
  const abrirEdicion = (fuente: FuenteNormativa) => { 
    setModoModal('Editar'); setFormFuente(JSON.parse(JSON.stringify(fuente))); 
    setAccionesArchivosTemporales([]);
    setModalAbierto(true); 
  };

  const simularAñadirDocumento = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const nombreArchivo = e.target.files[0].name;
      const nuevoArch: ArchivoPDF = { id: `A-${Math.floor(Math.random()*10000)}`, nombre: nombreArchivo, fechaSubida: obtenerFechaFormateada(), eliminado: false };
      
      setFormFuente({ ...formFuente, archivos: [...(formFuente.archivos || []), nuevoArch] });
      setAccionesArchivosTemporales([...accionesArchivosTemporales, { fecha: obtenerFechaFormateada(), usuario: 'Admin_Sistema', accion: `Se adjuntó el documento nuevo: '${nombreArchivo}'.`, archivoVinculado: nombreArchivo }]);
    }
  };

  const toggleEliminadoLogicoArchivo = (idArchivo: string, nombre: string, restaurar: boolean = false) => {
    setFormFuente({ 
      ...formFuente, 
      archivos: formFuente.archivos?.map(a => a.id === idArchivo ? { ...a, eliminado: !restaurar } : a) 
    });
    setAccionesArchivosTemporales([...accionesArchivosTemporales, { 
      fecha: obtenerFechaFormateada(), usuario: 'Admin_Sistema', 
      accion: restaurar ? `Se restauró el documento previamente eliminado: '${nombre}'.` : `Se eliminó (archivó) el documento: '${nombre}'.`,
      archivoVinculado: nombre 
    }]);
  };

  const preGuardarFuente = () => { setNotaContexto(''); setModalLogAbierto(true); };

  const confirmarGuardado = () => {
    const fechaAct = obtenerFechaFormateada();
    let accionGeneral = modoModal === 'Crear' ? `Creación de Norma Interna '${formFuente.id}'.` : `Edición general del registro '${formFuente.id}'.`;

    const logPrincipal: LogItem = { fecha: fechaAct, usuario: 'Admin_Sistema', accion: accionGeneral, notaContexto: notaContexto || 'Sin nota de contexto' };
    const logsCompletos = [logPrincipal, ...accionesArchivosTemporales];

    if (modoModal === 'Crear') {
      setFuentes([{ ...formFuente, logs: logsCompletos } as FuenteNormativa, ...fuentes]);
    } else {
      const nuevaVersion = (parseFloat(formFuente.versionActual || '1.0') + 0.1).toFixed(1);
      setFuentes(prev => prev.map(f => f.id === formFuente.id ? { 
        ...formFuente, versionActual: nuevaVersion, logs: [...logsCompletos, ...f.logs] 
      } as FuenteNormativa : f));
    }
    setModalLogAbierto(false); setModalAbierto(false);
  };

  const eliminarFuenteTotal = (id: string) => {
    if(confirm('¿Eliminar registro interno? (Auditoría retendrá el log y los archivos)')) {
      setFuentes(prev => prev.map(f => f.id === id ? { ...f, activa: false, logs: [{ fecha: obtenerFechaFormateada(), usuario: 'Admin_Sistema', accion: 'Borrado lógico del registro interno de la biblioteca.' }, ...f.logs] } : f));
    }
  };

  const abrirNotas = (fuente: FuenteNormativa) => { setNormaParaNotas(fuente); setNuevaNotaTexto(''); setModalNotasAbierto(true); };
  const guardarNota = () => {
    if (!nuevaNotaTexto.trim() || !normaParaNotas) return;
    const fechaAct = obtenerFechaFormateada();
    const nuevaNota: Nota = { id: `N-${Math.floor(Math.random() * 10000)}`, texto: nuevaNotaTexto, fecha: fechaAct, autor: 'Admin_Sistema' };
    setFuentes(prev => prev.map(f => f.id === normaParaNotas.id ? { ...f, notas: [...f.notas, nuevaNota], logs: [{ fecha: fechaAct, usuario: 'Admin_Sistema', accion: 'Se añadió una nota / comentario al registro.' }, ...f.logs] } : f));
    setNormaParaNotas(prev => prev ? { ...prev, notas: [...prev.notas, nuevaNota] } : prev);
    setNuevaNotaTexto('');
  };
  const eliminarNota = (notaId: string) => {
    if(!normaParaNotas) return;
    if(confirm('¿Eliminar este comentario?')) {
      setFuentes(prev => prev.map(f => f.id === normaParaNotas.id ? { ...f, notas: f.notas.filter(n => n.id !== notaId), logs: [{ fecha: obtenerFechaFormateada(), usuario: 'Admin_Sistema', accion: `Se eliminó un comentario interno [${notaId}].` }, ...f.logs] } : f));
      setNormaParaNotas(prev => prev ? { ...prev, notas: prev.notas.filter(n => n.id !== notaId) } : prev);
    }
  };

  const getColorCambio = (tipo: TipoCambio) => { switch(tipo){ case 'Nuevo': return 'success'; case 'Eliminado': return 'error'; case 'Modificado': return 'warning'; default: return 'default'; } };
  const fuentesFiltradas = fuentes.filter(f => f.activa && (f.tipo === (tabActual === 0 ? 'Ley Oficial' : 'Norma Interna')) && (f.titulo.toLowerCase().includes(searchTerm.toLowerCase()) || f.id.toLowerCase().includes(searchTerm.toLowerCase())));

  return (
    <Box sx={{ width: '100%', height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Paper elevation={0} sx={{ flexGrow: 1, borderRadius: 0, display: 'flex', flexDirection: 'column' }}>
        <Box sx={{ p: 3, borderBottom: '1px solid #e0e0e0', bgcolor: 'background.paper' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
            <Typography variant="h5" color="primary" sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 'bold' }}>
              <GavelIcon sx={{ borderRadius: 0 }} /> Documentación o Fuentes
            </Typography>
            <Box sx={{ display: 'flex', gap: 2 }}>
              {tabActual === 0 ? (
                <Button variant="contained" color="secondary" startIcon={<SyncIcon />} onClick={iniciarSincronizacion} sx={{ borderRadius: 0 }}>Sincronizar Oficial</Button>
              ) : (
                <Button variant="contained" color="primary" startIcon={<AddIcon />} onClick={abrirCreacion} sx={{ borderRadius: 0 }}>Nueva Norma Interna</Button>
              )}
            </Box>
          </Box>
          <Tabs value={tabActual} onChange={(_e, val) => { setTabActual(val); setSearchTerm(''); }} textColor="primary">
            <Tab label="Leyes Oficiales" sx={{ fontWeight: 'bold', borderRadius: 0 }} />
            <Tab label="Normas y Políticas Internas" sx={{ fontWeight: 'bold', borderRadius: 0 }} />
          </Tabs>
        </Box>

        <Box sx={{ p: 3, flexGrow: 1, bgcolor: '#fbfbfb' }}>
          <TextField size="small" placeholder={`Buscar ${tabActual === 0 ? 'leyes' : 'normas'}...`} value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} sx={{ mb: 3, width: 400, '& .MuiOutlinedInput-root': { borderRadius: 0 } }} slotProps={{ input: { startAdornment: (<InputAdornment position="start"><SearchIcon color="action" /></InputAdornment>) } }} />
          <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid rgba(0,0,0,0.1)', borderRadius: 0 }}>
            <Table>
              <TableHead sx={{ bgcolor: '#f5f5f5' }}>
                <TableRow>
                  <TableCell><strong>ID / Versión</strong></TableCell>
                  <TableCell><strong>Título y Detalle</strong></TableCell>
                  <TableCell align="center"><strong>Archivos Adjuntos</strong></TableCell>
                  <TableCell align="center"><strong>Estado</strong></TableCell>
                  <TableCell align="center"><strong>Acciones</strong></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {fuentesFiltradas.map(norma => {
                  const archivosVigentes = norma.archivos.filter(a => !a.eliminado).length;
                  return (
                    <TableRow key={norma.id}>
                      <TableCell>
                        <Typography variant="body2" sx={{ fontWeight: 'bold' }}>{norma.id}</Typography>
                        <Chip label={`v${norma.versionActual}`} size="small" variant="outlined" sx={{ borderRadius: 0, mt: 0.5 }} />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">{norma.titulo}</Typography>
                        <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 300, mt: 0.5 }}>{norma.descripcion || 'Sin descripción.'}</Typography>
                      </TableCell>
                      <TableCell align="center">
                        {archivosVigentes > 0 ? (
                          <Chip icon={<AttachFileIcon />} label={`${archivosVigentes} doc(s)`} size="small" color="info" variant="outlined" sx={{ borderRadius: 0 }} />
                        ) : <Typography variant="caption" color="text.secondary">Sin Archivos</Typography>}
                      </TableCell>
                      <TableCell align="center"><Chip label={norma.estado} color={norma.estado === 'Vigente' ? 'success' : 'warning'} size="small" sx={{ borderRadius: 0 }} /></TableCell>
                      <TableCell align="center">
                        <Tooltip title={`Comentarios (${norma.notas.length})`}><IconButton color="secondary" onClick={() => abrirNotas(norma)} sx={{ borderRadius: 0 }}><CommentIcon /></IconButton></Tooltip>
                        {norma.tipo === 'Norma Interna' && (
                          <>
                            <Tooltip title="Editar y Adjuntar Archivos"><IconButton color="primary" onClick={() => abrirEdicion(norma)} sx={{ borderRadius: 0 }}><EditIcon /></IconButton></Tooltip>
                            <Tooltip title="Eliminar"><IconButton color="error" onClick={() => eliminarFuenteTotal(norma.id)} sx={{ borderRadius: 0 }}><DeleteIcon /></IconButton></Tooltip>
                          </>
                        )}
                        <Tooltip title="Trazabilidad y Archivos"><IconButton color="info" onClick={() => { setNormaSel(norma); setDrawerAbierto(true); }} sx={{ borderRadius: 0 }}><HistoryIcon /></IconButton></Tooltip>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      </Paper>

      {/* MODAL CRUD Y ARCHIVOS (Normas Internas) */}
      <Dialog open={modalAbierto} onClose={() => setModalAbierto(false)} maxWidth="md" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: '#101F33', color: 'white' }}>{modoModal} {formFuente.tipo}</DialogTitle>
        <DialogContent sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 3 }}>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <TextField label="ID" value={formFuente.id || ''} onChange={e => setFormFuente({...formFuente, id: e.target.value})} disabled={modoModal === 'Editar'} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
            <TextField select label="Estado" fullWidth value={formFuente.estado || 'Vigente'} onChange={e => setFormFuente({...formFuente, estado: e.target.value})} slotProps={{ input: { sx: { borderRadius: 0 } } }}>
              {['Vigente', 'En Revisión', 'Derogada', 'Borrador'].map(est => <MenuItem key={est} value={est}>{est}</MenuItem>)}
            </TextField>
          </Box>
          <TextField label="Título del Documento" fullWidth value={formFuente.titulo || ''} onChange={e => setFormFuente({...formFuente, titulo: e.target.value})} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
          <TextField label="Descripción detallada" fullWidth multiline rows={3} value={formFuente.descripcion || ''} onChange={e => setFormFuente({...formFuente, descripcion: e.target.value})} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
          
          <Divider />
          <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: 'primary.main' }}>Gestión de Archivos Adjuntos</Typography>
          <Alert severity="info" sx={{ borderRadius: 0 }}>Para actualizar un archivo, elimine la versión antigua y adjunte el nuevo PDF. Todo quedará registrado.</Alert>
          
          <Box sx={{ bgcolor: 'rgba(0,0,0,0.02)', p: 2, border: '1px solid #e0e0e0' }}>
            <List disablePadding>
              {formFuente.archivos?.map(arch => (
                <ListItem key={arch.id} sx={{ mb: 1, p: 1, bgcolor: '#fff', border: '1px solid #ddd', display: 'flex', justifyContent: 'space-between' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <PictureAsPdfIcon color={arch.eliminado ? 'disabled' : 'error'} sx={{ mr: 1 }} />
                    <Typography variant="body2" sx={{ textDecoration: arch.eliminado ? 'line-through' : 'none', color: arch.eliminado ? 'text.disabled' : 'text.primary' }}>{arch.nombre}</Typography>
                  </Box>
                  <Box>
                    {arch.eliminado ? (
                      <Button size="small" variant="outlined" color="success" startIcon={<RestoreIcon />} onClick={() => toggleEliminadoLogicoArchivo(arch.id, arch.nombre, true)}>Restaurar</Button>
                    ) : (
                      <Button size="small" variant="outlined" color="error" startIcon={<DeleteIcon />} onClick={() => toggleEliminadoLogicoArchivo(arch.id, arch.nombre, false)}>Eliminar (Archivar)</Button>
                    )}
                  </Box>
                </ListItem>
              ))}
            </List>
            
            <Box sx={{ border: '1px dashed #ccc', p: 2, mt: 2, textAlign: 'center', bgcolor: '#fff' }}>
              <Button component="label" variant="contained" color="info" startIcon={<CloudUploadIcon />} sx={{ borderRadius: 0 }}>
                Añadir Nuevo Documento Adjunto
                <input type="file" hidden accept="application/pdf" onChange={simularAñadirDocumento} />
              </Button>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setModalAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cancelar</Button>
          <Button onClick={preGuardarFuente} variant="contained" color="primary" startIcon={<SaveIcon />} sx={{ borderRadius: 0 }}>Guardar Cambios</Button>
        </DialogActions>
      </Dialog>

      {/* MODAL CONTEXTO (LOG DE AUDITORÍA) */}
      <Dialog open={modalLogAbierto} onClose={() => setModalLogAbierto(false)} maxWidth="sm" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: 'warning.main', color: 'white', display: 'flex', alignItems: 'center', gap: 1 }}>
          <HistoryIcon /> Añadir Contexto del Cambio
        </DialogTitle>
        <DialogContent sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Alert severity="warning" sx={{ borderRadius: 0 }}>Las modificaciones de archivos y reglas quedan selladas inmutablemente. Por favor justifique el cambio.</Alert>
          <TextField label="Nota de Contexto (Justificación)" fullWidth multiline rows={3} value={notaContexto} onChange={e => setNotaContexto(e.target.value)} placeholder="Ej: Se reemplazó el manual por la versión 2026." slotProps={{ input: { sx: { borderRadius: 0 } } }} />
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setModalLogAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cancelar</Button>
          <Button onClick={confirmarGuardado} variant="contained" color="warning" sx={{ borderRadius: 0 }}>Confirmar y Guardar Registro</Button>
        </DialogActions>
      </Dialog>

      {/* MODAL NOTAS (UNIVERSAL) */}
      <Dialog open={modalNotasAbierto} onClose={() => setModalNotasAbierto(false)} maxWidth="sm" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: '#0288d1', color: 'white' }}>Comentarios y Anotaciones: {normaParaNotas?.id}</DialogTitle>
        <DialogContent sx={{ mt: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <List sx={{ bgcolor: 'rgba(0,0,0,0.02)', border: '1px solid #e0e0e0', borderRadius: 0, p: 0, maxHeight: 300, overflowY: 'auto' }}>
            {normaParaNotas?.notas.length === 0 ? <Typography variant="body2" color="text.secondary" sx={{ p: 3, textAlign: 'center' }}>Sin comentarios.</Typography> : (
              normaParaNotas?.notas.map((nota, idx) => (
                <ListItem key={nota.id} sx={{ borderBottom: idx < normaParaNotas.notas.length - 1 ? '1px solid #e0e0e0' : 'none', pr: 6 }}>
                  <ListItemText primary={<Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{nota.texto}</Typography>} secondary={<Typography variant="caption" color="text.secondary">{nota.fecha} — {nota.autor}</Typography>} />
                  <Tooltip title="Eliminar Nota"><IconButton edge="end" color="error" onClick={() => eliminarNota(nota.id)} sx={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)' }}><DeleteIcon /></IconButton></Tooltip>
                </ListItem>
              ))
            )}
          </List>
          <Box sx={{ mt: 1 }}>
            <TextField label="Nuevo comentario..." fullWidth multiline rows={3} value={nuevaNotaTexto} onChange={e => setNuevaNotaTexto(e.target.value)} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
            <Button variant="contained" color="primary" onClick={guardarNota} disabled={!nuevaNotaTexto.trim()} sx={{ mt: 1, borderRadius: 0, width: '100%' }}>Agregar Comentario</Button>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}><Button onClick={() => setModalNotasAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cerrar</Button></DialogActions>
      </Dialog>

      {/* DRAWER TRAZABILIDAD (LADO A LADO) */}
      <Drawer anchor="right" open={drawerAbierto} onClose={() => setDrawerAbierto(false)} sx={{ '& .MuiDrawer-paper': { width: { xs: '100%', md: '80vw' }, maxWidth: '100%' } }}>
        <Box sx={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column' }}>
          
          <Box sx={{ p: 3, bgcolor: '#101F33', color: 'white', display: 'flex', alignItems: 'center', gap: 2 }}>
            <HistoryIcon fontSize="large" />
            <Box>
              <Typography variant="h5" sx={{ fontWeight: 'bold' }}>Trazabilidad Forense: {normaSel?.id}</Typography>
              <Typography variant="body2">{normaSel?.titulo}</Typography>
            </Box>
          </Box>

          <Box sx={{ flexGrow: 1, p: 4, bgcolor: '#f4f6f8', overflowY: 'auto' }}>
            <Grid container spacing={4}>
              
              {/* COLUMNA 1: GESTOR DE ARCHIVOS Y VERSIONES */}
              <Grid size={{ xs: 12, md: 5 }}>
                <Paper elevation={0} sx={{ p: 3, border: '1px solid #e0e0e0', borderRadius: 0 }}>
                  <Typography variant="h6" color="primary.main" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                    <AttachFileIcon /> Repositorio de Documentos
                  </Typography>
                  <Divider sx={{ mb: 3 }} />
                  
                  {normaSel?.archivos.length === 0 ? (
                    <Alert severity="info" sx={{ borderRadius: 0 }}>No hay archivos adjuntos en esta entrada.</Alert>
                  ) : (
                    <List disablePadding>
                      {normaSel?.archivos.map(arch => (
                        <ListItem key={arch.id} sx={{ mb: 1, p: 1.5, border: '1px solid', borderColor: arch.eliminado ? 'error.light' : 'success.light', bgcolor: arch.eliminado ? 'rgba(211,47,47,0.02)' : 'rgba(46,125,50,0.02)', flexDirection: 'column', alignItems: 'flex-start' }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', width: '100%', justifyContent: 'space-between' }}>
                            <Box sx={{ display: 'flex', alignItems: 'center' }}>
                              <PictureAsPdfIcon color={arch.eliminado ? 'disabled' : 'error'} sx={{ mr: 1 }} />
                              <Typography variant="body2" sx={{ fontWeight: 'bold', textDecoration: arch.eliminado ? 'line-through' : 'none', color: arch.eliminado ? 'text.disabled' : 'text.primary' }}>
                                {arch.nombre}
                              </Typography>
                            </Box>
                            {arch.eliminado ? <Chip label="Archivado" size="small" color="error" variant="outlined" sx={{ borderRadius: 0 }} /> : <Chip label="Vigente" size="small" color="success" sx={{ borderRadius: 0 }} />}
                          </Box>
                          <Typography variant="caption" color="text.secondary" sx={{ mt: 1 }}>Subido el: {arch.fechaSubida}</Typography>
                          {!arch.eliminado && (
                            <Button size="small" variant="outlined" sx={{ mt: 1, borderRadius: 0 }}>Descargar Original</Button>
                          )}
                        </ListItem>
                      ))}
                    </List>
                  )}
                </Paper>
              </Grid>

              {/* COLUMNA 2: LOG DE ACCIONES INMUTABLE */}
              <Grid size={{ xs: 12, md: 7 }}>
                <Paper elevation={0} sx={{ p: 3, border: '1px solid #e0e0e0', borderRadius: 0, bgcolor: '#1a2634', color: 'white', minHeight: '100%' }}>
                  <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1, color: '#4fc3f7' }}>
                    <HistoryIcon /> Registro Inmutable de Actividad
                  </Typography>
                  <Divider sx={{ mb: 3, borderColor: 'rgba(255,255,255,0.1)' }} />
                  
                  <List disablePadding>
                    {normaSel?.logs.map((log, idx) => (
                      <ListItem key={idx} sx={{ px: 0, pb: 3, borderBottom: '1px solid rgba(255,255,255,0.05)', flexDirection: 'column', alignItems: 'flex-start' }}>
                        <ListItemText 
                          primary={
                            <Typography variant="body1" sx={{ fontWeight: 'bold', color: 'white', wordBreak: 'break-word', mb: 0.5 }}>
                              {log.accion}
                            </Typography>
                          } 
                          secondary={
                            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', display: 'block' }}>
                              {log.fecha} — Autor: {log.usuario}
                            </Typography>
                          } 
                        />
                        {/* BOTÓN FALSO DE VÍNCULO A ARCHIVO */}
                        {log.archivoVinculado && (
                          <Button size="small" variant="contained" color="info" startIcon={<PictureAsPdfIcon />} sx={{ mt: 1, borderRadius: 0, textTransform: 'none', py: 0, fontSize: '0.75rem' }}>
                            Ver: {log.archivoVinculado}
                          </Button>
                        )}
                        {/* NOTA DE CONTEXTO */}
                        {log.notaContexto && (
                          <Box sx={{ mt: 1.5, p: 1.5, bgcolor: 'rgba(0,0,0,0.3)', borderLeft: '3px solid #ff9800', width: '100%' }}>
                            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.8)', fontStyle: 'italic' }}>
                              " {log.notaContexto} "
                            </Typography>
                          </Box>
                        )}
                      </ListItem>
                    ))}
                  </List>
                </Paper>
              </Grid>

            </Grid>
          </Box>
        </Box>
      </Drawer>

      {/* MODAL DE SINCRONIZACIÓN LEYES Y DIFF */}
      <Dialog open={modalSyncAbierto} onClose={() => setModalSyncAbierto(false)} maxWidth="md" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: '#101F33', color: 'white', display: 'flex', alignItems: 'center', gap: 1 }}><SyncIcon /> Sincronizar Leyes Oficiales</DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
          {sincronizando ? <Typography>Conectando con repositorio oficial...</Typography> : (
            <Table size="small">
              <TableHead><TableRow><TableCell>Aplicar</TableCell><TableCell>ID</TableCell><TableCell>Cambio</TableCell><TableCell align="center">Diff</TableCell></TableRow></TableHead>
              <TableBody>
                {analisis.map(cambio => (
                  <TableRow key={cambio.id}>
                    <TableCell><Checkbox checked={cambio.seleccionado} onChange={() => setAnalisis(prev => prev.map(a => a.id === cambio.id ? { ...a, seleccionado: !a.seleccionado } : a))} disabled={cambio.tipo === 'Igual'} /></TableCell>
                    <TableCell><strong>{cambio.id}</strong></TableCell>
                    <TableCell><Chip label={cambio.tipo} size="small" variant={cambio.tipo === 'Igual' ? 'outlined' : 'filled'} color={getColorCambio(cambio.tipo) as any} sx={{ borderRadius: 0 }}/></TableCell>
                    <TableCell align="center">
                      {(cambio.tipo === 'Modificado' || cambio.tipo === 'Eliminado') && <IconButton color="info" size="small" onClick={() => setCambioDetalleEnVista(cambio)} sx={{ borderRadius: 0 }}><CompareArrowsIcon /></IconButton>}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 3 }}><Button onClick={() => setModalSyncAbierto(false)} color="inherit">Cancelar</Button><Button onClick={aplicarCambiosSeleccionados} variant="contained" color="secondary" disabled={sincronizando}>Importar Cambios</Button></DialogActions>
      </Dialog>
    </Box>
  );
}