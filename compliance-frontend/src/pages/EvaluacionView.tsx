import { useState } from 'react';
import { 
  Box, Paper, Typography, Table, TableBody, TableCell, 
  TableContainer, TableHead, TableRow, MenuItem, TextField, 
  Button, Alert, IconButton, Tooltip, Chip
} from '@mui/material';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import SaveIcon from '@mui/icons-material/Save';
import AddCircleIcon from '@mui/icons-material/AddCircle';
import UploadFileIcon from '@mui/icons-material/UploadFile';

// Escala de Madurez Estándar (Genérica para cualquier industria)
const ESCALA_ESTANDAR = [
  'Observado',
  'Ampliamente observado',
  'Parcialmente observado',
  'No observado',
  'N/A'
];

interface Requisito {
  id: string;
  texto: string;
  origen: 'Normativo' | 'Personalizado (Empresa)';
}

const REQUISITOS_INICIALES: Requisito[] = [
  { id: 'ART-05', texto: 'Contar con un Encargado de Ciberseguridad formalmente designado.', origen: 'Normativo' },
  { id: 'ART-09', texto: 'Implementar un sistema de registro de logs centralizado y auditable.', origen: 'Normativo' },
];

export default function EvaluacionView() {
  const [requisitos, setRequisitos] = useState<Requisito[]>(REQUISITOS_INICIALES);
  
  // Estado ampliado para manejar fechas de revisión y evidencias
  const [evaluaciones, setEvaluaciones] = useState<{ 
    [key: string]: { estado: string, justificacion: string, proximaRevision: string, tieneEvidencia: boolean } 
  }>({});
  const [guardado, setGuardado] = useState(false);

  // Funciones de actualización de estado
  const handleEvaluacionChange = (id: string, campo: string, valor: any) => {
    setEvaluaciones(prev => ({
      ...prev,
      [id]: { 
        ...prev[id], 
        [campo]: valor,
        // Mantener valores previos si no existen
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
    setRequisitos([...requisitos, { 
      id: nuevoId, 
      texto: 'Haga clic para editar el nuevo control interno...', 
      origen: 'Personalizado (Empresa)' 
    }]);
  };

  const guardarEvaluacion = () => {
    // Validación de negocio (Estándar Normativo)
    for (const req of requisitos) {
      const evalActual = evaluaciones[req.id];
      if (evalActual?.estado === 'N/A' && !evalActual?.justificacion?.trim()) {
        alert(`Error normativo: El estándar exige proporcionar una justificación obligatoria cuando se selecciona "N/A" para el control ${req.id}.`);
        return;
      }
    }
    setGuardado(true);
    // Aquí, en un sistema real, el "proximaRevision" alimentaría el motor de alertas del Dashboard.
  };

  return (
    <Box sx={{ width: '100%' }}>
      <Paper elevation={2} sx={{ p: 4, width: '100%' }}>
        
        {/* Cabecera */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
          <Box>
            <Typography variant="h5" color="primary" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <FactCheckIcon /> Matriz de Autoevaluación Continua
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Proceso flexible de evaluación. Cumple con la escala de madurez estándar y permite integrar flujos internos de mejora continua.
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

        {guardado && <Alert severity="success" sx={{ mb: 3 }}>Evaluación guardada. Las fechas de próxima revisión han sido programadas en el motor de alertas.</Alert>}

        {/* Tabla Dinámica */}
        <TableContainer component={Paper} variant="outlined" sx={{ overflowX: 'auto' }}>
          <Table aria-label="Tabla de autoevaluación" size="small">
            <TableHead sx={{ bgcolor: 'rgba(0, 0, 0, 0.04)' }}>
              <TableRow>
                <TableCell width="10%"><strong>Origen / ID</strong></TableCell>
                <TableCell width="30%"><strong>Control a Evaluar</strong></TableCell>
                <TableCell width="20%"><strong>Nivel de Madurez</strong></TableCell>
                <TableCell width="20%"><strong>Justificación</strong></TableCell>
                <TableCell width="15%"><strong>Próxima Revisión</strong></TableCell>
                <TableCell width="5%" align="center"><strong>Docs</strong></TableCell>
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
                      label="Agendar Revisión"
                      slotProps={{ inputLabel: { shrink: true } }}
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
    </Box>
  );
}