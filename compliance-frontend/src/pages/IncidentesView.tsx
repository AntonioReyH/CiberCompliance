import { useState, useEffect } from 'react';
import {
  Box, Paper, Typography, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Chip, IconButton, Tooltip, TextField, Alert,
  InputAdornment, Button, Dialog, DialogTitle, DialogContent,
  DialogActions, MenuItem, Divider, Drawer, List, ListItem, ListItemText, Tabs, Tab
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import FilterListIcon from '@mui/icons-material/FilterList';
import HistoryIcon from '@mui/icons-material/History';
import PlaylistAddCheckIcon from '@mui/icons-material/PlaylistAddCheck';
import AddIcon from '@mui/icons-material/Add';
import SaveIcon from '@mui/icons-material/Save';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import DescriptionIcon from '@mui/icons-material/Description';
import DownloadIcon from '@mui/icons-material/Download';
import VisibilityIcon from '@mui/icons-material/Visibility';
import CommentIcon from '@mui/icons-material/Comment';
import { usePermissions, CAPACIDADES, authFetch } from '../hooks/usePermissions';

const formatParaInputDate = () => {
  const d = new Date();
  return d.toISOString().slice(0, 16);
};

interface ComentarioItem {
  id: number;
  texto: string;
  fecha: string;
  autor?: { nombre: string };
}

interface LogItem {
  id?: number;
  fecha: string;
  usuario: string;
  accion: string;
  notaContexto?: string;
}

interface PasoMitigacion {
  id: number;
  codigo: string;
  descripcion: string;
  completada: boolean;
  comentarios?: ComentarioItem[];
}

interface ReporteANCI {
  id: number;
  codigo: string;
  version: number;
  estado: string;
  fechaGeneracion: string;
  archivo: string;
  contenidoMd?: string;
  generadoPor?: { nombre: string };
}

interface Incidente {
  id: number;
  codigo: string;
  tipo: string;
  descripcion: string;
  nivel: 'Crítico' | 'Alto' | 'Medio' | 'Bajo';
  estado: 'Registrado' | 'En Mitigación' | 'Cerrado';
  fechaCreacion: string;
  fechaUltimaEdicion: string;
  fechaOcurrencia: string;
  reportesGenerados: ReporteANCI[];
  pasosMitigacion: PasoMitigacion[];
  comentarios: ComentarioItem[];
  logs: LogItem[];
  isActive: boolean;
}

export default function IncidentesView() {
  const { can } = usePermissions();
  const puedeMitigar = can(CAPACIDADES.INCIDENTES_MITIGAR);
  const puedeReportarANCI = can(CAPACIDADES.INCIDENTES_REPORTE_ANCI);

  const [incidentes, setIncidentes] = useState<Incidente[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('Todos');

  const usuarioId = localStorage.getItem('usuario_id');
  const username = localStorage.getItem('username') || 'Admin_Sistema';

  const fetchIncidentes = async () => {
    try {
      const res = await authFetch('http://localhost:3001/incidentes');
      if (res.ok) {
        const data = await res.json();
        const parsed: Incidente[] = data.map((inc: any) => ({
          ...inc,
          fechaOcurrencia: new Date(inc.fechaOcurrencia).toISOString().slice(0, 16),
          fechaCreacion: new Date(inc.fechaCreacion).toLocaleString('es-CL'),
          fechaUltimaEdicion: new Date(inc.fechaUltimaEdicion).toLocaleString('es-CL'),
          comentarios: inc.comentarios || [],
          pasosMitigacion: (inc.pasosMitigacion || []).map((p: any) => ({
            ...p,
            comentarios: p.comentarios || [],
          })),
          reportesGenerados: (inc.reportesGenerados || []).map((r: any) => ({
            ...r,
            archivo: r.archivoUrl,
            fechaGeneracion: new Date(r.fechaGeneracion).toLocaleString('es-CL'),
          })),
          logs: inc.logs || [],
        }));
        setIncidentes(parsed);

        if (incidenteSel) {
          const act = parsed.find((x) => x.id === incidenteSel.id);
          if (act) setIncidenteSel(act);
        }
        if (incidenteANCI) {
          const actAnci = parsed.find((x) => x.id === incidenteANCI.id);
          if (actAnci) setIncidenteANCI(actAnci);
        }
        if (formIncidente.id) {
          const actForm = parsed.find((x) => x.id === formIncidente.id);
          if (actForm && modalIncidenteAbierto) {
            setFormIncidente((prev) => ({
              ...prev,
              pasosMitigacion: actForm.pasosMitigacion,
            }));
          }
        }
      }
    } catch (e) {
      console.error('Error al traer incidentes:', e);
    }
  };

  useEffect(() => {
    fetchIncidentes();
  }, []);

  const [modalIncidenteAbierto, setModalIncidenteAbierto] = useState(false);
  const [modoIncidente, setModoIncidente] = useState<'Crear' | 'Editar'>('Crear');
  const [formIncidente, setFormIncidente] = useState<Partial<Incidente>>({});
  const [nuevoPasoTexto, setNuevoPasoTexto] = useState('');
  const [nuevoComentarioPaso, setNuevoComentarioPaso] = useState<{ [pasoId: number]: string }>({});

  const [modalLogAbierto, setModalLogAbierto] = useState(false);
  const [notaContexto, setNotaContexto] = useState('');
  const [accionPendienteLog, setAccionPendienteLog] = useState<'GuardarIncidente' | 'GenerarReporteANCI'>('GuardarIncidente');

  const [drawerAbierto, setDrawerAbierto] = useState(false);
  const [incidenteSel, setIncidenteSel] = useState<Incidente | null>(null);
  const [tabDrawer, setTabDrawer] = useState(0);
  const [nuevoComentarioIncidente, setNuevoComentarioIncidente] = useState('');

  const [modalANCIAbierto, setModalANCIAbierto] = useState(false);
  const [tabANCI, setTabANCI] = useState(0);
  const [incidenteANCI, setIncidenteANCI] = useState<Incidente | null>(null);
  const [reporteMdPreview, setReporteMdPreview] = useState<ReporteANCI | null>(null);
  const [formANCI, setFormANCI] = useState({
    tipoReporte: 'Alerta Temprana (3 horas)',
    responsable: username,
    sistemasAfectados: '',
    ioc: '',
    vulnerabilidad: '',
    impacto: '',
    medidas: '',
  });

  const abrirCreacionIncidente = () => {
    setModoIncidente('Crear');
    const fHtml5 = formatParaInputDate();
    setFormIncidente({
      id: 0,
      codigo: `INC-${new Date().getFullYear()}-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`,
      tipo: '',
      descripcion: '',
      nivel: 'Medio',
      estado: 'Registrado',
      fechaCreacion: new Date().toLocaleString('es-CL'),
      fechaUltimaEdicion: new Date().toLocaleString('es-CL'),
      fechaOcurrencia: fHtml5,
      reportesGenerados: [],
      pasosMitigacion: [],
      comentarios: [],
      logs: [],
      isActive: true,
    });
    setNuevoPasoTexto('');
    setModalIncidenteAbierto(true);
  };

  const abrirEdicionIncidente = (inc: Incidente) => {
    setModoIncidente('Editar');
    setFormIncidente(JSON.parse(JSON.stringify(inc)));
    setNuevoPasoTexto('');
    setModalIncidenteAbierto(true);
  };

  const agregarPasoMitigacion = () => {
    if (!nuevoPasoTexto.trim()) return;
    const nuevoPaso: PasoMitigacion = {
      id: 0,
      codigo: `P-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      descripcion: nuevoPasoTexto,
      completada: false,
      comentarios: [],
    };
    calcularAutoEstado([...(formIncidente.pasosMitigacion || []), nuevoPaso]);
    setNuevoPasoTexto('');
  };

  const eliminarPasoMitigacion = (codigoPaso: string) => {
    const filtrados = (formIncidente.pasosMitigacion || []).filter((p) => p.codigo !== codigoPaso);
    calcularAutoEstado(filtrados);
  };

  const calcularAutoEstado = (pasos: PasoMitigacion[]) => {
    const total = pasos.length;
    const comp = pasos.filter((p) => p.completada).length;
    let nuevoEstado: Incidente['estado'] = 'Registrado';
    if (total > 0 && comp === total) nuevoEstado = 'Cerrado';
    else if (comp > 0) nuevoEstado = 'En Mitigación';
    else nuevoEstado = 'Registrado';

    setFormIncidente((prev) => ({
      ...prev,
      pasosMitigacion: pasos,
      estado: nuevoEstado,
    }));
  };

  const togglePasoCompletado = (codigoPaso: string, checked: boolean) => {
    const pasosModificados =
      formIncidente.pasosMitigacion?.map((p) =>
        p.codigo === codigoPaso ? { ...p, completada: checked } : p,
      ) || [];
    calcularAutoEstado(pasosModificados);
  };

  const agregarComentarioAPaso = async (pasoId: number) => {
    const texto = nuevoComentarioPaso[pasoId];
    if (!texto?.trim() || !pasoId) return;
    try {
      await authFetch(`http://localhost:3001/incidentes/pasos/${pasoId}/comentarios`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          texto,
          usuarioId: usuarioId ? Number(usuarioId) : null,
        }),
      });
      setNuevoComentarioPaso((prev) => ({ ...prev, [pasoId]: '' }));
      await fetchIncidentes();
    } catch (e) {
      console.error('Error comentando paso:', e);
    }
  };

  const preGuardarIncidente = () => {
    setAccionPendienteLog('GuardarIncidente');
    setNotaContexto('');
    setModalLogAbierto(true);
  };

  const abrirGestorANCI = (inc: Incidente) => {
    setIncidenteANCI(inc);
    setTabANCI(puedeReportarANCI ? (inc.reportesGenerados.length > 0 ? 1 : 0) : 1);
    setReporteMdPreview(inc.reportesGenerados[0] || null);
    setFormANCI({
      tipoReporte: 'Alerta Temprana (3 horas)',
      responsable: username,
      sistemasAfectados: '',
      ioc: '',
      vulnerabilidad: '',
      impacto: '',
      medidas: '',
    });
    setModalANCIAbierto(true);
  };

  const preGenerarReporteANCI = () => {
    if (!formANCI.ioc.trim() || !formANCI.vulnerabilidad.trim()) {
      alert('Los indicadores de compromiso y el vector de ataque son obligatorios.');
      return;
    }
    setAccionPendienteLog('GenerarReporteANCI');
    setNotaContexto('');
    setModalLogAbierto(true);
  };

  const confirmarGuardadoLog = async () => {
    try {
      if (accionPendienteLog === 'GuardarIncidente') {
        const url =
          modoIncidente === 'Crear'
            ? 'http://localhost:3001/incidentes'
            : `http://localhost:3001/incidentes/${formIncidente.id}`;
        const method = modoIncidente === 'Crear' ? 'POST' : 'PATCH';
        await authFetch(url, {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...formIncidente,
            notaContexto,
            usuarioId: usuarioId ? Number(usuarioId) : null,
          }),
        });
        await fetchIncidentes();
        setModalIncidenteAbierto(false);
      } else if (accionPendienteLog === 'GenerarReporteANCI' && incidenteANCI) {
        const res = await authFetch(`http://localhost:3001/incidentes/${incidenteANCI.id}/reporte-anci`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...formANCI,
            notaContexto,
            usuarioId: usuarioId ? Number(usuarioId) : null,
          }),
        });
        if (res.ok) {
          const creado = await res.json();
          setReporteMdPreview({
            ...creado,
            archivo: creado.archivoUrl,
            fechaGeneracion: new Date(creado.fechaGeneracion).toLocaleString('es-CL'),
          });
          setTabANCI(1);
        }
        await fetchIncidentes();
      }
    } catch (e) {
      console.error('Error guardando operación de incidente:', e);
    }
    setModalLogAbierto(false);
  };

  const descargarMarkdown = (rep: ReporteANCI) => {
    const contenido =
      rep.contenidoMd ||
      `# Reporte ANCI ${rep.archivo}\n\nGenerado el ${rep.fechaGeneracion}.`;
    const blob = new Blob([contenido], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', rep.archivo.endsWith('.md') ? rep.archivo : `${rep.archivo}.md`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const enviarComentarioIncidente = async () => {
    if (!incidenteSel || !nuevoComentarioIncidente.trim()) return;
    try {
      await authFetch(`http://localhost:3001/incidentes/${incidenteSel.id}/comentarios`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          texto: nuevoComentarioIncidente,
          usuarioId: usuarioId ? Number(usuarioId) : null,
        }),
      });
      setNuevoComentarioIncidente('');
      await fetchIncidentes();
    } catch (e) {
      console.error('Error agregando comentario al incidente:', e);
    }
  };

  const eliminarIncidente = async (id: number) => {
    if (confirm('¿Desea archivar este incidente? El historial de auditoría se mantendrá intacto.')) {
      try {
        await authFetch(`http://localhost:3001/incidentes/${id}`, { method: 'DELETE' });
        await fetchIncidentes();
      } catch (e) {
        console.error('Error eliminando:', e);
      }
    }
  };

  const getNivelColor = (nivel: string) => {
    switch (nivel) {
      case 'Crítico':
        return 'error';
      case 'Alto':
        return 'warning';
      case 'Medio':
        return 'info';
      case 'Bajo':
        return 'success';
      default:
        return 'default';
    }
  };

  const incidentesFiltrados = incidentes.filter(
    (inc) =>
      inc.isActive &&
      (filtroEstado === 'Todos' || inc.estado === filtroEstado) &&
      (inc.codigo.toLowerCase().includes(searchTerm.toLowerCase()) ||
        inc.tipo.toLowerCase().includes(searchTerm.toLowerCase())),
  );

  return (
    <Box sx={{ width: '100%', minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
      <Paper elevation={0} sx={{ flexGrow: 1, borderRadius: 0, display: 'flex', flexDirection: 'column' }}>
        <Box sx={{ p: 3, flexGrow: 1, bgcolor: '#fbfbfb' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, mb: 3, flexWrap: 'wrap' }}>
            <Box sx={{ display: 'flex', gap: 2, flexGrow: 1 }}>
              <TextField
                size="small"
                placeholder="Buscar por ID o tipo de incidente..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                sx={{ flexGrow: 1, maxWidth: 420, '& .MuiOutlinedInput-root': { borderRadius: 0 } }}
                slotProps={{ input: { startAdornment: (<InputAdornment position="start"><SearchIcon color="action" /></InputAdornment>) } }}
              />
              <TextField
                select
                size="small"
                value={filtroEstado}
                onChange={(e) => setFiltroEstado(e.target.value)}
                sx={{ width: 230, '& .MuiOutlinedInput-root': { borderRadius: 0 } }}
                slotProps={{ input: { startAdornment: (<FilterListIcon sx={{ mr: 1, color: 'action.active' }} />) } }}
              >
                {['Todos', 'Registrado', 'En Mitigación', 'Cerrado'].map((est) => (
                  <MenuItem key={est} value={est}>{est}</MenuItem>
                ))}
              </TextField>
            </Box>

            {puedeMitigar && (
              <Button variant="contained" color="primary" startIcon={<AddIcon />} onClick={abrirCreacionIncidente} sx={{ borderRadius: 0 }}>
                Declarar Nuevo Incidente
              </Button>
            )}
          </Box>

          <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid rgba(0,0,0,0.1)', borderRadius: 0 }}>
            <Table size="small">
              <TableHead sx={{ bgcolor: '#f5f5f5' }}>
                <TableRow>
                  <TableCell width="16%"><strong>ID / Ocurrencia</strong></TableCell>
                  <TableCell width="34%"><strong>Tipo, Descripción y Checklist</strong></TableCell>
                  <TableCell width="10%"><strong>Nivel</strong></TableCell>
                  <TableCell width="15%"><strong>Estado Interno</strong></TableCell>
                  <TableCell width="25%" align="center"><strong>Acciones y Reportes ANCI</strong></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {incidentesFiltrados.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                      <Typography variant="body2" color="text.secondary">
                        No hay incidentes registrados con los filtros actuales.
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  incidentesFiltrados.map((inc) => {
                    const pasosCompletados = inc.pasosMitigacion.filter((p) => p.completada).length;
                    const totalPasos = inc.pasosMitigacion.length;
                    return (
                      <TableRow key={inc.id} hover>
                        <TableCell>
                          <Typography variant="body2" sx={{ fontWeight: 'bold' }}>{inc.codigo}</Typography>
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                            Ocurrió: {inc.fechaOcurrencia.replace('T', ' ')}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" sx={{ fontWeight: 'bold' }}>{inc.tipo}</Typography>
                          <Typography variant="caption" sx={{ display: 'block', maxWidth: 350, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', mb: 0.5 }}>
                            {inc.descripcion}
                          </Typography>
                          {totalPasos > 0 && (
                            <Chip
                              icon={<PlaylistAddCheckIcon />}
                              label={`Mitigación: ${pasosCompletados}/${totalPasos} completados`}
                              size="small"
                              color={pasosCompletados === totalPasos ? 'success' : 'info'}
                              variant="outlined"
                              sx={{ borderRadius: 0, height: 20, fontSize: '0.65rem' }}
                            />
                          )}
                        </TableCell>
                        <TableCell>
                          <Chip label={inc.nivel} color={getNivelColor(inc.nivel) as any} size="small" sx={{ borderRadius: 0 }} />
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={inc.estado}
                            variant={inc.estado === 'Cerrado' ? 'outlined' : 'filled'}
                            color={inc.estado === 'Cerrado' ? 'default' : 'warning'}
                            size="small"
                            sx={{ borderRadius: 0 }}
                          />
                        </TableCell>
                        <TableCell align="center">
                          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5 }}>
                            {puedeMitigar && (
                              <>
                                <Tooltip title="Editar y Mitigar">
                                  <IconButton color="secondary" size="small" onClick={() => abrirEdicionIncidente(inc)} sx={{ borderRadius: 0 }}>
                                    <EditIcon fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                                <Tooltip title="Archivar Incidente">
                                  <IconButton color="error" size="small" onClick={() => eliminarIncidente(inc.id)} sx={{ borderRadius: 0, mr: 1, borderRight: '1px solid #ccc' }}>
                                    <DeleteIcon fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                              </>
                            )}
                            <Tooltip title={puedeReportarANCI ? 'Reportes ANCI (Markdown)' : 'Ver Reportes ANCI Generados'}>
                              <IconButton color={inc.reportesGenerados.length > 0 ? 'success' : 'info'} size="small" onClick={() => abrirGestorANCI(inc)} sx={{ borderRadius: 0 }}>
                                <DescriptionIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Trazabilidad y Comentarios">
                              <IconButton
                                color="primary"
                                size="small"
                                onClick={() => {
                                  setIncidenteSel(inc);
                                  setTabDrawer(0);
                                  setDrawerAbierto(true);
                                }}
                                sx={{ borderRadius: 0, ml: 1, borderLeft: '1px solid #ccc' }}
                              >
                                <HistoryIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </Box>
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

      {/* MODAL CRUD INCIDENTE */}
      <Dialog open={modalIncidenteAbierto} onClose={() => setModalIncidenteAbierto(false)} maxWidth="md" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: '#101F33', color: 'white' }}>
          {modoIncidente === 'Crear' ? 'Declarar Nuevo Incidente' : `Gestión de Incidente: ${formIncidente.codigo}`}
        </DialogTitle>
        <DialogContent sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 3 }}>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <TextField label="Tipo de Incidente" fullWidth value={formIncidente.tipo || ''} onChange={(e) => setFormIncidente({ ...formIncidente, tipo: e.target.value })} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
            <TextField select label="Nivel de Severidad" fullWidth value={formIncidente.nivel || 'Medio'} onChange={(e) => setFormIncidente({ ...formIncidente, nivel: e.target.value as any })} slotProps={{ input: { sx: { borderRadius: 0 } } }}>
              {['Bajo', 'Medio', 'Alto', 'Crítico'].map((lvl) => (
                <MenuItem key={lvl} value={lvl}>{lvl}</MenuItem>
              ))}
            </TextField>
          </Box>
          <TextField label="Descripción y Contexto" fullWidth multiline rows={3} value={formIncidente.descripcion || ''} onChange={(e) => setFormIncidente({ ...formIncidente, descripcion: e.target.value })} slotProps={{ input: { sx: { borderRadius: 0 } } }} />

          <Divider />
          <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: 'primary.main' }}>
            Gestión de Fechas y Tiempos
          </Typography>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <TextField label="Fecha de Registro" fullWidth value={formIncidente.fechaCreacion || ''} disabled slotProps={{ input: { sx: { borderRadius: 0 } } }} />
            <TextField label="Última Modificación" fullWidth value={formIncidente.fechaUltimaEdicion || ''} disabled slotProps={{ input: { sx: { borderRadius: 0 } } }} />
            <TextField
              type="datetime-local"
              label="Fecha Real de Ocurrencia"
              fullWidth
              value={formIncidente.fechaOcurrencia || ''}
              onChange={(e) => setFormIncidente({ ...formIncidente, fechaOcurrencia: e.target.value })}
              slotProps={{ inputLabel: { shrink: true }, input: { sx: { borderRadius: 0 } } }}
            />
          </Box>

          <Divider />
          <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: 'primary.main' }}>
            Checklist de Mitigación y Comentarios por Paso
          </Typography>

          <Box sx={{ bgcolor: 'rgba(0,0,0,0.02)', p: 2, border: '1px solid #e0e0e0' }}>
            {formIncidente.pasosMitigacion?.map((paso) => (
              <Box key={paso.codigo} sx={{ mb: 2, p: 1.5, bgcolor: '#fff', border: '1px solid #ddd' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  {paso.completada ? (
                    <CheckCircleIcon color="success" sx={{ fontSize: 22, cursor: 'pointer' }} onClick={() => togglePasoCompletado(paso.codigo, false)} />
                  ) : (
                    <CancelIcon color="error" sx={{ fontSize: 22, cursor: 'pointer' }} onClick={() => togglePasoCompletado(paso.codigo, true)} />
                  )}
                  <TextField
                    fullWidth
                    size="small"
                    variant="standard"
                    value={paso.descripcion}
                    onChange={(e) =>
                      setFormIncidente({
                        ...formIncidente,
                        pasosMitigacion: formIncidente.pasosMitigacion?.map((p) =>
                          p.codigo === paso.codigo ? { ...p, descripcion: e.target.value } : p,
                        ),
                      })
                    }
                    slotProps={{
                      input: {
                        disableUnderline: true,
                        sx: { textDecoration: paso.completada ? 'line-through' : 'none', fontWeight: 'bold' },
                      },
                    }}
                  />
                  <IconButton size="small" color="error" onClick={() => eliminarPasoMitigacion(paso.codigo)}>
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </Box>

                {paso.id > 0 && (
                  <Box sx={{ ml: 4, mt: 1, pl: 1.5, borderLeft: '2px solid #90caf9' }}>
                    {paso.comentarios?.map((com) => (
                      <Box key={com.id} sx={{ mb: 0.5 }}>
                        <Typography variant="caption" sx={{ display: 'block', color: 'text.primary' }}>
                          {com.texto}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.68rem' }}>
                          {com.autor?.nombre || username} — {new Date(com.fecha).toLocaleString('es-CL')}
                        </Typography>
                      </Box>
                    ))}
                    <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
                      <TextField
                        size="small"
                        placeholder="Añadir nota técnica a este paso..."
                        value={nuevoComentarioPaso[paso.id] || ''}
                        onChange={(e) => setNuevoComentarioPaso({ ...nuevoComentarioPaso, [paso.id]: e.target.value })}
                        sx={{ flexGrow: 1, '& .MuiOutlinedInput-root': { borderRadius: 0, height: 28, fontSize: '0.8rem' } }}
                      />
                      <Button size="small" variant="outlined" onClick={() => agregarComentarioAPaso(paso.id)} sx={{ borderRadius: 0, height: 28 }}>
                        Comentar
                      </Button>
                    </Box>
                  </Box>
                )}
              </Box>
            ))}

            <Box sx={{ display: 'flex', gap: 1, mt: 2 }}>
              <TextField size="small" placeholder="Agregar nueva acción correctiva..." value={nuevoPasoTexto} onChange={(e) => setNuevoPasoTexto(e.target.value)} sx={{ flexGrow: 1, '& .MuiOutlinedInput-root': { borderRadius: 0 } }} />
              <Button variant="contained" color="primary" onClick={agregarPasoMitigacion} sx={{ borderRadius: 0 }}>
                Agregar Paso
              </Button>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3, bgcolor: '#f9f9f9' }}>
          <Button onClick={() => setModalIncidenteAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>
            Cancelar
          </Button>
          <Button onClick={preGuardarIncidente} variant="contained" color="primary" startIcon={<SaveIcon />} sx={{ borderRadius: 0 }}>
            Guardar Modificaciones
          </Button>
        </DialogActions>
      </Dialog>

      {/* MODAL GESTOR REPORTES ANCI EN MARKDOWN */}
      <Dialog open={modalANCIAbierto} onClose={() => setModalANCIAbierto(false)} maxWidth="md" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0, minHeight: 480 } }}>
        <DialogTitle sx={{ bgcolor: 'info.main', color: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <DescriptionIcon /> Reportes Normativos ANCI (Formato Markdown)
          </Box>
          <Typography variant="body2">ID: {incidenteANCI?.codigo}</Typography>
        </DialogTitle>
        <Box sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: '#f9f9f9' }}>
          <Tabs value={tabANCI} onChange={(_e, v) => setTabANCI(v)} textColor="primary">
            {puedeReportarANCI && (
              <Tab value={0} label="Generar Nuevo Reporte (.md)" sx={{ textTransform: 'none', fontWeight: 'bold' }} />
            )}
            <Tab value={1} label={`Versiones Generadas (${incidenteANCI?.reportesGenerados.length || 0})`} sx={{ textTransform: 'none', fontWeight: 'bold' }} />
          </Tabs>
        </Box>
        <DialogContent sx={{ mt: 2, display: 'flex', flexDirection: 'column', gap: 2.5 }}>
          {tabANCI === 0 && puedeReportarANCI && (
            <>
              <Alert severity="info" sx={{ borderRadius: 0 }}>
                Completa los campos exigidos por la normativa ANCI (Ley N° 21.663) para generar el reporte oficial en formato Markdown (.md).
              </Alert>
              <Box sx={{ display: 'flex', gap: 2 }}>
                <TextField select label="Tipo de Reporte ANCI" fullWidth value={formANCI.tipoReporte} onChange={(e) => setFormANCI({ ...formANCI, tipoReporte: e.target.value })} slotProps={{ input: { sx: { borderRadius: 0 } } }}>
                  {[
                    'Alerta Temprana (3 horas)',
                    'Actualización de Incidente (24/72 horas)',
                    'Informe Final de Cierre (15 días)',
                  ].map((opt) => (
                    <MenuItem key={opt} value={opt}>{opt}</MenuItem>
                  ))}
                </TextField>
                <TextField label="Oficial Responsable" fullWidth value={formANCI.responsable} onChange={(e) => setFormANCI({ ...formANCI, responsable: e.target.value })} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
              </Box>
              <TextField label="Activos y Sistemas Afectados" fullWidth value={formANCI.sistemasAfectados} onChange={(e) => setFormANCI({ ...formANCI, sistemasAfectados: e.target.value })} placeholder="Ej: Servidor de aplicaciones ERP, Base de datos de clientes..." slotProps={{ input: { sx: { borderRadius: 0 } } }} />
              <TextField label="Vector de Ataque / Vulnerabilidad Explotada *" fullWidth required value={formANCI.vulnerabilidad} onChange={(e) => setFormANCI({ ...formANCI, vulnerabilidad: e.target.value })} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
              <TextField label="Indicadores de Compromiso (IoCs) *" fullWidth multiline rows={2} required value={formANCI.ioc} onChange={(e) => setFormANCI({ ...formANCI, ioc: e.target.value })} placeholder="IPs maliciosas, hashes SHA-256, dominios, cuentas comprometidas..." slotProps={{ input: { sx: { borderRadius: 0 } } }} />
              <TextField label="Evaluación de Impacto Operacional" fullWidth multiline rows={2} value={formANCI.impacto} onChange={(e) => setFormANCI({ ...formANCI, impacto: e.target.value })} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
              <TextField label="Medidas Inmediatas de Contención" fullWidth multiline rows={2} value={formANCI.medidas} onChange={(e) => setFormANCI({ ...formANCI, medidas: e.target.value })} slotProps={{ input: { sx: { borderRadius: 0 } } }} />

              <Button onClick={preGenerarReporteANCI} variant="contained" color="info" startIcon={<DescriptionIcon />} sx={{ borderRadius: 0, alignSelf: 'flex-end' }}>
                Generar Reporte Markdown (.md)
              </Button>
            </>
          )}

          {tabANCI === 1 && (
            <>
              {incidenteANCI?.reportesGenerados.length === 0 ? (
                <Typography variant="body2" sx={{ textAlign: 'center', mt: 4 }}>
                  Aún no se han generado reportes Markdown para este incidente.
                </Typography>
              ) : (
                <>
                  <List disablePadding>
                    {incidenteANCI?.reportesGenerados.map((rep) => (
                      <ListItem
                        key={rep.id}
                        sx={{
                          border: '2px solid',
                          borderColor: reporteMdPreview?.id === rep.id ? 'primary.main' : '#e0e0e0',
                          mb: 1,
                          p: 1.5,
                          display: 'flex',
                          justifyContent: 'space-between',
                          bgcolor: '#fff',
                        }}
                      >
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                          <DescriptionIcon color="primary" />
                          <Box>
                            <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                              {rep.archivo}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              Versión {rep.version} • {rep.estado} • {rep.fechaGeneracion}
                            </Typography>
                          </Box>
                        </Box>
                        <Box sx={{ display: 'flex', gap: 1 }}>
                          <Button size="small" variant="outlined" startIcon={<VisibilityIcon />} onClick={() => setReporteMdPreview(rep)} sx={{ borderRadius: 0 }}>
                            Ver Markdown
                          </Button>
                          <Button size="small" variant="contained" color="primary" startIcon={<DownloadIcon />} onClick={() => descargarMarkdown(rep)} sx={{ borderRadius: 0 }}>
                            Descargar .md
                          </Button>
                        </Box>
                      </ListItem>
                    ))}
                  </List>

                  {reporteMdPreview && (
                    <Box sx={{ mt: 2 }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1 }}>
                        Vista Previa del Archivo: {reporteMdPreview.archivo}
                      </Typography>
                      <Paper
                        elevation={0}
                        sx={{
                          p: 2,
                          bgcolor: '#1e1e1e',
                          color: '#d4d4d4',
                          fontFamily: 'monospace',
                          fontSize: '0.82rem',
                          whiteSpace: 'pre-wrap',
                          maxHeight: 280,
                          overflowY: 'auto',
                          borderRadius: 0,
                        }}
                      >
                        {reporteMdPreview.contenidoMd}
                      </Paper>
                    </Box>
                  )}
                </>
              )}
            </>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2, bgcolor: '#f9f9f9' }}>
          <Button onClick={() => setModalANCIAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>
            Cerrar Gestor
          </Button>
        </DialogActions>
      </Dialog>

      {/* MODAL CONTEXTO DEL CAMBIO */}
      <Dialog open={modalLogAbierto} onClose={() => setModalLogAbierto(false)} maxWidth="sm" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: 'warning.main', color: 'white', display: 'flex', alignItems: 'center', gap: 1 }}>
          <HistoryIcon /> Justificación del Cambio
        </DialogTitle>
        <DialogContent sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Alert severity="warning" sx={{ borderRadius: 0 }}>
            Los cambios quedarán registrados detalladamente en el historial del incidente y en el registro global de auditorías.
          </Alert>
          <TextField label="Nota de Contexto (Opcional)" fullWidth multiline rows={3} value={notaContexto} onChange={(e) => setNotaContexto(e.target.value)} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setModalLogAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>
            Cancelar
          </Button>
          <Button onClick={confirmarGuardadoLog} variant="contained" color="warning" sx={{ borderRadius: 0 }}>
            Confirmar y Guardar
          </Button>
        </DialogActions>
      </Dialog>

      {/* DRAWER: TRAZABILIDAD Y COMENTARIOS */}
      <Drawer anchor="right" open={drawerAbierto} onClose={() => setDrawerAbierto(false)} sx={{ '& .MuiDrawer-paper': { width: { xs: '100%', sm: 620 }, maxWidth: '100%' } }}>
        <Box sx={{ width: '100%', p: 4, bgcolor: '#101F33', color: 'white', height: '100%', overflowY: 'auto' }}>
          {incidenteSel && (
            <>
              <Typography variant="h6" color="primary.light" sx={{ mb: 1 }}>
                <HistoryIcon sx={{ verticalAlign: 'middle', mr: 1 }} /> Auditoría y Comentarios: {incidenteSel.codigo}
              </Typography>
              <Typography variant="body2" sx={{ mb: 2, color: 'rgba(255,255,255,0.75)' }}>
                {incidenteSel.tipo} — Severidad: {incidenteSel.nivel}
              </Typography>

              <Tabs value={tabDrawer} onChange={(_e, v) => setTabDrawer(v)} textColor="inherit" indicatorColor="primary" sx={{ mb: 3, borderBottom: '1px solid rgba(255,255,255,0.2)' }}>
                <Tab label={`Historial de Acciones (${incidenteSel.logs.length})`} sx={{ textTransform: 'none' }} />
                <Tab label={`Comentarios (${incidenteSel.comentarios.length})`} sx={{ textTransform: 'none' }} />
              </Tabs>

              {tabDrawer === 0 && (
                <>
                  {incidenteSel.logs.length === 0 ? (
                    <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.6)' }}>
                      No hay acciones registradas aún para este incidente.
                    </Typography>
                  ) : (
                    <List disablePadding>
                      {incidenteSel.logs.map((log, i) => (
                        <ListItem key={i} sx={{ px: 0, pb: 2.5, borderBottom: '1px solid rgba(255,255,255,0.08)', flexDirection: 'column', alignItems: 'flex-start' }}>
                          <ListItemText
                            primary={<Typography variant="body2" sx={{ fontWeight: 'bold', color: 'white', wordBreak: 'break-word' }}>{log.accion}</Typography>}
                            secondary={<Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', display: 'block', mt: 0.5 }}>{log.fecha} — Por: {log.usuario}</Typography>}
                          />
                          {log.notaContexto && (
                            <Box sx={{ mt: 1, p: 1.5, bgcolor: 'rgba(255,255,255,0.05)', borderLeft: '3px solid #ff9800', width: '100%' }}>
                              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.85)', display: 'block', fontStyle: 'italic' }}>
                                " {log.notaContexto} "
                              </Typography>
                            </Box>
                          )}
                        </ListItem>
                      ))}
                    </List>
                  )}
                </>
              )}

              {tabDrawer === 1 && (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <Box sx={{ p: 2, bgcolor: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.15)' }}>
                    <TextField
                      label="Agregar comentario al incidente..."
                      fullWidth
                      multiline
                      rows={2}
                      value={nuevoComentarioIncidente}
                      onChange={(e) => setNuevoComentarioIncidente(e.target.value)}
                      sx={{ bgcolor: 'white', mb: 1.5, '& .MuiOutlinedInput-root': { borderRadius: 0 } }}
                    />
                    <Button variant="contained" color="info" startIcon={<CommentIcon />} onClick={enviarComentarioIncidente} disabled={!nuevoComentarioIncidente.trim()} sx={{ borderRadius: 0 }}>
                      Añadir Comentario
                    </Button>
                  </Box>

                  <List disablePadding>
                    {incidenteSel.comentarios.map((com) => (
                      <ListItem key={com.id} sx={{ px: 2, py: 1.5, mb: 1.5, bgcolor: 'rgba(0,0,0,0.25)', borderLeft: '3px solid #2196f3', flexDirection: 'column', alignItems: 'flex-start' }}>
                        <Typography variant="body2" sx={{ color: 'white', whiteSpace: 'pre-wrap' }}>
                          {com.texto}
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', mt: 0.5 }}>
                          {new Date(com.fecha).toLocaleString('es-CL')} — Por: {com.autor?.nombre || username}
                        </Typography>
                      </ListItem>
                    ))}
                  </List>
                </Box>
              )}
            </>
          )}
        </Box>
      </Drawer>
    </Box>
  );
}