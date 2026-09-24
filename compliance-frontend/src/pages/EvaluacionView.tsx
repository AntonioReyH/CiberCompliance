import { useState } from 'react';
import { 
  Box, Paper, Typography, Table, TableBody, TableCell, 
  TableContainer, TableHead, TableRow, MenuItem, TextField, 
  Button, Alert, IconButton, Tooltip, Chip, Divider, Drawer, 
  List, ListItem, ListItemIcon, ListItemText, Dialog, DialogTitle, 
  DialogContent, DialogActions, Checkbox, LinearProgress 
} from '@mui/material';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import ManageSearchIcon from '@mui/icons-material/ManageSearch';
import HistoryIcon from '@mui/icons-material/History';
import AssignmentTurnedInIcon from '@mui/icons-material/AssignmentTurnedIn';
import TaskAltIcon from '@mui/icons-material/TaskAlt';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import ThumbUpAltIcon from '@mui/icons-material/ThumbUpAlt';

interface LogItem {
  fecha: string;
  usuario: string;
  accion: string;
}

interface Tarea {
  id: string;
  descripcion: string;
  completada: boolean;
}

interface RequisitoEval {
  id: string;
  texto: string;
  origen: 'Repositorio Oficial' | 'Norma Interna';
  estado: 'Implementado' | 'En Proceso' | 'No Implementado' | 'N/A';
  justificacion: string;
  requiereEvidencia: boolean;
  evidenciaSubida: boolean;
  tareas: Tarea[];
  proximaRevision: string;
  
  // NUEVOS CAMPOS DE APROBACIÓN
  estadoAprobacion: 'Aprobado' | 'Pendiente de Aprobación';
  aprobadoPor?: string;

  logs: LogItem[];
}

const REQUISITOS_INICIALES: RequisitoEval[] = [
  { 
    id: 'DOC-001', texto: 'Diseño de red compartimentada original y configuración de Firewall perimetral.', 
    origen: 'Repositorio Oficial', estado: 'En Proceso',
    justificacion: 'Falta configurar la VLAN de invitados.',
    requiereEvidencia: true, evidenciaSubida: false,
    tareas: [{ id: 't1', descripcion: 'Planos de red documentados', completada: true }, { id: 't2', descripcion: 'Configuración de Firewall aplicada', completada: false }],
    proximaRevision: '2026-10-15',
    estadoAprobacion: 'Aprobado', aprobadoPor: 'Auditor_Jefe',
    logs: [{ fecha: '2026-09-10 10:00', usuario: 'Admin_Sistema', accion: 'Evaluación aprobada e ingresada al registro.' }]
  }
];

