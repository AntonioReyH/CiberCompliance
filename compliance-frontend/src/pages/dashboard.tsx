// src/pages/Dashboard.tsx
import React, { useState } from 'react';
import { Button, Box, Typography, Container, Paper, Alert } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

export default function Dashboard() {
  const navigate = useNavigate();
  const username = localStorage.getItem('username');
  const role = localStorage.getItem('role_asignado');
  
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleLogout = () => {
    localStorage.clear();
    navigate('/');
  };

  // Llama a la ruta pública
  const probarLeyes = async () => {
    try {
      const response = await api.get('/leyes/marcos');
      setMensaje(response.data.mensaje);
      setError(null);
    } catch (err: any) {
      setError('Error al obtener leyes');
    }
  };

  // Llama a la ruta protegida por el Token y CASL
  const probarIncidente = async () => {
    try {
      const response = await api.post('/incidentes/reportar');
      setMensaje(response.data.mensaje);
      setError(null);
    } catch (err: any) {
      if (err.response?.status === 403) {
        setError('Acceso Denegado por CASL: Tu rol no tiene permisos para esto.');
      } else {
        setError('No autorizado. ¿Falta el token?');
      }
      setMensaje(null);
    }
  };

  return (
    <Container maxWidth="md">
      <Box sx={{ mt: 5 }}>
        <Paper elevation={3} sx={{ p: 4 }}>
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
            <Typography variant="h5">Panel de Control</Typography>
            <Button variant="outlined" color="error" onClick={handleLogout}>Cerrar Sesión</Button>
          </Box>
          
          <Typography variant="body1" mb={3}>
            Bienvenido, <strong>{username}</strong>. Tu rol actual es: <strong>{role}</strong>
          </Typography>

          {mensaje && <Alert severity="success" sx={{ mb: 2 }}>{mensaje}</Alert>}
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

          <Box display="flex" gap={2}>
            <Button variant="contained" onClick={probarLeyes}>
              Ver Ley Marco (Público)
            </Button>
            <Button variant="contained" color="warning" onClick={probarIncidente}>
              Reportar Incidente (Protegido CASL)
            </Button>
          </Box>
        </Paper>
      </Box>
    </Container>
  );
}