import { useState, useEffect } from 'react';
import {
  Box, Paper, Typography, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Chip, TextField, InputAdornment, Button,
  Dialog, DialogTitle, DialogContent, DialogActions, MenuItem, Alert,
  Tooltip, IconButton, CircularProgress
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import DownloadIcon from '@mui/icons-material/Download';
import DateRangeIcon from '@mui/icons-material/DateRange';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import GppBadIcon from '@mui/icons-material/GppBad';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import RefreshIcon from '@mui/icons-material/Refresh';
import { usePermissions, CAPACIDADES, authFetch } from '../hooks/usePermissions';

const API_BASE = `http://${window.location.hostname}:3001`;

interface LogRow {
  id: number;
  timestamp: string;
  timestampRaw: string;
  usuario: string;
  modulo: string;
  accion: string;
  prevHash: string;
  hash: string;
}

interface VerificacionResult {
  integra: boolean;
  totalRegistros: number;
  headHash: string;
  ultimoId?: number;
  ultimoTimestamp: string | null;
  errores: { id: number; motivo: string; hashEsperado: string; hashRegistrado: string }[];
  algoritmo: string;
}

export default function AuditoriasView() {
  const { can } = usePermissions();
  const puedeExportar = can(CAPACIDADES.AUDITORIA_EXPORTAR);

  const [searchTerm, setSearchTerm] = useState('');
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [verificacion, setVerificacion] = useState<VerificacionResult | null>(null);
  const [verificando, setVerificando] = useState(false);

  const [modalExportAbierto, setModalExportAbierto] = useState(false);
  const [moduloExportar, setModuloExportar] = useState('Todos');
  const [periodoExportar, setPeriodoExportar] = useState('Todos');

  const fetchLogsForense = async () => {
    try {
      const res = await authFetch(`${API_BASE}/logs`);
      if (res.ok) {
        const data = await res.json();
        const mapped: LogRow[] = data.map((log: any) => ({
          id: log.id,
          timestampRaw: log.timestamp,
          timestamp: new Date(log.timestamp).toLocaleString('es-CL'),
          usuario: log.usuario ? log.usuario.nombre : 'Sistema / Anónimo',
          modulo: log.entidadTipo || 'General',
          accion: log.accion + (log.notaContexto ? ` (Nota: ${log.notaContexto})` : ''),
          prevHash: log.prevHash || '',
          hash: log.hash || '',
        }));
        setLogs(mapped);
      }
    } catch (e) {
      console.error('Error al cargar el registro inmutable:', e);
    }
  };

  const verificarIntegridad = async () => {
    setVerificando(true);
    try {
      const res = await fetch(`${API_BASE}/logs/verificar`);
      if (res.ok) {
        const data: VerificacionResult = await res.json();
        setVerificacion(data);
      }
    } catch (e) {
      console.error('Error al verificar la cadena SHA-256:', e);
    } finally {
      setVerificando(false);
    }
  };

  useEffect(() => {
    fetchLogsForense();
    verificarIntegridad();
  }, []);

  const copiarHash = (texto: string) => {
    navigator.clipboard.writeText(texto);
  };

  const modulosDisponibles = ['Todos', ...Array.from(new Set(logs.map(log => log.modulo)))];

  const exportarCSV = () => {
    const logsFiltrados = logs.filter(log => {
      const matchModulo = moduloExportar === 'Todos' || log.modulo === moduloExportar;

      let matchPeriodo = true;
      if (periodoExportar !== 'Todos') {
        const logDate = new Date(log.timestampRaw);
        const hoy = new Date();
        const diffDias = (hoy.getTime() - logDate.getTime()) / (1000 * 3600 * 24);

        if (periodoExportar === '7dias') matchPeriodo = diffDias <= 7;
        else if (periodoExportar === '30dias') matchPeriodo = diffDias <= 30;
        else if (periodoExportar === '1ano') matchPeriodo = diffDias <= 365;
      }

      return matchModulo && matchPeriodo;
    });

    if (logsFiltrados.length === 0) {
      alert('No hay registros que coincidan con el módulo y período seleccionados.');
      return;
    }

    const cabeceras = ['ID Log', 'Timestamp ISO', 'Usuario', 'Módulo', 'Acción', 'PrevHash', 'Hash SHA-256'];
    const filas = logsFiltrados.map(log => [
      log.id,
      `"${log.timestampRaw}"`,
      `"${log.usuario.replace(/"/g, '""')}"`,
      `"${log.modulo.replace(/"/g, '""')}"`,
      `"${log.accion.replace(/"/g, '""')}"`,
      `"${log.prevHash}"`,
      `"${log.hash}"`
    ]);

    const contenidoCSV = [cabeceras.join(','), ...filas.map(f => f.join(','))].join('\n');

    const blob = new Blob([contenidoCSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    const sufijoModulo = moduloExportar === 'Todos' ? 'completo' : moduloExportar.toLowerCase().replace(/\s+/g, '_');
    link.setAttribute('download', `auditoria_${sufijoModulo}_${periodoExportar}_${Date.now()}.csv`);

    link.href = url;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setModalExportAbierto(false);
  };

  const logsVisibles = logs.filter(log =>
    log.accion.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.usuario.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.modulo.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.hash.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Box sx={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', gap: 2 }}>
      {/* PANEL DE INTEGRIDAD CRIPTOGRÁFICA (HEAD HASH) */}
      <Paper elevation={0} sx={{ p: 2.5, borderRadius: 0, border: '1px solid #e0e0e0', bgcolor: verificacion?.integra === false ? '#fff5f5' : '#f4f8fb' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            {verificacion?.integra === false ? (
              <GppBadIcon color="error" sx={{ fontSize: 34 }} />
            ) : (
              <VerifiedUserIcon color="success" sx={{ fontSize: 34 }} />
            )}
            <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 'bold', color: verificacion?.integra === false ? 'error.main' : '#101F33' }}>
                {verificando
                  ? 'Verificando cadena SHA-256...'
                  : verificacion?.integra === false
                    ? `Alteración detectada en la cadena (${verificacion.errores.length} inconsistencia(s))`
                    : 'Integridad de Bitácora Verificada (Hash Chain SHA-256)'}
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                <Typography variant="caption" color="text.secondary">
                  Head Hash vigente ({verificacion?.totalRegistros ?? logs.length} registros):
                </Typography>
                <Typography variant="caption" sx={{ fontFamily: 'monospace', bgcolor: 'rgba(0,0,0,0.06)', px: 1, py: 0.25, fontWeight: 'bold' }}>
                  {verificacion?.headHash || '0'.repeat(64)}
                </Typography>
                {verificacion?.headHash && (
                  <Tooltip title="Copiar Head Hash">
                    <IconButton size="small" onClick={() => copiarHash(verificacion.headHash)}>
                      <ContentCopyIcon sx={{ fontSize: 14 }} />
                    </IconButton>
                  </Tooltip>
                )}
              </Box>
            </Box>
          </Box>

          <Box sx={{ display: 'flex', gap: 1.5 }}>
            <Button
              variant="outlined"
              color="primary"
              startIcon={verificando ? <CircularProgress size={16} /> : <RefreshIcon />}
              onClick={() => { fetchLogsForense(); verificarIntegridad(); }}
              disabled={verificando}
              sx={{ borderRadius: 0 }}
            >
              Verificar Integridad
            </Button>
            {puedeExportar && (
              <Button
                variant="contained"
                color="primary"
                startIcon={<DownloadIcon />}
                onClick={() => setModalExportAbierto(true)}
                sx={{ borderRadius: 0 }}
              >
                Exportar Registro (CSV)
              </Button>
            )}
          </Box>
        </Box>

        {verificacion && !verificacion.integra && verificacion.errores.length > 0 && (
          <Alert severity="error" sx={{ mt: 2, borderRadius: 0 }}>
            Primer registro comprometido: <strong>#{verificacion.errores[0].id}</strong> — {verificacion.errores[0].motivo}
          </Alert>
        )}
      </Paper>

      {/* TABLA DE AUDITORÍA */}
      <Paper elevation={0} sx={{ p: 3, flexGrow: 1, borderRadius: 0, border: '1px solid #e0e0e0', display: 'flex', flexDirection: 'column' }}>
        <Box sx={{ display: 'flex', mb: 2.5 }}>
          <TextField
            size="small"
            placeholder="Buscar por acción, usuario, módulo o hash SHA-256..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            sx={{ flexGrow: 1, maxWidth: 550, '& .MuiOutlinedInput-root': { borderRadius: 0 } }}
            slotProps={{ input: { startAdornment: (<InputAdornment position="start"><SearchIcon color="action" /></InputAdornment>) } }}
          />
        </Box>

        <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid rgba(0,0,0,0.1)', borderRadius: 0, flexGrow: 1 }}>
          <Table stickyHeader size="small">
            <TableHead sx={{ bgcolor: '#f5f5f5' }}>
              <TableRow>
                <TableCell width="7%"><strong>ID</strong></TableCell>
                <TableCell width="16%"><strong>Timestamp</strong></TableCell>
                <TableCell width="15%"><strong>Usuario / Actor</strong></TableCell>
                <TableCell width="12%"><strong>Módulo</strong></TableCell>
                <TableCell width="30%"><strong>Acción Registrada</strong></TableCell>
                <TableCell width="20%"><strong>Sello SHA-256</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {logsVisibles.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                    <Typography variant="body2" color="text.secondary">
                      No hay registros de auditoría para mostrar.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                logsVisibles.map((log) => {
                  const tieneError = verificacion?.errores?.some(err => err.id === log.id);
                  return (
                    <TableRow key={log.id} hover sx={{ bgcolor: tieneError ? '#fff0f0' : 'inherit' }}>
                      <TableCell>
                        <Typography variant="caption" sx={{ color: 'text.secondary', fontFamily: 'monospace' }}>#{log.id}</Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" sx={{ fontWeight: 'bold' }}>{log.timestamp}</Typography>
                      </TableCell>
                      <TableCell>{log.usuario}</TableCell>
                      <TableCell><Chip label={log.modulo} size="small" sx={{ borderRadius: 0 }} /></TableCell>
                      <TableCell>{log.accion}</TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <Tooltip title={`Hash: ${log.hash}\nPrevHash: ${log.prevHash}`}>
                            <Chip
                              label={log.hash ? `${log.hash.slice(0, 12)}...` : 'Sin hash'}
                              size="small"
                              color={tieneError ? 'error' : log.hash ? 'success' : 'default'}
                              variant="outlined"
                              sx={{ borderRadius: 0, fontFamily: 'monospace', fontSize: '0.72rem' }}
                            />
                          </Tooltip>
                          {log.hash && (
                            <IconButton size="small" onClick={() => copiarHash(log.hash)}>
                              <ContentCopyIcon sx={{ fontSize: 13 }} />
                            </IconButton>
                          )}
                        </Box>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <Dialog open={modalExportAbierto} onClose={() => setModalExportAbierto(false)} maxWidth="sm" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: '#101F33', color: 'white', display: 'flex', alignItems: 'center', gap: 1 }}>
          <DownloadIcon /> Exportación de Registros de Auditoría
        </DialogTitle>
        <DialogContent sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 3 }}>
          <Alert severity="info" sx={{ borderRadius: 0 }}>
            El archivo generado estará en formato .csv e incluirá <strong>PrevHash</strong> y <strong>Hash SHA-256</strong> para verificación externa independiente.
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
