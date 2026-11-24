import { useState, useEffect } from 'react';
import {
  Box, Typography, Card, CardContent, List, ListItem, ListItemText,
  ListItemIcon, Divider, Chip, Button, Dialog, DialogTitle,
  DialogContent, DialogActions, TextField, MenuItem, Alert, Tabs, Tab
} from '@mui/material';
import Grid from '@mui/material/Grid';
import BugReportIcon from '@mui/icons-material/BugReport';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import GavelIcon from '@mui/icons-material/Gavel';
import AssignmentTurnedInIcon from '@mui/icons-material/AssignmentTurnedIn';
import AddTaskIcon from '@mui/icons-material/AddTask';
import HistoryIcon from '@mui/icons-material/History';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { useNavigate } from 'react-router-dom';
import { usePermissions, CAPACIDADES, authFetch } from '../hooks/usePermissions';

interface Notificacion {
  id: number;
  titulo: string;
  descripcion?: string;
  modulo: string;
  rutaDestino: string;
  completada: boolean;
  notaCompletacion?: string;
  fechaCreacion: string;
  fechaCompletada?: string;
  usuario?: { id: number; nombre: string };
  creadoPor?: { id: number; nombre: string };
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { can } = usePermissions();
  const puedeVerAuditorias = can(CAPACIDADES.AUDITORIA_VER_LOGS);

  const [tabNotif, setTabNotif] = useState(0); // 0 = Pendientes, 1 = Completadas

  const [notificaciones, setNotificaciones] = useState<Notificacion[]>([]);
  const [usuarios, setUsuarios] = useState<any[]>([]);
  const [logsRecientes, setLogsRecientes] = useState<any[]>([]);
  const [metricas, setMetricas] = useState({
    incidentesActivos: 0,
    incidentesCriticos: 0,
    porcentajeControles: 0,
    totalControles: 0,
    normasVigentes: 0,
  });

  // Modal completar notificación
  const [modalCompletar, setModalCompletar] = useState(false);
  const [notifSeleccionada, setNotifSeleccionada] = useState<Notificacion | null>(null);
  const [notaCompletacion, setNotaCompletacion] = useState('');

  // Modal asignar notificación
  const [modalCrear, setModalCrear] = useState(false);
  const [formNotif, setFormNotif] = useState({
    titulo: '',
    descripcion: '',
    modulo: 'Seguimiento',
    rutaDestino: '/seguimiento',
    usuarioId: '',
  });

  const usuarioActualId = localStorage.getItem('usuario_id');

  const cargarDatosDashboard = async () => {
    try {
      const queryNotif = usuarioActualId ? `?usuarioId=${usuarioActualId}` : '';
      const [resNotif, resInc, resCtrl, resDoc, resLogs, resUsr] = await Promise.all([
        authFetch(`http://localhost:3001/notificaciones${queryNotif}`),
        authFetch('http://localhost:3001/incidentes'),
        authFetch('http://localhost:3001/controles'),
        authFetch('http://localhost:3001/documentacion'),
        authFetch('http://localhost:3001/logs'),
        authFetch('http://localhost:3001/usuarios'),
      ]);

      if (resNotif.ok) setNotificaciones(await resNotif.json());
      if (resUsr.ok) {
        const usrData = await resUsr.json();
        setUsuarios(usrData);
        if (usrData.length > 0 && !formNotif.usuarioId) {
          setFormNotif((prev) => ({ ...prev, usuarioId: String(usrData[0].id) }));
        }
      }
      if (resLogs.ok) {
        const logsData = await resLogs.json();
        setLogsRecientes(logsData.slice(0, 5));
      }

      let incActivos = 0;
      let incCriticos = 0;
      if (resInc.ok) {
        const incData = await resInc.json();
        const activos = incData.filter((i: any) => i.estado !== 'Cerrado' && i.estado !== 'Mitigado');
        incActivos = activos.length;
        incCriticos = activos.filter((i: any) => i.nivel === 'Crítico' || i.nivel === 'Alto').length;
      }

      let pctCtrl = 0;
      let totCtrl = 0;
      if (resCtrl.ok) {
        const ctrlData = await resCtrl.json();
        totCtrl = ctrlData.length;
        const implementados = ctrlData.filter((c: any) => c.estado === 'Implementado').length;
        pctCtrl = totCtrl > 0 ? Math.round((implementados / totCtrl) * 100) : 0;
      }

      let normasVig = 0;
      if (resDoc.ok) {
        const docData = await resDoc.json();
        normasVig = docData.filter((d: any) => d.estado === 'Vigente').length;
      }

      setMetricas({
        incidentesActivos: incActivos,
        incidentesCriticos: incCriticos,
        porcentajeControles: pctCtrl,
        totalControles: totCtrl,
        normasVigentes: normasVig,
      });
    } catch (e) {
      console.error('Error cargando datos del Dashboard:', e);
    }
  };

