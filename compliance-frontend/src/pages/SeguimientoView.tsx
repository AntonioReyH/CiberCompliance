import { useState } from 'react';
import { 
  Box, Paper, Typography, Table, TableBody, TableCell, TableContainer, 
  TableHead, TableRow, Chip, IconButton, Tooltip, TextField, 
  Drawer, Tabs, Tab, MenuItem, List, ListItem, ListItemText, Divider,
  Dialog, DialogTitle, DialogContent, DialogActions, Button, Alert, InputAdornment, Checkbox, Grid
} from '@mui/material';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import FilterListIcon from '@mui/icons-material/FilterList';
import HistoryIcon from '@mui/icons-material/History';
import SubdirectoryArrowRightIcon from '@mui/icons-material/SubdirectoryArrowRight';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import SyncIcon from '@mui/icons-material/Sync';
import CompareArrowsIcon from '@mui/icons-material/CompareArrows';
import SaveIcon from '@mui/icons-material/Save';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import CommentIcon from '@mui/icons-material/Comment';
import VerifiedIcon from '@mui/icons-material/Verified';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import DescriptionIcon from '@mui/icons-material/Description';

const obtenerFechaFormateada = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

interface ArchivoAdjunto { id: string; nombre: string; fecha: string; }
interface ComentarioHito { id: string; texto: string; autor: string; fecha: string; }

interface HitoTarea { 
  id: string; 
  descripcion: string; 
  relacionSiguiente: 'AND' | 'OR';
  implementada: boolean;
  verificada: boolean;
  archivos: ArchivoAdjunto[];
  comentarios: ComentarioHito[];
  subtareas?: HitoTarea[]; 
}

interface LogAccion { fecha: string; usuario: string; accion: string; tipoHistorial: 'Regla' | 'Hitos' | 'Comentario'; notaContexto?: string; }

interface ControlSeguimiento { 
  id: string; descripcion: string; 
  estado: 'Implementado' | 'En Proceso' | 'No Implementado' | 'Pendiente Verificación'; 
  hitos: HitoTarea[]; 
  archivosGenerales: ArchivoAdjunto[];
  requiereEnvioANCI: boolean; 
  logsAcciones: LogAccion[]; 
  activo: boolean; 
}

interface Evaluacion { 
  id: string; reglaEvaluar: string; 
  estadoAuditoria: 'Pendiente de Revisión' | 'Aprobado' | 'Rechazado'; 
  hitosComprobables: HitoTarea[]; 
  logs: LogAccion[]; 
  activo: boolean; 
}

type TipoCambio = 'Nuevo' | 'Eliminado' | 'Modificado' | 'Igual';
interface AnalisisCambio { id: string; tipo: TipoCambio; remoto: any | null; local: ControlSeguimiento | null; seleccionado: boolean; }

const MOCK_CONTROLES: ControlSeguimiento[] = [
  {
    id: 'DOC-001', descripcion: 'Diseño de red compartimentada y Firewall.', estado: 'En Proceso', requiereEnvioANCI: true, activo: true, archivosGenerales: [],
    hitos: [
      { 
        id: 'H1', descripcion: 'Asegurar perímetro de red', relacionSiguiente: 'AND', implementada: false, verificada: false, archivos: [], comentarios: [],
        subtareas: [
          { id: 'H1.1', descripcion: 'Respaldar config', relacionSiguiente: 'OR', implementada: true, verificada: true, archivos: [], comentarios: [] },
          { id: 'H1.2', descripcion: 'Verificar puertos', relacionSiguiente: 'AND', implementada: false, verificada: false, archivos: [], comentarios: [] }
        ] 
      }
    ],
    logsAcciones: [{ fecha: '2026-10-01 10:00', usuario: 'Admin_Sistema', accion: "Creación de control 'DOC-001'.", tipoHistorial: 'Regla' }]
  }
];

