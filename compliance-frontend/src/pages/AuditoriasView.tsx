import { useState } from 'react';
import { 
  Box, Paper, Typography, Table, TableBody, TableCell, TableContainer, 
  TableHead, TableRow, Chip, TextField, InputAdornment, Button,
  Dialog, DialogTitle, DialogContent, DialogActions, MenuItem, Alert
} from '@mui/material';
import AssessmentIcon from '@mui/icons-material/Assessment';
import SearchIcon from '@mui/icons-material/Search';
import DownloadIcon from '@mui/icons-material/Download';
import DateRangeIcon from '@mui/icons-material/DateRange';

export default function AuditoriasView() {
  const [searchTerm, setSearchTerm] = useState('');
  
  // ESTADOS DEL MODAL DE EXPORTACIÓN
  const [modalExportAbierto, setModalExportAbierto] = useState(false);
  const [moduloExportar, setModuloExportar] = useState('Todos');
  const [periodoExportar, setPeriodoExportar] = useState('Todos'); // NUEVO: Filtro de tiempo

  const mockLogs = [
    { id: 1042, timestamp: '2026-09-24 14:10:05', usuario: 'Admin_Sistema', modulo: 'Controles DOC', accion: 'Evaluación actualizada a: Implementado en DOC-001' },
    { id: 1041, timestamp: '2026-09-24 13:45:12', usuario: 'SIEM_Auto', modulo: 'Incidentes', accion: 'Nuevo incidente detectado: INC-2026-001' },
    { id: 1040, timestamp: '2026-09-24 09:00:00', usuario: 'María González', modulo: 'Autenticación', accion: 'Inicio de sesión exitoso (MFA Validado)' }
  ];

  // OBTENER LISTA DE MÓDULOS ÚNICOS PARA EL FILTRO DEL SELECTOR
  const modulosDisponibles = ['Todos', ...Array.from(new Set(mockLogs.map(log => log.modulo)))];

  // FUNCIÓN PARA GENERAR Y DESCARGAR EL CSV FILTRADO
  const exportarCSV = () => {
    // 1. Filtrar los logs según módulo y período temporal
    const logsFiltrados = mockLogs.filter(log => {
      // Filtro por módulo
      const matchModulo = moduloExportar === 'Todos' || log.modulo === moduloExportar;

      // Filtro por período
      let matchPeriodo = true;
      if (periodoExportar !== 'Todos') {
        const logDate = new Date(log.timestamp);
        const hoy = new Date();
        const diffDias = (hoy.getTime() - logDate.getTime()) / (1000 * 3600 * 24);

        if (periodoExportar === '7dias') matchPeriodo = diffDias <= 7;
        else if (periodoExportar === '30dias') matchPeriodo = diffDias <= 30;
        else if (periodoExportar === '1ano') matchPeriodo = diffDias <= 365;
      }

      return matchModulo && matchPeriodo;
    });

    if (logsFiltrados.length === 0) {
      alert("No hay registros que coincidan con el módulo y período seleccionados.");
      return;
    }

    // 2. Preparar cabeceras y estructura de filas
    const cabeceras = ['ID Log', 'Timestamp', 'Usuario', 'Módulo', 'Acción'];
    const filas = logsFiltrados.map(log => [
      log.id,
      `"${log.timestamp}"`,
      `"${log.usuario}"`,
      `"${log.modulo}"`,
      `"${log.accion.replace(/"/g, '""')}"` // Escapamos las comillas dobles
    ]);

    // 3. Crear el contenido en texto plano separando por comas
    const contenidoCSV = [cabeceras.join(','), ...filas.map(f => f.join(','))].join('\n');

    // 4. Crear el archivo (Blob) y forzar la descarga en el navegador
    const blob = new Blob([contenidoCSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    // Nombre de archivo descriptivo
    const sufijoModulo = moduloExportar === 'Todos' ? 'completo' : moduloExportar.toLowerCase().replace(' ', '_');
    link.setAttribute('download', `auditoria_${sufijoModulo}_${periodoExportar}_${new Date().getTime()}.csv`);
    
    link.href = url;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Cerrar el modal
    setModalExportAbierto(false);
  };

  // FILTRO DE BÚSQUEDA RÁPIDA EN LA TABLA VISUAL
  const logsVisibles = mockLogs.filter(log => 
    log.accion.toLowerCase().includes(searchTerm.toLowerCase()) || 
    log.usuario.toLowerCase().includes(searchTerm.toLowerCase()) || 
    log.modulo.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Box sx={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Paper elevation={0} sx={{ p: 3, flexGrow: 1, borderRadius: 0, border: '1px solid #e0e0e0', display: 'flex', flexDirection: 'column' }}>
        
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
          <Box>
            <Typography variant="h5" color="primary" sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 'bold' }}>
              <AssessmentIcon sx={{ borderRadius: 0 }} /> Registro Global de Auditoría
            </Typography>
            <Typography variant="body2" color="text.secondary">Historial inmutable de todas las transacciones y accesos en el sistema.</Typography>
          </Box>
          <Button variant="outlined" color="primary" startIcon={<DownloadIcon />} onClick={() => setModalExportAbierto(true)} sx={{ borderRadius: 0 }}>
            Exportar Registro (CSV)
          </Button>
        </Box>

        <Box sx={{ display: 'flex', mb: 3 }}>
          <TextField size="small" placeholder="Buscar por acción, usuario o módulo..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} sx={{ flexGrow: 1, maxWidth: 500, '& .MuiOutlinedInput-root': { borderRadius: 0 } }} slotProps={{ input: { startAdornment: (<InputAdornment position="start"><SearchIcon color="action" /></InputAdornment>) } }} />
        </Box>

        <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid rgba(0,0,0,0.1)', borderRadius: 0, flexGrow: 1 }}>
          <Table stickyHeader size="small">
            <TableHead sx={{ bgcolor: '#f5f5f5' }}>
              <TableRow>
                <TableCell width="10%"><strong>ID Log</strong></TableCell>
                <TableCell width="20%"><strong>Timestamp</strong></TableCell>
                <TableCell width="20%"><strong>Usuario / Actor</strong></TableCell>
                <TableCell width="15%"><strong>Módulo</strong></TableCell>
                <TableCell width="35%"><strong>Acción Registrada</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {logsVisibles.map((log) => (
                <TableRow key={log.id} hover>
                  <TableCell><Typography variant="caption" sx={{ color: 'text.secondary', fontFamily: 'monospace' }}>#{log.id}</Typography></TableCell>
                  <TableCell><Typography variant="body2" sx={{ fontWeight: 'bold' }}>{log.timestamp}</Typography></TableCell>
                  <TableCell>{log.usuario}</TableCell>
                  <TableCell><Chip label={log.modulo} size="small" sx={{ borderRadius: 0 }} /></TableCell>
                  <TableCell>{log.accion}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* MODAL: ASISTENTE DE EXPORTACIÓN CON PERÍODO */}
      <Dialog open={modalExportAbierto} onClose={() => setModalExportAbierto(false)} maxWidth="sm" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: '#101F33', color: 'white', display: 'flex', alignItems: 'center', gap: 1 }}>
          <DownloadIcon /> Exportación de Registros de Auditoría
        </DialogTitle>
        <DialogContent sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 3 }}>
          <Alert severity="info" sx={{ borderRadius: 0 }}>
            El archivo generado estará en formato .csv, compatible con Excel y herramientas de analítica (BI). 
            Se aplicarán los filtros de módulo y período temporal seleccionados.
          </Alert>
          
          <Box sx={{ display: 'flex', gap: 2 }}>
            <TextField 
              select 
              label="Alcance (Módulo)" 
              fullWidth 
              value={moduloExportar} 
              onChange={(e) => setModuloExportar(e.target.value)} 
              slotProps={{ input: { sx: { borderRadius: 0 } } }}
            >
              {modulosDisponibles.map(mod => (
                <MenuItem key={mod} value={mod}>
                  {mod === 'Todos' ? 'Todos los módulos' : `Solo: ${mod}`}
                </MenuItem>
              ))}
            </TextField>

            <TextField 
              select 
              label="Período Temporal" 
              fullWidth 
              value={periodoExportar} 
              onChange={(e) => setPeriodoExportar(e.target.value)} 
              slotProps={{ input: { startAdornment: (<InputAdornment position="start"><DateRangeIcon fontSize="small" /></InputAdornment>), sx: { borderRadius: 0 } } }}
            >
              <MenuItem value="Todos">Historial Completo</MenuItem>
              <MenuItem value="7dias">Últimos 7 días</MenuItem>
              <MenuItem value="30dias">Últimos 30 días</MenuItem>
              <MenuItem value="1ano">Último año</MenuItem>
            </TextField>
          </Box>

        </DialogContent>
        <DialogActions sx={{ p: 3, bgcolor: '#f9f9f9', justifyContent: 'space-between' }}>
          <Button onClick={() => setModalExportAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cancelar</Button>
          <Button onClick={exportarCSV} variant="contained" color="primary" startIcon={<DownloadIcon />} sx={{ borderRadius: 0 }}>
            Generar y Descargar CSV
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}