  useEffect(() => {
    cargarDatosDashboard();
  }, []);

  const abrirModalCompletar = (notif: Notificacion) => {
    setNotifSeleccionada(notif);
    setNotaCompletacion('');
    setModalCompletar(true);
  };

  const confirmarCompletar = async () => {
    if (!notifSeleccionada) return;
    try {
      await authFetch(`http://localhost:3001/notificaciones/${notifSeleccionada.id}/completar`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          notaCompletacion,
          usuarioId: usuarioActualId ? Number(usuarioActualId) : undefined,
        }),
      });
      setModalCompletar(false);
      cargarDatosDashboard();
    } catch (e) {
      console.error('Error al completar notificación:', e);
    }
  };

  const crearNotificacion = async () => {
    if (!formNotif.titulo.trim() || !formNotif.usuarioId) return;
    try {
      await authFetch('http://localhost:3001/notificaciones', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formNotif,
          usuarioId: Number(formNotif.usuarioId),
          creadoPorId: usuarioActualId ? Number(usuarioActualId) : null,
        }),
      });
      setModalCrear(false);
      setFormNotif((prev) => ({ ...prev, titulo: '', descripcion: '' }));
      cargarDatosDashboard();
    } catch (e) {
      console.error('Error al crear notificación:', e);
    }
  };

  const handleModuloChange = (modulo: string) => {
    const rutas: Record<string, string> = {
      Fuentes: '/fuentes',
      Seguimiento: '/seguimiento',
      Incidentes: '/incidentes',
      Usuarios: '/usuarios',
      Auditorías: '/auditorias',
    };
    setFormNotif({
      ...formNotif,
      modulo,
      rutaDestino: rutas[modulo] || '/dashboard',
    });
  };

  const notifFiltradas = notificaciones.filter((n) => (tabNotif === 0 ? !n.completada : n.completada));

  return (
    <Box sx={{ width: '100%', minHeight: '100%', p: 3, boxSizing: 'border-box' }}>
      {/* 1. MÉTRICAS REALES */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card elevation={0} sx={{ border: '1px solid #e0e0e0', borderTop: '4px solid #d32f2f', borderRadius: 0 }}>
            <CardContent>
              <Typography color="text.secondary" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <BugReportIcon color="error" /> Incidentes Activos
              </Typography>
              <Typography variant="h3" sx={{ fontWeight: 'bold' }}>
                {metricas.incidentesActivos}
              </Typography>
              <Typography variant="body2" sx={{ mt: 1, color: 'text.secondary' }}>
                {metricas.incidentesCriticos} con severidad Alta o Crítica.
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <Card elevation={0} sx={{ border: '1px solid #e0e0e0', borderTop: '4px solid #2e7d32', borderRadius: 0 }}>
            <CardContent>
              <Typography color="text.secondary" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <CheckCircleIcon color="success" /> Cumplimiento de Controles
              </Typography>
              <Typography variant="h3" sx={{ fontWeight: 'bold' }}>
                {metricas.porcentajeControles}%
              </Typography>
              <Typography variant="body2" sx={{ mt: 1, color: 'text.secondary' }}>
                Calculado sobre {metricas.totalControles} controles registrados.
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <Card elevation={0} sx={{ border: '1px solid #e0e0e0', borderTop: '4px solid #0288d1', borderRadius: 0 }}>
            <CardContent>
              <Typography color="text.secondary" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <GavelIcon color="info" /> Fuentes y Normas Vigentes
              </Typography>
              <Typography variant="h3" sx={{ fontWeight: 'bold' }}>
                {metricas.normasVigentes}
              </Typography>
              <Typography variant="body2" sx={{ mt: 1, color: 'text.secondary' }}>
                Leyes oficiales y políticas internas activas.
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* 2. BANDEJA DE NOTIFICACIONES Y TAREAS ASIGNADAS */}
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, lg: 7 }}>
          <Card elevation={0} sx={{ border: '1px solid #e0e0e0', borderRadius: 0, height: '100%' }}>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                <Typography variant="h6" color="primary" sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 'bold' }}>
                  <AssignmentTurnedInIcon /> Notificaciones y Eventos Asignados
                </Typography>
                <Button
                  variant="contained"
                  size="small"
                  startIcon={<AddTaskIcon />}
                  onClick={() => setModalCrear(true)}
                  sx={{ borderRadius: 0 }}
                >
                  Asignar Evento
                </Button>
              </Box>

              <Tabs value={tabNotif} onChange={(_e, v) => setTabNotif(v)} sx={{ mb: 2, borderBottom: '1px solid #e0e0e0' }}>
                <Tab label={`Pendientes (${notificaciones.filter((n) => !n.completada).length})`} sx={{ fontWeight: 'bold' }} />
                <Tab label={`Revisadas / Completadas (${notificaciones.filter((n) => n.completada).length})`} sx={{ fontWeight: 'bold' }} />
              </Tabs>

              {notifFiltradas.length === 0 ? (
                <Alert severity="info" sx={{ borderRadius: 0 }}>
                  {tabNotif === 0
                    ? 'No tienes notificaciones o eventos pendientes asignados.'
                    : 'Aún no hay eventos marcados como completados.'}
                </Alert>
              ) : (
                <List disablePadding>
                  {notifFiltradas.map((notif, idx) => (
                    <Box key={notif.id}>
                      <ListItem
                        sx={{
                          px: 1,
                          py: 1.5,
                          flexDirection: { xs: 'column', sm: 'row' },
                          alignItems: { xs: 'flex-start', sm: 'center' },
                          gap: 2,
                        }}
                      >
                        <ListItemText
                          primary={
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                              <Typography variant="body1" sx={{ fontWeight: 'bold' }}>
                                {notif.titulo}
                              </Typography>
                              <Chip label={notif.modulo} size="small" color="primary" variant="outlined" sx={{ borderRadius: 0 }} />
                            </Box>
                          }
                          secondary={
                            <Box sx={{ mt: 0.5 }}>
                              {notif.descripcion && (
                                <Typography variant="body2" color="text.secondary">
                                  {notif.descripcion}
                                </Typography>
                              )}
                              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                                Asignado a: <strong>{notif.usuario?.nombre || 'Usuario'}</strong> •{' '}
                                {new Date(notif.fechaCreacion).toLocaleString('es-CL')}
                              </Typography>
                              {notif.completada && notif.notaCompletacion && (
                                <Box sx={{ mt: 1, p: 1, bgcolor: '#f1f8e9', borderLeft: '3px solid #2e7d32' }}>
                                  <Typography variant="caption" sx={{ color: '#1b5e20' }}>
                                    <strong>Nota de cierre:</strong> {notif.notaCompletacion}
                                  </Typography>
                                </Box>
                              )}
                            </Box>
                          }
                        />

                        <Box sx={{ display: 'flex', gap: 1, flexShrink: 0 }}>
                          <Button
                            size="small"
                            variant="outlined"
                            endIcon={<OpenInNewIcon />}
                            onClick={() => navigate(notif.rutaDestino)}
                            sx={{ borderRadius: 0 }}
                          >
                            Ir
                          </Button>
                          {!notif.completada && (
                            <Button
                              size="small"
                              variant="contained"
                              color="success"
                              startIcon={<CheckCircleIcon />}
                              onClick={() => abrirModalCompletar(notif)}
                              sx={{ borderRadius: 0 }}
                            >
                              Completar
                            </Button>
                          )}
                        </Box>
                      </ListItem>
                      {idx < notifFiltradas.length - 1 && <Divider />}
                    </Box>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* 3. ACTIVIDAD RECIENTE REAL DESDE AUDITLOG */}
        <Grid size={{ xs: 12, lg: 5 }}>
          <Card elevation={0} sx={{ border: '1px solid #e0e0e0', borderRadius: 0, height: '100%' }}>
            <CardContent>
              <Typography variant="h6" color="primary" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1, fontWeight: 'bold' }}>
                <HistoryIcon /> Actividad Reciente del Sistema
              </Typography>
              <Divider sx={{ mb: 1 }} />
              {logsRecientes.length === 0 ? (
                <Typography variant="body2" color="text.secondary" sx={{ py: 3, textAlign: 'center' }}>
                  No hay registros de actividad recientes.
                </Typography>
              ) : (
                <List disablePadding>
                  {logsRecientes.map((log, idx) => (
                    <Box key={log.id}>
                      <ListItem sx={{ px: 0, py: 1.5 }}>
                        <ListItemIcon sx={{ minWidth: 36 }}>
                          <HistoryIcon color="action" fontSize="small" />
                        </ListItemIcon>
                        <ListItemText
                          primary={<Typography variant="body2" sx={{ fontWeight: 500 }}>{log.accion}</Typography>}
                          secondary={
                            <Typography variant="caption" color="text.secondary">
                              {new Date(log.timestamp).toLocaleString('es-CL')} — {log.usuario?.nombre || 'Sistema'}
                            </Typography>
                          }
                        />
                        <Chip label={log.entidadTipo} size="small" sx={{ borderRadius: 0, ml: 1 }} />
                      </ListItem>
                      {idx < logsRecientes.length - 1 && <Divider />}
                    </Box>
                  ))}
                </List>
              )}
              {puedeVerAuditorias && (
                <Box sx={{ textAlign: 'center', mt: 2 }}>
                  <Button variant="outlined" size="small" onClick={() => navigate('/auditorias')} sx={{ borderRadius: 0 }}>
                    Ver Registro Completo de Auditorías
                  </Button>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* MODAL: MARCAR NOTIFICACIÓN COMO COMPLETADA CON NOTA */}
      <Dialog
        open={modalCompletar}
        onClose={() => setModalCompletar(false)}
        maxWidth="sm"
        fullWidth
        sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}
      >
        <DialogTitle sx={{ bgcolor: '#2e7d32', color: 'white' }}>
          Marcar Evento como Revisado y Completado
        </DialogTitle>
        <DialogContent sx={{ mt: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Typography variant="body2">
            <strong>Evento:</strong> {notifSeleccionada?.titulo}
          </Typography>
          <TextField
            label="Nota asociada a la completación"
            fullWidth
            multiline
            rows={3}
            value={notaCompletacion}
            onChange={(e) => setNotaCompletacion(e.target.value)}
            placeholder="Describe las acciones realizadas o la evidencia verificada..."
            slotProps={{ input: { sx: { borderRadius: 0 } } }}
          />
        </DialogContent>
        <DialogActions sx={{ p: 2, bgcolor: '#f5f5f5' }}>
          <Button onClick={() => setModalCompletar(false)} color="inherit" sx={{ borderRadius: 0 }}>
            Cancelar
          </Button>
          <Button onClick={confirmarCompletar} variant="contained" color="success" sx={{ borderRadius: 0 }}>
            Confirmar Completación
          </Button>
        </DialogActions>
      </Dialog>

      {/* MODAL: ASIGNAR NUEVA NOTIFICACIÓN / EVENTO */}
      <Dialog
        open={modalCrear}
        onClose={() => setModalCrear(false)}
        maxWidth="sm"
        fullWidth
        sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}
      >
        <DialogTitle sx={{ bgcolor: '#101F33', color: 'white' }}>
          Asignar Evento / Notificación a Usuario
        </DialogTitle>
        <DialogContent sx={{ mt: 2, display: 'flex', flexDirection: 'column', gap: 2.5 }}>
          <TextField
            label="Título del Evento o Tarea"
            fullWidth
            value={formNotif.titulo}
            onChange={(e) => setFormNotif({ ...formNotif, titulo: e.target.value })}
            slotProps={{ input: { sx: { borderRadius: 0 } } }}
          />
          <TextField
            label="Detalle o Instrucciones"
            fullWidth
            multiline
            rows={2}
            value={formNotif.descripcion}
            onChange={(e) => setFormNotif({ ...formNotif, descripcion: e.target.value })}
            slotProps={{ input: { sx: { borderRadius: 0 } } }}
          />
          <Box sx={{ display: 'flex', gap: 2 }}>
            <TextField
              select
              label="Usuario Asignado"
              fullWidth
              value={formNotif.usuarioId}
              onChange={(e) => setFormNotif({ ...formNotif, usuarioId: e.target.value })}
              slotProps={{ input: { sx: { borderRadius: 0 } } }}
            >
              {usuarios.map((u) => (
                <MenuItem key={u.id} value={String(u.id)}>
                  {u.nombre}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Módulo Asociado"
              fullWidth
              value={formNotif.modulo}
              onChange={(e) => handleModuloChange(e.target.value)}
              slotProps={{ input: { sx: { borderRadius: 0 } } }}
            >
              {['Fuentes', 'Seguimiento', 'Incidentes', 'Usuarios', 'Auditorías'].map((mod) => (
                <MenuItem key={mod} value={mod}>
                  {mod}
                </MenuItem>
              ))}
            </TextField>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2, bgcolor: '#f5f5f5' }}>
          <Button onClick={() => setModalCrear(false)} color="inherit" sx={{ borderRadius: 0 }}>
            Cancelar
          </Button>
          <Button
            onClick={crearNotificacion}
            variant="contained"
            color="primary"
            disabled={!formNotif.titulo.trim() || !formNotif.usuarioId}
            sx={{ borderRadius: 0 }}
          >
            Asignar Notificación
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}