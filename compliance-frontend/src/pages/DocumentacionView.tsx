import { useState, useEffect } from 'react';
import {
  Box, Paper, Typography, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Chip, IconButton, Tooltip, TextField,
  InputAdornment, Button, Drawer, List, ListItem,
  ListItemText, Divider, Tabs, Tab, Dialog, DialogTitle, DialogContent,
  DialogActions, MenuItem, Alert, Checkbox, Grid
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import AddIcon from '@mui/icons-material/Add';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import HistoryIcon from '@mui/icons-material/History';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import CommentIcon from '@mui/icons-material/Comment';
import SyncIcon from '@mui/icons-material/Sync';
import SaveIcon from '@mui/icons-material/Save';
import RestoreIcon from '@mui/icons-material/Restore';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import VisibilityIcon from '@mui/icons-material/Visibility';
import DownloadIcon from '@mui/icons-material/Download';
import { usePermissions, CAPACIDADES, authFetch } from '../hooks/usePermissions';

interface ArchivoPDF {
  id: number;
  codigo: string;
  nombre: string;
  fileUrl: string;
  fechaSubida: string;
  eliminado: boolean;
}

interface LogItem {
  fecha: string;
  usuario: string;
  accion: string;
  notaContexto?: string;
  archivoVinculado?: string;
}

interface Nota {
  id: number;
  codigo: string;
  texto: string;
  fecha: string;
  autor: string;
}

interface FuenteNormativa {
  id: number;
  codigo: string;
  titulo: string;
  descripcion?: string;
  tipo: 'Ley Oficial' | 'Norma Interna';
  estado: string;
  versionActual: string;
  archivos: ArchivoPDF[];
  logs: LogItem[];
  notas: Nota[];
  isActive: boolean;
}

type TipoCambio = 'Nuevo' | 'Eliminado' | 'Modificado' | 'Igual';
interface AnalisisCambio {
  codigo: string;
  tipo: TipoCambio;
  remoto: any | null;
  local: FuenteNormativa | null;
  seleccionado: boolean;
}

export default function DocumentacionView() {
  const { can } = usePermissions();
  const puedeLeerLeyes = can(CAPACIDADES.LEYES_LEER);
  const puedeEditarLeyes = can(CAPACIDADES.LEYES_EDITAR);
  const puedeLeerNormas = can(CAPACIDADES.NORMAS_LEER);
  const puedeEditarNormas = can(CAPACIDADES.NORMAS_EDITAR);

  const [tabActual, setTabActual] = useState(!puedeLeerLeyes && puedeLeerNormas ? 1 : 0);
  const [searchTerm, setSearchTerm] = useState('');
  const [fuentes, setFuentes] = useState<FuenteNormativa[]>([]);

  const [drawerAbierto, setDrawerAbierto] = useState(false);
  const [normaSel, setNormaSel] = useState<FuenteNormativa | null>(null);
  const [pdfEnVisor, setPdfEnVisor] = useState<ArchivoPDF | null>(null);

  const [modalAbierto, setModalAbierto] = useState(false);
  const [modoModal, setModoModal] = useState<'Crear' | 'Editar'>('Crear');
  const [formFuente, setFormFuente] = useState<Partial<FuenteNormativa>>({});
  const [accionesArchivosDesc, setAccionesArchivosDesc] = useState<string[]>([]);
  const [subiendoArchivo, setSubiendoArchivo] = useState(false);

  const [modalLogAbierto, setModalLogAbierto] = useState(false);
  const [notaContexto, setNotaContexto] = useState('');

  const [modalNotasAbierto, setModalNotasAbierto] = useState(false);
  const [normaParaNotas, setNormaParaNotas] = useState<FuenteNormativa | null>(null);
  const [nuevaNotaTexto, setNuevaNotaTexto] = useState('');

  const [modalSyncAbierto, setModalSyncAbierto] = useState(false);
  const [analisis, setAnalisis] = useState<AnalisisCambio[]>([]);
  const [sincronizando, setSincronizando] = useState(false);
  const [notaSync, setNotaSync] = useState('');

  const usuarioId = localStorage.getItem('usuario_id');

  const fetchFuentes = async () => {
    try {
      const res = await authFetch('http://localhost:3001/documentacion');
      if (res.ok) {
        const data = await res.json();
        const mapped: FuenteNormativa[] = data.map((item: any) => ({
          ...item,
          notas: item.comentarios?.map((c: any) => ({
            id: c.id,
            codigo: c.codigo,
            texto: c.texto,
            fecha: new Date(c.fecha).toLocaleString('es-CL'),
            autor: c.autor?.nombre || 'Admin_Sistema',
          })) || [],
          archivos: item.archivos?.map((a: any) => ({
            id: a.id,
            codigo: a.codigo,
            nombre: a.nombre,
            fileUrl: a.fileUrl,
            fechaSubida: new Date(a.fechaSubida).toLocaleDateString('es-CL'),
            eliminado: a.isArchived,
          })) || [],
          logs: item.logs || [],
        }));
        setFuentes(mapped);

        if (normaParaNotas) {
          const actualizada = mapped.find((m) => m.id === normaParaNotas.id);
          if (actualizada) setNormaParaNotas(actualizada);
        }
        if (normaSel) {
          const actualizadaDrawer = mapped.find((m) => m.id === normaSel.id);
          if (actualizadaDrawer) setNormaSel(actualizadaDrawer);
        }
      }
    } catch (e) {
      console.error('Error al cargar documentación:', e);
    }
  };

  useEffect(() => {
    fetchFuentes();
  }, []);

  const iniciarSincronizacion = async () => {
    setSincronizando(true);
    setNotaSync('');
    setModalSyncAbierto(true);
    try {
      const resCommits = await fetch(
        `https://api.github.com/repos/AntonioReyH/cibercompliance-datos-abiertos/commits?path=leyes_normativas.json&per_page=1&t=${Date.now()}`,
      );
      const dataCommits = await resCommits.json();
      const commitSha = dataCommits.length > 0 ? dataCommits[0].sha : 'main';
      const resLeyes = await fetch(
        `https://raw.githubusercontent.com/AntonioReyH/cibercompliance-datos-abiertos/${commitSha}/leyes_normativas.json`,
      );
      const datosRemotos: any[] = await resLeyes.json();

      const nuevosAnalisis: AnalisisCambio[] = [];
      const codigosProcesados = new Set<string>();
      const leyesLocales = fuentes.filter((n) => n.tipo === 'Ley Oficial');

      datosRemotos.forEach((remoto) => {
        if (codigosProcesados.has(remoto.id)) return;
        codigosProcesados.add(remoto.id);

        const local = leyesLocales.find((n) => n.codigo === remoto.id);
        if (!local) {
          nuevosAnalisis.push({
            codigo: remoto.id,
            tipo: 'Nuevo',
            remoto,
            local: null,
            seleccionado: true,
          });
        } else {
          const esIgual =
            local.titulo === remoto.titulo &&
            local.estado === remoto.estado &&
            (local.descripcion || '') === (remoto.descripcion || '');
          nuevosAnalisis.push({
            codigo: remoto.id,
            tipo: esIgual ? 'Igual' : 'Modificado',
            remoto,
            local,
            seleccionado: !esIgual,
          });
        }
      });

      leyesLocales.forEach((local) => {
        if (!codigosProcesados.has(local.codigo)) {
          nuevosAnalisis.push({
            codigo: local.codigo,
            tipo: 'Eliminado',
            remoto: null,
            local,
            seleccionado: false,
          });
        }
      });

      setAnalisis(nuevosAnalisis);
    } catch {
      alert('Error conectando con el repositorio oficial de GitHub.');
      setModalSyncAbierto(false);
    } finally {
      setSincronizando(false);
    }
  };

  const aplicarCambiosSeleccionados = async () => {
    const seleccionados = analisis.filter((a) => a.seleccionado);
    if (seleccionados.length === 0) {
      setModalSyncAbierto(false);
      return;
    }

    try {
      await authFetch('http://localhost:3001/documentacion/sincronizar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cambios: seleccionados,
          notaContexto: notaSync || 'Sincronización oficial desde repositorio GitHub',
          usuarioId: usuarioId ? Number(usuarioId) : null,
        }),
      });
      await fetchFuentes();
    } catch (e) {
      console.error('Error guardando sincronización:', e);
    }
    setModalSyncAbierto(false);
  };

  const abrirCreacion = () => {
    setModoModal('Crear');
    setAccionesArchivosDesc([]);
    setFormFuente({
      id: 0,
      codigo: `INT-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`,
      titulo: '',
      descripcion: '',
      tipo: 'Norma Interna',
      estado: 'Vigente',
      versionActual: '1.0',
      archivos: [],
      logs: [],
      notas: [],
      isActive: true,
    });
    setModalAbierto(true);
  };

  const abrirEdicion = (fuente: FuenteNormativa) => {
    setModoModal('Editar');
    setAccionesArchivosDesc([]);
    setFormFuente(JSON.parse(JSON.stringify(fuente)));
    setModalAbierto(true);
  };

  const subirDocumentoReal = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || !e.target.files[0]) return;
    const file = e.target.files[0];
    setSubiendoArchivo(true);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await authFetch('http://localhost:3001/documentacion/upload', {
        method: 'POST',
        body: formData,
      });

      if (res.ok) {
        const uploaded = await res.json();
        const nuevoArch: ArchivoPDF = {
          id: Date.now(),
          codigo: `A-${Math.floor(Math.random() * 100000)}`,
          nombre: uploaded.nombre,
          fileUrl: uploaded.fileUrl,
          fechaSubida: new Date().toLocaleDateString('es-CL'),
          eliminado: false,
        };

        setFormFuente((prev) => ({
          ...prev,
          archivos: [...(prev.archivos || []), nuevoArch],
        }));
        setAccionesArchivosDesc((prev) => [
          ...prev,
          `Se adjuntó el archivo '${uploaded.nombre}'`,
        ]);
      } else {
        alert('No tienes permisos para subir archivos.');
      }
    } catch {
      alert('Error al subir el archivo PDF al servidor.');
    } finally {
      setSubiendoArchivo(false);
    }
  };

  const toggleEliminadoLogicoArchivo = (idArchivo: number, nombre: string, restaurar = false) => {
    setFormFuente((prev) => ({
      ...prev,
      archivos: prev.archivos?.map((a) =>
        a.id === idArchivo ? { ...a, eliminado: !restaurar } : a,
      ),
    }));
    setAccionesArchivosDesc((prev) => [
      ...prev,
      restaurar
        ? `Se restauró el archivo '${nombre}'`
        : `Se archivó el archivo '${nombre}'`,
    ]);
  };

  const preGuardarFuente = () => {
    setNotaContexto('');
    setModalLogAbierto(true);
  };

  const confirmarGuardado = async () => {
    try {
      const url =
        modoModal === 'Crear'
          ? 'http://localhost:3001/documentacion'
          : `http://localhost:3001/documentacion/${formFuente.id}`;
      const method = modoModal === 'Crear' ? 'POST' : 'PATCH';

      await authFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formFuente,
          notaContexto,
          accionesArchivos: accionesArchivosDesc,
          usuarioId: usuarioId ? Number(usuarioId) : null,
        }),
      });
      await fetchFuentes();
    } catch (e) {
      console.error('Error guardando documento:', e);
    }

    setModalLogAbierto(false);
    setModalAbierto(false);
  };

  const eliminarFuenteTotal = async (id: number) => {
    if (confirm('¿Desea archivar este registro interno? El historial de auditoría se conservará.')) {
      try {
        await authFetch(`http://localhost:3001/documentacion/${id}`, { method: 'DELETE' });
        await fetchFuentes();
      } catch (e) {
        console.error('Error al eliminar:', e);
      }
    }
  };

  const abrirNotas = (fuente: FuenteNormativa) => {
    setNormaParaNotas(fuente);
    setNuevaNotaTexto('');
    setModalNotasAbierto(true);
  };

  const guardarNota = async () => {
    if (!nuevaNotaTexto.trim() || !normaParaNotas) return;
    try {
      await authFetch(`http://localhost:3001/documentacion/${normaParaNotas.id}/comentarios`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          texto: nuevaNotaTexto,
          usuarioId: usuarioId ? Number(usuarioId) : null,
        }),
      });
      setNuevaNotaTexto('');
      await fetchFuentes();
    } catch (e) {
      console.error('Error al guardar comentario:', e);
    }
  };

  const eliminarNota = async (notaId: number) => {
    if (!normaParaNotas) return;
    if (confirm('¿Eliminar este comentario?')) {
      try {
        await authFetch(`http://localhost:3001/documentacion/comentarios/${notaId}`, {
          method: 'DELETE',
        });
        await fetchFuentes();
      } catch (e) {
        console.error('Error al eliminar comentario:', e);
      }
    }
  };

  const abrirDrawerTrazabilidad = (norma: FuenteNormativa) => {
    setNormaSel(norma);
    const primerVigente = norma.archivos.find((a) => !a.eliminado) || norma.archivos[0] || null;
    setPdfEnVisor(primerVigente);
    setDrawerAbierto(true);
  };

  const descargarArchivo = (arch: ArchivoPDF) => {
    if (!arch.fileUrl || !arch.fileUrl.startsWith('http')) {
      alert('Este archivo no tiene una URL descargable asociada.');
      return;
    }
    const link = document.createElement('a');
    link.href = arch.fileUrl;
    link.setAttribute('download', arch.nombre);
    link.setAttribute('target', '_blank');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getColorCambio = (tipo: TipoCambio) => {
    switch (tipo) {
      case 'Nuevo':
        return 'success';
      case 'Eliminado':
        return 'error';
      case 'Modificado':
        return 'warning';
      default:
        return 'default';
    }
  };

  const tipoPestanaActual = tabActual === 0 ? 'Ley Oficial' : 'Norma Interna';
  const fuentesFiltradas = fuentes.filter(
    (f) =>
      f.isActive &&
      f.tipo === tipoPestanaActual &&
      (f.titulo.toLowerCase().includes(searchTerm.toLowerCase()) ||
        f.codigo.toLowerCase().includes(searchTerm.toLowerCase())),
  );

  return (
    <Box sx={{ width: '100%', minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
      <Paper elevation={0} sx={{ flexGrow: 1, borderRadius: 0, display: 'flex', flexDirection: 'column' }}>
        <Box sx={{ px: 3, pt: 2, borderBottom: '1px solid #e0e0e0', bgcolor: 'background.paper', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Tabs
            value={tabActual}
            onChange={(_e, val) => {
              setTabActual(val);
              setSearchTerm('');
            }}
            textColor="primary"
          >
            {puedeLeerLeyes && <Tab value={0} label="Leyes Oficiales" sx={{ fontWeight: 'bold', borderRadius: 0 }} />}
            {puedeLeerNormas && <Tab value={1} label="Normas y Políticas Internas" sx={{ fontWeight: 'bold', borderRadius: 0 }} />}
          </Tabs>

          <Box sx={{ pb: 1 }}>
            {tabActual === 0 && puedeEditarLeyes && (
              <Button variant="contained" color="secondary" startIcon={<SyncIcon />} onClick={iniciarSincronizacion} sx={{ borderRadius: 0 }}>
                Sincronizar Oficial
              </Button>
            )}
            {tabActual === 1 && puedeEditarNormas && (
              <Button variant="contained" color="primary" startIcon={<AddIcon />} onClick={abrirCreacion} sx={{ borderRadius: 0 }}>
                Nueva Norma Interna
              </Button>
            )}
          </Box>
        </Box>

        <Box sx={{ p: 3, flexGrow: 1, bgcolor: '#fbfbfb' }}>
          <TextField
            size="small"
            placeholder={`Buscar ${tabActual === 0 ? 'leyes oficiales' : 'normas internas'}...`}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            sx={{ mb: 3, width: 400, '& .MuiOutlinedInput-root': { borderRadius: 0 } }}
            slotProps={{ input: { startAdornment: (<InputAdornment position="start"><SearchIcon color="action" /></InputAdornment>) } }}
          />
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
                {fuentesFiltradas.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                      <Typography variant="body2" color="text.secondary">
                        No hay registros en {tipoPestanaActual}.
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  fuentesFiltradas.map((norma) => {
                    const archivosVigentes = norma.archivos.filter((a) => !a.eliminado).length;
                    const puedeEditarFila =
                      (norma.tipo === 'Ley Oficial' && puedeEditarLeyes) ||
                      (norma.tipo === 'Norma Interna' && puedeEditarNormas);

                    return (
                      <TableRow key={norma.id} hover>
                        <TableCell>
                          <Typography variant="body2" sx={{ fontWeight: 'bold' }}>{norma.codigo}</Typography>
                          <Chip label={`v${norma.versionActual}`} size="small" variant="outlined" sx={{ borderRadius: 0, mt: 0.5 }} />
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" sx={{ fontWeight: 500 }}>{norma.titulo}</Typography>
                          <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 360, mt: 0.5 }}>
                            {norma.descripcion || 'Sin descripción.'}
                          </Typography>
                        </TableCell>
                        <TableCell align="center">
                          {archivosVigentes > 0 ? (
                            <Chip icon={<AttachFileIcon />} label={`${archivosVigentes} doc(s)`} size="small" color="info" variant="outlined" sx={{ borderRadius: 0 }} />
                          ) : (
                            <Typography variant="caption" color="text.secondary">Sin Archivos</Typography>
                          )}
                        </TableCell>
                        <TableCell align="center">
                          <Chip label={norma.estado} color={norma.estado === 'Vigente' ? 'success' : 'warning'} size="small" sx={{ borderRadius: 0 }} />
                        </TableCell>
                        <TableCell align="center">
                          <Tooltip title={`Comentarios (${norma.notas.length})`}>
                            <IconButton color="secondary" onClick={() => abrirNotas(norma)} sx={{ borderRadius: 0 }}>
                              <CommentIcon />
                            </IconButton>
                          </Tooltip>
                          {puedeEditarFila && (
                            <Tooltip title="Editar y Adjuntar PDF">
                              <IconButton color="primary" onClick={() => abrirEdicion(norma)} sx={{ borderRadius: 0 }}>
                                <EditIcon />
                              </IconButton>
                            </Tooltip>
                          )}
                          {norma.tipo === 'Norma Interna' && puedeEditarNormas && (
                            <Tooltip title="Archivar Norma">
                              <IconButton color="error" onClick={() => eliminarFuenteTotal(norma.id)} sx={{ borderRadius: 0 }}>
                                <DeleteIcon />
                              </IconButton>
                            </Tooltip>
                          )}
                          <Tooltip title="Visor PDF e Historial de Acciones">
                            <IconButton color="info" onClick={() => abrirDrawerTrazabilidad(norma)} sx={{ borderRadius: 0 }}>
                              <HistoryIcon />
                            </IconButton>
                          </Tooltip>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      </Paper>

      {/* MODAL CRUD Y ARCHIVOS */}
      <Dialog open={modalAbierto} onClose={() => setModalAbierto(false)} maxWidth="md" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: '#101F33', color: 'white' }}>
          {modoModal} {formFuente.tipo}
        </DialogTitle>
        <DialogContent sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 3 }}>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <TextField label="ID / Código" value={formFuente.codigo || ''} onChange={(e) => setFormFuente({ ...formFuente, codigo: e.target.value })} disabled={modoModal === 'Editar'} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
            <TextField select label="Estado" fullWidth value={formFuente.estado || 'Vigente'} onChange={(e) => setFormFuente({ ...formFuente, estado: e.target.value })} slotProps={{ input: { sx: { borderRadius: 0 } } }}>
              {['Vigente', 'En Revisión', 'Derogada', 'Borrador'].map((est) => (
                <MenuItem key={est} value={est}>{est}</MenuItem>
              ))}
            </TextField>
          </Box>
          <TextField label="Título del Documento" fullWidth value={formFuente.titulo || ''} onChange={(e) => setFormFuente({ ...formFuente, titulo: e.target.value })} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
          <TextField label="Descripción detallada" fullWidth multiline rows={3} value={formFuente.descripcion || ''} onChange={(e) => setFormFuente({ ...formFuente, descripcion: e.target.value })} slotProps={{ input: { sx: { borderRadius: 0 } } }} />

          <Divider />
          <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: 'primary.main' }}>
            Gestión de Archivos Adjuntos (PDF)
          </Typography>
          <Alert severity="info" sx={{ borderRadius: 0 }}>
            Sube archivos PDF reales. Para reemplazar una versión antigua, archiva la anterior y sube el nuevo archivo.
          </Alert>

          <Box sx={{ bgcolor: 'rgba(0,0,0,0.02)', p: 2, border: '1px solid #e0e0e0' }}>
            <List disablePadding>
              {formFuente.archivos?.map((arch) => (
                <ListItem key={arch.id} sx={{ mb: 1, p: 1, bgcolor: '#fff', border: '1px solid #ddd', display: 'flex', justifyContent: 'space-between' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <PictureAsPdfIcon color={arch.eliminado ? 'disabled' : 'error'} sx={{ mr: 1 }} />
                    <Typography variant="body2" sx={{ textDecoration: arch.eliminado ? 'line-through' : 'none', color: arch.eliminado ? 'text.disabled' : 'text.primary' }}>
                      {arch.nombre}
                    </Typography>
                  </Box>
                  <Box>
                    {arch.eliminado ? (
                      <Button size="small" variant="outlined" color="success" startIcon={<RestoreIcon />} onClick={() => toggleEliminadoLogicoArchivo(arch.id, arch.nombre, true)}>
                        Restaurar
                      </Button>
                    ) : (
                      <Button size="small" variant="outlined" color="error" startIcon={<DeleteIcon />} onClick={() => toggleEliminadoLogicoArchivo(arch.id, arch.nombre, false)}>
                        Archivar
                      </Button>
                    )}
                  </Box>
                </ListItem>
              ))}
            </List>

            <Box sx={{ border: '1px dashed #ccc', p: 2, mt: 2, textAlign: 'center', bgcolor: '#fff' }}>
              <Button component="label" variant="contained" color="info" startIcon={<CloudUploadIcon />} disabled={subiendoArchivo} sx={{ borderRadius: 0 }}>
                {subiendoArchivo ? 'Subiendo PDF...' : 'Subir Documento PDF'}
                <input type="file" hidden accept="application/pdf" onChange={subirDocumentoReal} />
              </Button>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setModalAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cancelar</Button>
          <Button onClick={preGuardarFuente} variant="contained" color="primary" startIcon={<SaveIcon />} sx={{ borderRadius: 0 }}>Guardar Cambios</Button>
        </DialogActions>
      </Dialog>

      {/* MODAL CONTEXTO DEL CAMBIO */}
      <Dialog open={modalLogAbierto} onClose={() => setModalLogAbierto(false)} maxWidth="sm" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: 'warning.main', color: 'white', display: 'flex', alignItems: 'center', gap: 1 }}>
          <HistoryIcon /> Justificación del Cambio
        </DialogTitle>
        <DialogContent sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Alert severity="warning" sx={{ borderRadius: 0 }}>
            Las modificaciones quedan registradas en la bitácora de auditoría. Añade una nota explicativa.
          </Alert>
          <TextField label="Nota de Contexto" fullWidth multiline rows={3} value={notaContexto} onChange={(e) => setNotaContexto(e.target.value)} placeholder="Ej: Se cargó la versión aprobada por directorio 2026." slotProps={{ input: { sx: { borderRadius: 0 } } }} />
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setModalLogAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cancelar</Button>
          <Button onClick={confirmarGuardado} variant="contained" color="warning" sx={{ borderRadius: 0 }}>Confirmar y Guardar</Button>
        </DialogActions>
      </Dialog>

      {/* MODAL NOTAS / COMENTARIOS */}
      <Dialog open={modalNotasAbierto} onClose={() => setModalNotasAbierto(false)} maxWidth="sm" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: '#0288d1', color: 'white' }}>
          Comentarios: {normaParaNotas?.codigo}
        </DialogTitle>
        <DialogContent sx={{ mt: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <List sx={{ bgcolor: 'rgba(0,0,0,0.02)', border: '1px solid #e0e0e0', borderRadius: 0, p: 0, maxHeight: 300, overflowY: 'auto' }}>
            {normaParaNotas?.notas.length === 0 ? (
              <Typography variant="body2" color="text.secondary" sx={{ p: 3, textAlign: 'center' }}>
                Sin comentarios registrados.
              </Typography>
            ) : (
              normaParaNotas?.notas.map((nota, idx) => (
                <ListItem key={nota.id} sx={{ borderBottom: idx < normaParaNotas.notas.length - 1 ? '1px solid #e0e0e0' : 'none', pr: 6 }}>
                  <ListItemText
                    primary={<Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{nota.texto}</Typography>}
                    secondary={<Typography variant="caption" color="text.secondary">{nota.fecha} — {nota.autor}</Typography>}
                  />
                  {puedeEditarNormas && (
                    <Tooltip title="Eliminar Comentario">
                      <IconButton edge="end" color="error" onClick={() => eliminarNota(nota.id)} sx={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)' }}>
                        <DeleteIcon />
                      </IconButton>
                    </Tooltip>
                  )}
                </ListItem>
              ))
            )}
          </List>
          <Box sx={{ mt: 1 }}>
            <TextField label="Nuevo comentario..." fullWidth multiline rows={3} value={nuevaNotaTexto} onChange={(e) => setNuevaNotaTexto(e.target.value)} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
            <Button variant="contained" color="primary" onClick={guardarNota} disabled={!nuevaNotaTexto.trim()} sx={{ mt: 1, borderRadius: 0, width: '100%' }}>
              Agregar Comentario
            </Button>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setModalNotasAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cerrar</Button>
        </DialogActions>
      </Dialog>

      {/* DRAWER: VISOR PDF INTEGRADO + REPOSITORIO + HISTORIAL DE ACCIONES */}
      <Drawer anchor="right" open={drawerAbierto} onClose={() => setDrawerAbierto(false)} sx={{ '& .MuiDrawer-paper': { width: { xs: '100%', md: '88vw' }, maxWidth: '100%' } }}>
        <Box sx={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column' }}>
          <Box sx={{ p: 3, bgcolor: '#101F33', color: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <HistoryIcon fontSize="large" />
              <Box>
                <Typography variant="h5" sx={{ fontWeight: 'bold' }}>Auditoría y Documentos: {normaSel?.codigo}</Typography>
                <Typography variant="body2">{normaSel?.titulo}</Typography>
              </Box>
            </Box>
            <Button variant="outlined" color="inherit" onClick={() => setDrawerAbierto(false)} sx={{ borderRadius: 0 }}>
              Cerrar
            </Button>
          </Box>

          <Box sx={{ flexGrow: 1, p: 3, bgcolor: '#f4f6f8', overflowY: 'auto' }}>
            <Grid container spacing={3}>
              <Grid size={{ xs: 12, md: 7 }}>
                <Paper elevation={0} sx={{ p: 3, border: '1px solid #e0e0e0', borderRadius: 0, mb: 3 }}>
                  <Typography variant="h6" color="primary.main" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                    <AttachFileIcon /> Repositorio de Documentos
                  </Typography>
                  <Divider sx={{ mb: 2 }} />

                  {normaSel?.archivos.length === 0 ? (
                    <Alert severity="info" sx={{ borderRadius: 0 }}>No hay archivos adjuntos en este registro.</Alert>
                  ) : (
                    <List disablePadding>
                      {normaSel?.archivos.map((arch) => (
                        <ListItem
                          key={arch.id}
                          sx={{
                            mb: 1.5,
                            p: 1.5,
                            border: '2px solid',
                            borderColor: pdfEnVisor?.id === arch.id ? 'primary.main' : arch.eliminado ? 'error.light' : 'success.light',
                            bgcolor: arch.eliminado ? 'rgba(211,47,47,0.02)' : '#fff',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            flexWrap: 'wrap',
                            gap: 1,
                          }}
                        >
                          <Box>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <PictureAsPdfIcon color={arch.eliminado ? 'disabled' : 'error'} />
                              <Typography variant="body2" sx={{ fontWeight: 'bold', textDecoration: arch.eliminado ? 'line-through' : 'none' }}>
                                {arch.nombre}
                              </Typography>
                              {arch.eliminado ? (
                                <Chip label="Archivado" size="small" color="error" variant="outlined" sx={{ borderRadius: 0 }} />
                              ) : (
                                <Chip label="Vigente" size="small" color="success" sx={{ borderRadius: 0 }} />
                              )}
                            </Box>
                            <Typography variant="caption" color="text.secondary">Subido el: {arch.fechaSubida}</Typography>
                          </Box>

                          <Box sx={{ display: 'flex', gap: 1 }}>
                            <Button
                              size="small"
                              variant={pdfEnVisor?.id === arch.id ? 'contained' : 'outlined'}
                              color="primary"
                              startIcon={<VisibilityIcon />}
                              onClick={() => setPdfEnVisor(arch)}
                              sx={{ borderRadius: 0 }}
                            >
                              Ver PDF
                            </Button>
                            <Button
                              size="small"
                              variant="outlined"
                              color="secondary"
                              startIcon={<DownloadIcon />}
                              onClick={() => descargarArchivo(arch)}
                              sx={{ borderRadius: 0 }}
                            >
                              Descargar Original
                            </Button>
                          </Box>
                        </ListItem>
                      ))}
                    </List>
                  )}
                </Paper>

                {pdfEnVisor && (
                  <Paper elevation={0} sx={{ p: 2, border: '1px solid #e0e0e0', borderRadius: 0 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
                        Vista Previa: {pdfEnVisor.nombre}
                      </Typography>
                      <Button size="small" startIcon={<DownloadIcon />} onClick={() => descargarArchivo(pdfEnVisor)} sx={{ borderRadius: 0 }}>
                        Descargar
                      </Button>
                    </Box>
                    <Box sx={{ width: '100%', height: 520, border: '1px solid #ccc', bgcolor: '#eee' }}>
                      <iframe
                        src={pdfEnVisor.fileUrl}
                        title={pdfEnVisor.nombre}
                        width="100%"
                        height="100%"
                        style={{ border: 'none' }}
                      />
                    </Box>
                  </Paper>
                )}
              </Grid>

              <Grid size={{ xs: 12, md: 5 }}>
                <Paper elevation={0} sx={{ p: 3, border: '1px solid #e0e0e0', borderRadius: 0, bgcolor: '#1a2634', color: 'white', minHeight: '100%' }}>
                  <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1, color: '#4fc3f7' }}>
                    <HistoryIcon /> Historial de Acciones
                  </Typography>
                  <Divider sx={{ mb: 3, borderColor: 'rgba(255,255,255,0.1)' }} />

                  {normaSel?.logs.length === 0 ? (
                    <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.6)' }}>
                      No hay acciones registradas para este documento.
                    </Typography>
                  ) : (
                    <List disablePadding>
                      {normaSel?.logs.map((log, idx) => (
                        <ListItem key={idx} sx={{ px: 0, pb: 3, borderBottom: '1px solid rgba(255,255,255,0.05)', flexDirection: 'column', alignItems: 'flex-start' }}>
                          <ListItemText
                            primary={<Typography variant="body2" sx={{ fontWeight: 'bold', color: 'white', wordBreak: 'break-word', mb: 0.5 }}>{log.accion}</Typography>}
                            secondary={<Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', display: 'block' }}>{log.fecha} — Autor: {log.usuario}</Typography>}
                          />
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
                  )}
                </Paper>
              </Grid>
            </Grid>
          </Box>
        </Box>
      </Drawer>

      {/* MODAL SINCRONIZACIÓN OFICIAL */}
      <Dialog open={modalSyncAbierto} onClose={() => setModalSyncAbierto(false)} maxWidth="md" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: '#101F33', color: 'white', display: 'flex', alignItems: 'center', gap: 1 }}>
          <SyncIcon /> Sincronizar Leyes Oficiales
        </DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
          {sincronizando ? (
            <Typography sx={{ py: 3 }}>Conectando con repositorio oficial...</Typography>
          ) : (
            <>
              <Table size="small" sx={{ mb: 3 }}>
                <TableHead>
                  <TableRow>
                    <TableCell>Aplicar</TableCell>
                    <TableCell>ID</TableCell>
                    <TableCell>Título</TableCell>
                    <TableCell>Cambio</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {analisis.map((cambio) => (
                    <TableRow key={cambio.codigo}>
                      <TableCell>
                        <Checkbox
                          checked={cambio.seleccionado}
                          onChange={() =>
                            setAnalisis((prev) =>
                              prev.map((a) =>
                                a.codigo === cambio.codigo ? { ...a, seleccionado: !a.seleccionado } : a,
                              ),
                            )
                          }
                          disabled={cambio.tipo === 'Igual'}
                        />
                      </TableCell>
                      <TableCell><strong>{cambio.codigo}</strong></TableCell>
                      <TableCell>{cambio.remoto?.titulo || cambio.local?.titulo}</TableCell>
                      <TableCell>
                        <Chip
                          label={cambio.tipo}
                          size="small"
                          variant={cambio.tipo === 'Igual' ? 'outlined' : 'filled'}
                          color={getColorCambio(cambio.tipo) as any}
                          sx={{ borderRadius: 0 }}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <TextField
                label="Nota / Justificación de Sincronización"
                fullWidth
                multiline
                rows={2}
                value={notaSync}
                onChange={(e) => setNotaSync(e.target.value)}
                placeholder="Ej: Actualización trimestral de leyes oficiales vigentes."
                slotProps={{ input: { sx: { borderRadius: 0 } } }}
              />
            </>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setModalSyncAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>
            Cancelar
          </Button>
          <Button onClick={aplicarCambiosSeleccionados} variant="contained" color="secondary" disabled={sincronizando} sx={{ borderRadius: 0 }}>
            Guardar Leyes Seleccionadas
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}