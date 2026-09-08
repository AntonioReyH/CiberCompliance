import { useState } from 'react';
import { 
  Box, Paper, Typography, TextField, Button, MenuItem, 
  FormControlLabel, Checkbox, Divider, Alert, Table, 
  TableBody, TableCell, TableContainer, TableHead, TableRow, 
  Chip, IconButton, Tooltip
} from '@mui/material';
import Grid from '@mui/material/Grid';
import SendIcon from '@mui/icons-material/Send';
import SecurityIcon from '@mui/icons-material/Security';
import RadarIcon from '@mui/icons-material/Radar';
import FingerprintIcon from '@mui/icons-material/Fingerprint';
import AddIcon from '@mui/icons-material/Add';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import VisibilityIcon from '@mui/icons-material/Visibility';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';

// Categorías extraídas de la normativa legal
const TIPOS_INCIDENTE = [
  'Ejecución no autorizada de código',
  'Ataque DDoS (Denegación de Servicio)',
  'Exfiltración y/o exposición de datos',
  'Intrusión / Compromiso de cuentas',
  'Vulneración de Infraestructura Crítica'
];

// Interfaz para la tabla de incidentes recientes
interface IncidenteReciente {
  id: string;
  titulo: string;
  fecha: string;
  peligrosidad: 'Crítico' | 'Muy Alto' | 'Alto' | 'Medio' | 'Bajo';
  estado: 'En Mitigación' | 'Reportado' | 'Análisis Forense';
  alertaCmf: boolean;
}

const INCIDENTES_MOCK: IncidenteReciente[] = [
  { id: 'INC-2026-089', titulo: 'Intento de acceso con vulneración de credenciales', fecha: '2026-09-08 05:15', peligrosidad: 'Medio', estado: 'En Mitigación', alertaCmf: false },
  { id: 'INC-2026-088', titulo: 'Ataque de amplificación DNS/NTP a nodo central', fecha: '2026-09-07 23:40', peligrosidad: 'Alto', estado: 'Análisis Forense', alertaCmf: true },
  { id: 'INC-2026-087', titulo: 'Distribución de malware en red interna', peligrosidad: 'Crítico', fecha: '2026-09-05 14:20', estado: 'Reportado', alertaCmf: true },
];

