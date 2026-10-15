import { useState } from 'react';
import { 
  Box, Paper, Typography, Table, TableBody, TableCell, TableContainer, 
  TableHead, TableRow, Chip, IconButton, Tooltip, TextField, 
  InputAdornment, Button, Drawer, List, ListItem, ListItemIcon, 
  ListItemText, Divider, Tabs, Tab, Dialog, DialogTitle, DialogContent, 
  DialogActions, MenuItem, Alert, Checkbox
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

const obtenerFechaFormateada = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

interface ArchivoPDF { version: string; nombre: string; fechaSubida: string; }
interface LogItem { fecha: string; usuario: string; accion: string; notaContexto?: string; }
interface Nota { id: string; texto: string; fecha: string; autor: string; }

interface FuenteNormativa {
  id: string; titulo: string; descripcion?: string; 
  tipo: 'Ley Oficial' | 'Norma Interna';
  leySectorialVinculada?: string; estado: string; versionActual: string;
  pdfVigente: ArchivoPDF | null; pdfsHistoricos: ArchivoPDF[];
  logs: LogItem[]; notas: Nota[]; activa: boolean; 
}

type TipoCambio = 'Nuevo' | 'Eliminado' | 'Modificado' | 'Igual';
interface AnalisisCambio { id: string; tipo: TipoCambio; remoto: any | null; local: FuenteNormativa | null; seleccionado: boolean; }

const MOCK_FUENTES: FuenteNormativa[] = [
  {
    id: 'Ley 21.663', titulo: 'Ley Marco de Ciberseguridad', 
    descripcion: 'Ley que establece la institucionalidad y principios de ciberseguridad.',
    tipo: 'Ley Oficial', leySectorialVinculada: 'Ley 19.799 (Firma Electrónica)', 
    estado: 'Vigente', versionActual: '1.2',
    pdfVigente: { version: '1.2', nombre: 'Ley_21663_v1.2.pdf', fechaSubida: '2026-10-01' },
    pdfsHistoricos: [{ version: '1.1', nombre: 'Ley_21663_v1.1.pdf', fechaSubida: '2025-06-15' }],
    logs: [{ fecha: '2026-10-01 09:00', usuario: 'Admin_Sistema', accion: 'Actualización de versión oficial a v1.2', notaContexto: 'Sync automático' }],
    notas: [{ id: 'N-001', texto: 'Revisar implicancias del Artículo 4.', fecha: '2026-10-01 10:15', autor: 'Fiscalía_Interna' }], activa: true
  },
  {
    id: 'POL-INT-001', titulo: 'Política de Uso de Dispositivos (BYOD)', 
    descripcion: 'Reglamento corporativo sobre uso de dispositivos personales.',
    tipo: 'Norma Interna', estado: 'Vigente', versionActual: '1.0', 
    pdfVigente: null, pdfsHistoricos: [],
    logs: [{ fecha: '2026-09-15 11:30', usuario: 'Comité_Seguridad', accion: 'Creación de política interna.' }], notas: [], activa: true
  }
];

export default function DocumentacionView() {
  const [tabActual, setTabActual] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [fuentes, setFuentes] = useState<FuenteNormativa[]>(MOCK_FUENTES);
  
  const [drawerAbierto, setDrawerAbierto] = useState(false);
  const [normaSel, setNormaSel] = useState<FuenteNormativa | null>(null);

  // ESTADOS MODAL CRUD
  const [modalAbierto, setModalAbierto] = useState(false);
  const [modoModal, setModoModal] = useState<'Crear' | 'Editar'>('Crear');
  const [formFuente, setFormFuente] = useState<Partial<FuenteNormativa>>({});
  const [fuenteOriginal, setFuenteOriginal] = useState<Partial<FuenteNormativa>>({});

  // ESTADOS MODAL LOG Y CONTEXTO
  const [modalLogAbierto, setModalLogAbierto] = useState(false);
  const [notaContexto, setNotaContexto] = useState('');

  // ESTADOS NOTAS Y GITHUB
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
        nuevasFuentes.push({ ...cambio.remoto, tipo: 'Ley Oficial', activa: true, versionActual: '1.0', notas: [], pdfVigente: null, pdfsHistoricos: [], logs: [{ fecha: fechaLog, usuario: 'Sistema_Sync', accion: 'Ley importada desde repositorio oficial.' }] });
      } else if (cambio.tipo === 'Modificado' && cambio.remoto) {
        nuevasFuentes = nuevasFuentes.map(f => f.id === cambio.id ? { ...f, ...cambio.remoto, versionActual: (parseFloat(f.versionActual) + 0.1).toFixed(1), logs: [{ fecha: fechaLog, usuario: 'Sistema_Sync', accion: `Actualización oficial sincronizada a v${(parseFloat(f.versionActual) + 0.1).toFixed(1)}.` }, ...f.logs] } : f);
      } else if (cambio.tipo === 'Eliminado') {
        nuevasFuentes = nuevasFuentes.map(f => f.id === cambio.id ? { ...f, estado: 'Derogada', logs: [{ fecha: fechaLog, usuario: 'Sistema_Sync', accion: 'Ley derogada o eliminada del repositorio oficial.' }, ...f.logs] } : f);
      }
    });
    setFuentes(nuevasFuentes); setModalSyncAbierto(false);
  };

  const abrirCreacion = () => {
    const nueva = { id: `INT-${Math.floor(Math.random() * 1000)}`, titulo: '', descripcion: '', tipo: 'Norma Interna', estado: 'Vigente', versionActual: '1.0', pdfVigente: null, pdfsHistoricos: [], logs: [], notas: [], activa: true } as FuenteNormativa;
    setModoModal('Crear'); setFormFuente(nueva); setFuenteOriginal(nueva); setModalAbierto(true);
  };
  
  const abrirEdicion = (fuente: FuenteNormativa) => { 
    setModoModal('Editar'); setFormFuente(JSON.parse(JSON.stringify(fuente))); setFuenteOriginal(JSON.parse(JSON.stringify(fuente))); setModalAbierto(true); 
  };

  const simularSubidaPDF = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFormFuente({ ...formFuente, pdfVigente: { nombre: e.target.files[0].name, version: formFuente.versionActual || '1.0', fechaSubida: obtenerFechaFormateada() } });
    }
  };

  const preGuardarFuente = () => {
    setNotaContexto(''); setModalLogAbierto(true);
  };

  const confirmarGuardado = () => {
    const fechaAct = obtenerFechaFormateada();
    let accionDetallada = '';

    let historicosFinales = [...(formFuente.pdfsHistoricos || [])];
    
    // VERIFICACIÓN Y ARCHIVADO DE PDF ANTIGUO
    if (modoModal === 'Editar') {
      let cambios = [];
      if (formFuente.titulo !== fuenteOriginal.titulo) cambios.push(`Título modificado`);
      if (formFuente.estado !== fuenteOriginal.estado) cambios.push(`Estado cambió a [${formFuente.estado}]`);
      
      // Si el PDF cambió y ya existía uno, guardar el viejo en el historial
      if (fuenteOriginal.pdfVigente && formFuente.pdfVigente?.nombre !== fuenteOriginal.pdfVigente.nombre) {
        historicosFinales = [fuenteOriginal.pdfVigente, ...historicosFinales];
        cambios.push(`Se reemplazó el documento '${fuenteOriginal.pdfVigente.nombre}' por '${formFuente.pdfVigente?.nombre}'. El antiguo fue archivado.`);
      } else if (!fuenteOriginal.pdfVigente && formFuente.pdfVigente) {
        cambios.push(`Se adjuntó el documento '${formFuente.pdfVigente.nombre}'`);
      }

      accionDetallada = cambios.length > 0 ? cambios.join('. ') + '.' : `Edición general del registro '${formFuente.id}'.`;
    } else {
      accionDetallada = `Creación de Norma Interna '${formFuente.id}'.`;
    }

    const logCompleto: LogItem = { fecha: fechaAct, usuario: 'Admin_Sistema', accion: accionDetallada, notaContexto: notaContexto || 'Sin nota de contexto' };

    if (modoModal === 'Crear') {
      setFuentes([{ ...formFuente, pdfsHistoricos: historicosFinales, logs: [logCompleto] } as FuenteNormativa, ...fuentes]);
    } else {
      const nuevaVersion = (parseFloat(formFuente.versionActual || '1.0') + 0.1).toFixed(1);
      setFuentes(prev => prev.map(f => f.id === formFuente.id ? { 
        ...formFuente, versionActual: nuevaVersion, pdfsHistoricos: historicosFinales, logs: [logCompleto, ...f.logs] 
      } as FuenteNormativa : f));
    }
    setModalLogAbierto(false); setModalAbierto(false);
  };

  const eliminarFuente = (id: string) => {
    if(confirm('¿Eliminar registro interno? (Auditoría retendrá el log)')) {
      setFuentes(prev => prev.map(f => f.id === id ? { ...f, activa: false, logs: [{ fecha: obtenerFechaFormateada(), usuario: 'Admin_Sistema', accion: 'Borrado lógico del registro interno.' }, ...f.logs] } : f));
    }
  };

  const abrirNotas = (fuente: FuenteNormativa) => { setNormaParaNotas(fuente); setNuevaNotaTexto(''); setModalNotasAbierto(true); };
  const guardarNota = () => {
    if (!nuevaNotaTexto.trim() || !normaParaNotas) return;
    const fechaAct = obtenerFechaFormateada();
    const nuevaNota: Nota = { id: `N-${Math.floor(Math.random() * 10000)}`, texto: nuevaNotaTexto, fecha: fechaAct, autor: 'Admin_Sistema' };
    setFuentes(prev => prev.map(f => f.id === normaParaNotas.id ? { ...f, notas: [...f.notas, nuevaNota], logs: [{ fecha: fechaAct, usuario: 'Admin_Sistema', accion: 'Se añadió nota interna.' }, ...f.logs] } : f));
    setNormaParaNotas(prev => prev ? { ...prev, notas: [...prev.notas, nuevaNota] } : prev);
    setNuevaNotaTexto('');
  };
  const eliminarNota = (notaId: string) => {
    if(!normaParaNotas) return;
    if(confirm('¿Eliminar esta nota?')) {
      setFuentes(prev => prev.map(f => f.id === normaParaNotas.id ? { ...f, notas: f.notas.filter(n => n.id !== notaId), logs: [{ fecha: obtenerFechaFormateada(), usuario: 'Admin_Sistema', accion: `Se eliminó la nota [${notaId}].` }, ...f.logs] } : f));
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
                <Button variant="contained" color="secondary" startIcon={<SyncIcon />} onClick={iniciarSincronizacion} sx={{ borderRadius: 0 }}>Sincronizar Repositorio Oficial</Button>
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
                  <TableCell align="center"><strong>PDF Vigente</strong></TableCell>
                  <TableCell align="center"><strong>Estado</strong></TableCell>
                  <TableCell align="center"><strong>Acciones</strong></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {fuentesFiltradas.map(norma => (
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
                      {norma.pdfVigente ? <Tooltip title={`Descargar ${norma.pdfVigente.nombre}`}><IconButton color="error" sx={{ borderRadius: 0 }}><PictureAsPdfIcon /></IconButton></Tooltip> : <Typography variant="caption" color="text.secondary">Sin Archivo</Typography>}
                    </TableCell>
                    <TableCell align="center"><Chip label={norma.estado} color={norma.estado === 'Vigente' ? 'success' : 'warning'} size="small" sx={{ borderRadius: 0 }} /></TableCell>
                    <TableCell align="center">
                      {norma.tipo === 'Ley Oficial' ? (
                        <Tooltip title={`Gestionar Notas (${norma.notas.length})`}><IconButton color="secondary" onClick={() => abrirNotas(norma)} sx={{ borderRadius: 0 }}><CommentIcon /></IconButton></Tooltip>
                      ) : (
                        <>
                          <Tooltip title="Editar"><IconButton color="secondary" onClick={() => abrirEdicion(norma)} sx={{ borderRadius: 0 }}><EditIcon /></IconButton></Tooltip>
                          <Tooltip title="Eliminar"><IconButton color="error" onClick={() => eliminarFuente(norma.id)} sx={{ borderRadius: 0 }}><DeleteIcon /></IconButton></Tooltip>
                        </>
                      )}
                      <Tooltip title="Ver Historial"><IconButton color="primary" onClick={() => { setNormaSel(norma); setDrawerAbierto(true); }} sx={{ borderRadius: 0 }}><HistoryIcon /></IconButton></Tooltip>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      </Paper>

      {/* MODAL CRUD (Normas Internas) */}
      <Dialog open={modalAbierto} onClose={() => setModalAbierto(false)} maxWidth="sm" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: '#101F33', color: 'white' }}>{modoModal} {formFuente.tipo}</DialogTitle>
        <DialogContent sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 3 }}>
          <TextField label="ID" fullWidth value={formFuente.id || ''} onChange={e => setFormFuente({...formFuente, id: e.target.value})} disabled={modoModal === 'Editar'} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
          <TextField label="Título del Documento" fullWidth value={formFuente.titulo || ''} onChange={e => setFormFuente({...formFuente, titulo: e.target.value})} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
          <TextField label="Descripción detallada" fullWidth multiline rows={3} value={formFuente.descripcion || ''} onChange={e => setFormFuente({...formFuente, descripcion: e.target.value})} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
          <TextField select label="Estado" fullWidth value={formFuente.estado || 'Vigente'} onChange={e => setFormFuente({...formFuente, estado: e.target.value})} slotProps={{ input: { sx: { borderRadius: 0 } } }}>
            {['Vigente', 'En Revisión', 'Derogada', 'Borrador'].map(est => <MenuItem key={est} value={est}>{est}</MenuItem>)}
          </TextField>
          <Box sx={{ border: '1px dashed #ccc', p: 2, textAlign: 'center', bgcolor: 'rgba(0,0,0,0.02)' }}>
            <Button component="label" variant="outlined" startIcon={<CloudUploadIcon />} sx={{ borderRadius: 0 }}>
              {formFuente.pdfVigente ? 'Reemplazar PDF Actual' : 'Subir Documento PDF'}
              <input type="file" hidden accept="application/pdf" onChange={simularSubidaPDF} />
            </Button>
            {formFuente.pdfVigente && <Typography variant="caption" sx={{ display: 'block', mt: 1, color: 'success.main' }}>Adjunto listo para guardar: {formFuente.pdfVigente.nombre}</Typography>}
            {modoModal === 'Editar' && fuenteOriginal.pdfVigente && formFuente.pdfVigente?.nombre !== fuenteOriginal.pdfVigente.nombre && (
               <Typography variant="caption" sx={{ display: 'block', mt: 1, color: 'warning.main' }}>El archivo actual ({fuenteOriginal.pdfVigente.nombre}) se archivará en el historial.</Typography>
            )}
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setModalAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cancelar</Button>
          <Button onClick={preGuardarFuente} variant="contained" color="primary" startIcon={<SaveIcon />} sx={{ borderRadius: 0 }}>Guardar Cambios</Button>
        </DialogActions>
      </Dialog>

      {/* MODAL CONTEXTO (LOG DE AUDITORÍA) COMPARTIDO */}
      <Dialog open={modalLogAbierto} onClose={() => setModalLogAbierto(false)} maxWidth="sm" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: 'warning.main', color: 'white', display: 'flex', alignItems: 'center', gap: 1 }}>
          <HistoryIcon /> Añadir Contexto del Cambio
        </DialogTitle>
        <DialogContent sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Alert severity="warning" sx={{ borderRadius: 0 }}>Para garantizar la trazabilidad forense, detalla el motivo de la creación o actualización de este registro.</Alert>
          <TextField label="Nota de Contexto (Recomendada)" fullWidth multiline rows={3} value={notaContexto} onChange={e => setNotaContexto(e.target.value)} placeholder="Ej: Se actualizó la norma interna de dispositivos por exigencia de auditoría Q3." slotProps={{ input: { sx: { borderRadius: 0 } } }} />
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setModalLogAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cancelar</Button>
          <Button onClick={confirmarGuardado} variant="contained" color="warning" sx={{ borderRadius: 0 }}>Confirmar y Guardar Registro</Button>
        </DialogActions>
      </Dialog>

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

      {/* SUB-MODAL DIFF DE LEYES */}
      <Dialog open={!!cambioDetalleEnVista} onClose={() => setCambioDetalleEnVista(null)} maxWidth="lg" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: 'info.main', color: 'white' }}>Diferencias: {cambioDetalleEnVista?.id}</DialogTitle>
        <DialogContent sx={{ mt: 3 }}>
          <Box sx={{ display: 'flex', gap: 3 }}>
            <Paper elevation={0} sx={{ flex: 1, p: 3, border: '1px solid #e0e0e0', bgcolor: 'rgba(255, 0, 0, 0.02)', borderRadius: 0 }}>
              <Typography variant="subtitle1" color="error" sx={{ mb: 2, fontWeight: 'bold' }}>Versión Local</Typography>
              <Typography variant="body2" sx={{ p: 1, bgcolor: 'white', border: '1px solid #ddd', whiteSpace: 'pre-wrap' }}><strong>{cambioDetalleEnVista?.local?.titulo || 'No existía localmente'}</strong>{'\n\n'}{cambioDetalleEnVista?.local?.descripcion}</Typography>
            </Paper>
            <Paper elevation={0} sx={{ flex: 1, p: 3, border: '1px solid #e0e0e0', bgcolor: 'rgba(0, 128, 0, 0.02)', borderRadius: 0 }}>
              <Typography variant="subtitle1" color="success.main" sx={{ mb: 2, fontWeight: 'bold' }}>Versión Repositorio</Typography>
              <Typography variant="body2" sx={{ p: 1, bgcolor: 'white', border: '1px solid #ddd', whiteSpace: 'pre-wrap' }}><strong>{cambioDetalleEnVista?.remoto?.titulo || 'Eliminada del repositorio'}</strong>{'\n\n'}{cambioDetalleEnVista?.remoto?.descripcion}</Typography>
            </Paper>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}><Button onClick={() => setCambioDetalleEnVista(null)} variant="outlined">Cerrar</Button></DialogActions>
      </Dialog>

      {/* MODAL NOTAS (Leyes) */}
      <Dialog open={modalNotasAbierto} onClose={() => setModalNotasAbierto(false)} maxWidth="sm" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: '#0288d1', color: 'white' }}>Anotaciones: {normaParaNotas?.id}</DialogTitle>
        <DialogContent sx={{ mt: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <List sx={{ bgcolor: 'rgba(0,0,0,0.02)', border: '1px solid #e0e0e0', borderRadius: 0, p: 0, maxHeight: 300, overflowY: 'auto' }}>
            {normaParaNotas?.notas.length === 0 ? <Typography variant="body2" color="text.secondary" sx={{ p: 3, textAlign: 'center' }}>Sin notas.</Typography> : (
              normaParaNotas?.notas.map((nota, idx) => (
                <ListItem key={nota.id} sx={{ borderBottom: idx < normaParaNotas.notas.length - 1 ? '1px solid #e0e0e0' : 'none', pr: 6 }}>
                  <ListItemText primary={<Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{nota.texto}</Typography>} secondary={<Typography variant="caption" color="text.secondary">{nota.fecha} — {nota.autor}</Typography>} />
                  <Tooltip title="Eliminar Nota"><IconButton edge="end" color="error" onClick={() => eliminarNota(nota.id)} sx={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)' }}><DeleteIcon /></IconButton></Tooltip>
                </ListItem>
              ))
            )}
          </List>
          <Box sx={{ mt: 1 }}>
            <TextField label="Nueva anotación..." fullWidth multiline rows={3} value={nuevaNotaTexto} onChange={e => setNuevaNotaTexto(e.target.value)} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
            <Button variant="contained" color="primary" onClick={guardarNota} disabled={!nuevaNotaTexto.trim()} sx={{ mt: 1, borderRadius: 0, width: '100%' }}>Agregar Nota</Button>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}><Button onClick={() => setModalNotasAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cerrar</Button></DialogActions>
      </Dialog>

      {/* DRAWER TRAZABILIDAD */}
      <Drawer anchor="right" open={drawerAbierto} onClose={() => setDrawerAbierto(false)} sx={{ '& .MuiDrawer-paper': { width: { xs: '100%', sm: 600 }, maxWidth: '100%' } }}>
        <Box sx={{ width: '100%', p: 4, bgcolor: '#101F33', color: 'white', height: '100%', overflowY: 'auto' }}>
          {normaSel && (
            <>
              <Typography variant="h6" color="primary.light" sx={{ mb: 3 }}><HistoryIcon sx={{ verticalAlign: 'middle', mr: 1 }} /> Trazabilidad y Archivos Antiguos</Typography>
              <Typography variant="body2" sx={{ mb: 4, wordBreak: 'break-word' }}><strong>{normaSel.id}:</strong> {normaSel.titulo}</Typography>
              
              {normaSel.pdfsHistoricos.length > 0 && (
                <Box sx={{ mb: 4 }}>
                  <Typography variant="subtitle2" sx={{ color: 'error.main', mb: 2 }}>DOCUMENTOS REEMPLAZADOS</Typography>
                  <List disablePadding>
                    {normaSel.pdfsHistoricos.map((pdf, idx) => (
                      <ListItem key={idx} sx={{ borderBottom: '1px solid rgba(255,255,255,0.05)', pb: 2, px: 0 }}>
                        <ListItemIcon><PictureAsPdfIcon sx={{ color: 'rgba(255,255,255,0.5)' }} /></ListItemIcon>
                        <ListItemText primary={<Typography variant="body2" color="white">Versión {pdf.version}: {pdf.nombre}</Typography>} secondary={<Typography variant="caption" color="gray">Archivado el: {pdf.fechaSubida}</Typography>} />
                      </ListItem>
                    ))}
                  </List>
                </Box>
              )}
              <Divider sx={{ mb: 3, borderColor: 'rgba(255,255,255,0.2)' }} />
              <Typography variant="subtitle2" sx={{ color: 'success.main', mb: 2 }}>HISTORIAL DE ACCIONES (LOGS)</Typography>
              <List disablePadding>
                {normaSel.logs.map((log, idx) => (
                  <ListItem key={idx} sx={{ px: 0, borderBottom: '1px solid rgba(255,255,255,0.05)', flexDirection: 'column', alignItems: 'flex-start', pb: 2 }}>
                    <ListItemText 
                      primary={<Typography variant="body2" sx={{ color: 'white', wordBreak: 'break-word', fontWeight: 'bold' }}>{log.accion}</Typography>} 
                      secondary={<Typography variant="caption" color="gray">{log.fecha} — Por: {log.usuario}</Typography>} 
                    />
                    {log.notaContexto && (
                      <Box sx={{ mt: 1, p: 1.5, bgcolor: 'rgba(255,255,255,0.05)', borderLeft: '3px solid #ff9800', width: '100%' }}>
                        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.8)', display: 'block', fontStyle: 'italic' }}>" {log.notaContexto} "</Typography>
                      </Box>
                    )}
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