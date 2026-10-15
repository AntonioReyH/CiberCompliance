import { useState } from 'react';
import { 
  Box, Paper, Typography, Table, TableBody, TableCell, TableContainer, 
  TableHead, TableRow, Chip, IconButton, Tooltip, TextField, 
  InputAdornment, Button, Dialog, DialogTitle, DialogContent, 
  DialogActions, MenuItem, Divider, Drawer, List, ListItem, ListItemText, Alert, Checkbox
} from '@mui/material';
import PeopleIcon from '@mui/icons-material/People';
import SearchIcon from '@mui/icons-material/Search';
import SecurityIcon from '@mui/icons-material/Security';
import ManageAccountsIcon from '@mui/icons-material/ManageAccounts';
import HistoryIcon from '@mui/icons-material/History';
import AddIcon from '@mui/icons-material/Add';
import SaveIcon from '@mui/icons-material/Save';
import DeleteIcon from '@mui/icons-material/Delete';

const obtenerFechaFormateada = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

interface LogItem { fecha: string; usuario: string; accion: string; notaContexto?: string; }

interface Usuario {
  id: string;
  nombre: string;
  email: string;
  policy: string;
  mfa: boolean;
  estado: 'Activo' | 'Inactivo' | 'Bloqueado';
  permisos: string[];
  logs: LogItem[];
}

const MODULOS_SISTEMA = ['Leyes Oficiales', 'Normas Internas', 'Matriz DOC', 'Autoevaluaciones', 'Incidentes ANCI', 'Usuarios y Roles', 'Logs Auditoría'];

const MOCK_USUARIOS: Usuario[] = [
  { 
    id: 'USR-001', nombre: 'Admin_Sistema', email: 'admin@empresa.cl', policy: 'Policy_SuperAdmin', mfa: true, estado: 'Activo',
    permisos: [...MODULOS_SISTEMA],
    logs: [{ fecha: '2026-09-01 10:00', usuario: 'Sistema', accion: 'Creación automática del SuperAdmin.', notaContexto: 'Setup inicial del monolito.' }]
  },
  { 
    id: 'USR-002', nombre: 'María González', email: 'mgonzalez@empresa.cl', policy: 'Policy_Auditor', mfa: true, estado: 'Activo',
    permisos: ['Leyes Oficiales', 'Normas Internas', 'Matriz DOC', 'Autoevaluaciones'],
    logs: [{ fecha: '2026-10-02 11:30', usuario: 'Admin_Sistema', accion: 'Creación de usuario auditor.', notaContexto: 'Ingreso al equipo de compliance.' }]
  }
];

