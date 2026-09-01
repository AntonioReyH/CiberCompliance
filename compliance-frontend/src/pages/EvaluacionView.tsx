import { useState } from 'react';
import { 
  Box, 
  Paper, 
  Typography, 
  Table, 
  TableBody, 
  TableCell, 
  TableContainer, 
  TableHead, 
  TableRow,
  MenuItem,
  TextField,
  Button,
  Alert
} from '@mui/material';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import SaveIcon from '@mui/icons-material/Save';

// Escala oficial de la CMF extraída de la normativa
const ESCALA_CMF = [
  'Observado',
  'Ampliamente observado',
  'Parcialmente observado',
  'No observado',
  'N/A'
];

// Requisitos de ejemplo basados en la Ley Marco y directivas
const REQUISITOS_BASE = [
  { id: 'ART-05', texto: 'Contar con un Encargado de Ciberseguridad formalmente designado.' },
  { id: 'ART-09', texto: 'Implementar un sistema de registro de logs centralizado y auditable.' },
  { id: 'ART-12', texto: 'Ejecutar planes de concientización y formación ciudadana en ciberseguridad.' },
];

export default function EvaluacionView() {
  const [evaluaciones, setEvaluaciones] = useState<{ [key: string]: { estado: string, justificacion: string } }>({});
  const [guardado, setGuardado] = useState(false);

  const handleEstadoChange = (id: string, nuevoEstado: string) => {
    setEvaluaciones(prev => ({
      ...prev,
      [id]: { ...prev[id], estado: nuevoEstado, justificacion: prev[id]?.justificacion || '' }
    }));
    setGuardado(false);
  };

  const handleJustificacionChange = (id: string, texto: string) => {
    setEvaluaciones(prev => ({
      ...prev,
      [id]: { ...prev[id], justificacion: texto }
    }));
    setGuardado(false);
  };

  const guardarEvaluacion = () => {
    // Validación legal: Si es N/A, DEBE tener justificación
    for (const req of REQUISITOS_BASE) {
      const evalActual = evaluaciones[req.id];
      if (evalActual?.estado === 'N/A' && !evalActual?.justificacion.trim()) {
        alert(`Error: La CMF exige proporcionar una justificación suficiente cuando se selecciona "N/A" para el requisito ${req.id}.`);
        return;
      }
    }
    setGuardado(true);
  };

  return (
    <Box sx={{ maxWidth: 1200, margin: 'auto' }}>
      <Paper elevation={2} sx={{ p: 4 }}>
        <Typography variant="h5" color="primary" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <FactCheckIcon /> Autoevaluación de Cumplimiento (Estándar CMF)
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Califique el nivel de implementación de cada principio en la institución. Nota: Si determina que la calificación no es aplicable (N/A), debe proporcionar una justificación obligatoria.
        </Typography>

        {guardado && <Alert severity="success" sx={{ mb: 3 }}>Evaluación guardada exitosamente. Lista para exportar a la auditoría.</Alert>}

        <TableContainer component={Paper} variant="outlined">
          <Table aria-label="Tabla de autoevaluación">
            <TableHead sx={{ bgcolor: 'rgba(0, 0, 0, 0.04)' }}>
              <TableRow>
                <TableCell width="15%"><strong>ID Control</strong></TableCell>
                <TableCell width="35%"><strong>Requisito Normativo</strong></TableCell>
                <TableCell width="25%"><strong>Nivel de Cumplimiento</strong></TableCell>
                <TableCell width="25%"><strong>Justificación / Notas</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {REQUISITOS_BASE.map((req) => (
                <TableRow key={req.id}>
                  <TableCell>{req.id}</TableCell>
                  <TableCell>{req.texto}</TableCell>
                  <TableCell>
                    <TextField
                      select
                      fullWidth
                      size="small"
                      value={evaluaciones[req.id]?.estado || ''}
                      onChange={(e) => handleEstadoChange(req.id, e.target.value)}
                      label="Seleccione..."
                    >
                      {ESCALA_CMF.map((estado) => (
                        <MenuItem key={estado} value={estado}>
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
                      placeholder={evaluaciones[req.id]?.estado === 'N/A' ? "Obligatorio para N/A" : "Opcional"}
                      value={evaluaciones[req.id]?.justificacion || ''}
                      onChange={(e) => handleJustificacionChange(req.id, e.target.value)}
                      error={evaluaciones[req.id]?.estado === 'N/A' && !evaluaciones[req.id]?.justificacion.trim()}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>

        <Box sx={{ mt: 4, display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
          <Button variant="outlined" color="inherit">
            Exportar PDF
          </Button>
          <Button variant="contained" color="primary" startIcon={<SaveIcon />} onClick={guardarEvaluacion}>
            Guardar Evaluación
          </Button>
        </Box>
      </Paper>
    </Box>
  );
}