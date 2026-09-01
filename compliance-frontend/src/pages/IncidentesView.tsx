import React, { useState } from 'react';
import { 
  Box, 
  Paper, 
  Typography, 
  TextField, 
  Button, 
  MenuItem, 
  FormControlLabel, 
  Checkbox, 
  Divider 
} from '@mui/material';
import Grid from '@mui/material/Grid';
import SendIcon from '@mui/icons-material/Send';
import SecurityIcon from '@mui/icons-material/Security';

const TIPOS_INCIDENTE = [
  'Ransomware (Secuestro de datos)',
  'Ataque DDoS (Denegación de Servicio)',
  'Exfiltración de Datos Personales',
  'Phishing / Suplantación de Identidad',
  'Vulneración de Infraestructura Crítica'
];

export default function IncidentesView() {
  const [esEsencial, setEsEsencial] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    alert('Incidente reportado exitosamente a la base de datos (Simulación)');
  };

  return (
    <Box sx={{ maxWidth: 1000, margin: 'auto' }}>
      <Paper elevation={2} sx={{ p: 4 }}>
        <Typography variant="h5" color="primary" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <SecurityIcon /> Formulario Oficial de Reporte a la ANCI
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 4 }}>
          Complete este formulario para notificar a la Agencia Nacional de Ciberseguridad sobre eventos que comprometan la seguridad de la información.
        </Typography>

        <form onSubmit={handleSubmit}>
          <Grid container spacing={3}>
            {/* Fila 1: Datos Básicos */}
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

            {/* Fila 2: Fecha y Servicios Esenciales */}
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
                label="¿Afecta la provisión de Servicios Esenciales?"
              />
            </Grid>

            <Grid size={{ xs: 12 }}>
              <Divider sx={{ my: 1 }} />
            </Grid>

            {/* Fila 3: Mitigación e Impacto */}
            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                multiline
                rows={3}
                label="Descripción del impacto y sistemas afectados"
                placeholder="Describa cómo el incidente ha degradado el servicio..."
                required
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                multiline
                rows={3}
                label="Medidas de mitigación aplicadas"
                placeholder="Describa las acciones para mitigar sus efectos e impactos y contribuir a la estabilización de los servicios..."
                required
              />
            </Grid>

            {/* Fila 4: Indicadores de Compromiso */}
            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                multiline
                rows={2}
                label="Indicadores de Compromiso (IoC)"
                placeholder="Ej: IPs sospechosas, dominios, hashes de malware detectados..."
                helperText="Información técnica vital para la red de intercambio de amenazas."
              />
            </Grid>

            {/* Botón de envío */}
            <Grid size={{ xs: 12 }} sx={{ textAlign: 'right', mt: 2 }}>
              <Button type="submit" variant="contained" color="primary" size="large" startIcon={<SendIcon />}>
                Registrar y Enviar Reporte
              </Button>
            </Grid>
          </Grid>
        </form>
      </Paper>
    </Box>
  );
}