export default function SeguimientoView() {
  const [tabPrincipal, setTabPrincipal] = useState(0);
  const [filtroEstado, setFiltroEstado] = useState('Todos');
  const [controles, setControles] = useState<ControlSeguimiento[]>(MOCK_CONTROLES);
  const [evaluaciones, setEvaluaciones] = useState<Evaluacion[]>([]);
  
  // ESTADOS MODALES EDICIÓN
  const [modalControlAbierto, setModalControlAbierto] = useState(false);
  const [modalEvalAbierto, setModalEvalAbierto] = useState(false);
  
  const [modoControl, setModoControl] = useState<'Crear' | 'Editar'>('Crear');
  const [modoEval, setModoEval] = useState<'Crear' | 'Editar'>('Crear');
  
  const [formControl, setFormControl] = useState<Partial<ControlSeguimiento>>({});
  const [controlOriginal, setControlOriginal] = useState<Partial<ControlSeguimiento>>({});
  
  const [formEval, setFormEval] = useState<Partial<Evaluacion>>({});
  const [evalOriginal, setEvalOriginal] = useState<Partial<Evaluacion>>({});
  
  const [nuevoHitoTexto, setNuevoHitoTexto] = useState('');
  const [nuevoHitoEvalTexto, setNuevoHitoEvalTexto] = useState('');
  const [nuevaSubtareaTexto, setNuevaSubtareaTexto] = useState<{[key:string]: string}>({});

  // ESTADOS MODAL DE LOG/CONTEXTO FINAL
  const [modalLogAbierto, setModalLogAbierto] = useState(false);
  const [notaContexto, setNotaContexto] = useState('');
  const [entidadGuardando, setEntidadGuardando] = useState<'Control' | 'Evaluacion'>('Control');
  const [logsPendientes, setLogsPendientes] = useState<LogAccion[]>([]);

  // ESTADOS DRAWER TRAZABILIDAD
  const [drawerAbierto, setDrawerAbierto] = useState(false);
  const [controlSel, setControlSel] = useState<ControlSeguimiento | null>(null);
  const [evalSel, setEvalSel] = useState<Evaluacion | null>(null);
  const [tabHistorial, setTabHistorial] = useState(0);

  // --- ESTADO MODAL DETALLES UNIFICADO ---
  const [modalHitoDetalles, setModalHitoDetalles] = useState(false);
  const [hitoActivoId, setHitoActivoId] = useState<string | null>(null);
  const [nuevoComentarioHito, setNuevoComentarioHito] = useState('');

  // ESTADOS GITHUB
  const [modalSyncAbierto, setModalSyncAbierto] = useState(false);
  const [analisis, setAnalisis] = useState<AnalisisCambio[]>([]);
  const [sincronizando, setSincronizando] = useState(false);
  const [cambioDetalleEnVista, setCambioDetalleEnVista] = useState<AnalisisCambio | null>(null);

  // --- LÓGICA SINCRONIZACIÓN ---
  const iniciarSincronizacion = async () => {
    setSincronizando(true); setModalSyncAbierto(true);
    try {
      const resCommits = await fetch(`https://api.github.com/repos/AntonioReyH/cibercompliance-datos-abiertos/commits?path=matriz_controles.json&per_page=1&t=${new Date().getTime()}`);
      const dataCommits = await resCommits.json();
      const commitSha = dataCommits.length > 0 ? dataCommits[0].sha : 'main';
      const resData = await fetch(`https://raw.githubusercontent.com/AntonioReyH/cibercompliance-datos-abiertos/${commitSha}/matriz_controles.json`);
      const datosRemotos: any[] = await resData.json();

      const nuevosAnalisis: AnalisisCambio[] = [];
      const idsProcesados = new Set<string>();

      datosRemotos.forEach(remoto => {
        idsProcesados.add(remoto.id);
        const local = controles.find(c => c.id === remoto.id);
        if (!local) nuevosAnalisis.push({ id: remoto.id, tipo: 'Nuevo', remoto, local: null, seleccionado: true });
        else nuevosAnalisis.push({ id: remoto.id, tipo: (local.descripcion === remoto.descripcion) ? 'Igual' : 'Modificado', remoto, local, seleccionado: local.descripcion !== remoto.descripcion });
      });
      setAnalisis(nuevosAnalisis);
    } catch (err) { alert("Error al sincronizar matriz oficial."); setModalSyncAbierto(false); } finally { setSincronizando(false); }
  };

  const aplicarCambiosSeleccionados = () => {
    let nuevosControles = [...controles];
    const fechaLog = obtenerFechaFormateada();
    analisis.filter(a => a.seleccionado).forEach(cambio => {
      if (cambio.tipo === 'Nuevo' && cambio.remoto) {
        nuevosControles.push({ ...cambio.remoto, estado: 'Pendiente', hitos: [], requiereEnvioANCI: false, activo: true, logsAcciones: [{ fecha: fechaLog, usuario: 'Sistema_Sync', accion: 'Control importado de Repositorio.', tipoHistorial: 'Regla' }] });
      } else if (cambio.tipo === 'Modificado' && cambio.remoto) {
        nuevosControles = nuevosControles.map(c => c.id === cambio.id ? { ...c, descripcion: cambio.remoto.descripcion, logsAcciones: [{ fecha: fechaLog, usuario: 'Sistema_Sync', accion: 'Descripción actualizada de Repositorio.', tipoHistorial: 'Regla' }, ...c.logsAcciones] } : c);
      }
    });
    setControles(nuevosControles); setModalSyncAbierto(false);
  };

  // --- MOTOR LÓGICO Y ESTADOS DE ÁRBOL ---
  const recalcularEstadoHitos = (hitos: HitoTarea[]): HitoTarea[] => {
    return hitos.map(h => {
      if (h.subtareas && h.subtareas.length > 0) {
        const subs = recalcularEstadoHitos(h.subtareas);
        let implementada = subs[0].implementada;
        for (let i = 0; i < subs.length - 1; i++) {
          const op = subs[i].relacionSiguiente || 'AND';
          const sigVal = subs[i+1].implementada;
          if (op === 'AND') implementada = implementada && sigVal;
          else implementada = implementada || sigVal;
        }
        const verificada = implementada ? h.verificada : false;
        return { ...h, subtareas: subs, implementada, verificada };
      }
      return h;
    });
  };

  const procesarCambioHitoTree = (hitosNuevos: HitoTarea[], entidad: 'Control' | 'Evaluacion') => {
    const hitosCalculados = recalcularEstadoHitos(hitosNuevos);
    
    if (entidad === 'Control') {
      let controlImplementado = false;
      let verificacionPendiente = false;

      if (hitosCalculados.length > 0) {
        controlImplementado = hitosCalculados[0].implementada;
        for (let i = 0; i < hitosCalculados.length - 1; i++) {
          const op = hitosCalculados[i].relacionSiguiente || 'AND';
          const sigVal = hitosCalculados[i+1].implementada;
          if (op === 'AND') controlImplementado = controlImplementado && sigVal;
          else controlImplementado = controlImplementado || sigVal;
        }
        verificacionPendiente = hitosCalculados.some(h => h.implementada && !h.verificada);
      }

      let nuevoEstado = formControl.estado;
      if (hitosCalculados.length > 0) { 
        if (controlImplementado && !verificacionPendiente) nuevoEstado = 'Implementado'; 
        else if (controlImplementado && verificacionPendiente) nuevoEstado = 'Pendiente Verificación';
        else if (hitosCalculados.some(h => h.implementada || h.subtareas?.some(s => s.implementada))) nuevoEstado = 'En Proceso'; 
        else nuevoEstado = 'No Implementado'; 
      }
      setFormControl({ ...formControl, hitos: hitosCalculados, estado: nuevoEstado as any });
    } else {
      let comps = hitosCalculados.filter(h => h.implementada).length;
      let total = hitosCalculados.length;
      let nuevoEstado = formEval.estadoAuditoria;
      if (total > 0 && comps === total) nuevoEstado = 'Aprobado';
      else nuevoEstado = 'Pendiente de Revisión';
      setFormEval({ ...formEval, hitosComprobables: hitosCalculados, estadoAuditoria: nuevoEstado as any });
    }
  };

  // --- INTERACCIONES DE USUARIO EN EL ÁRBOL ---
  const toggleEjecucion = (idHito: string, current: boolean, descripcion: string, entidad: 'Control'|'Evaluacion') => {
    const arr = entidad === 'Control' ? formControl.hitos : formEval.hitosComprobables;
    const actualizar = (hitos: HitoTarea[]): HitoTarea[] => hitos.map(h => {
      if (h.id === idHito) return { ...h, implementada: !current, verificada: !current ? h.verificada : false };
      if (h.subtareas) return { ...h, subtareas: actualizar(h.subtareas) };
      return h;
    });
    procesarCambioHitoTree(actualizar(arr || []), entidad);
    setLogsPendientes(prev => [...prev, { fecha: obtenerFechaFormateada(), usuario: 'Admin_Sistema', accion: `Se marcó la tarea '${descripcion}' como ${!current ? 'Ejecutada' : 'Pendiente'}.`, tipoHistorial: 'Hitos' }]);
  };

  const toggleVerificacion = (idHito: string, current: boolean, descripcion: string, entidad: 'Control'|'Evaluacion') => {
    const arr = entidad === 'Control' ? formControl.hitos : formEval.hitosComprobables;
    const actualizar = (hitos: HitoTarea[]): HitoTarea[] => hitos.map(h => {
      if (h.id === idHito && h.implementada) return { ...h, verificada: !current };
      if (h.subtareas) return { ...h, subtareas: actualizar(h.subtareas) };
      return h;
    });
    procesarCambioHitoTree(actualizar(arr || []), entidad);
    setLogsPendientes(prev => [...prev, { fecha: obtenerFechaFormateada(), usuario: 'Admin_Sistema', accion: `Se ${!current ? 'verificó con éxito (4-ojos)' : 'retiró la verificación de'} la tarea '${descripcion}'.`, tipoHistorial: 'Hitos' }]);
  };

  const cambiarOperador = (idHito: string, nuevoOp: 'AND' | 'OR', entidad: 'Control'|'Evaluacion') => {
    const arr = entidad === 'Control' ? formControl.hitos : formEval.hitosComprobables;
    const actualizar = (hitos: HitoTarea[]): HitoTarea[] => hitos.map(h => {
      if (h.id === idHito) return { ...h, relacionSiguiente: nuevoOp };
      if (h.subtareas) return { ...h, subtareas: actualizar(h.subtareas) };
      return h;
    });
    procesarCambioHitoTree(actualizar(arr || []), entidad);
  };

  const agregarHito = (entidad: 'Control'|'Evaluacion') => {
    const texto = entidad === 'Control' ? nuevoHitoTexto : nuevoHitoEvalTexto;
    if (!texto.trim()) return;
    const nuevo: HitoTarea = { id: `H-${Math.floor(Math.random()*1000)}`, descripcion: texto, relacionSiguiente: 'AND', implementada: false, verificada: false, archivos: [], comentarios: [] };
    const arr = entidad === 'Control' ? formControl.hitos : formEval.hitosComprobables;
    procesarCambioHitoTree([...(arr || []), nuevo], entidad);
    entidad === 'Control' ? setNuevoHitoTexto('') : setNuevoHitoEvalTexto('');
    setLogsPendientes(prev => [...prev, { fecha: obtenerFechaFormateada(), usuario: 'Admin_Sistema', accion: `Se añadió el nuevo hito principal '${texto}'.`, tipoHistorial: 'Hitos' }]);
  };

  const agregarSubtarea = (idPadre: string, entidad: 'Control'|'Evaluacion') => {
    const texto = nuevaSubtareaTexto[idPadre];
    if (!texto?.trim()) return;
    const subt: HitoTarea = { id: `S-${Math.floor(Math.random()*1000)}`, descripcion: texto, relacionSiguiente: 'AND', implementada: false, verificada: false, archivos: [], comentarios: [] };
    const arr = entidad === 'Control' ? formControl.hitos : formEval.hitosComprobables;
    const actualizar = (hitos: HitoTarea[]): HitoTarea[] => hitos.map(h => {
      if (h.id === idPadre) return { ...h, subtareas: [...(h.subtareas || []), subt] };
      if (h.subtareas) return { ...h, subtareas: actualizar(h.subtareas) };
      return h;
    });
    procesarCambioHitoTree(actualizar(arr || []), entidad);
    setNuevaSubtareaTexto({ ...nuevaSubtareaTexto, [idPadre]: '' });
    setLogsPendientes(prev => [...prev, { fecha: obtenerFechaFormateada(), usuario: 'Admin_Sistema', accion: `Se añadió subtarea '${texto}'.`, tipoHistorial: 'Hitos' }]);
  };

  // --- LÓGICA DEL PANEL UNIFICADO DE DETALLES (ARCHIVOS Y NOTAS POR HITO) ---
  const findHito = (hitos: HitoTarea[], id: string): HitoTarea | null => {
    for (const h of hitos) { if (h.id === id) return h; if (h.subtareas) { const f = findHito(h.subtareas, id); if (f) return f; } } return null;
  };
  const hitoActivo = hitoActivoId ? findHito(entidadGuardando === 'Control' ? (formControl.hitos || []) : (formEval.hitosComprobables || []), hitoActivoId) : null;

  const actualizarHitoEnForm = (idHito: string, actualizador: (h: HitoTarea) => HitoTarea) => {
    const updateHitoInTree = (hitos: HitoTarea[], id: string, updater: (h: HitoTarea) => HitoTarea): HitoTarea[] => hitos.map(h => { if (h.id === id) return updater(h); if (h.subtareas) return { ...h, subtareas: updateHitoInTree(h.subtareas, id, updater) }; return h; });
    if (entidadGuardando === 'Control') {
      const nuevos = updateHitoInTree(formControl.hitos || [], idHito, actualizador);
      setFormControl({ ...formControl, hitos: nuevos });
    } else {
      const nuevos = updateHitoInTree(formEval.hitosComprobables || [], idHito, actualizador);
      setFormEval({ ...formEval, hitosComprobables: nuevos });
    }
  };

  const agregarArchivoHito = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0] && hitoActivoId) {
      const archNombre = e.target.files[0].name;
      const nuevoArch: ArchivoAdjunto = { id: `A-${Math.floor(Math.random()*10000)}`, nombre: archNombre, fecha: obtenerFechaFormateada() };
      actualizarHitoEnForm(hitoActivoId, h => ({ ...h, archivos: [...(h.archivos || []), nuevoArch] }));
      setLogsPendientes(prev => [...prev, { fecha: obtenerFechaFormateada(), usuario: 'Admin_Sistema', accion: `Se adjuntó la evidencia '${archNombre}' a la tarea '${hitoActivo?.descripcion}'.`, tipoHistorial: 'Regla' }]);
    }
  };

  const agregarComentarioHito = () => {
    if (!nuevoComentarioHito.trim() || !hitoActivoId) return;
    const nuevoCom: ComentarioHito = { id: `C-${Math.floor(Math.random()*10000)}`, texto: nuevoComentarioHito, autor: 'Admin_Sistema', fecha: obtenerFechaFormateada() };
    actualizarHitoEnForm(hitoActivoId, h => ({ ...h, comentarios: [...(h.comentarios || []), nuevoCom] }));
    setNuevoComentarioHito('');
    setLogsPendientes(prev => [...prev, { fecha: obtenerFechaFormateada(), usuario: 'Admin_Sistema', accion: `Se añadió un comentario a la tarea '${hitoActivo?.descripcion}'.`, tipoHistorial: 'Comentario', notaContexto: nuevoComentarioHito }]);
  };

  // --- CRUD BASE Y GUARDADO FINAL ---
  const abrirCreacionControl = () => { 
    const nuevo = { id: `CTRL-${Math.floor(Math.random()*1000)}`, descripcion: '', estado: 'No Implementado', requiereEnvioANCI: false, hitos: [], archivosGenerales: [], logsAcciones: [], activo: true } as ControlSeguimiento;
    setEntidadGuardando('Control'); setModoControl('Crear'); setFormControl(nuevo); setControlOriginal(nuevo); setLogsPendientes([]); setModalControlAbierto(true); 
  };
  const abrirEdicionControl = (control: ControlSeguimiento) => { 
    setEntidadGuardando('Control'); setModoControl('Editar'); setFormControl(JSON.parse(JSON.stringify(control))); setControlOriginal(JSON.parse(JSON.stringify(control))); setLogsPendientes([]); setModalControlAbierto(true); 
  };

  const abrirCreacionEval = () => { 
    const nueva = { id: `EVAL-${Math.floor(Math.random()*1000)}`, reglaEvaluar: '', estadoAuditoria: 'Pendiente de Revisión', hitosComprobables: [], logs: [], activo: true } as Evaluacion;
    setEntidadGuardando('Evaluacion'); setModoEval('Crear'); setFormEval(nueva); setEvalOriginal(nueva); setLogsPendientes([]); setModalEvalAbierto(true); 
  };
  const abrirEdicionEval = (evalu: Evaluacion) => { 
    setEntidadGuardando('Evaluacion'); setModoEval('Editar'); setFormEval(JSON.parse(JSON.stringify(evalu))); setEvalOriginal(JSON.parse(JSON.stringify(evalu))); setLogsPendientes([]); setModalEvalAbierto(true); 
  };

  const preGuardarEntidad = () => { setNotaContexto(''); setModalLogAbierto(true); };

  const confirmarGuardado = () => {
    const fechaAct = obtenerFechaFormateada();
    const accionGeneral = entidadGuardando === 'Control' 
        ? (modoControl === 'Crear' ? `Creación de la regla estructural '${formControl.id}'.` : `Modificación general del control '${formControl.id}'.`) 
        : (modoEval === 'Crear' ? `Apertura del proceso de evaluación '${formEval.id}'.` : `Edición de la evaluación '${formEval.id}'.`);

    const logPrincipal: LogAccion = { fecha: fechaAct, usuario: 'Admin_Sistema', accion: accionGeneral, tipoHistorial: 'Regla', notaContexto: notaContexto || 'Sin nota de contexto' };
    const todosLosLogs = [...logsPendientes, logPrincipal];

    if (entidadGuardando === 'Control') {
      if (modoControl === 'Crear') setControles([{ ...formControl, logsAcciones: todosLosLogs } as ControlSeguimiento, ...controles]);
      else setControles(prev => prev.map(c => c.id === formControl.id ? { ...formControl, logsAcciones: [...todosLosLogs, ...c.logsAcciones] } as ControlSeguimiento : c));
      setModalControlAbierto(false);
    } else {
      if (modoEval === 'Crear') setEvaluaciones([{ ...formEval, logs: todosLosLogs } as Evaluacion, ...evaluaciones]);
      else setEvaluaciones(prev => prev.map(e => e.id === formEval.id ? { ...formEval, logs: [...todosLosLogs, ...e.logs] } as Evaluacion : e));
      setModalEvalAbierto(false);
    }
    
    setModalLogAbierto(false);
  };

  const eliminarControl = (id: string) => { if(confirm('¿Eliminar registro?')) setControles(prev => prev.map(c => c.id === id ? { ...c, activo: false } : c)); };
  const eliminarEval = (id: string) => { if(confirm('¿Eliminar evaluación?')) setEvaluaciones(prev => prev.map(e => e.id === id ? { ...e, activo: false } : e)); };

  const controlesVisibles = controles.filter(c => c.activo && (filtroEstado === 'Todos' || c.estado === filtroEstado));
  const evaluacionesVisibles = evaluaciones.filter(e => e.activo);

  // --- RENDERIZADO VISUAL DEL ÁRBOL (CON PARÁMETRO READONLY) ---
  const renderArbolHitos = (tareas: HitoTarea[], entidad: 'Control'|'Evaluacion', nivel = 0, isReadOnly = false) => {
    return tareas.map((t, index) => {
      const tieneSubtareas = t.subtareas && t.subtareas.length > 0;
      return (
        <Box key={t.id} sx={{ ml: nivel * 3, mt: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'flex-start', p: 1, bgcolor: nivel === 0 ? '#fff' : 'rgba(0,0,0,0.02)', border: nivel === 0 ? '1px solid #e0e0e0' : 'none', borderLeft: nivel === 0 ? '4px solid #1976d2' : '2px solid #ccc' }}>
            {nivel > 0 && <SubdirectoryArrowRightIcon fontSize="small" sx={{ color: 'text.secondary', mr: 1, mt: 0.5 }} />}
            
            <Tooltip title={isReadOnly ? (t.implementada ? "Ejecutado" : "Pendiente") : (tieneSubtareas ? "Autocompletado evaluando las subtareas" : "Marcar Ejecución")}>
              <span>
                <IconButton size="small" onClick={() => !isReadOnly && !tieneSubtareas && toggleEjecucion(t.id, t.implementada, t.descripcion, entidad)} disabled={isReadOnly || tieneSubtareas}>
                  {t.implementada ? <CheckCircleIcon color={isReadOnly ? "success" : "primary"} /> : <RadioButtonUncheckedIcon />}
                </IconButton>
              </span>
            </Tooltip>

            <Tooltip title={isReadOnly ? (t.verificada ? "Verificado" : "No Verificado") : (t.implementada ? "Verificar Cumplimiento (4-Ojos)" : "Requiere ejecución previa")}>
              <span>
                <IconButton size="small" onClick={() => !isReadOnly && toggleVerificacion(t.id, t.verificada, t.descripcion, entidad)} disabled={isReadOnly || !t.implementada}>
                  {t.verificada ? <VerifiedIcon color="success" /> : <VerifiedIcon color="disabled" sx={{ opacity: 0.3 }} />}
                </IconButton>
              </span>
            </Tooltip>

            <Box sx={{ flexGrow: 1, ml: 1, mt: 0.5 }}>
              <Typography variant="body2" sx={{ fontWeight: nivel === 0 ? 'bold' : 'normal', textDecoration: t.verificada ? 'line-through' : 'none' }}>
                {t.descripcion}
              </Typography>
              
              <Box sx={{ display: 'flex', gap: 1, mt: 0.5 }}>
                {/* BOTÓN UNIFICADO PARA DETALLES DE LA TAREA */}
                <Chip 
                  icon={<DescriptionIcon />} 
                  label={`Detalles (${t.archivos?.length || 0} Docs, ${t.comentarios?.length || 0} Notas)`} 
                  size="small" 
                  sx={{ height: 20, fontSize: '0.65rem', cursor: isReadOnly ? 'default' : 'pointer' }} 
                  onClick={() => { if(!isReadOnly) { setHitoActivoId(t.id); setModalHitoDetalles(true); } }} 
                />
              </Box>
            </Box>
          </Box>
          
          {tieneSubtareas && renderArbolHitos(t.subtareas!, entidad, nivel + 1, isReadOnly)}

          {/* SÓLO MOSTRAR INPUT DE AÑADIR SUBTAREA EN MODO EDICIÓN */}
          {nivel === 0 && !isReadOnly && (
            <Box sx={{ display: 'flex', gap: 1, mt: 1, ml: 4 }}>
              <TextField size="small" placeholder={`Añadir requerimiento a '${t.descripcion}'...`} value={nuevaSubtareaTexto[t.id] || ''} onChange={e => setNuevaSubtareaTexto({...nuevaSubtareaTexto, [t.id]: e.target.value})} sx={{ flexGrow: 1, '& .MuiOutlinedInput-root': { borderRadius: 0, height: 30 } }} />
              <Button variant="outlined" size="small" onClick={() => agregarSubtarea(t.id, entidad)} sx={{ borderRadius: 0, height: 30 }}>Añadir</Button>
            </Box>
          )}

          {/* CONCATENADOR LÓGICO (AND/OR) - DESHABILITADO EN READONLY */}
          {index < tareas.length - 1 && (
            <Box sx={{ ml: 5, my: 0.5, position: 'relative', display: 'flex', alignItems: 'center' }}>
              <Box sx={{ width: 2, height: 20, bgcolor: '#bdbdbd', position: 'absolute', left: 16, top: -10, zIndex: 0 }} />
              <Box sx={{ width: 2, height: 20, bgcolor: '#bdbdbd', position: 'absolute', left: 16, bottom: -10, zIndex: 0 }} />
              <TextField 
                select 
                size="small" 
                value={t.relacionSiguiente || 'AND'} 
                onChange={(e) => !isReadOnly && cambiarOperador(t.id, e.target.value as 'AND' | 'OR', entidad)} 
                disabled={isReadOnly}
                sx={{ width: 65, ml: 0.5, position: 'relative', zIndex: 1, '& .MuiInputBase-root': { height: 24, fontSize: '0.75rem', bgcolor: isReadOnly ? '#f5f5f5' : '#fff', borderRadius: 4, boxShadow: '0 1px 2px rgba(0,0,0,0.2)' } }}
              >
                <MenuItem value="AND">Y</MenuItem>
                <MenuItem value="OR">O</MenuItem>
              </TextField>
            </Box>
          )}
        </Box>
      );
    });
  };

  return (
    <Box sx={{ width: '100%', height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Paper elevation={0} sx={{ flexGrow: 1, borderRadius: 0, display: 'flex', flexDirection: 'column' }}>
        
        <Box sx={{ p: 3, borderBottom: '1px solid #e0e0e0', bgcolor: 'background.paper' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
            <Typography variant="h5" color="primary" sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 'bold' }}>
              <FactCheckIcon sx={{ borderRadius: 0 }} /> Evaluación y Seguimiento de Normas
            </Typography>
            <Box sx={{ display: 'flex', gap: 2 }}>
              {tabPrincipal === 0 && (
                <Button variant="contained" color="secondary" startIcon={<SyncIcon />} onClick={iniciarSincronizacion} sx={{ borderRadius: 0 }}>Sincronizar Oficial</Button>
              )}
              <Button variant="contained" startIcon={<AddIcon />} onClick={tabPrincipal === 0 ? abrirCreacionControl : abrirCreacionEval} sx={{ borderRadius: 0 }}>
                {tabPrincipal === 0 ? 'Nuevo Control' : 'Nueva Evaluación'}
              </Button>
            </Box>
          </Box>
          <Tabs value={tabPrincipal} onChange={(_e, val) => setTabPrincipal(val)} textColor="primary">
            <Tab label="Matriz de Controles" sx={{ fontWeight: 'bold', borderRadius: 0 }} />
            <Tab label="Autoevaluaciones (CMF)" sx={{ fontWeight: 'bold', borderRadius: 0 }} />
          </Tabs>
        </Box>

        <Box sx={{ p: 3, flexGrow: 1, bgcolor: '#fbfbfb' }}>
          {tabPrincipal === 0 && (
            <>
              <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
                <TextField select size="small" value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)} sx={{ width: 250, '& .MuiOutlinedInput-root': { borderRadius: 0 } }} slotProps={{ input: { startAdornment: (<InputAdornment position="start"><FilterListIcon color="action" /></InputAdornment>) } }}>
                  {['Todos', 'Pendiente Verificación', 'En Proceso', 'Implementado', 'No Implementado'].map(est => <MenuItem key={est} value={est}>{est}</MenuItem>)}
                </TextField>
              </Box>

              <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid rgba(0,0,0,0.1)', borderRadius: 0 }}>
                <Table size="small">
                  <TableHead sx={{ bgcolor: '#f5f5f5' }}>
                    <TableRow>
                      <TableCell width="25%"><strong>ID Control y Descripción</strong></TableCell>
                      <TableCell width="45%"><strong>Árbol de Hitos (Ejecución y Verificación)</strong></TableCell>
                      <TableCell width="15%"><strong>Estado Global</strong></TableCell>
                      <TableCell width="15%" align="center"><strong>Acciones</strong></TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {controlesVisibles.map(control => (
                      <TableRow key={control.id} hover>
                        <TableCell>
                          <Typography variant="body2" sx={{ fontWeight: 'bold' }}>{control.id}</Typography>
                          <Typography variant="caption" sx={{ display: 'block', mt: 0.5 }}>{control.descripcion}</Typography>
                        </TableCell>
                        <TableCell>
                          {control.hitos && control.hitos.length > 0 ? (
                            <Box sx={{ maxHeight: 200, overflowY: 'auto' }}>
                              {/* RENDER EN MODO LECTURA PARA LA TABLA */}
                              {renderArbolHitos(control.hitos, 'Control', 0, true)}
                            </Box>
                          ) : <Typography variant="caption" color="text.secondary">Sin hitos definidos.</Typography>}
                        </TableCell>
                        <TableCell>
                          <Chip label={control.estado} color={control.estado === 'Implementado' ? 'success' : control.estado === 'Pendiente Verificación' ? 'info' : 'warning'} size="small" sx={{ borderRadius: 0, fontWeight: 'bold' }} />
                        </TableCell>
                        <TableCell align="center">
                          <Tooltip title="Editar y Gestionar Tareas"><IconButton color="secondary" onClick={() => abrirEdicionControl(control)} sx={{ borderRadius: 0 }}><EditIcon /></IconButton></Tooltip>
                          <Tooltip title="Eliminar Control"><IconButton color="error" onClick={() => eliminarControl(control.id)} sx={{ borderRadius: 0 }}><DeleteIcon /></IconButton></Tooltip>
                          <Tooltip title="Trazabilidad Dividida"><IconButton color="primary" onClick={() => { setControlSel(control); setEvalSel(null); setDrawerAbierto(true); setTabHistorial(0); }} sx={{ borderRadius: 0 }}><HistoryIcon /></IconButton></Tooltip>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </>
          )}

          {tabPrincipal === 1 && (
            <>
              <Alert severity="info" sx={{ borderRadius: 0, mb: 3 }}>
                Este módulo permite agrupar la revisión con "Hitos Comprobables" para generar entregables formales.
              </Alert>
              <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid rgba(0,0,0,0.1)', borderRadius: 0 }}>
                <Table size="small">
                  <TableHead sx={{ bgcolor: '#e3f2fd' }}>
                    <TableRow>
                      <TableCell width="25%"><strong>ID Evaluación</strong></TableCell>
                      <TableCell width="45%"><strong>Descripción y Hitos Comprobables</strong></TableCell>
                      <TableCell width="15%"><strong>Estado de Auditoría</strong></TableCell>
                      <TableCell width="15%" align="center"><strong>Acciones</strong></TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {evaluacionesVisibles.map(evalu => (
                      <TableRow key={evalu.id} hover>
                        <TableCell>
                          <Typography variant="body2" sx={{ fontWeight: 'bold' }}>{evalu.id}</Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" sx={{ mb: 1 }}>{evalu.reglaEvaluar}</Typography>
                          {evalu.hitosComprobables && evalu.hitosComprobables.length > 0 ? (
                            <Box sx={{ maxHeight: 200, overflowY: 'auto' }}>
                              {/* RENDER EN MODO LECTURA PARA LA TABLA */}
                              {renderArbolHitos(evalu.hitosComprobables, 'Evaluacion', 0, true)}
                            </Box>
                          ) : <Typography variant="caption" color="text.secondary">Sin comprobaciones definidas.</Typography>}
                        </TableCell>
                        <TableCell>
                          <Chip label={evalu.estadoAuditoria} color={evalu.estadoAuditoria === 'Aprobado' ? 'success' : 'error'} size="small" sx={{ borderRadius: 0 }} />
                        </TableCell>
                        <TableCell align="center">
                          <Tooltip title="Editar y Comprobar Hitos"><IconButton color="secondary" onClick={() => abrirEdicionEval(evalu)} sx={{ borderRadius: 0 }}><EditIcon /></IconButton></Tooltip>
                          <Tooltip title="Eliminar"><IconButton color="error" onClick={() => eliminarEval(evalu.id)} sx={{ borderRadius: 0 }}><DeleteIcon /></IconButton></Tooltip>
                          <Tooltip title="Ver Trazabilidad"><IconButton color="primary" onClick={() => { setEvalSel(evalu); setControlSel(null); setDrawerAbierto(true); setTabHistorial(0); }} sx={{ borderRadius: 0 }}><HistoryIcon /></IconButton></Tooltip>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </>
          )}
        </Box>
      </Paper>

      {/* MODAL CRUD: MATRIZ DE CONTROLES */}
      <Dialog open={modalControlAbierto} onClose={() => setModalControlAbierto(false)} maxWidth="lg" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: '#101F33', color: 'white' }}>{modoControl} Control y Estructura Forense</DialogTitle>
        <DialogContent sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 3 }}>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <TextField label="ID Control" value={formControl.id || ''} onChange={e => setFormControl({...formControl, id: e.target.value})} disabled={modoControl === 'Editar'} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
            <TextField label="Estado (Autocalculado en base a hitos)" fullWidth value={formControl.estado || 'No Implementado'} disabled slotProps={{ input: { sx: { borderRadius: 0, fontWeight: 'bold', color: 'primary.main' } } }} />
          </Box>
          <TextField label="Descripción de la Regla Principal" fullWidth multiline rows={2} value={formControl.descripcion || ''} onChange={e => setFormControl({...formControl, descripcion: e.target.value})} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
          
          <Divider />
          <Alert severity="info" sx={{ borderRadius: 0 }}>
            Utiliza el <strong>Doble Check</strong>: El círculo valida la <strong>implementación</strong> (puede ser O o Y respecto a subtareas). El escudo verifica la <strong>auditoría 4-ojos</strong>.
          </Alert>

          <Box sx={{ bgcolor: 'rgba(0,0,0,0.02)', p: 2, border: '1px solid #e0e0e0', minHeight: 200 }}>
             {/* RENDER EN MODO EDICIÓN PARA EL MODAL */}
             {formControl.hitos && renderArbolHitos(formControl.hitos, 'Control', 0, false)}
             
             <Box sx={{ display: 'flex', gap: 1, mt: 3, pt: 2, borderTop: '1px dashed #ccc' }}>
              <TextField size="small" placeholder="Definir nueva condición / hito principal..." value={nuevoHitoTexto} onChange={e => setNuevoHitoTexto(e.target.value)} sx={{ flexGrow: 1, '& .MuiOutlinedInput-root': { borderRadius: 0 } }} />
              <Button variant="contained" onClick={() => agregarHito('Control')} sx={{ borderRadius: 0 }}>Crear Hito Raíz</Button>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3, bgcolor: '#f9f9f9' }}>
          <Button onClick={() => setModalControlAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cancelar</Button>
          <Button onClick={preGuardarEntidad} variant="contained" color="primary" startIcon={<SaveIcon />} sx={{ borderRadius: 0 }}>Guardar Matriz</Button>
        </DialogActions>
      </Dialog>

      {/* MODAL CRUD: AUTOEVALUACIONES */}
      <Dialog open={modalEvalAbierto} onClose={() => setModalEvalAbierto(false)} maxWidth="lg" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: '#0288d1', color: 'white' }}>{modoEval} Evaluación de Conformidad</DialogTitle>
        <DialogContent sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 3 }}>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <TextField label="ID Evaluación" value={formEval.id || ''} onChange={e => setFormEval({...formEval, id: e.target.value})} disabled={modoEval === 'Editar'} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
            <TextField label="Estado (Autocalculado)" fullWidth value={formEval.estadoAuditoria || 'Pendiente de Revisión'} disabled slotProps={{ input: { sx: { borderRadius: 0, fontWeight: 'bold' } } }} />
          </Box>
          <TextField label="Alcance a Evaluar" fullWidth multiline rows={2} value={formEval.reglaEvaluar || ''} onChange={e => setFormEval({...formEval, reglaEvaluar: e.target.value})} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
          
          <Divider />
          <Box sx={{ bgcolor: 'rgba(0,0,0,0.02)', p: 2, border: '1px solid #e0e0e0', minHeight: 200 }}>
             {/* RENDER EN MODO EDICIÓN PARA EL MODAL */}
             {formEval.hitosComprobables && renderArbolHitos(formEval.hitosComprobables, 'Evaluacion', 0, false)}
             
             <Box sx={{ display: 'flex', gap: 1, mt: 3, pt: 2, borderTop: '1px dashed #ccc' }}>
              <TextField size="small" placeholder="Añadir comprobación requerida..." value={nuevoHitoEvalTexto} onChange={e => setNuevoHitoEvalTexto(e.target.value)} sx={{ flexGrow: 1, '& .MuiOutlinedInput-root': { borderRadius: 0 } }} />
              <Button variant="contained" color="info" onClick={() => agregarHito('Evaluacion')} sx={{ borderRadius: 0 }}>Añadir Comprobación</Button>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3, bgcolor: '#f9f9f9' }}>
          <Button onClick={() => setModalEvalAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cancelar</Button>
          <Button onClick={preGuardarEntidad} variant="contained" color="primary" startIcon={<SaveIcon />} sx={{ borderRadius: 0 }}>Guardar Evaluación</Button>
        </DialogActions>
      </Dialog>

      {/* MODAL UNIFICADO DE DETALLES DEL HITO (ARCHIVOS Y NOTAS) */}
      <Dialog open={modalHitoDetalles} onClose={() => setModalHitoDetalles(false)} maxWidth="md" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: '#0288d1', color: 'white', display: 'flex', alignItems: 'center', gap: 1 }}>
          <DescriptionIcon /> Detalles y Evidencias de la Tarea
        </DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
          <Typography variant="body1" sx={{ mb: 3, fontWeight: 'bold' }}>
            {hitoActivo?.descripcion}
          </Typography>
          <Grid container spacing={3}>
            <Grid size={{ xs: 12, md: 6 }}>
              <Typography variant="subtitle2" color="primary" sx={{ fontWeight: 'bold', mb: 1, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <AttachFileIcon fontSize="small"/> Evidencia Documental
              </Typography>
              <List disablePadding sx={{ border: '1px solid #eee', mb: 2, minHeight: 150, maxHeight: 250, overflowY: 'auto' }}>
                {hitoActivo?.archivos?.length === 0 ? <Typography variant="caption" sx={{ p: 2, display: 'block' }}>Sin archivos adjuntos.</Typography> : 
                  hitoActivo?.archivos?.map(a => (
                    <ListItem key={a.id} sx={{ borderBottom: '1px solid #eee', display: 'flex', justifyContent: 'space-between' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', maxWidth: '70%' }}>
                        <AttachFileIcon fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} /> 
                        <Typography variant="body2" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.nombre}</Typography>
                      </Box>
                      <Button size="small" color="error" onClick={() => { if(confirm('¿Borrar archivo?')) actualizarHitoEnForm(hitoActivoId!, h => ({ ...h, archivos: h.archivos.filter(ax => ax.id !== a.id) })) }}>Borrar</Button>
                    </ListItem>
                ))}
              </List>
              <Button component="label" variant="outlined" startIcon={<CloudUploadIcon />} sx={{ borderRadius: 0, width: '100%' }}>
                Subir Documento
                <input type="file" hidden onChange={agregarArchivoHito} />
              </Button>
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <Typography variant="subtitle2" color="primary" sx={{ fontWeight: 'bold', mb: 1, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <CommentIcon fontSize="small"/> Comentarios de Auditoría
              </Typography>
              <List disablePadding sx={{ border: '1px solid #eee', mb: 2, minHeight: 150, maxHeight: 250, overflowY: 'auto' }}>
                {hitoActivo?.comentarios?.length === 0 ? <Typography variant="caption" sx={{ p: 2, display: 'block' }}>Sin comentarios registrados.</Typography> : 
                  hitoActivo?.comentarios?.map(c => (
                    <ListItem key={c.id} sx={{ borderBottom: '1px solid #eee', flexDirection: 'column', alignItems: 'flex-start' }}>
                      <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{c.texto}</Typography>
                      <Typography variant="caption" color="text.secondary">{c.fecha} - {c.autor}</Typography>
                    </ListItem>
                ))}
              </List>
              <TextField label="Nuevo comentario..." fullWidth multiline rows={2} value={nuevoComentarioHito} onChange={e => setNuevoComentarioHito(e.target.value)} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
              <Button variant="contained" onClick={agregarComentarioHito} sx={{ borderRadius: 0, mt: 1, width: '100%' }}>Añadir Comentario</Button>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ p: 2, bgcolor: '#f9f9f9' }}>
          <Button onClick={() => setModalHitoDetalles(false)} variant="contained" sx={{ borderRadius: 0 }}>Cerrar Panel</Button>
        </DialogActions>
      </Dialog>

      {/* MODAL DE CONTEXTO FINAL (LOG) */}
      <Dialog open={modalLogAbierto} onClose={() => setModalLogAbierto(false)} maxWidth="sm" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: 'warning.main', color: 'white', display: 'flex', alignItems: 'center', gap: 1 }}>
          <HistoryIcon /> Sellar Cambios
        </DialogTitle>
        <DialogContent sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Alert severity="warning" sx={{ borderRadius: 0 }}>Se guardarán todos los archivos y comentarios pendientes en la Trazabilidad Forense Inmutable.</Alert>
          <TextField label="Justificación General (Opcional)" fullWidth multiline rows={2} value={notaContexto} onChange={e => setNotaContexto(e.target.value)} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setModalLogAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cancelar</Button>
          <Button onClick={confirmarGuardado} variant="contained" color="warning" sx={{ borderRadius: 0 }}>Sellar y Guardar Registro</Button>
        </DialogActions>
      </Dialog>

      {/* DRAWER: 3 HISTORIALES SEPARADOS */}
      <Drawer anchor="right" open={drawerAbierto} onClose={() => setDrawerAbierto(false)} sx={{ '& .MuiDrawer-paper': { width: { xs: '100%', sm: 600 }, maxWidth: '100%' } }}>
        <Box sx={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', bgcolor: '#101F33', color: 'white' }}>
          <Box sx={{ p: 4, pb: 0 }}>
            <Typography variant="h5" sx={{ mb: 1, fontWeight: 'bold' }}>Auditoría Forense: {controlSel ? controlSel.id : evalSel?.id}</Typography>
            <Typography variant="body2" sx={{ mb: 3, color: 'rgba(255,255,255,0.7)' }}>{controlSel ? controlSel.descripcion : evalSel?.reglaEvaluar}</Typography>
            
            <Tabs value={tabHistorial} onChange={(_e, v) => setTabHistorial(v)} textColor="inherit" indicatorColor="primary" sx={{ borderBottom: '1px solid rgba(255,255,255,0.2)' }}>
              <Tab label="Reglas y Archivos" sx={{ textTransform: 'none' }} />
              <Tab label="Auditoría de Hitos" sx={{ textTransform: 'none' }} />
              <Tab label="Comentarios" sx={{ textTransform: 'none' }} />
            </Tabs>
          </Box>

          <Box sx={{ p: 4, flexGrow: 1, overflowY: 'auto' }}>
            <List disablePadding>
              {(controlSel ? controlSel.logsAcciones : evalSel?.logs || [])
                .filter(log => (tabHistorial === 0 && log.tipoHistorial === 'Regla') || (tabHistorial === 1 && log.tipoHistorial === 'Hitos') || (tabHistorial === 2 && log.tipoHistorial === 'Comentario'))
                .map((log, i) => (
                <ListItem key={i} sx={{ px: 0, pb: 3, borderBottom: '1px solid rgba(255,255,255,0.05)', flexDirection: 'column', alignItems: 'flex-start' }}>
                  <ListItemText 
                    primary={<Typography variant="body2" sx={{ fontWeight: 'bold', color: 'white', wordBreak: 'break-word' }}>{log.accion}</Typography>}
                    secondary={<Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', display: 'block', mt: 0.5 }}>{log.fecha} — Por: {log.usuario}</Typography>}
                  />
                  {log.notaContexto && (
                    <Box sx={{ mt: 1, p: 1.5, bgcolor: 'rgba(0,0,0,0.3)', borderLeft: '3px solid', borderColor: tabHistorial === 0 ? '#ff9800' : tabHistorial === 1 ? '#4caf50' : '#2196f3', width: '100%' }}>
                      <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.8)', display: 'block', fontStyle: 'italic' }}>" {log.notaContexto} "</Typography>
                    </Box>
                  )}
                </ListItem>
              ))}
              
              {(controlSel ? controlSel.logsAcciones : evalSel?.logs || []).filter(log => (tabHistorial === 0 && log.tipoHistorial === 'Regla') || (tabHistorial === 1 && log.tipoHistorial === 'Hitos') || (tabHistorial === 2 && log.tipoHistorial === 'Comentario')).length === 0 && (
                <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', mt: 4 }}>No hay registros en este historial.</Typography>
              )}
            </List>
          </Box>
        </Box>
      </Drawer>

      {/* MODAL DE SINCRONIZACIÓN DIFF */}
      <Dialog open={modalSyncAbierto} onClose={() => setModalSyncAbierto(false)} maxWidth="md" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: '#101F33', color: 'white', display: 'flex', alignItems: 'center', gap: 1 }}><SyncIcon /> Sincronizar Matriz Oficial</DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
          {sincronizando ? <Typography>Verificando hashes...</Typography> : (
            <Table size="small">
              <TableHead><TableRow><TableCell>Aplicar</TableCell><TableCell>ID</TableCell><TableCell>Cambio</TableCell><TableCell align="center">Diff</TableCell></TableRow></TableHead>
              <TableBody>
                {analisis.map(cambio => (
                  <TableRow key={cambio.id}>
                    <TableCell><Checkbox checked={cambio.seleccionado} onChange={() => setAnalisis(prev => prev.map(a => a.id === cambio.id ? { ...a, seleccionado: !a.seleccionado } : a))} disabled={cambio.tipo === 'Igual'} /></TableCell>
                    <TableCell><strong>{cambio.id}</strong></TableCell>
                    <TableCell><Chip label={cambio.tipo} size="small" variant={cambio.tipo === 'Igual' ? 'outlined' : 'filled'} sx={{ borderRadius: 0 }}/></TableCell>
                    <TableCell align="center">
                      {cambio.tipo === 'Modificado' && <IconButton color="info" size="small" onClick={() => setCambioDetalleEnVista(cambio)} sx={{ borderRadius: 0 }}><CompareArrowsIcon /></IconButton>}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setModalSyncAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cancelar</Button>
          <Button onClick={aplicarCambiosSeleccionados} variant="contained" color="secondary" disabled={sincronizando} sx={{ borderRadius: 0 }}>Importar</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}