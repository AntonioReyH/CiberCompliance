import { useState } from 'react';
import { 
  Box, Paper, Typography, Table, TableBody, TableCell, 
  TableContainer, TableHead, TableRow, MenuItem, TextField, 
  Button, Alert, IconButton, Tooltip, Chip, Divider, Drawer, 
  List, ListItem, ListItemIcon, ListItemText 
} from '@mui/material';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import SaveIcon from '@mui/icons-material/Save';
import AddCircleIcon from '@mui/icons-material/AddCircle';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import ManageSearchIcon from '@mui/icons-material/ManageSearch';
import HistoryIcon from '@mui/icons-material/History';
import AssignmentTurnedInIcon from '@mui/icons-material/AssignmentTurnedIn';

// Escala de Madurez Estándar
const ESCALA_ESTANDAR = [
  'Observado',
  'Ampliamente observado',
  'Parcialmente observado',
  'No observado',
  'N/A'
];

interface LogItem {
  fecha: string;
  usuario: string;
  accion: string;
}

interface Requisito {
  id: string;
  texto: string;
  origen: 'Normativo' | 'Personalizado (Empresa)';
  logs: LogItem[];
}

const REQUISITOS_INICIALES: Requisito[] = [
  { 
    id: 'ART-05', texto: 'Contar con un Encargado de Ciberseguridad formalmente designado.', 
    origen: 'Normativo', 
    logs: [{ fecha: '2026-09-10 10:00', usuario: 'Admin_Sistema', accion: 'Requisito base importado' }]
  },
  { 
    id: 'ART-09', texto: 'Implementar un sistema de registro de logs centralizado y auditable.', 
    origen: 'Normativo',
    logs: [{ fecha: '2026-09-10 10:00', usuario: 'Admin_Sistema', accion: 'Requisito base importado' }]
  },
];

