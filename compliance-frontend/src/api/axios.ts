// src/api/axios.ts
import axios from 'axios';

// Creamos una instancia base apuntando a tu backend de NestJS
const api = axios.create({
  baseURL: 'http://localhost:3000/api', // La ruta base de tu app.controller.ts
});

// Interceptor: Antes de que salga cualquier petición, le inyectamos el Token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;