export default function UsuariosView() {
  const [usuarios, setUsuarios] = useState<Usuario[]>(MOCK_USUARIOS);
  const [searchTerm, setSearchTerm] = useState('');

  // ESTADOS MODAL CRUD
  const [modalUsuarioAbierto, setModalUsuarioAbierto] = useState(false);
  const [modoUsuario, setModoUsuario] = useState<'Crear' | 'Editar'>('Crear');
  const [formUsuario, setFormUsuario] = useState<Partial<Usuario>>({});
  const [usuarioOriginal, setUsuarioOriginal] = useState<Partial<Usuario>>({});

  // ESTADOS MODAL LOG (CONTEXTO)
  const [modalLogAbierto, setModalLogAbierto] = useState(false);
  const [notaContexto, setNotaContexto] = useState('');

  // ESTADOS DRAWER TRAZABILIDAD
  const [drawerAbierto, setDrawerAbierto] = useState(false);
  const [usuarioSel, setUsuarioSel] = useState<Usuario | null>(null);

  const abrirCreacionUsuario = () => {
    setModoUsuario('Crear');
    const nuevo = {
      id: `USR-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`,
      nombre: '', email: '', policy: 'Policy_Operador', mfa: false, estado: 'Activo', permisos: [], logs: []
    } as Usuario;
    setFormUsuario(nuevo); setUsuarioOriginal(nuevo); setModalUsuarioAbierto(true);
  };

  const abrirEdicionUsuario = (usr: Usuario) => {
    setModoUsuario('Editar');
    setFormUsuario(JSON.parse(JSON.stringify(usr))); setUsuarioOriginal(JSON.parse(JSON.stringify(usr))); setModalUsuarioAbierto(true);
  };

  const togglePermiso = (permiso: string, checked: boolean) => {
    const permisosMod = checked ? [...(formUsuario.permisos || []), permiso] : (formUsuario.permisos || []).filter(p => p !== permiso);
    setFormUsuario({ ...formUsuario, permisos: permisosMod });
  };

  const eliminarUsuarioTotalmente = (id: string, nombre: string) => {
    if(confirm(`ATENCIÓN: ¿Está seguro que desea eliminar a '${nombre}' en su totalidad del sistema?`)) {
      setUsuarios(prev => prev.filter(u => u.id !== id));
      alert(`El usuario ${nombre} ha sido eliminado definitivamente de la base de datos.`);
    }
  };

  const preGuardarUsuario = () => {
    setNotaContexto(''); setModalLogAbierto(true);
  };

  const confirmarGuardado = () => {
    const fechaAct = obtenerFechaFormateada();
    let accionDetallada = '';

    if (modoUsuario === 'Crear') {
      accionDetallada = `Creación de cuenta de usuario con Policy: [${formUsuario.policy}].`;
    } else {
      let cambios = [];
      if (formUsuario.estado !== usuarioOriginal.estado) cambios.push(`Estado cambió a [${formUsuario.estado}]`);
      if (formUsuario.policy !== usuarioOriginal.policy) cambios.push(`Policy cambió a [${formUsuario.policy}]`);
      if (formUsuario.mfa !== usuarioOriginal.mfa) cambios.push(`MFA cambió a [${formUsuario.mfa ? 'Activo' : 'Inactivo'}]`);
      
      const pAgregados = formUsuario.permisos?.filter(p => !usuarioOriginal.permisos?.includes(p));
      const pBorrados = usuarioOriginal.permisos?.filter(p => !formUsuario.permisos?.includes(p));
      
      if (pAgregados && pAgregados.length > 0) cambios.push(`Permisos agregados: ${pAgregados.join(', ')}`);
      if (pBorrados && pBorrados.length > 0) cambios.push(`Permisos removidos: ${pBorrados.join(', ')}`);

      accionDetallada = cambios.length > 0 ? cambios.join('. ') + '.' : `Edición de datos del perfil.`;
    }

    const logCompleto: LogItem = { fecha: fechaAct, usuario: 'Admin_Sistema', accion: accionDetallada, notaContexto: notaContexto || 'Sin nota de contexto' };

    if (modoUsuario === 'Crear') {
      setUsuarios([{ ...formUsuario, logs: [logCompleto] } as Usuario, ...usuarios]);
    } else {
      setUsuarios(prev => prev.map(u => u.id === formUsuario.id ? { ...formUsuario, logs: [logCompleto, ...u.logs] } as Usuario : u));
    }
    setModalLogAbierto(false); setModalUsuarioAbierto(false);
  };

  const usuariosFiltrados = usuarios.filter(u => u.nombre.toLowerCase().includes(searchTerm.toLowerCase()) || u.email.toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    <Box sx={{ width: '100%', height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Paper elevation={0} sx={{ p: 3, flexGrow: 1, borderRadius: 0, border: '1px solid #e0e0e0', display: 'flex', flexDirection: 'column' }}>
        
        {/* HEADER */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
          <Box>
            <Typography variant="h5" color="primary" sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 'bold' }}>
              <PeopleIcon sx={{ borderRadius: 0 }} /> Administración de Usuarios y Políticas
            </Typography>
            <Typography variant="body2" color="text.secondary">Control de acceso estricto, gestión MFA y auditoría de permisos.</Typography>
          </Box>
          <Button variant="contained" color="primary" startIcon={<AddIcon />} onClick={abrirCreacionUsuario} sx={{ borderRadius: 0 }}>
            Crear Usuario
          </Button>
        </Box>

        <Box sx={{ display: 'flex', mb: 3 }}>
          <TextField size="small" placeholder="Buscar por nombre o correo..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} sx={{ flexGrow: 1, maxWidth: 500, '& .MuiOutlinedInput-root': { borderRadius: 0 } }} slotProps={{ input: { startAdornment: (<InputAdornment position="start"><SearchIcon color="action" /></InputAdornment>) } }} />
        </Box>

        <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid rgba(0,0,0,0.1)', borderRadius: 0, flexGrow: 1 }}>
          <Table size="small">
            <TableHead sx={{ bgcolor: '#f5f5f5' }}>
              <TableRow>
                <TableCell><strong>ID / Nombre</strong></TableCell>
                <TableCell><strong>Correo Electrónico</strong></TableCell>
                <TableCell><strong>Policy Asignada</strong></TableCell>
                <TableCell><strong>Seguridad</strong></TableCell>
                <TableCell><strong>Estado</strong></TableCell>
                <TableCell align="center"><strong>Acciones</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {usuariosFiltrados.map((usr) => (
                <TableRow key={usr.id} hover>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 'bold' }}>{usr.nombre}</Typography>
                    <Typography variant="caption" color="text.secondary">{usr.id}</Typography>
                  </TableCell>
                  <TableCell>{usr.email}</TableCell>
                  <TableCell><Chip label={usr.policy} size="small" color="primary" variant="outlined" sx={{ borderRadius: 0 }} /></TableCell>
                  <TableCell>
                    {usr.mfa ? <Chip icon={<SecurityIcon />} label="MFA Activo" color="success" size="small" sx={{ borderRadius: 0 }} /> : <Chip label="MFA Inactivo" color="error" size="small" sx={{ borderRadius: 0 }} />}
                  </TableCell>
                  <TableCell><Chip label={usr.estado} color={usr.estado === 'Activo' ? 'success' : 'warning'} size="small" sx={{ borderRadius: 0 }} /></TableCell>
                  <TableCell align="center">
                    <Tooltip title="Gestionar Perfil y Permisos">
                      <IconButton color="secondary" onClick={() => abrirEdicionUsuario(usr)} sx={{ borderRadius: 0 }}><ManageAccountsIcon /></IconButton>
                    </Tooltip>
                    <Tooltip title="Ver Trazabilidad de Accesos">
                      <IconButton color="primary" onClick={() => { setUsuarioSel(usr); setDrawerAbierto(true); }} sx={{ borderRadius: 0 }}><HistoryIcon /></IconButton>
                    </Tooltip>
                    <Tooltip title="Eliminar Usuario Completamente">
                      <IconButton color="error" onClick={() => eliminarUsuarioTotalmente(usr.id, usr.nombre)} sx={{ borderRadius: 0 }}><DeleteIcon /></IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* MODAL CRUD USUARIOS */}
      <Dialog open={modalUsuarioAbierto} onClose={() => setModalUsuarioAbierto(false)} maxWidth="md" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: '#101F33', color: 'white' }}>{modoUsuario === 'Crear' ? 'Registrar Nuevo Usuario' : `Edición de Perfil: ${formUsuario.nombre}`}</DialogTitle>
        <DialogContent sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 3 }}>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <TextField label="Nombre Completo" fullWidth value={formUsuario.nombre || ''} onChange={e => setFormUsuario({...formUsuario, nombre: e.target.value})} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
            <TextField label="Correo Electrónico" fullWidth value={formUsuario.email || ''} onChange={e => setFormUsuario({...formUsuario, email: e.target.value})} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
          </Box>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <TextField select label="Policy Nivel de Acceso" fullWidth value={formUsuario.policy || 'Policy_Operador'} onChange={(e) => setFormUsuario({ ...formUsuario, policy: e.target.value })} slotProps={{ input: { sx: { borderRadius: 0 } } }}>
              {['Policy_SuperAdmin', 'Policy_Auditor', 'Policy_Operador', 'Policy_SoloLectura'].map(p => <MenuItem key={p} value={p}>{p}</MenuItem>)}
            </TextField>
            <TextField select label="Estado de la Cuenta" fullWidth value={formUsuario.estado || 'Activo'} onChange={(e) => setFormUsuario({ ...formUsuario, estado: e.target.value as any })} slotProps={{ input: { sx: { borderRadius: 0 } } }}>
              {['Activo', 'Inactivo', 'Bloqueado'].map(est => <MenuItem key={est} value={est}>{est}</MenuItem>)}
            </TextField>
          </Box>

          <Divider />
          <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: 'primary.main' }}>Configuración de Seguridad y Módulos</Typography>
          
          <Box sx={{ display: 'flex', alignItems: 'center', p: 1, border: '1px solid #e0e0e0', bgcolor: 'rgba(0,0,0,0.02)' }}>
            <Checkbox checked={formUsuario.mfa || false} onChange={e => setFormUsuario({...formUsuario, mfa: e.target.checked})} color="primary" />
            <Typography variant="body2" sx={{ fontWeight: 'bold' }}>Forzar Autenticación Multifactor (MFA) en el próximo inicio de sesión</Typography>
          </Box>

          <Box>
            <Typography variant="caption" sx={{ display: 'block', mb: 1, color: 'text.secondary' }}>Módulos permitidos (Lectura/Escritura):</Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, p: 2, border: '1px solid #e0e0e0' }}>
              {MODULOS_SISTEMA.map(modulo => (
                <Box key={modulo} sx={{ display: 'flex', alignItems: 'center', width: '45%' }}>
                  <Checkbox 
                    checked={formUsuario.permisos?.includes(modulo) || false} 
                    onChange={e => togglePermiso(modulo, e.target.checked)} 
                    size="small" 
                  />
                  <Typography variant="body2">{modulo}</Typography>
                </Box>
              ))}
            </Box>
          </Box>

        </DialogContent>
        <DialogActions sx={{ p: 3, bgcolor: '#f9f9f9' }}>
          <Button onClick={() => setModalUsuarioAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cancelar</Button>
          <Button onClick={preGuardarUsuario} variant="contained" color="primary" startIcon={<SaveIcon />} sx={{ borderRadius: 0 }}>Guardar Perfil</Button>
        </DialogActions>
      </Dialog>

      {/* MODAL CONTEXTO (LOG DE AUDITORÍA) */}
      <Dialog open={modalLogAbierto} onClose={() => setModalLogAbierto(false)} maxWidth="sm" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: 'warning.main', color: 'white', display: 'flex', alignItems: 'center', gap: 1 }}>
          <HistoryIcon /> Añadir Contexto del Cambio
        </DialogTitle>
        <DialogContent sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Alert severity="warning" sx={{ borderRadius: 0 }}>
            Las alteraciones en los accesos de usuario deben ser auditables. Indique la justificación administrativa de este cambio.
          </Alert>
          <TextField label="Nota de Contexto / Ticket de Soporte" fullWidth multiline rows={3} value={notaContexto} onChange={e => setNotaContexto(e.target.value)} placeholder="Ej: Aprobación de RRHH Ticket #4021." slotProps={{ input: { sx: { borderRadius: 0 } } }} />
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setModalLogAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cancelar Guardado</Button>
          <Button onClick={confirmarGuardado} variant="contained" color="warning" sx={{ borderRadius: 0 }}>Confirmar y Guardar Registro</Button>
        </DialogActions>
      </Dialog>

      {/* DRAWER: TRAZABILIDAD DEL USUARIO */}
      <Drawer anchor="right" open={drawerAbierto} onClose={() => setDrawerAbierto(false)} sx={{ '& .MuiDrawer-paper': { width: { xs: '100%', sm: 600 }, maxWidth: '100%' } }}>
        <Box sx={{ width: '100%', p: 4, bgcolor: '#101F33', color: 'white', height: '100%', overflowY: 'auto' }}>
          {usuarioSel && (
            <>
              <Typography variant="h6" color="primary.light" sx={{ mb: 3 }}><HistoryIcon sx={{ verticalAlign: 'middle', mr: 1 }} /> Auditoría de Perfil de Usuario</Typography>
              <Typography variant="body2" sx={{ mb: 4, wordBreak: 'break-word' }}><strong>Usuario ID:</strong> {usuarioSel.id} ({usuarioSel.nombre})</Typography>
              <Divider sx={{ mb: 3, borderColor: 'rgba(255,255,255,0.2)' }} />
              <List disablePadding>
                {usuarioSel.logs.map((log, i) => (
                  <ListItem key={i} sx={{ px: 0, borderBottom: '1px solid rgba(255,255,255,0.05)', flexDirection: 'column', alignItems: 'flex-start' }}>
                    <ListItemText 
                      primary={<Typography variant="body2" sx={{ fontWeight: 'bold', color: 'white', wordBreak: 'break-word' }}>{log.accion}</Typography>}
                      secondary={<Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', display: 'block', mt: 0.5 }}>{log.fecha} — Por: {log.usuario}</Typography>}
                    />
                    {log.notaContexto && (
                      <Box sx={{ mt: 1, p: 1.5, bgcolor: 'rgba(255,255,255,0.05)', borderLeft: '3px solid #ff9800', width: '100%' }}>
                        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.8)', display: 'block', fontStyle: 'italic' }}>" {log.notaContexto} "</Typography>
                      </Box>
                    )}
                  </ListItem>
                ))}
              </List>
            </>
          )}
        </Box>
      </Drawer>
    </Box>
  );
}