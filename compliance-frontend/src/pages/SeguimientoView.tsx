import { useState, useEffect } from 'react';
import {
  Box, Paper, Typography, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Chip, IconButton, Tooltip, TextField,
  Drawer, Tabs, Tab, MenuItem, List, ListItem, ListItemText, Divider,
  Dialog, DialogTitle, DialogContent, DialogActions, Button, Alert, InputAdornment, Checkbox, Grid
} from '@mui/material';
import FilterListIcon from '@mui/icons-material/FilterList';
import HistoryIcon from '@mui/icons-material/History';
import SubdirectoryArrowRightIcon from '@mui/icons-material/SubdirectoryArrowRight';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import SyncIcon from '@mui/icons-material/Sync';
import SaveIcon from '@mui/icons-material/Save';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import CommentIcon from '@mui/icons-material/Comment';
import VerifiedIcon from '@mui/icons-material/Verified';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import DescriptionIcon from '@mui/icons-material/Description';
import GavelIcon from '@mui/icons-material/Gavel';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import DownloadIcon from '@mui/icons-material/Download';
import AssignmentIndIcon from '@mui/icons-material/AssignmentInd';
import { useNavigate } from 'react-router-dom';
import { usePermissions, CAPACIDADES, authFetch } from '../hooks/usePermissions';

interface ArchivoAdjunto {
  id: number;
  codigo: string;
  nombre: string;
  fileUrl?: string;
  fecha: string;
}

interface ComentarioHito {
  id: number;
  codigo: string;
  texto: string;
  autor: string;
  fecha: string;
}

interface HitoTarea {
  id: number;
  codigo: string;
  descripcion: string;
  relacionSiguiente: 'AND' | 'OR';
  implementada: boolean;
  verificada: boolean;
  archivos: ArchivoAdjunto[];
  comentarios: ComentarioHito[];
  subtareas?: HitoTarea[];
}

interface LogAccion {
  id?: number;
  fecha: string;
  usuario: string;
  accion: string;
  tipoHistorial: 'Regla' | 'Hitos' | 'Comentario';
  notaContexto?: string;
}

interface NormaRef {
  id: number;
  codigo: string;
  titulo: string;
  tipo: string;
}

interface ControlSeguimiento {
  id: number;
  codigo: string;
  descripcion: string;
  estado: 'Implementado' | 'En Proceso' | 'No Implementado' | 'Pendiente Verificación';
  hitos: HitoTarea[];
  archivosGenerales: ArchivoAdjunto[];
  normasAsociadas: NormaRef[];
  requiereEnvioANCI: boolean;
  logsAcciones: LogAccion[];
  isActive: boolean;
}

interface Evaluacion {
  id: number;
  codigo: string;
  reglaEvaluar: string;
  estadoAuditoria: 'Pendiente de Revisión' | 'Aprobado' | 'Rechazado';
  hitosComprobables: HitoTarea[];
  logs: LogAccion[];
  isActive: boolean;
}

type TipoCambio = 'Nuevo' | 'Eliminado' | 'Modificado' | 'Igual';
interface AnalisisCambio {
  codigo: string;
  tipo: TipoCambio;
  remoto: any | null;
  local: ControlSeguimiento | null;
  seleccionado: boolean;
}

