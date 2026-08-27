// src/pages/Login.tsx
import React, { useState } from 'react';
import { Button, TextField, Box, Typography, Container, Paper } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

export default function Login() {
  const [username, setUsername] = useState('');
  const [role, setRole] = useState('Admin_Sistema'); // Usamos el rol que definiste en CASL
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Llamamos a tu controlador NestJS
      const response = await api.post('/auth/login', { username, role });
      
      // Guardamos el token en el almacenamiento local del navegador
      localStorage.setItem('access_token', response.data.access_token);
      localStorage.setItem('role_asignado', response.data.role_asignado);
      localStorage.setItem('username', username);
      
      alert('Login exitoso');
      navigate('/dashboard'); // Redirigimos al sistema
    } catch (error) {
      console.error(error);
      alert('Error al iniciar sesión');
    }
  };

  return (
    <Container maxWidth="sm">
      <Box sx={{ mt: 10 }}>
        <Paper elevation={3} sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="h4" gutterBottom color="primary">
            CiberCompliance
          </Typography>
          <Typography variant="subtitle1" gutterBottom>
            Iniciar Sesión
          </Typography>
          
          <form onSubmit={handleLogin}>
            <TextField fullWidth label="Nombre de Usuario" variant="outlined" margin="normal" value={username} onChange={(e) => setUsername(e.target.value)} required />
            <TextField fullWidth label="Rol de Prueba (Ej: Admin_Sistema, Encargado_CSIRT)" variant="outlined" margin="normal" value={role} onChange={(e) => setRole(e.target.value)} required />
            
            <Button type="submit" fullWidth variant="contained" color="primary" sx={{ mt: 3, mb: 2 }}>
              Ingresar al Sistema
            </Button>
          </form>
        </Paper>
      </Box>
    </Container>
  );
}