export default function IncidentesView() {
  // ESTADO QUE CONTROLA QUÉ PANTALLA SE VE
  const [vistaActiva, setVistaActiva] = useState<'lista' | 'formulario'>('lista');
  const [esEsencial, setEsEsencial] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    alert('Incidente y metadata de trazabilidad reportados exitosamente (Simulación).');
    setVistaActiva('lista'); // Vuelve a la lista tras enviar
  };

  const getPeligrosidadColor = (nivel: IncidenteReciente['peligrosidad']) => {
    switch (nivel) {
      case 'Crítico': return 'error';
      case 'Muy Alto': return 'error';
      case 'Alto': return 'warning';
      case 'Medio': return 'info';
      case 'Bajo': return 'success';
      default: return 'default';
    }
  };

  return (
    <Box sx={{ width: '100%' }}>
      <Paper elevation={2} sx={{ p: 4, width: '100%' }}>
        
        {/* --- CABECERA DINÁMICA DE LA VISTA --- */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
          <Box>
            <Typography variant="h5" color="primary" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <SecurityIcon /> 
              {vistaActiva === 'lista' ? 'Monitor de Eventos e Incidentes' : 'Registro de Nuevo Incidente'}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {vistaActiva === 'lista' 
                ? 'Monitoreo continuo y trazabilidad de ciberataques reportados.' 
                : 'Formulario forense para notificación a la ANCI y CMF.'}
            </Typography>
          </Box>
          
          {/* BOTÓN SUPERIOR QUE ALTERNA LAS VISTAS */}
          {vistaActiva === 'lista' ? (
            <Button 
              variant="contained" 
              color="error" 
              startIcon={<AddIcon />}
              onClick={() => setVistaActiva('formulario')}
            >
              Registrar Nuevo Incidente
            </Button>
          ) : (
            <Button 
              variant="outlined" 
              startIcon={<ArrowBackIcon />}
              onClick={() => setVistaActiva('lista')}
            >
              Volver al Historial
            </Button>
          )}
        </Box>

        <Divider sx={{ mb: 4 }} />

        {/* =========================================
            VISTA 1: LISTA DE INCIDENTES RECIENTES
        ============================================= */}
        {vistaActiva === 'lista' && (
          <Box>
            <Alert severity="info" sx={{ mb: 3 }}>
              Se deben analizar los eventos para comprender los objetivos y métodos de ataque empleados, correlacionando datos de múltiples fuentes.
            </Alert>
            
            <TableContainer variant="outlined" component={Paper}>
              <Table aria-label="Tabla de incidentes">
                <TableHead sx={{ bgcolor: 'rgba(0, 0, 0, 0.04)' }}>
                  <TableRow>
                    <TableCell><strong>ID</strong></TableCell>
                    <TableCell><strong>Descripción / Título</strong></TableCell>
                    <TableCell><strong>Fecha Detección</strong></TableCell>
                    <TableCell><strong>Peligrosidad</strong></TableCell>
                    <TableCell><strong>Estado</strong></TableCell>
                    <TableCell align="center"><strong>Acciones</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {INCIDENTES_MOCK.map((inc) => (
                    <TableRow key={inc.id} hover>
                      <TableCell sx={{ fontWeight: 'bold' }}>{inc.id}</TableCell>
                      <TableCell>
                        {inc.titulo}
                        {/* Alerta si requiere reporte inmediato a la CMF (Plazo 30 min) */}
                        {inc.alertaCmf && (
                          <Tooltip title="Requiere reporte en plazo máximo de 30 minutos a la CMF">
                            <WarningAmberIcon color="warning" sx={{ fontSize: 16, ml: 1, verticalAlign: 'middle' }} />
                          </Tooltip>
                        )}
                      </TableCell>
                      <TableCell>{inc.fecha}</TableCell>
                      <TableCell>
                        <Chip label={inc.peligrosidad} color={getPeligrosidadColor(inc.peligrosidad)} size="small" />
                      </TableCell>
                      <TableCell>{inc.estado}</TableCell>
                      <TableCell align="center">
                        <Tooltip title="Ver Trazabilidad Completa">
                          <IconButton size="small" color="primary">
                            <VisibilityIcon />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        )}

        {/* =========================================
            VISTA 2: FORMULARIO FORENSE DE REGISTRO
        ============================================= */}
        {vistaActiva === 'formulario' && (
          <form onSubmit={handleSubmit}>
            <Grid container spacing={3}>
              
              {/* --- SECCIÓN 1: DATOS GENERALES --- */}
              <Grid size={{ xs: 12 }}>
                <Typography variant="subtitle1" color="primary" sx={{ fontWeight: 'bold', mt: 1 }}>
                  1. Clasificación del Incidente
                </Typography>
                <Divider sx={{ mb: 2 }} />
              </Grid>

              <Grid size={{ xs: 12, md: 8 }}>
                <TextField fullWidth label="Título breve del incidente" variant="outlined" required />
              </Grid>
              <Grid size={{ xs: 12, md: 4 }}>
                <TextField
                  fullWidth
                  select
                  label="Tipo de Incidente"
                  defaultValue={TIPOS_INCIDENTE[0]}
                >
                  {TIPOS_INCIDENTE.map((tipo) => (
                    <MenuItem key={tipo} value={tipo}>
                      {tipo}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>

              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  label="Fecha y hora de detección"
                  type="datetime-local"
                  slotProps={{ inputLabel: { shrink: true } }}
                  required
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }} sx={{ display: 'flex', alignItems: 'center' }}>
                <FormControlLabel
                  control={
                    <Checkbox 
                      checked={esEsencial} 
                      onChange={(e) => setEsEsencial(e.target.checked)} 
                      color="error" 
                    />
                  }
                  label="¿Afecta la provisión de Servicios Esenciales u OIV?"
                />
              </Grid>

              {/* --- SECCIÓN 2: TRAZABILIDAD DEL ATAQUE --- */}
              <Grid size={{ xs: 12 }}>
                <Typography variant="subtitle1" color="primary" sx={{ fontWeight: 'bold', mt: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <RadarIcon fontSize="small" /> 2. Trazabilidad del Origen (Atacante / Vector)
                </Typography>
                <Divider sx={{ mb: 2 }} />
              </Grid>

              <Grid size={{ xs: 12, md: 4 }}>
                <TextField fullWidth label="Dirección IP de Origen (Atacante)" placeholder="Ej: 192.168.1.100" />
              </Grid>
              <Grid size={{ xs: 12, md: 4 }}>
                <TextField fullWidth label="Ubicación Geográfica Estimada" placeholder="Ej: Santiago, Chile / ASN 12345" />
              </Grid>
              <Grid size={{ xs: 12, md: 4 }}>
                <TextField fullWidth label="Cuenta/Usuario Comprometido" placeholder="Ej: admin_db" />
              </Grid>
              
              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  multiline
                  rows={2}
                  label="Indicadores de Compromiso Adicionales (IoC)"
                  placeholder="Hashes de malware, dominios maliciosos, URLs de phishing..."
                />
              </Grid>

              {/* --- SECCIÓN 3: IMPACTO Y MITIGACIÓN --- */}
              <Grid size={{ xs: 12 }}>
                <Typography variant="subtitle1" color="primary" sx={{ fontWeight: 'bold', mt: 2 }}>
                  3. Impacto y Respuesta
                </Typography>
                <Divider sx={{ mb: 2 }} />
              </Grid>

              <Grid size={{ xs: 12, md: 6 }}>
                <TextField fullWidth multiline rows={3} label="Descripción del impacto y sistemas afectados" required />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField fullWidth multiline rows={3} label="Medidas de mitigación aplicadas" required />
              </Grid>

              {/* --- SECCIÓN 4: METADATA DEL SISTEMA (Trazabilidad del Reportador) --- */}
              <Grid size={{ xs: 12 }}>
                <Alert severity="info" icon={<FingerprintIcon />} sx={{ mt: 2 }}>
                  <strong>Registro de Auditoría de Sesión (Automático):</strong> Este reporte quedará sellado bajo el usuario <strong>Admin_Sistema (ID: USR-001)</strong>. 
                  <br />IP de conexión actual: <strong>190.164.2.15</strong> | Geoubicación: <strong>Santiago, CL</strong> | Timestamp: <strong>{new Date().toLocaleString('es-CL')}</strong>.
                </Alert>
              </Grid>

              {/* Botón de envío */}
              <Grid size={{ xs: 12 }} sx={{ textAlign: 'right', mt: 2 }}>
                <Button type="submit" variant="contained" color="primary" size="large" startIcon={<SendIcon />}>
                  Firmar y Registrar Incidente
                </Button>
              </Grid>

            </Grid>
          </form>
        )}

      </Paper>
    </Box>
  );
}