export default function EvaluacionView() {
  const [requisitos, setRequisitos] = useState<RequisitoEval[]>(REQUISITOS_INICIALES);
  const [searchTerm, setSearchTerm] = useState('');

  const [modalEvalAbierto, setModalEvalAbierto] = useState(false);
  const [reqEditando, setReqEditando] = useState<RequisitoEval | null>(null);

  const [drawerAbierto, setDrawerAbierto] = useState(false);
  const [reqSeleccionado, setReqSeleccionado] = useState<RequisitoEval | null>(null);

  const abrirEvaluacion = (req: RequisitoEval) => {
    setReqEditando(JSON.parse(JSON.stringify(req)));
    setModalEvalAbierto(true);
  };

  const toggleTarea = (tareaId: string) => {
    if (reqEditando) {
      setReqEditando({
        ...reqEditando, tareas: reqEditando.tareas.map(t => t.id === tareaId ? { ...t, completada: !t.completada } : t)
      });
    }
  };

  const guardarEvaluacion = () => {
    if (reqEditando) {
      if (reqEditando.estado === 'N/A' && !reqEditando.justificacion.trim()) {
        alert("El sistema exige proporcionar una justificación obligatoria cuando se declara 'N/A'.");
        return;
      }
      
      const tareasTotal = reqEditando.tareas.length;
      const tareasCompletadas = reqEditando.tareas.filter(t => t.completada).length;
      const resumenTareas = tareasTotal > 0 ? `(Tareas: ${tareasCompletadas}/${tareasTotal})` : '';
      const msjEvidencia = reqEditando.requiereEvidencia ? ` | Evidencia: ${reqEditando.evidenciaSubida ? 'Subida' : 'Pendiente'}` : '';

      setRequisitos(prev => prev.map(r => r.id === reqEditando.id ? {
        ...reqEditando,
        estadoAprobacion: 'Pendiente de Aprobación', aprobadoPor: undefined,
        logs: [...r.logs, { fecha: new Date().toLocaleString('es-CL'), usuario: 'Analista_Seguridad', accion: `Evaluación modificada a: ${reqEditando.estado} ${resumenTareas}${msjEvidencia}. Enviada a revisión.` }]
      } : r));
      setModalEvalAbierto(false);
    }
  };

  const aprobarEvaluacion = (req: RequisitoEval) => {
    if(confirm(`¿Confirma que la evaluación de ${req.id} es correcta y las evidencias son válidas?`)) {
      setRequisitos(prev => prev.map(r => r.id === req.id ? {
        ...r, estadoAprobacion: 'Aprobado', aprobadoPor: 'Auditor_Jefe',
        logs: [...r.logs, { fecha: new Date().toLocaleString('es-CL'), usuario: 'Auditor_Jefe', accion: 'Evaluación y evidencias aprobadas formalmente.' }]
      } : r));
    }
  };

  const getEstadoColor = (estado: string) => {
    switch (estado) {
      case 'Implementado': return 'success';
      case 'En Proceso': return 'warning';
      case 'No Implementado': return 'error';
      default: return 'default';
    }
  };

  const requisitosFiltrados = requisitos.filter(r => 
    r.id.toLowerCase().includes(searchTerm.toLowerCase()) || r.texto.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Box sx={{ width: '100%', height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Paper elevation={0} sx={{ p: 3, flexGrow: 1, borderRadius: 0, border: '1px solid #e0e0e0' }}>
        
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 4 }}>
          <Box>
            <Typography variant="h5" color="primary" sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 'bold' }}>
              <FactCheckIcon sx={{ borderRadius: 0 }} /> Sistema Interno de Cumplimiento
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Comprobación detallada de campos y flujo de aprobación de evidencias.
            </Typography>
          </Box>
        </Box>

        <Box sx={{ display: 'flex', mb: 3 }}>
          <TextField size="small" placeholder="Buscar requisitos por ID o descripción..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} sx={{ flexGrow: 1, maxWidth: 500, '& .MuiOutlinedInput-root': { borderRadius: 0 } }} />
        </Box>

        <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid rgba(0,0,0,0.1)', borderRadius: 0 }}>
          <Table aria-label="Tabla de cumplimiento interno" size="small">
            <TableHead sx={{ bgcolor: '#f5f5f5' }}>
              <TableRow>
                <TableCell width="12%"><strong>Origen / ID</strong></TableCell>
                <TableCell width="25%"><strong>Regla a Evaluar</strong></TableCell>
                <TableCell width="18%"><strong>Progreso</strong></TableCell>
                <TableCell width="15%"><strong>Aprobación</strong></TableCell>
                <TableCell width="15%"><strong>Estado</strong></TableCell>
                <TableCell width="15%" align="center"><strong>Acciones</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {requisitosFiltrados.map((req) => {
                const total = req.tareas.length;
                const hechas = req.tareas.filter(t => t.completada).length;
                const progreso = total === 0 ? 100 : (hechas / total) * 100;

                return (
                  <TableRow key={req.id} hover>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 'bold' }}>{req.id}</Typography>
                      <Chip label={req.origen} size="small" variant="outlined" sx={{ mt: 1, borderRadius: 0 }} />
                    </TableCell>
                    <TableCell sx={{ fontSize: '0.85rem' }}>{req.texto}</TableCell>
                    
                    <TableCell>
                      {total > 0 ? (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                          <Box sx={{ width: '100%', mr: 1 }}><LinearProgress variant="determinate" value={progreso} sx={{ height: 6, borderRadius: 0 }} /></Box>
                          <Typography variant="caption" sx={{ minWidth: 35 }}>{hechas}/{total}</Typography>
                        </Box>
                      ) : <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>Sin tareas</Typography>}
                      {req.requiereEvidencia && (
                        <Chip icon={<UploadFileIcon />} label={req.evidenciaSubida ? "Evidencia OK" : "Falta Evidencia"} size="small" color={req.evidenciaSubida ? "success" : "error"} variant={req.evidenciaSubida ? "filled" : "outlined"} sx={{ borderRadius: 0 }} />
                      )}
                    </TableCell>

                    <TableCell>
                      {req.estadoAprobacion === 'Aprobado' ? (
                        <Box>
                          <Chip label="Aprobado" color="success" size="small" sx={{ borderRadius: 0, fontWeight: 'bold', mb: 0.5 }} />
                          <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary' }}>Por: {req.aprobadoPor}</Typography>
                        </Box>
                      ) : (
                        <Chip label="Pendiente Aprobación" color="warning" size="small" variant="outlined" sx={{ borderRadius: 0, fontWeight: 'bold' }} />
                      )}
                    </TableCell>

                    <TableCell>
                      <Chip label={req.estado} color={getEstadoColor(req.estado) as any} size="small" sx={{ borderRadius: 0, fontWeight: 'bold' }} />
                    </TableCell>

                    <TableCell align="center">
                      {req.estadoAprobacion === 'Pendiente de Aprobación' && (
                        <Tooltip title="Validar Evidencias y Aprobar Evaluación">
                          <IconButton color="success" onClick={() => aprobarEvaluacion(req)} sx={{ borderRadius: 1 }}>
                            <ThumbUpAltIcon />
                          </IconButton>
                        </Tooltip>
                      )}
                      <Tooltip title="Comprobar Campos y Evaluar">
                        <IconButton color="secondary" onClick={() => abrirEvaluacion(req)} sx={{ borderRadius: 1 }}><TaskAltIcon /></IconButton>
                      </Tooltip>
                      <Tooltip title="Auditoría de Evaluaciones">
                        <IconButton color="primary" onClick={() => { setReqSeleccionado(req); setDrawerAbierto(true); }} sx={{ borderRadius: 1 }}><ManageSearchIcon /></IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* MODAL DE COMPROBACIÓN DETALLADA */}
      <Dialog open={modalEvalAbierto} onClose={() => setModalEvalAbierto(false)} maxWidth="md" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: '#101F33', color: 'white', display: 'flex', alignItems: 'center', gap: 1 }}>
          <TaskAltIcon /> Comprobación Interna de Cumplimiento
        </DialogTitle>
        <DialogContent sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 4 }}>
          {reqEditando && (
            <>
              <Alert severity="info" sx={{ borderRadius: 0 }}>Cualquier cambio guardado reiniciará el estado a "Pendiente de Aprobación".</Alert>
              <Box sx={{ p: 2, bgcolor: 'rgba(0,0,0,0.02)', borderLeft: '4px solid #1976d2' }}>
                <Typography variant="caption" sx={{ fontWeight: 'bold', color: 'text.secondary' }}>REGLA OFICIAL ({reqEditando.id}):</Typography>
                <Typography variant="body1" sx={{ mt: 1 }}>{reqEditando.texto}</Typography>
              </Box>

              <Box>
                <Typography variant="subtitle2" sx={{ mb: 2, textTransform: 'uppercase', fontWeight: 'bold' }}>Checklist de Implementación</Typography>
                {reqEditando.tareas.length > 0 ? (
                  <List sx={{ p: 0, border: '1px solid #e0e0e0' }}>
                    {reqEditando.tareas.map((tarea, idx) => (
                      <ListItem key={tarea.id} sx={{ borderBottom: idx < reqEditando.tareas.length - 1 ? '1px solid #e0e0e0' : 'none', bgcolor: tarea.completada ? 'rgba(46, 125, 50, 0.04)' : 'transparent' }}>
                        <ListItemIcon><Checkbox checked={tarea.completada} onChange={() => toggleTarea(tarea.id)} color="success" /></ListItemIcon>
                        <ListItemText primary={<Typography variant="body2" sx={{ textDecoration: tarea.completada ? 'line-through' : 'none' }}>{tarea.descripcion}</Typography>} />
                      </ListItem>
                    ))}
                  </List>
                ) : <Alert severity="info" sx={{ borderRadius: 0 }}>No hay tareas internas configuradas.</Alert>}
              </Box>

              {reqEditando.requiereEvidencia && (
                <Box sx={{ p: 2, border: '1px solid #e0e0e0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Box>
                    <Typography variant="subtitle2" sx={{ fontWeight: 'bold' }}>Evidencia Documental Requerida</Typography>
                    <Typography variant="caption" color="text.secondary">Esta regla exige subir documentos probatorios.</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Checkbox checked={reqEditando.evidenciaSubida} onChange={(e) => setReqEditando({ ...reqEditando, evidenciaSubida: e.target.checked })} color="success" />
                    <Typography variant="body2">{reqEditando.evidenciaSubida ? "Archivo Adjuntado" : "Marcar como Subido"}</Typography>
                    <Button variant="outlined" startIcon={<UploadFileIcon />} size="small" sx={{ borderRadius: 0 }}>Subir</Button>
                  </Box>
                </Box>
              )}

              <Box sx={{ display: 'flex', gap: 2 }}>
                <TextField select label="Estado Final de la Entrada" fullWidth value={reqEditando.estado} onChange={(e) => setReqEditando({ ...reqEditando, estado: e.target.value as any })} slotProps={{ input: { sx: { borderRadius: 0 } } }}>
                  {['Implementado', 'En Proceso', 'No Implementado', 'N/A'].map(est => (
                    <MenuItem key={est} value={est}>{est}</MenuItem>
                  ))}
                </TextField>
                <TextField type="date" label="Próxima Revisión" fullWidth value={reqEditando.proximaRevision} onChange={(e) => setReqEditando({ ...reqEditando, proximaRevision: e.target.value })} slotProps={{ inputLabel: { shrink: true }, input: { sx: { borderRadius: 0 } } }} />
              </Box>
              <TextField label="Justificación o Notas" fullWidth multiline rows={3} value={reqEditando.justificacion} onChange={(e) => setReqEditando({ ...reqEditando, justificacion: e.target.value })} error={reqEditando.estado === 'N/A' && !reqEditando.justificacion.trim()} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
            </>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 3, bgcolor: '#f9f9f9' }}>
          <Button onClick={() => setModalEvalAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cancelar</Button>
          <Button onClick={guardarEvaluacion} variant="contained" color="primary" sx={{ borderRadius: 0 }}>Guardar y Enviar a Aprobación</Button>
        </DialogActions>
      </Dialog>

      {/* DRAWER DE LOGS */}
      <Drawer 
        anchor="right" 
        open={drawerAbierto} 
        onClose={() => setDrawerAbierto(false)}
        sx={{ '& .MuiDrawer-paper': { width: { xs: '100%', sm: 600 }, maxWidth: '100%' } }}
      >
        <Box sx={{ width: '100%', p: 4, bgcolor: '#101F33', color: 'white', height: '100%', overflowY: 'auto' }}>
          {reqSeleccionado && (
            <>
              <Typography variant="h6" color="primary.light" sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
                <HistoryIcon /> Auditoría de Evaluación
              </Typography>
              <Chip label={reqSeleccionado.id} color="primary" sx={{ mb: 2, borderRadius: 0 }} />
              <Typography variant="body2" sx={{ mb: 4, lineHeight: 1.6, wordBreak: 'break-word' }}>
                <strong>Regla Evaluada:</strong> {reqSeleccionado.texto}
              </Typography>
              <Divider sx={{ mb: 3, borderColor: 'rgba(255,255,255,0.2)' }} />
              
              <List sx={{ p: 0 }}>
                {[...reqSeleccionado.logs].sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime()).map((log, idx) => (
                  <ListItem key={idx} alignItems="flex-start" sx={{ pb: 2, px: 0, borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <ListItemIcon sx={{ minWidth: 40 }}>
                      <AssignmentTurnedInIcon sx={{ color: 'rgba(255,255,255,0.7)', fontSize: 20 }} />
                    </ListItemIcon>
                    <ListItemText 
                      primary={
                        <Typography variant="body2" sx={{ fontWeight: 'bold', color: 'white', wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>
                          {log.accion}
                        </Typography>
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