export default function SeguimientoView() {
  const navigate = useNavigate();
  const { can, canAny } = usePermissions();

  const puedeEditarArbol = can(CAPACIDADES.MATRIZ_EDITAR_ARBOL);
  const puedeEjecutar = can(CAPACIDADES.MATRIZ_EJECUTAR);
  const puedeVerificar = can(CAPACIDADES.MATRIZ_VERIFICAR);
  const puedeAbrirModalEdicion = canAny([
    CAPACIDADES.MATRIZ_EDITAR_ARBOL,
    CAPACIDADES.MATRIZ_EJECUTAR,
    CAPACIDADES.MATRIZ_VERIFICAR,
  ]);

  const [tabPrincipal, setTabPrincipal] = useState(0);
  const [filtroEstado, setFiltroEstado] = useState('Todos');

  const [controles, setControles] = useState<ControlSeguimiento[]>([]);
  const [evaluaciones, setEvaluaciones] = useState<Evaluacion[]>([]);
  const [normasDisponibles, setNormasDisponibles] = useState<NormaRef[]>([]);
  const [usuarios, setUsuarios] = useState<{ id: number; nombre: string; email: string }[]>([]);

  const usuarioId = localStorage.getItem('usuario_id');

  const fetchTodo = async () => {
    try {
      const [resCtrl, resEval, resNormas, resUsr] = await Promise.all([
        authFetch('http://localhost:3001/controles'),
        authFetch('http://localhost:3001/controles/evaluaciones/all'),
        authFetch('http://localhost:3001/documentacion'),
        authFetch('http://localhost:3001/usuarios'),
      ]);

      if (resCtrl.ok) {
        const datos = await resCtrl.json();
        const mappedCtrl = datos.map((c: any) => ({
          ...c,
          logsAcciones: c.logsAcciones || [],
          archivosGenerales: c.archivosGenerales || [],
          normasAsociadas: c.normasAsociadas || [],
        }));
        setControles(mappedCtrl);
        if (controlSel) {
          const act = mappedCtrl.find((x: any) => x.id === controlSel.id);
          if (act) setControlSel(act);
        }
      }

      if (resEval.ok) {
        const evalData = await resEval.json();
        setEvaluaciones(evalData);
        if (evalSel) {
          const actE = evalData.find((x: any) => x.id === evalSel.id);
          if (actE) setEvalSel(actE);
        }
      }

      if (resNormas.ok) {
        const normasData = await resNormas.json();
        setNormasDisponibles(normasData);
      }

      if (resUsr.ok) {
        const usrData = await resUsr.json();
        setUsuarios(usrData);
      }
    } catch (error) {
      console.error('Error al cargar seguimiento:', error);
    }
  };

  useEffect(() => {
    fetchTodo();
  }, []);

  const [modalControlAbierto, setModalControlAbierto] = useState(false);
  const [modalEvalAbierto, setModalEvalAbierto] = useState(false);
  const [modoControl, setModoControl] = useState<'Crear' | 'Editar'>('Crear');
  const [modoEval, setModoEval] = useState<'Crear' | 'Editar'>('Crear');

  const [formControl, setFormControl] = useState<Partial<ControlSeguimiento>>({});
  const [formEval, setFormEval] = useState<Partial<Evaluacion>>({});

  const [nuevoHitoTexto, setNuevoHitoTexto] = useState('');
  const [nuevoHitoEvalTexto, setNuevoHitoEvalTexto] = useState('');
  const [nuevaSubtareaTexto, setNuevaSubtareaTexto] = useState<{ [key: number]: string }>({});

  const [modalLogAbierto, setModalLogAbierto] = useState(false);
  const [notaContexto, setNotaContexto] = useState('');
  const [entidadGuardando, setEntidadGuardando] = useState<'Control' | 'Evaluacion'>('Control');
  const [requiereVerificacionModal, setRequiereVerificacionModal] = useState(false);
  const [asignadoVerificacionId, setAsignadoVerificacionId] = useState('');

  const [drawerAbierto, setDrawerAbierto] = useState(false);
  const [controlSel, setControlSel] = useState<ControlSeguimiento | null>(null);
  const [evalSel, setEvalSel] = useState<Evaluacion | null>(null);
  const [tabHistorial, setTabHistorial] = useState(0);
  const [normaSeleccionadaAsociar, setNormaSeleccionadaAsociar] = useState('');
  const [nuevoComentarioDrawer, setNuevoComentarioDrawer] = useState('');

  const [modalHitoDetalles, setModalHitoDetalles] = useState(false);
  const [hitoActivoId, setHitoActivoId] = useState<number | null>(null);
  const [hitoSoloLectura, setHitoSoloLectura] = useState<HitoTarea | null>(null);
  const [nuevoComentarioHito, setNuevoComentarioHito] = useState('');

  const [modalSyncAbierto, setModalSyncAbierto] = useState(false);
  const [analisis, setAnalisis] = useState<AnalisisCambio[]>([]);
  const [sincronizando, setSincronizando] = useState(false);
  const [notaSync, setNotaSync] = useState('');

  const iniciarSincronizacion = async () => {
    setSincronizando(true);
    setNotaSync('');
    setModalSyncAbierto(true);
    try {
      const resCommits = await fetch(
        `https://api.github.com/repos/AntonioReyH/cibercompliance-datos-abiertos/commits?path=matriz_controles.json&per_page=1&t=${Date.now()}`,
      );
      const dataCommits = await resCommits.json();
      const commitSha = dataCommits.length > 0 ? dataCommits[0].sha : 'main';
      const resData = await fetch(
        `https://raw.githubusercontent.com/AntonioReyH/cibercompliance-datos-abiertos/${commitSha}/matriz_controles.json`,
      );
      const datosRemotos: any[] = await resData.json();

      const nuevosAnalisis: AnalisisCambio[] = [];
      datosRemotos.forEach((remoto) => {
        const local = controles.find((c) => c.codigo === remoto.id);
        if (!local) {
          nuevosAnalisis.push({
            codigo: remoto.id,
            tipo: 'Nuevo',
            remoto,
            local: null,
            seleccionado: true,
          });
        } else {
          const esIgual = local.descripcion === remoto.descripcion;
          nuevosAnalisis.push({
            codigo: remoto.id,
            tipo: esIgual ? 'Igual' : 'Modificado',
            remoto,
            local,
            seleccionado: !esIgual,
          });
        }
      });
      setAnalisis(nuevosAnalisis);
    } catch {
      alert('Error al sincronizar matriz oficial.');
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
      await authFetch('http://localhost:3001/controles/sincronizar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cambios: seleccionados,
          notaContexto: notaSync || 'Sincronización desde matriz oficial',
          usuarioId: usuarioId ? Number(usuarioId) : null,
        }),
      });
      await fetchTodo();
    } catch (e) {
      console.error('Error guardando sincronización de controles:', e);
    }
    setModalSyncAbierto(false);
  };

  const recalcularEstadoHitos = (hitos: HitoTarea[]): HitoTarea[] => {
    return hitos.map((h) => {
      if (h.subtareas && h.subtareas.length > 0) {
        const subs = recalcularEstadoHitos(h.subtareas);
        let implementada = subs[0].implementada;
        for (let i = 0; i < subs.length - 1; i++) {
          const op = subs[i].relacionSiguiente || 'AND';
          const sigVal = subs[i + 1].implementada;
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
          const sigVal = hitosCalculados[i + 1].implementada;
          if (op === 'AND') controlImplementado = controlImplementado && sigVal;
          else controlImplementado = controlImplementado || sigVal;
        }
        verificacionPendiente = hitosCalculados.some((h) => h.implementada && !h.verificada);
      }

      let nuevoEstado: ControlSeguimiento['estado'] = 'No Implementado';
      if (hitosCalculados.length > 0) {
        if (controlImplementado && !verificacionPendiente) nuevoEstado = 'Implementado';
        else if (controlImplementado && verificacionPendiente) nuevoEstado = 'Pendiente Verificación';
        else if (hitosCalculados.some((h) => h.implementada || h.subtareas?.some((s) => s.implementada)))
          nuevoEstado = 'En Proceso';
        else nuevoEstado = 'No Implementado';
      }
      setFormControl((prev) => ({ ...prev, hitos: hitosCalculados, estado: nuevoEstado }));
    } else {
      const comps = hitosCalculados.filter((h) => h.implementada).length;
      const total = hitosCalculados.length;
      const nuevoEstado = total > 0 && comps === total ? 'Aprobado' : 'Pendiente de Revisión';
      setFormEval((prev) => ({
        ...prev,
        hitosComprobables: hitosCalculados,
        estadoAuditoria: nuevoEstado,
      }));
    }
  };

  const toggleEjecucion = (idHito: number, current: boolean, entidad: 'Control' | 'Evaluacion') => {
    if (!puedeEjecutar) return;
    const arr = entidad === 'Control' ? formControl.hitos : formEval.hitosComprobables;
    const actualizar = (hitos: HitoTarea[]): HitoTarea[] =>
      hitos.map((h) => {
        if (h.id === idHito)
          return { ...h, implementada: !current, verificada: !current ? h.verificada : false };
        if (h.subtareas) return { ...h, subtareas: actualizar(h.subtareas) };
        return h;
      });
    procesarCambioHitoTree(actualizar(arr || []), entidad);
  };

  const toggleVerificacion = (idHito: number, current: boolean, entidad: 'Control' | 'Evaluacion') => {
    if (!puedeVerificar) return;
    const arr = entidad === 'Control' ? formControl.hitos : formEval.hitosComprobables;
    const actualizar = (hitos: HitoTarea[]): HitoTarea[] =>
      hitos.map((h) => {
        if (h.id === idHito && h.implementada) return { ...h, verificada: !current };
        if (h.subtareas) return { ...h, subtareas: actualizar(h.subtareas) };
        return h;
      });
    procesarCambioHitoTree(actualizar(arr || []), entidad);
  };

  const cambiarOperador = (idHito: number, nuevoOp: 'AND' | 'OR', entidad: 'Control' | 'Evaluacion') => {
    if (!puedeEditarArbol) return;
    const arr = entidad === 'Control' ? formControl.hitos : formEval.hitosComprobables;
    const actualizar = (hitos: HitoTarea[]): HitoTarea[] =>
      hitos.map((h) => {
        if (h.id === idHito) return { ...h, relacionSiguiente: nuevoOp };
        if (h.subtareas) return { ...h, subtareas: actualizar(h.subtareas) };
        return h;
      });
    procesarCambioHitoTree(actualizar(arr || []), entidad);
  };

  const agregarHito = (entidad: 'Control' | 'Evaluacion') => {
    const texto = entidad === 'Control' ? nuevoHitoTexto : nuevoHitoEvalTexto;
    if (!texto.trim()) return;
    const nuevo: HitoTarea = {
      id: Date.now(),
      codigo: `H-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      descripcion: texto,
      relacionSiguiente: 'AND',
      implementada: false,
      verificada: false,
      archivos: [],
      comentarios: [],
    };
    const arr = entidad === 'Control' ? formControl.hitos : formEval.hitosComprobables;
    procesarCambioHitoTree([...(arr || []), nuevo], entidad);
    entidad === 'Control' ? setNuevoHitoTexto('') : setNuevoHitoEvalTexto('');
  };

  const agregarSubtarea = (idPadre: number, entidad: 'Control' | 'Evaluacion') => {
    const texto = nuevaSubtareaTexto[idPadre];
    if (!texto?.trim()) return;
    const subt: HitoTarea = {
      id: Date.now(),
      codigo: `S-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      descripcion: texto,
      relacionSiguiente: 'AND',
      implementada: false,
      verificada: false,
      archivos: [],
      comentarios: [],
    };
    const arr = entidad === 'Control' ? formControl.hitos : formEval.hitosComprobables;
    const actualizar = (hitos: HitoTarea[]): HitoTarea[] =>
      hitos.map((h) => {
        if (h.id === idPadre) return { ...h, subtareas: [...(h.subtareas || []), subt] };
        if (h.subtareas) return { ...h, subtareas: actualizar(h.subtareas) };
        return h;
      });
    procesarCambioHitoTree(actualizar(arr || []), entidad);
    setNuevaSubtareaTexto({ ...nuevaSubtareaTexto, [idPadre]: '' });
  };

  const eliminarHitoOSubtarea = (idEliminar: number, entidad: 'Control' | 'Evaluacion') => {
    const arr = entidad === 'Control' ? formControl.hitos : formEval.hitosComprobables;
    const filtrar = (lista: HitoTarea[]): HitoTarea[] =>
      lista
        .filter((h) => h.id !== idEliminar)
        .map((h) => ({
          ...h,
          subtareas: h.subtareas ? filtrar(h.subtareas) : [],
        }));
    procesarCambioHitoTree(filtrar(arr || []), entidad);
  };

  const findHito = (hitos: HitoTarea[], id: number): HitoTarea | null => {
    for (const h of hitos) {
      if (h.id === id) return h;
      if (h.subtareas) {
        const f = findHito(h.subtareas, id);
        if (f) return f;
      }
    }
    return null;
  };

  const hitoActivo = hitoSoloLectura
    ? hitoSoloLectura
    : hitoActivoId
    ? findHito(
        entidadGuardando === 'Control'
          ? formControl.hitos || []
          : formEval.hitosComprobables || [],
        hitoActivoId,
      )
    : null;

  const actualizarHitoEnForm = (idHito: number, actualizador: (h: HitoTarea) => HitoTarea) => {
    const updateHitoInTree = (
      hitos: HitoTarea[],
      id: number,
      updater: (h: HitoTarea) => HitoTarea,
    ): HitoTarea[] =>
      hitos.map((h) => {
        if (h.id === id) return updater(h);
        if (h.subtareas)
          return { ...h, subtareas: updateHitoInTree(h.subtareas, id, updater) };
        return h;
      });

    if (entidadGuardando === 'Control') {
      setFormControl((prev) => ({
        ...prev,
        hitos: updateHitoInTree(prev.hitos || [], idHito, actualizador),
      }));
    } else {
      setFormEval((prev) => ({
        ...prev,
        hitosComprobables: updateHitoInTree(
          prev.hitosComprobables || [],
          idHito,
          actualizador,
        ),
      }));
    }
  };

  const subirArchivoServidor = async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await authFetch('http://localhost:3001/documentacion/upload', {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) throw new Error('Error subiendo archivo');
    return res.json();
  };

  const agregarArchivoHito = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || !e.target.files[0] || !hitoActivoId) return;
    try {
      const uploaded = await subirArchivoServidor(e.target.files[0]);
      const nuevoArch: ArchivoAdjunto = {
        id: Date.now(),
        codigo: `A-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        nombre: uploaded.nombre,
        fileUrl: uploaded.fileUrl,
        fecha: new Date().toLocaleString('es-CL'),
      };
      actualizarHitoEnForm(hitoActivoId, (h) => ({
        ...h,
        archivos: [...(h.archivos || []), nuevoArch],
      }));
    } catch {
      alert('No se pudo subir el documento de evidencia.');
    }
  };

  const agregarComentarioHito = () => {
    if (!nuevoComentarioHito.trim() || !hitoActivoId) return;
    const nuevoCom: ComentarioHito = {
      id: Date.now(),
      codigo: `C-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      texto: nuevoComentarioHito,
      autor: localStorage.getItem('username') || 'Admin_Sistema',
      fecha: new Date().toLocaleString('es-CL'),
    };
    actualizarHitoEnForm(hitoActivoId, (h) => ({
      ...h,
      comentarios: [...(h.comentarios || []), nuevoCom],
    }));
    setNuevoComentarioHito('');
  };

  const abrirCreacionControl = () => {
    setEntidadGuardando('Control');
    setModoControl('Crear');
    setFormControl({
      id: 0,
      codigo: `DOC-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`,
      descripcion: '',
      estado: 'No Implementado',
      requiereEnvioANCI: false,
      hitos: [],
      archivosGenerales: [],
      normasAsociadas: [],
      logsAcciones: [],
      isActive: true,
    });
    setModalControlAbierto(true);
  };

  const abrirEdicionControl = (control: ControlSeguimiento) => {
    setEntidadGuardando('Control');
    setModoControl('Editar');
    setFormControl(JSON.parse(JSON.stringify(control)));
    setModalControlAbierto(true);
  };

  const abrirCreacionEval = () => {
    setEntidadGuardando('Evaluacion');
    setModoEval('Crear');
    setFormEval({
      id: 0,
      codigo: `EVAL-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`,
      reglaEvaluar: '',
      estadoAuditoria: 'Pendiente de Revisión',
      hitosComprobables: [],
      logs: [],
      isActive: true,
    });
    setModalEvalAbierto(true);
  };

  const abrirEdicionEval = (evalu: Evaluacion) => {
    setEntidadGuardando('Evaluacion');
    setModoEval('Editar');
    setFormEval(JSON.parse(JSON.stringify(evalu)));
    setModalEvalAbierto(true);
  };

  const preGuardarEntidad = () => {
    setNotaContexto('');
    setRequiereVerificacionModal(false);
    setAsignadoVerificacionId(usuarios.length > 0 ? String(usuarios[0].id) : '');
    setModalLogAbierto(true);
  };

  const confirmarGuardado = async () => {
    const verifId =
      requiereVerificacionModal && asignadoVerificacionId
        ? Number(asignadoVerificacionId)
        : null;

    try {
      if (entidadGuardando === 'Control') {
        const url =
          modoControl === 'Crear'
            ? 'http://localhost:3001/controles'
            : `http://localhost:3001/controles/${formControl.id}`;
        const method = modoControl === 'Crear' ? 'POST' : 'PATCH';
        await authFetch(url, {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            codigo: formControl.codigo,
            descripcion: formControl.descripcion,
            estado: formControl.estado,
            requiereEnvioANCI: formControl.requiereEnvioANCI,
            hitos: formControl.hitos,
            notaContexto,
            usuarioId: usuarioId ? Number(usuarioId) : null,
            asignadoVerificacionId: verifId,
          }),
        });
        setModalControlAbierto(false);
      } else {
        const url =
          modoEval === 'Crear'
            ? 'http://localhost:3001/controles/evaluaciones'
            : `http://localhost:3001/controles/evaluaciones/${formEval.id}`;
        const method = modoEval === 'Crear' ? 'POST' : 'PATCH';
        await authFetch(url, {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            codigo: formEval.codigo,
            reglaEvaluar: formEval.reglaEvaluar,
            estadoAuditoria: formEval.estadoAuditoria,
            hitosComprobables: formEval.hitosComprobables,
            notaContexto,
            usuarioId: usuarioId ? Number(usuarioId) : null,
            asignadoVerificacionId: verifId,
          }),
        });
        setModalEvalAbierto(false);
      }
      await fetchTodo();
    } catch (e) {
      console.error('Error al guardar en BD:', e);
    }
    setModalLogAbierto(false);
  };

  const eliminarControl = async (id: number) => {
    if (confirm('¿Desea archivar este control?')) {
      try {
        await authFetch(`http://localhost:3001/controles/${id}`, { method: 'DELETE' });
        await fetchTodo();
      } catch (e) {
        console.error('Error borrando control:', e);
      }
    }
  };

  const eliminarEval = async (id: number) => {
    if (confirm('¿Desea archivar esta evaluación?')) {
      try {
        await authFetch(`http://localhost:3001/controles/evaluaciones/${id}`, { method: 'DELETE' });
        await fetchTodo();
      } catch (e) {
        console.error('Error borrando evaluación:', e);
      }
    }
  };

  const subirArchivoGeneralControl = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || !e.target.files[0] || !controlSel) return;
    try {
      const uploaded = await subirArchivoServidor(e.target.files[0]);
      await authFetch(`http://localhost:3001/controles/${controlSel.id}/archivos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: uploaded.nombre,
          fileUrl: uploaded.fileUrl,
          usuarioId: usuarioId ? Number(usuarioId) : null,
        }),
      });
      await fetchTodo();
    } catch {
      alert('Error al subir archivo general.');
    }
  };

  const asociarNormaAlControl = async () => {
    if (!controlSel || !normaSeleccionadaAsociar) return;
    try {
      await authFetch(`http://localhost:3001/controles/${controlSel.id}/normas`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          normaId: Number(normaSeleccionadaAsociar),
          usuarioId: usuarioId ? Number(usuarioId) : null,
        }),
      });
      setNormaSeleccionadaAsociar('');
      await fetchTodo();
    } catch (e) {
      console.error('Error asociando norma:', e);
    }
  };

  const desvincularNorma = async (normaId: number) => {
    if (!controlSel) return;
    try {
      await authFetch(`http://localhost:3001/controles/${controlSel.id}/normas/${normaId}`, {
        method: 'DELETE',
      });
      await fetchTodo();
    } catch (e) {
      console.error('Error desvinculando norma:', e);
    }
  };

  const enviarComentarioDrawer = async () => {
    if (!nuevoComentarioDrawer.trim()) return;
    try {
      if (controlSel) {
        await authFetch(`http://localhost:3001/controles/${controlSel.id}/comentarios`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            texto: nuevoComentarioDrawer,
            usuarioId: usuarioId ? Number(usuarioId) : null,
          }),
        });
      } else if (evalSel) {
        await authFetch(`http://localhost:3001/controles/evaluaciones/${evalSel.id}/comentarios`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            texto: nuevoComentarioDrawer,
            usuarioId: usuarioId ? Number(usuarioId) : null,
          }),
        });
      }
      setNuevoComentarioDrawer('');
      await fetchTodo();
    } catch (e) {
      console.error('Error enviando comentario:', e);
    }
  };

  const controlesVisibles = controles.filter(
    (c) => c.isActive && (filtroEstado === 'Todos' || c.estado === filtroEstado),
  );
  const evaluacionesVisibles = evaluaciones.filter((e) => e.isActive);

  const renderArbolHitos = (
    tareas: HitoTarea[],
    entidad: 'Control' | 'Evaluacion',
    nivel = 0,
    isReadOnly = false,
  ) => {
    return tareas.map((t, index) => {
      const tieneSubtareas = t.subtareas && t.subtareas.length > 0;
      return (
        <Box key={t.id} sx={{ ml: nivel * 3, mt: 1 }}>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'flex-start',
              p: 1,
              bgcolor: nivel === 0 ? '#fff' : 'rgba(0,0,0,0.02)',
              border: nivel === 0 ? '1px solid #e0e0e0' : 'none',
              borderLeft: nivel === 0 ? '4px solid #1976d2' : '2px solid #ccc',
            }}
          >
            {nivel > 0 && (
              <SubdirectoryArrowRightIcon
                fontSize="small"
                sx={{ color: 'text.secondary', mr: 1, mt: 0.5 }}
              />
            )}

            <Tooltip
              title={
                isReadOnly || !puedeEjecutar
                  ? t.implementada
                    ? 'Ejecutado'
                    : 'Pendiente'
                  : tieneSubtareas
                  ? 'Se calcula automáticamente según las subtareas'
                  : 'Marcar Ejecución'
              }
            >
              <span>
                <IconButton
                  size="small"
                  onClick={() =>
                    !isReadOnly &&
                    !tieneSubtareas &&
                    toggleEjecucion(t.id, t.implementada, entidad)
                  }
                  disabled={isReadOnly || tieneSubtareas || !puedeEjecutar}
                >
                  {t.implementada ? (
                    <CheckCircleIcon color={isReadOnly ? 'success' : 'primary'} />
                  ) : (
                    <RadioButtonUncheckedIcon />
                  )}
                </IconButton>
              </span>
            </Tooltip>

            <Tooltip
              title={
                isReadOnly || !puedeVerificar
                  ? t.verificada
                    ? 'Verificado'
                    : 'No Verificado'
                  : t.implementada
                  ? 'Verificar Cumplimiento'
                  : 'Requiere ejecución previa'
              }
            >
              <span>
                <IconButton
                  size="small"
                  onClick={() =>
                    !isReadOnly && toggleVerificacion(t.id, t.verificada, entidad)
                  }
                  disabled={isReadOnly || !t.implementada || !puedeVerificar}
                >
                  {t.verificada ? (
                    <VerifiedIcon color="success" />
                  ) : (
                    <VerifiedIcon color="disabled" sx={{ opacity: 0.3 }} />
                  )}
                </IconButton>
              </span>
            </Tooltip>

            <Box sx={{ flexGrow: 1, ml: 1, mt: 0.5 }}>
              <Typography
                variant="body2"
                sx={{
                  fontWeight: nivel === 0 ? 'bold' : 'normal',
                  textDecoration: t.verificada ? 'line-through' : 'none',
                }}
              >
                {t.descripcion}
              </Typography>

              <Box sx={{ display: 'flex', gap: 1, mt: 0.5, alignItems: 'center' }}>
                <Chip
                  icon={<DescriptionIcon />}
                  label={`Evidencias y Notas (${t.archivos?.length || 0} Docs, ${t.comentarios?.length || 0} Notas)`}
                  size="small"
                  color={isReadOnly ? 'info' : 'default'}
                  variant={isReadOnly ? 'outlined' : 'filled'}
                  sx={{
                    height: 22,
                    fontSize: '0.7rem',
                    cursor: 'pointer',
                  }}
                  onClick={() => {
                    if (isReadOnly) {
                      setHitoSoloLectura(t);
                      setHitoActivoId(null);
                    } else {
                      setHitoSoloLectura(null);
                      setHitoActivoId(t.id);
                    }
                    setModalHitoDetalles(true);
                  }}
                />
              </Box>
            </Box>

            {!isReadOnly && puedeEditarArbol && (
              <Tooltip title={nivel === 0 ? 'Eliminar tarea principal' : 'Eliminar subtarea'}>
                <IconButton
                  size="small"
                  color="error"
                  onClick={() => eliminarHitoOSubtarea(t.id, entidad)}
                >
                  <DeleteIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
          </Box>

          {tieneSubtareas && renderArbolHitos(t.subtareas!, entidad, nivel + 1, isReadOnly)}

          {nivel === 0 && !isReadOnly && puedeEditarArbol && (
            <Box sx={{ display: 'flex', gap: 1, mt: 1, ml: 4 }}>
              <TextField
                size="small"
                placeholder={`Añadir subtarea a '${t.descripcion}'...`}
                value={nuevaSubtareaTexto[t.id] || ''}
                onChange={(e) =>
                  setNuevaSubtareaTexto({ ...nuevaSubtareaTexto, [t.id]: e.target.value })
                }
                sx={{ flexGrow: 1, '& .MuiOutlinedInput-root': { borderRadius: 0, height: 30 } }}
              />
              <Button
                variant="outlined"
                size="small"
                onClick={() => agregarSubtarea(t.id, entidad)}
                sx={{ borderRadius: 0, height: 30 }}
              >
                Añadir
              </Button>
            </Box>
          )}

          {index < tareas.length - 1 && (
            <Box sx={{ ml: 5, my: 0.5, position: 'relative', display: 'flex', alignItems: 'center' }}>
              <Box sx={{ width: 2, height: 20, bgcolor: '#bdbdbd', position: 'absolute', left: 16, top: -10, zIndex: 0 }} />
              <Box sx={{ width: 2, height: 20, bgcolor: '#bdbdbd', position: 'absolute', left: 16, bottom: -10, zIndex: 0 }} />
              <TextField
                select
                size="small"
                value={t.relacionSiguiente || 'AND'}
                onChange={(e) =>
                  !isReadOnly && cambiarOperador(t.id, e.target.value as 'AND' | 'OR', entidad)
                }
                disabled={isReadOnly || !puedeEditarArbol}
                sx={{
                  width: 65,
                  ml: 0.5,
                  position: 'relative',
                  zIndex: 1,
                  '& .MuiInputBase-root': {
                    height: 24,
                    fontSize: '0.75rem',
                    bgcolor: isReadOnly || !puedeEditarArbol ? '#f5f5f5' : '#fff',
                    borderRadius: 4,
                    boxShadow: '0 1px 2px rgba(0,0,0,0.2)',
                  },
                }}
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
    <Box sx={{ width: '100%', minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
      <Paper elevation={0} sx={{ flexGrow: 1, borderRadius: 0, display: 'flex', flexDirection: 'column' }}>
        <Box sx={{ px: 3, pt: 2, borderBottom: '1px solid #e0e0e0', bgcolor: 'background.paper', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Tabs value={tabPrincipal} onChange={(_e, val) => setTabPrincipal(val)} textColor="primary">
            <Tab label="Matriz de Controles" sx={{ fontWeight: 'bold', borderRadius: 0 }} />
            <Tab label="Autoevaluaciones" sx={{ fontWeight: 'bold', borderRadius: 0 }} />
          </Tabs>

          {puedeEditarArbol && (
            <Box sx={{ display: 'flex', gap: 2, pb: 1 }}>
              {tabPrincipal === 0 && (
                <Button variant="contained" color="secondary" startIcon={<SyncIcon />} onClick={iniciarSincronizacion} sx={{ borderRadius: 0 }}>
                  Sincronizar Oficial
                </Button>
              )}
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={tabPrincipal === 0 ? abrirCreacionControl : abrirCreacionEval}
                sx={{ borderRadius: 0 }}
              >
                {tabPrincipal === 0 ? 'Nuevo Control' : 'Nueva Evaluación'}
              </Button>
            </Box>
          )}
        </Box>

        <Box sx={{ p: 3, flexGrow: 1, bgcolor: '#fbfbfb' }}>
          {tabPrincipal === 0 && (
            <>
              <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
                <TextField
                  select
                  size="small"
                  value={filtroEstado}
                  onChange={(e) => setFiltroEstado(e.target.value)}
                  sx={{ width: 250, '& .MuiOutlinedInput-root': { borderRadius: 0 } }}
                  slotProps={{ input: { startAdornment: (<InputAdornment position="start"><FilterListIcon color="action" /></InputAdornment>) } }}
                >
                  {['Todos', 'Pendiente Verificación', 'En Proceso', 'Implementado', 'No Implementado'].map((est) => (
                    <MenuItem key={est} value={est}>{est}</MenuItem>
                  ))}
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
                    {controlesVisibles.map((control) => (
                      <TableRow key={control.id} hover>
                        <TableCell>
                          <Typography variant="body2" sx={{ fontWeight: 'bold' }}>{control.codigo}</Typography>
                          <Typography variant="caption" sx={{ display: 'block', mt: 0.5 }}>{control.descripcion}</Typography>
                          {control.normasAsociadas?.length > 0 && (
                            <Box sx={{ mt: 1, display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                              {control.normasAsociadas.map((n) => (
                                <Chip key={n.id} icon={<GavelIcon />} label={n.codigo} size="small" color="info" variant="outlined" sx={{ borderRadius: 0, height: 20, fontSize: '0.7rem' }} />
                              ))}
                            </Box>
                          )}
                        </TableCell>
                        <TableCell>
                          {control.hitos && control.hitos.length > 0 ? (
                            <Box sx={{ maxHeight: 220, overflowY: 'auto' }}>
                              {renderArbolHitos(control.hitos, 'Control', 0, true)}
                            </Box>
                          ) : (
                            <Typography variant="caption" color="text.secondary">Sin hitos definidos.</Typography>
                          )}
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={control.estado}
                            color={
                              control.estado === 'Implementado'
                                ? 'success'
                                : control.estado === 'Pendiente Verificación'
                                ? 'info'
                                : 'warning'
                            }
                            size="small"
                            sx={{ borderRadius: 0, fontWeight: 'bold' }}
                          />
                        </TableCell>
                        <TableCell align="center">
                          {puedeAbrirModalEdicion && (
                            <Tooltip title="Gestionar Tareas y Verificación">
                              <IconButton color="secondary" onClick={() => abrirEdicionControl(control)} sx={{ borderRadius: 0 }}>
                                <EditIcon />
                              </IconButton>
                            </Tooltip>
                          )}
                          {puedeEditarArbol && (
                            <Tooltip title="Archivar Control">
                              <IconButton color="error" onClick={() => eliminarControl(control.id)} sx={{ borderRadius: 0 }}>
                                <DeleteIcon />
                              </IconButton>
                            </Tooltip>
                          )}
                          <Tooltip title="Auditoría, Reglas y Archivos">
                            <IconButton
                              color="primary"
                              onClick={() => {
                                setControlSel(control);
                                setEvalSel(null);
                                setDrawerAbierto(true);
                                setTabHistorial(0);
                              }}
                              sx={{ borderRadius: 0 }}
                            >
                              <HistoryIcon />
                            </IconButton>
                          </Tooltip>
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
                Este módulo permite agrupar la revisión con hitos comprobables para generar entregables formales de autoevaluación.
              </Alert>
              <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid rgba(0,0,0,0.1)', borderRadius: 0 }}>
                <Table size="small">
                  <TableHead sx={{ bgcolor: '#e3f2fd' }}>
                    <TableRow>
                      <TableCell width="20%"><strong>ID Evaluación</strong></TableCell>
                      <TableCell width="50%"><strong>Descripción y Hitos Comprobables</strong></TableCell>
                      <TableCell width="15%"><strong>Estado de Auditoría</strong></TableCell>
                      <TableCell width="15%" align="center"><strong>Acciones</strong></TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {evaluacionesVisibles.map((evalu) => (
                      <TableRow key={evalu.id} hover>
                        <TableCell>
                          <Typography variant="body2" sx={{ fontWeight: 'bold' }}>{evalu.codigo}</Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" sx={{ mb: 1 }}>{evalu.reglaEvaluar}</Typography>
                          {evalu.hitosComprobables && evalu.hitosComprobables.length > 0 ? (
                            <Box sx={{ maxHeight: 220, overflowY: 'auto' }}>
                              {renderArbolHitos(evalu.hitosComprobables, 'Evaluacion', 0, true)}
                            </Box>
                          ) : (
                            <Typography variant="caption" color="text.secondary">Sin comprobaciones definidas.</Typography>
                          )}
                        </TableCell>
                        <TableCell>
                          <Chip label={evalu.estadoAuditoria} color={evalu.estadoAuditoria === 'Aprobado' ? 'success' : 'warning'} size="small" sx={{ borderRadius: 0 }} />
                        </TableCell>
                        <TableCell align="center">
                          {puedeAbrirModalEdicion && (
                            <Tooltip title="Comprobar Hitos">
                              <IconButton color="secondary" onClick={() => abrirEdicionEval(evalu)} sx={{ borderRadius: 0 }}>
                                <EditIcon />
                              </IconButton>
                            </Tooltip>
                          )}
                          {puedeEditarArbol && (
                            <Tooltip title="Archivar">
                              <IconButton color="error" onClick={() => eliminarEval(evalu.id)} sx={{ borderRadius: 0 }}>
                                <DeleteIcon />
                              </IconButton>
                            </Tooltip>
                          )}
                          <Tooltip title="Auditoría e Historial">
                            <IconButton
                              color="primary"
                              onClick={() => {
                                setEvalSel(evalu);
                                setControlSel(null);
                                setDrawerAbierto(true);
                                setTabHistorial(0);
                              }}
                              sx={{ borderRadius: 0 }}
                            >
                              <HistoryIcon />
                            </IconButton>
                          </Tooltip>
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
        <DialogTitle sx={{ bgcolor: '#101F33', color: 'white' }}>{modoControl} Control</DialogTitle>
        <DialogContent sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 3 }}>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <TextField label="ID Control" value={formControl.codigo || ''} onChange={(e) => setFormControl({ ...formControl, codigo: e.target.value })} disabled={modoControl === 'Editar' || !puedeEditarArbol} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
            <TextField label="Estado (Autocalculado en base a hitos)" fullWidth value={formControl.estado || 'No Implementado'} disabled slotProps={{ input: { sx: { borderRadius: 0, fontWeight: 'bold', color: 'primary.main' } } }} />
          </Box>
          <TextField label="Descripción de la Regla Principal" fullWidth multiline rows={2} value={formControl.descripcion || ''} onChange={(e) => setFormControl({ ...formControl, descripcion: e.target.value })} disabled={!puedeEditarArbol} slotProps={{ input: { sx: { borderRadius: 0 } } }} />

          <Divider />
          <Alert severity="info" sx={{ borderRadius: 0 }}>
            Utiliza el <strong>Doble Check</strong>: el círculo marca la <strong>implementación</strong> de la tarea y el escudo confirma su <strong>verificación técnica</strong>.
          </Alert>

          <Box sx={{ bgcolor: 'rgba(0,0,0,0.02)', p: 2, border: '1px solid #e0e0e0', minHeight: 200 }}>
            {formControl.hitos && renderArbolHitos(formControl.hitos, 'Control', 0, false)}

            {puedeEditarArbol && (
              <Box sx={{ display: 'flex', gap: 1, mt: 3, pt: 2, borderTop: '1px dashed #ccc' }}>
                <TextField size="small" placeholder="Definir nueva tarea / hito principal..." value={nuevoHitoTexto} onChange={(e) => setNuevoHitoTexto(e.target.value)} sx={{ flexGrow: 1, '& .MuiOutlinedInput-root': { borderRadius: 0 } }} />
                <Button variant="contained" onClick={() => agregarHito('Control')} sx={{ borderRadius: 0 }}>Crear Hito Raíz</Button>
              </Box>
            )}
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3, bgcolor: '#f9f9f9' }}>
          <Button onClick={() => setModalControlAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cancelar</Button>
          <Button onClick={preGuardarEntidad} variant="contained" color="primary" startIcon={<SaveIcon />} sx={{ borderRadius: 0 }}>Guardar Matriz</Button>
        </DialogActions>
      </Dialog>

      {/* MODAL CRUD: AUTOEVALUACIONES */}
      <Dialog open={modalEvalAbierto} onClose={() => setModalEvalAbierto(false)} maxWidth="lg" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: '#0288d1', color: 'white' }}>{modoEval} Evaluación</DialogTitle>
        <DialogContent sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 3 }}>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <TextField label="ID Evaluación" value={formEval.codigo || ''} onChange={(e) => setFormEval({ ...formEval, codigo: e.target.value })} disabled={modoEval === 'Editar' || !puedeEditarArbol} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
            <TextField label="Estado (Autocalculado)" fullWidth value={formEval.estadoAuditoria || 'Pendiente de Revisión'} disabled slotProps={{ input: { sx: { borderRadius: 0, fontWeight: 'bold' } } }} />
          </Box>
          <TextField label="Alcance a Evaluar" fullWidth multiline rows={2} value={formEval.reglaEvaluar || ''} onChange={(e) => setFormEval({ ...formEval, reglaEvaluar: e.target.value })} disabled={!puedeEditarArbol} slotProps={{ input: { sx: { borderRadius: 0 } } }} />

          <Divider />
          <Box sx={{ bgcolor: 'rgba(0,0,0,0.02)', p: 2, border: '1px solid #e0e0e0', minHeight: 200 }}>
            {formEval.hitosComprobables && renderArbolHitos(formEval.hitosComprobables, 'Evaluacion', 0, false)}

            {puedeEditarArbol && (
              <Box sx={{ display: 'flex', gap: 1, mt: 3, pt: 2, borderTop: '1px dashed #ccc' }}>
                <TextField size="small" placeholder="Añadir comprobación requerida..." value={nuevoHitoEvalTexto} onChange={(e) => setNuevoHitoEvalTexto(e.target.value)} sx={{ flexGrow: 1, '& .MuiOutlinedInput-root': { borderRadius: 0 } }} />
                <Button variant="contained" color="info" onClick={() => agregarHito('Evaluacion')} sx={{ borderRadius: 0 }}>Añadir Comprobación</Button>
              </Box>
            )}
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3, bgcolor: '#f9f9f9' }}>
          <Button onClick={() => setModalEvalAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cancelar</Button>
          <Button onClick={preGuardarEntidad} variant="contained" color="primary" startIcon={<SaveIcon />} sx={{ borderRadius: 0 }}>Guardar Evaluación</Button>
        </DialogActions>
      </Dialog>

      {/* MODAL DETALLES DEL HITO */}
      <Dialog
        open={modalHitoDetalles}
        onClose={() => {
          setModalHitoDetalles(false);
          setHitoSoloLectura(null);
        }}
        maxWidth="md"
        fullWidth
        sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}
      >
        <DialogTitle sx={{ bgcolor: '#0288d1', color: 'white', display: 'flex', alignItems: 'center', gap: 1 }}>
          <DescriptionIcon /> Evidencias y Comentarios de la Tarea
        </DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
          <Typography variant="body1" sx={{ mb: 3, fontWeight: 'bold' }}>
            {hitoActivo?.descripcion}
          </Typography>
          <Grid container spacing={3}>
            <Grid size={{ xs: 12, md: 6 }}>
              <Typography variant="subtitle2" color="primary" sx={{ fontWeight: 'bold', mb: 1, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <AttachFileIcon fontSize="small" /> Evidencia Documental
              </Typography>
              <List disablePadding sx={{ border: '1px solid #eee', mb: 2, minHeight: 150, maxHeight: 250, overflowY: 'auto' }}>
                {hitoActivo?.archivos?.length === 0 ? (
                  <Typography variant="caption" sx={{ p: 2, display: 'block' }}>Sin archivos adjuntos.</Typography>
                ) : (
                  hitoActivo?.archivos?.map((a) => (
                    <ListItem key={a.id} sx={{ borderBottom: '1px solid #eee', display: 'flex', justifyContent: 'space-between' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', maxWidth: '65%' }}>
                        <AttachFileIcon fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} />
                        <Typography variant="body2" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.nombre}</Typography>
                      </Box>
                      <Box>
                        {a.fileUrl && (
                          <IconButton size="small" color="primary" component="a" href={a.fileUrl} target="_blank" title="Descargar / Ver Evidencia">
                            <DownloadIcon fontSize="small" />
                          </IconButton>
                        )}
                        {!hitoSoloLectura && puedeEjecutar && (
                          <Button
                            size="small"
                            color="error"
                            onClick={() =>
                              actualizarHitoEnForm(hitoActivoId!, (h) => ({
                                ...h,
                                archivos: h.archivos.filter((ax) => ax.id !== a.id),
                              }))
                            }
                          >
                            Borrar
                          </Button>
                        )}
                      </Box>
                    </ListItem>
                  ))
                )}
              </List>
              {!hitoSoloLectura && puedeEjecutar && (
                <Button component="label" variant="outlined" startIcon={<CloudUploadIcon />} sx={{ borderRadius: 0, width: '100%' }}>
                  Subir Documento de Evidencia
                  <input type="file" hidden onChange={agregarArchivoHito} />
                </Button>
              )}
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <Typography variant="subtitle2" color="primary" sx={{ fontWeight: 'bold', mb: 1, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <CommentIcon fontSize="small" /> Comentarios de la Tarea
              </Typography>
              <List disablePadding sx={{ border: '1px solid #eee', mb: 2, minHeight: 150, maxHeight: 250, overflowY: 'auto' }}>
                {hitoActivo?.comentarios?.length === 0 ? (
                  <Typography variant="caption" sx={{ p: 2, display: 'block' }}>Sin comentarios registrados.</Typography>
                ) : (
                  hitoActivo?.comentarios?.map((c) => (
                    <ListItem key={c.id} sx={{ borderBottom: '1px solid #eee', flexDirection: 'column', alignItems: 'flex-start' }}>
                      <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{c.texto}</Typography>
                      <Typography variant="caption" color="text.secondary">{c.fecha} - {c.autor}</Typography>
                    </ListItem>
                  ))
                )}
              </List>
              {!hitoSoloLectura && (
                <>
                  <TextField label="Nuevo comentario..." fullWidth multiline rows={2} value={nuevoComentarioHito} onChange={(e) => setNuevoComentarioHito(e.target.value)} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
                  <Button variant="contained" onClick={agregarComentarioHito} sx={{ borderRadius: 0, mt: 1, width: '100%' }}>Añadir Comentario</Button>
                </>
              )}
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ p: 2, bgcolor: '#f9f9f9' }}>
          <Button
            onClick={() => {
              setModalHitoDetalles(false);
              setHitoSoloLectura(null);
            }}
            variant="contained"
            sx={{ borderRadius: 0 }}
          >
            Cerrar
          </Button>
        </DialogActions>
      </Dialog>

      {/* MODAL JUSTIFICACIÓN Y ASIGNACIÓN DE VERIFICACIÓN AL GUARDAR */}
      <Dialog open={modalLogAbierto} onClose={() => setModalLogAbierto(false)} maxWidth="sm" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: 'warning.main', color: 'white', display: 'flex', alignItems: 'center', gap: 1 }}>
          <HistoryIcon /> Guardar Cambios
        </DialogTitle>
        <DialogContent sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 2.5 }}>
          <Alert severity="warning" sx={{ borderRadius: 0 }}>
            Los cambios en tareas, subtareas, evidencias y comentarios se guardarán en la base de datos y quedarán registrados en auditoría.
          </Alert>
          <TextField
            label="Justificación General (Opcional)"
            fullWidth
            multiline
            rows={2}
            value={notaContexto}
            onChange={(e) => setNotaContexto(e.target.value)}
            slotProps={{ input: { sx: { borderRadius: 0 } } }}
          />

          <Box sx={{ p: 2, border: '1px solid #e0e0e0', bgcolor: 'rgba(0,0,0,0.02)' }}>
            <Box
              sx={{ display: 'flex', alignItems: 'center', cursor: 'pointer', mb: requiereVerificacionModal ? 2 : 0 }}
              onClick={() => setRequiereVerificacionModal(!requiereVerificacionModal)}
            >
              <Checkbox checked={requiereVerificacionModal} sx={{ p: 0, mr: 1 }} />
              <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                Solicitar verificación y notificar a un usuario
              </Typography>
            </Box>

            {requiereVerificacionModal && (
              <TextField
                select
                size="small"
                fullWidth
                label="Seleccionar usuario revisor"
                value={asignadoVerificacionId}
                onChange={(e) => setAsignadoVerificacionId(e.target.value)}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <AssignmentIndIcon fontSize="small" color="primary" />
                      </InputAdornment>
                    ),
                    sx: { borderRadius: 0, bgcolor: '#fff' },
                  },
                }}
              >
                {usuarios.map((u) => (
                  <MenuItem key={u.id} value={String(u.id)}>
                    {u.nombre} ({u.email})
                  </MenuItem>
                ))}
              </TextField>
            )}
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setModalLogAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cancelar</Button>
          <Button onClick={confirmarGuardado} variant="contained" color="warning" sx={{ borderRadius: 0 }}>Confirmar y Guardar</Button>
        </DialogActions>
      </Dialog>

      {/* DRAWER: AUDITORÍA */}
      <Drawer anchor="right" open={drawerAbierto} onClose={() => setDrawerAbierto(false)} sx={{ '& .MuiDrawer-paper': { width: { xs: '100%', sm: 680 }, maxWidth: '100%' } }}>
        <Box sx={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', bgcolor: '#101F33', color: 'white' }}>
          <Box sx={{ p: 4, pb: 0 }}>
            <Typography variant="h5" sx={{ mb: 1, fontWeight: 'bold' }}>
              Auditoría: {controlSel ? controlSel.codigo : evalSel?.codigo}
            </Typography>
            <Typography variant="body2" sx={{ mb: 3, color: 'rgba(255,255,255,0.7)' }}>
              {controlSel ? controlSel.descripcion : evalSel?.reglaEvaluar}
            </Typography>

            <Tabs value={tabHistorial} onChange={(_e, v) => setTabHistorial(v)} textColor="inherit" indicatorColor="primary" sx={{ borderBottom: '1px solid rgba(255,255,255,0.2)' }}>
              <Tab label="Reglas y Archivos" sx={{ textTransform: 'none' }} />
              <Tab label="Historial de Acciones" sx={{ textTransform: 'none' }} />
              <Tab label="Comentarios" sx={{ textTransform: 'none' }} />
            </Tabs>
          </Box>

          <Box sx={{ p: 4, flexGrow: 1, overflowY: 'auto' }}>
            {tabHistorial === 0 && (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                {controlSel && (
                  <Box sx={{ p: 2, bgcolor: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.15)' }}>
                    <Typography variant="subtitle2" sx={{ color: '#4fc3f7', fontWeight: 'bold', mb: 1.5, display: 'flex', alignItems: 'center', gap: 1 }}>
                      <GavelIcon fontSize="small" /> Normas y Leyes Asociadas
                    </Typography>

                    {puedeEditarArbol && (
                      <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                        <TextField
                          select
                          size="small"
                          fullWidth
                          value={normaSeleccionadaAsociar}
                          onChange={(e) => setNormaSeleccionadaAsociar(e.target.value)}
                          label="Seleccionar fuente normativa..."
                          sx={{ bgcolor: 'white', '& .MuiOutlinedInput-root': { borderRadius: 0 } }}
                        >
                          {normasDisponibles.map((n) => (
                            <MenuItem key={n.id} value={String(n.id)}>
                              [{n.tipo}] {n.codigo} - {n.titulo}
                            </MenuItem>
                          ))}
                        </TextField>
                        <Button variant="contained" color="info" onClick={asociarNormaAlControl} disabled={!normaSeleccionadaAsociar} sx={{ borderRadius: 0 }}>
                          Asociar
                        </Button>
                      </Box>
                    )}

                    {controlSel.normasAsociadas?.length === 0 ? (
                      <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)' }}>
                        No hay leyes o normas asociadas a este control.
                      </Typography>
                    ) : (
                      <List disablePadding>
                        {controlSel.normasAsociadas?.map((norma) => (
                          <ListItem key={norma.id} sx={{ px: 1.5, py: 1, mb: 1, bgcolor: 'rgba(0,0,0,0.3)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <Box>
                              <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                                {norma.codigo} — {norma.titulo}
                              </Typography>
                              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)' }}>
                                Sección: {norma.tipo}
                              </Typography>
                            </Box>
                            <Box sx={{ display: 'flex', gap: 1 }}>
                              <Button
                                size="small"
                                variant="outlined"
                                color="info"
                                endIcon={<OpenInNewIcon />}
                                onClick={() => {
                                  setDrawerAbierto(false);
                                  navigate('/fuentes');
                                }}
                                sx={{ borderRadius: 0 }}
                              >
                                Ver en Fuentes
                              </Button>
                              {puedeEditarArbol && (
                                <IconButton size="small" color="error" onClick={() => desvincularNorma(norma.id)}>
                                  <DeleteIcon fontSize="small" />
                                </IconButton>
                              )}
                            </Box>
                          </ListItem>
                        ))}
                      </List>
                    )}
                  </Box>
                )}

                {controlSel && (
                  <Box sx={{ p: 2, bgcolor: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.15)' }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
                      <Typography variant="subtitle2" sx={{ color: '#4fc3f7', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: 1 }}>
                        <AttachFileIcon fontSize="small" /> Archivos Generales del Control
                      </Typography>
                      {puedeEjecutar && (
                        <Button component="label" size="small" variant="contained" color="primary" startIcon={<CloudUploadIcon />} sx={{ borderRadius: 0 }}>
                          Adjuntar Archivo
                          <input type="file" hidden onChange={subirArchivoGeneralControl} />
                        </Button>
                      )}
                    </Box>

                    {controlSel.archivosGenerales?.length === 0 ? (
                      <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)' }}>
                        No hay archivos generales adjuntos.
                      </Typography>
                    ) : (
                      <List disablePadding>
                        {controlSel.archivosGenerales?.map((arch) => (
                          <ListItem key={arch.id} sx={{ px: 1.5, py: 1, mb: 1, bgcolor: 'rgba(0,0,0,0.3)', display: 'flex', justifyContent: 'space-between' }}>
                            <Box>
                              <Typography variant="body2">{arch.nombre}</Typography>
                              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)' }}>{arch.fecha}</Typography>
                            </Box>
                            {arch.fileUrl && (
                              <Button size="small" variant="outlined" color="inherit" component="a" href={arch.fileUrl} target="_blank" startIcon={<DownloadIcon />} sx={{ borderRadius: 0 }}>
                                Abrir
                              </Button>
                            )}
                          </ListItem>
                        ))}
                      </List>
                    )}
                  </Box>
                )}

                <Typography variant="subtitle2" sx={{ color: '#ff9800', fontWeight: 'bold' }}>
                  Registro de Cambios de Regla
                </Typography>
                <List disablePadding>
                  {(controlSel ? controlSel.logsAcciones : evalSel?.logs || [])
                    .filter((log) => log.tipoHistorial === 'Regla')
                    .map((log, i) => (
                      <ListItem key={i} sx={{ px: 0, pb: 2, borderBottom: '1px solid rgba(255,255,255,0.05)', flexDirection: 'column', alignItems: 'flex-start' }}>
                        <ListItemText
                          primary={<Typography variant="body2" sx={{ fontWeight: 'bold', color: 'white' }}>{log.accion}</Typography>}
                          secondary={<Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)' }}>{log.fecha} — Por: {log.usuario}</Typography>}
                        />
                        {log.notaContexto && (
                          <Box sx={{ mt: 1, p: 1, bgcolor: 'rgba(0,0,0,0.3)', borderLeft: '3px solid #ff9800', width: '100%' }}>
                            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.8)', fontStyle: 'italic' }}>" {log.notaContexto} "</Typography>
                          </Box>
                        )}
                      </ListItem>
                    ))}
                </List>
              </Box>
            )}

            {tabHistorial === 1 && (
              <List disablePadding>
                {(controlSel ? controlSel.logsAcciones : evalSel?.logs || [])
                  .filter((log) => log.tipoHistorial === 'Hitos')
                  .map((log, i) => (
                    <ListItem key={i} sx={{ px: 0, pb: 3, borderBottom: '1px solid rgba(255,255,255,0.05)', flexDirection: 'column', alignItems: 'flex-start' }}>
                      <ListItemText
                        primary={<Typography variant="body2" sx={{ fontWeight: 'bold', color: 'white', wordBreak: 'break-word' }}>{log.accion}</Typography>}
                        secondary={<Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', display: 'block', mt: 0.5 }}>{log.fecha} — Por: {log.usuario}</Typography>}
                      />
                      {log.notaContexto && (
                        <Box sx={{ mt: 1, p: 1.5, bgcolor: 'rgba(0,0,0,0.3)', borderLeft: '3px solid #4caf50', width: '100%' }}>
                          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.8)', fontStyle: 'italic' }}>" {log.notaContexto} "</Typography>
                        </Box>
                      )}
                    </ListItem>
                  ))}
              </List>
            )}

            {tabHistorial === 2 && (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <Box sx={{ p: 2, bgcolor: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.15)' }}>
                  <TextField
                    label="Escribir nuevo comentario..."
                    fullWidth
                    multiline
                    rows={2}
                    value={nuevoComentarioDrawer}
                    onChange={(e) => setNuevoComentarioDrawer(e.target.value)}
                    sx={{ bgcolor: 'white', mb: 1.5, '& .MuiOutlinedInput-root': { borderRadius: 0 } }}
                  />
                  <Button variant="contained" color="info" startIcon={<CommentIcon />} onClick={enviarComentarioDrawer} disabled={!nuevoComentarioDrawer.trim()} sx={{ borderRadius: 0 }}>
                    Añadir Comentario
                  </Button>
                </Box>

                <List disablePadding>
                  {(controlSel ? controlSel.logsAcciones : evalSel?.logs || [])
                    .filter((log) => log.tipoHistorial === 'Comentario')
                    .map((log, i) => (
                      <ListItem key={i} sx={{ px: 2, py: 1.5, mb: 1.5, bgcolor: 'rgba(0,0,0,0.25)', borderLeft: '3px solid #2196f3', flexDirection: 'column', alignItems: 'flex-start' }}>
                        <Typography variant="body2" sx={{ color: 'white', whiteSpace: 'pre-wrap' }}>{log.accion}</Typography>
                        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', mt: 0.5 }}>{log.fecha} — Por: {log.usuario}</Typography>
                      </ListItem>
                    ))}
                </List>
              </Box>
            )}
          </Box>
        </Box>
      </Drawer>

      {/* MODAL DE SINCRONIZACIÓN DIFF */}
      <Dialog open={modalSyncAbierto} onClose={() => setModalSyncAbierto(false)} maxWidth="md" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: '#101F33', color: 'white', display: 'flex', alignItems: 'center', gap: 1 }}>
          <SyncIcon /> Sincronizar Matriz Oficial
        </DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
          {sincronizando ? (
            <Typography sx={{ py: 3 }}>Consultando matriz oficial...</Typography>
          ) : (
            <>
              <Table size="small" sx={{ mb: 3 }}>
                <TableHead>
                  <TableRow>
                    <TableCell>Aplicar</TableCell>
                    <TableCell>ID</TableCell>
                    <TableCell>Descripción</TableCell>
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
                      <TableCell>{cambio.remoto?.descripcion || cambio.local?.descripcion}</TableCell>
                      <TableCell>
                        <Chip
                          label={cambio.tipo}
                          size="small"
                          variant={cambio.tipo === 'Igual' ? 'outlined' : 'filled'}
                          color={cambio.tipo === 'Nuevo' ? 'success' : cambio.tipo === 'Modificado' ? 'warning' : 'default'}
                          sx={{ borderRadius: 0 }}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <TextField
                label="Nota / Justificación del Cambio"
                fullWidth
                multiline
                rows={2}
                value={notaSync}
                onChange={(e) => setNotaSync(e.target.value)}
                placeholder="Ej: Importación de controles oficiales requeridos."
                slotProps={{ input: { sx: { borderRadius: 0 } } }}
              />
            </>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setModalSyncAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cancelar</Button>
          <Button onClick={aplicarCambiosSeleccionados} variant="contained" color="secondary" disabled={sincronizando} sx={{ borderRadius: 0 }}>
            Guardar Controles Seleccionados
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}