export default function EvaluacionView() {
  const [requisitos, setRequisitos] = useState<Requisito[]>(REQUISITOS_INICIALES);
  const [evaluaciones, setEvaluaciones] = useState<{ 
    [key: string]: { estado: string, justificacion: string, proximaRevision: string, tieneEvidencia: boolean } 
  }>({});
  const [guardado, setGuardado] = useState(false);

  // Estados del Drawer (Logs)
  const [drawerAbierto, setDrawerAbierto] = useState(false);
  const [reqSeleccionado, setReqSeleccionado] = useState<Requisito | null>(null);

  const handleEvaluacionChange = (id: string, campo: string, valor: any) => {
    setEvaluaciones(prev => ({
      ...prev,
      [id]: { 
        ...prev[id], 
        [campo]: valor,
        estado: campo === 'estado' ? valor : prev[id]?.estado || '',
        justificacion: campo === 'justificacion' ? valor : prev[id]?.justificacion || '',
        proximaRevision: campo === 'proximaRevision' ? valor : prev[id]?.proximaRevision || '',
        tieneEvidencia: campo === 'tieneEvidencia' ? valor : prev[id]?.tieneEvidencia || false,
      }
    }));
    setGuardado(false);
  };

  const agregarRequisitoPersonalizado = () => {
    const nuevoId = `PERS-${Math.floor(Math.random() * 1000)}`;
    const fechaActual = new Date().toLocaleString('es-CL');
    setRequisitos([...requisitos, { 
      id: nuevoId, 
      texto: 'Haga clic para editar el nuevo control interno...', 
      origen: 'Personalizado (Empresa)',
      logs: [{ fecha: fechaActual, usuario: 'Admin_Sistema', accion: 'Control personalizado añadido al formulario' }]
    }]);
  };

  const guardarEvaluacion = () => {
    // Validación Estándar
    for (const req of requisitos) {
      const evalActual = evaluaciones[req.id];
      if (evalActual?.estado === 'N/A' && !evalActual?.justificacion?.trim()) {
        alert(`Error normativo: El estándar exige proporcionar una justificación obligatoria cuando se selecciona "N/A" para el control ${req.id}.`);
        return;
      }
    }

    // Registrar en los logs de cada ítem que fue modificado
    const fechaActual = new Date().toLocaleString('es-CL');
    const requisitosActualizados = requisitos.map(req => {
      const evalActual = evaluaciones[req.id];
      if (evalActual && evalActual.estado) {
        return {
          ...req,
          logs: [...req.logs, { fecha: fechaActual, usuario: 'Admin_Sistema', accion: `Evaluación guardada: ${evalActual.estado}` }]
        };
      }
      return req;
    });

    setRequisitos(requisitosActualizados);
    setGuardado(true);
  };

  return (
    <Box sx={{ width: '100%' }}>
      <Paper elevation={2} sx={{ p: 4, width: '100%' }}>
        
        {/* Cabecera */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
          <Box>
            <Typography variant="h5" color="primary" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <FactCheckIcon /> Formulario Interno de Cumplimiento
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Validación de reglas y controles con trazabilidad estricta por cada ítem evaluado.
            </Typography>
          </Box>
          <Button 
            variant="outlined" 
            color="secondary" 
            startIcon={<AddCircleIcon />}
            onClick={agregarRequisitoPersonalizado}
          >
            Añadir Control Personalizado
          </Button>
        </Box>

        {guardado && <Alert severity="success" sx={{ mb: 3 }}>Evaluación guardada exitosamente. Las interacciones han sido registradas en la auditoría.</Alert>}

        {/* Tabla Dinámica */}
        <TableContainer component={Paper} variant="outlined" sx={{ overflowX: 'auto' }}>
          <Table aria-label="Tabla de autoevaluación" size="small">
            <TableHead sx={{ bgcolor: 'rgba(0, 0, 0, 0.04)' }}>
              <TableRow>
                <TableCell width="10%"><strong>Origen / ID</strong></TableCell>
                <TableCell width="25%"><strong>Regla a Evaluar</strong></TableCell>
                <TableCell width="20%"><strong>Nivel de Madurez</strong></TableCell>
                <TableCell width="20%"><strong>Justificación</strong></TableCell>
                <TableCell width="15%"><strong>Próxima Revisión</strong></TableCell>
                <TableCell width="10%" align="center"><strong>Acciones</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {requisitos.map((req) => (
                <TableRow key={req.id}>
                  <TableCell>
                    <Chip 
                      label={req.id} 
                      size="small" 
                      color={req.origen === 'Normativo' ? 'primary' : 'default'} 
                      variant={req.origen === 'Normativo' ? 'filled' : 'outlined'}
                      sx={{ mb: 1 }}
                    />
                    <Typography variant="caption" sx={{ display: 'block' }} color="text.secondary">
                      {req.origen}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    {req.origen === 'Personalizado (Empresa)' ? (
                      <TextField
                        fullWidth
                        size="small"
                        multiline
                        defaultValue={req.texto}
                        variant="standard"
                        slotProps={{ input: { disableUnderline: true } }}
                        sx={{ bgcolor: 'rgba(0,0,0,0.02)', p: 1, borderRadius: 1 }}
                      />
                    ) : (
                      <Typography variant="body2">{req.texto}</Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    <TextField
                      select
                      fullWidth
                      size="small"
                      value={evaluaciones[req.id]?.estado || ''}
                      onChange={(e) => handleEvaluacionChange(req.id, 'estado', e.target.value)}
                      sx={{ '& .MuiInputBase-root': { fontSize: '0.85rem' } }}
                    >
                      {ESCALA_ESTANDAR.map((estado) => (
                        <MenuItem key={estado} value={estado} sx={{ fontSize: '0.85rem' }}>
                          {estado}
                        </MenuItem>
                      ))}
                    </TextField>
                  </TableCell>
                  <TableCell>
                    <TextField
                      fullWidth
                      size="small"
                      multiline
                      rows={2}
                      placeholder={evaluaciones[req.id]?.estado === 'N/A' ? "Motivo (Obligatorio)" : "Notas..."}
                      value={evaluaciones[req.id]?.justificacion || ''}
                      onChange={(e) => handleEvaluacionChange(req.id, 'justificacion', e.target.value)}
                      error={evaluaciones[req.id]?.estado === 'N/A' && !evaluaciones[req.id]?.justificacion?.trim()}
                      sx={{ '& .MuiInputBase-root': { fontSize: '0.85rem' } }}
                    />
                  </TableCell>
                  <TableCell>
                    <TextField
                      fullWidth
                      size="small"
                      type="date"
                      slotProps={{ inputLabel: { shrink: true }, input: { sx: { fontSize: '0.85rem' } } }}
                      value={evaluaciones[req.id]?.proximaRevision || ''}
                      onChange={(e) => handleEvaluacionChange(req.id, 'proximaRevision', e.target.value)}
                    />
                  </TableCell>
                  <TableCell align="center">
                    <Tooltip title={evaluaciones[req.id]?.tieneEvidencia ? "Evidencia Cargada" : "Subir Evidencia"}>
                      <IconButton 
                        color={evaluaciones[req.id]?.tieneEvidencia ? "success" : "default"}
                        onClick={() => handleEvaluacionChange(req.id, 'tieneEvidencia', true)}
                      >
                        <UploadFileIcon />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Ver Trazabilidad de la Evaluación">
                      <IconButton color="primary" onClick={() => { setReqSeleccionado(req); setDrawerAbierto(true); }}>
                        <ManageSearchIcon />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>

        <Box sx={{ mt: 4, display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
          <Button variant="outlined" color="inherit">
            Exportar Reporte
          </Button>
          <Button variant="contained" color="primary" startIcon={<SaveIcon />} onClick={guardarEvaluacion}>
            Guardar Evaluación
          </Button>
        </Box>
      </Paper>

      {/* DRAWER DE SEGUIMIENTO (LOGS POR REQUISITO) - MODO OSCURO */}
      <Drawer anchor="right" open={drawerAbierto} onClose={() => setDrawerAbierto(false)}>
        <Box sx={{ width: 400, p: 3, bgcolor: '#101F33', color: 'white', height: '100%' }}>
          {reqSeleccionado && (
            <>
              <Typography variant="h6" color="primary.light" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                <HistoryIcon /> Auditoría de Evaluación
              </Typography>
              <Chip label={reqSeleccionado.id} color="primary" sx={{ mb: 2 }} />
              <Typography variant="body2" sx={{ mb: 3 }}>
                <strong>Regla:</strong> {reqSeleccionado.texto}
              </Typography>
              
              <Divider sx={{ mb: 2, borderColor: 'rgba(255,255,255,0.2)' }} />
              <Typography variant="subtitle2" sx={{ mb: 2, color: 'rgba(255,255,255,0.7)' }}>
                Historial de Interacciones (Logs)
              </Typography>
              
              <List sx={{ bgcolor: 'rgba(255,255,255,0.05)', borderRadius: 1 }}>
                {reqSeleccionado.logs.map((log, idx) => (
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