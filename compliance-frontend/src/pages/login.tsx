import React, { useState } from 'react';
import { Button, TextField, Box, Typography, Container, Paper, Alert } from '@mui/material';
import { useNavigate } from 'react-router-dom';

const API_BASE = `http://${window.location.hostname}:3001`;

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setErrorMsg(err.message || 'Credenciales inválidas o usuario inactivo.');
        return;
      }

      const data = await res.json();
      localStorage.setItem('access_token', data.access_token);
      localStorage.setItem('usuario_id', String(data.usuario_id));
      localStorage.setItem('username', data.username);
      localStorage.setItem('role_asignado', data.role_asignado);
      localStorage.setItem('capacidades', JSON.stringify(data.capacidades || []));

      navigate('/dashboard');
    } catch (error) {
      console.error(error);
      setErrorMsg('No se pudo conectar con el servidor de autenticación.');
    }
  };

  return (
    <Container maxWidth="sm">
      <Box sx={{ mt: 10 }}>
        <Paper elevation={3} sx={{ p: 4, textAlign: 'center', borderRadius: 0 }}>
          <Typography variant="h4" gutterBottom color="primary" sx={{ fontWeight: 'bold' }}>
            CiberCompliance
          </Typography>
          <Typography variant="subtitle1" color="text.secondary" gutterBottom>
            Iniciar Sesión
          </Typography>

          {errorMsg && (
            <Alert severity="error" sx={{ mb: 2, borderRadius: 0, textAlign: 'left' }}>
              {errorMsg}
            </Alert>
          )}

          <form onSubmit={handleLogin}>
            <TextField
              fullWidth
              label="Nombre de Usuario o Correo Electrónico"
              variant="outlined"
              margin="normal"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              slotProps={{ input: { sx: { borderRadius: 0 } } }}
            />
            <TextField
              fullWidth
              type="password"
              label="Contraseña"
              variant="outlined"
              margin="normal"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              slotProps={{ input: { sx: { borderRadius: 0 } } }}
            />

            <Button type="submit" fullWidth variant="contained" color="primary" sx={{ mt: 3, mb: 1, borderRadius: 0, py: 1.2 }}>
              Ingresar al Sistema
            </Button>
          </form>
        </Paper>
      </Box>
    </Container>
  );
}
