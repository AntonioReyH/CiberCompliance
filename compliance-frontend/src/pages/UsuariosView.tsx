import { useState, useEffect } from 'react';
import { 
  Box, Paper, Typography, Table, TableBody, TableCell, TableContainer, 
  TableHead, TableRow, Chip, IconButton, Tooltip, TextField, 
  InputAdornment, Button, Dialog, DialogTitle, DialogContent, 
  DialogActions, MenuItem, Divider, Drawer, List, ListItem, ListItemText, Alert, Checkbox, Tabs, Tab
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import SecurityIcon from '@mui/icons-material/Security';
import ManageAccountsIcon from '@mui/icons-material/ManageAccounts';
import HistoryIcon from '@mui/icons-material/History';
import AddIcon from '@mui/icons-material/Add';
import SaveIcon from '@mui/icons-material/Save';
import DeleteIcon from '@mui/icons-material/Delete';
import PolicyIcon from '@mui/icons-material/Policy';
import EditIcon from '@mui/icons-material/Edit';

const obtenerFechaFormateada = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

interface LogItem { fecha: string; usuario: string; accion: string; notaContexto?: string; }

interface PolicyAcceso {
  id: number;
  codigo: string;
  nombre: string;
  descripcion: string;
  capacidades: string[];
}

interface Usuario {
  id: number; 
  codigo: string; 
  nombre: string; 
  email: string; 
  policyId: number; 
  mfa: boolean; 
  estado: 'Activo' | 'Inactivo' | 'Bloqueado'; 
  logs: LogItem[];
  isActive: boolean;
}

const CATALOGO_CAPACIDADES = [
  'LEYES_LEER', 'LEYES_EDITAR', 'NORMAS_LEER', 'NORMAS_EDITAR', 'NORMAS_APROBAR',
  'MATRIZ_LEER', 'MATRIZ_EJECUTAR', 'MATRIZ_VERIFICAR_4OJOS', 'MATRIZ_EDITAR_ARBOL',
  'INCIDENTES_LEER', 'INCIDENTES_MITIGAR', 'INCIDENTES_REPORTE_ANCI', 
  'AUDITORIA_VER_LOGS', 'AUDITORIA_EXPORTAR'
];

const MOCK_POLICIES: PolicyAcceso[] = [
  { id: 1, codigo: 'POL-001', nombre: 'Super_Admin', descripcion: 'Acceso total a todos los módulos y aprobaciones.', capacidades: [...CATALOGO_CAPACIDADES] }
];

export default function UsuariosView() {
  const [tabActual, setTabActual] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [policies, setPolicies] = useState<PolicyAcceso[]>(MOCK_POLICIES);

  // --- CONEXIÓN API ---
  const fetchUsuarios = async () => {
    try {
      const res = await fetch('http://localhost:3001/usuarios');
      if (res.ok) {
        const data = await res.json();
        const mapped = data.map((u: any) => ({
          ...u,
          policyId: u.policyId,
          mfa: u.mfaActivo,
          logs: [] 
        }));
        setUsuarios(mapped);
      }
    } catch (e) {
      console.error("Error al cargar usuarios:", e);
    }
  };

  useEffect(() => {
    fetchUsuarios();
  }, []);

  const [modalUsuarioAbierto, setModalUsuarioAbierto] = useState(false);
  const [modoUsuario, setModoUsuario] = useState<'Crear' | 'Editar'>('Crear');
  const [formUsuario, setFormUsuario] = useState<Partial<Usuario>>({});
  const [usuarioOriginal, setUsuarioOriginal] = useState<Partial<Usuario>>({});

  const [modalPolicyAbierto, setModalPolicyAbierto] = useState(false);
  const [modoPolicy, setModoPolicy] = useState<'Crear' | 'Editar'>('Crear');
  const [formPolicy, setFormPolicy] = useState<Partial<PolicyAcceso>>({});

  const [modalLogAbierto, setModalLogAbierto] = useState(false);
  const [notaContexto, setNotaContexto] = useState('');
  const [drawerAbierto, setDrawerAbierto] = useState(false);
  const [usuarioSel, setUsuarioSel] = useState<Usuario | null>(null);

  const abrirCreacionUsuario = () => {
    setModoUsuario('Crear');
    const nuevo = { id: 0, codigo: `USR-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`, nombre: '', email: '', policyId: policies[0]?.id || 1, mfa: false, estado: 'Activo', logs: [], isActive: true } as Usuario;
    setFormUsuario(nuevo); setUsuarioOriginal(nuevo); setModalUsuarioAbierto(true);
  };
  
  const abrirEdicionUsuario = (usr: Usuario) => { 
    setModoUsuario('Editar'); setFormUsuario(JSON.parse(JSON.stringify(usr))); setUsuarioOriginal(JSON.parse(JSON.stringify(usr))); setModalUsuarioAbierto(true); 
  };

  const eliminarUsuarioTotalmente = async (id: number, nombre: string) => {
    if(confirm(`ATENCIÓN: ¿Está seguro que desea eliminar a '${nombre}' del sistema?`)) {
      try {
        await fetch(`http://localhost:3001/usuarios/${id}`, { method: 'DELETE' });
        fetchUsuarios();
      } catch (e) {
        console.error("Error al eliminar usuario", e);
      }
    }
  };

  const preGuardarUsuario = () => { setNotaContexto(''); setModalLogAbierto(true); };

  const confirmarGuardado = async () => {
    const usuarioFinal = { ...formUsuario };

    try {
      const url = modoUsuario === 'Crear' ? 'http://localhost:3001/usuarios' : `http://localhost:3001/usuarios/${formUsuario.id}`;
      const method = modoUsuario === 'Crear' ? 'POST' : 'PATCH';
      await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(usuarioFinal)
      });
      fetchUsuarios();
    } catch (e) {
      console.error("Error al guardar usuario en BD", e);
    }

    setModalLogAbierto(false); 
    setModalUsuarioAbierto(false);
  };

  const abrirCreacionPolicy = () => {
    setModoPolicy('Crear'); setFormPolicy({ id: Date.now(), codigo: `POL-${Math.floor(Math.random()*1000)}`, nombre: '', descripcion: '', capacidades: [] }); setModalPolicyAbierto(true);
  };
  
  const abrirEdicionPolicy = (pol: PolicyAcceso) => {
    setModoPolicy('Editar'); setFormPolicy(JSON.parse(JSON.stringify(pol))); setModalPolicyAbierto(true);
  };

  const toggleCapacidad = (cap: string, checked: boolean) => {
    const capsMod = checked ? [...(formPolicy.capacidades || []), cap] : (formPolicy.capacidades || []).filter(c => c !== cap);
    setFormPolicy({ ...formPolicy, capacidades: capsMod });
  };

  const guardarPolicy = () => {
    if (modoPolicy === 'Crear') setPolicies([{ ...formPolicy } as PolicyAcceso, ...policies]);
    else setPolicies(prev => prev.map(p => p.id === formPolicy.id ? { ...formPolicy } as PolicyAcceso : p));
    setModalPolicyAbierto(false);
  };

  const getPolicyName = (pid: number) => policies.find(p => p.id === pid)?.nombre || 'Policy_Desconocida';

  return (
    <Box sx={{ width: '100%', height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Paper elevation={0} sx={{ p: 3, flexGrow: 1, borderRadius: 0, border: '1px solid #e0e0e0', display: 'flex', flexDirection: 'column' }}>
        
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
          <Box>
            <Typography variant="h5" color="primary" sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 'bold' }}>
              <SecurityIcon sx={{ borderRadius: 0 }} /> Control de Acceso y Permisos (RBAC)
            </Typography>
            <Typography variant="body2" color="text.secondary">Los usuarios heredan sus permisos del paquete de Policy que tengan asignado.</Typography>
          </Box>
          <Box>
            {tabActual === 0 ? (
              <Button variant="contained" color="primary" startIcon={<AddIcon />} onClick={abrirCreacionUsuario} sx={{ borderRadius: 0 }}>Crear Usuario</Button>
            ) : (
              <Button variant="contained" color="secondary" startIcon={<PolicyIcon />} onClick={abrirCreacionPolicy} sx={{ borderRadius: 0 }}>Crear Nueva Policy</Button>
            )}
          </Box>
        </Box>

        <Tabs value={tabActual} onChange={(_e, val) => setTabActual(val)} textColor="primary" sx={{ mb: 3 }}>
          <Tab label="Directorio de Usuarios" sx={{ fontWeight: 'bold', borderRadius: 0 }} />
          <Tab label="Gestor de Políticas (Policies)" sx={{ fontWeight: 'bold', borderRadius: 0 }} />
        </Tabs>

        {tabActual === 0 && (
          <Box sx={{ flexGrow: 1 }}>
            <TextField size="small" placeholder="Buscar usuario..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} sx={{ mb: 3, width: 400, '& .MuiOutlinedInput-root': { borderRadius: 0 } }} slotProps={{ input: { startAdornment: (<InputAdornment position="start"><SearchIcon color="action" /></InputAdornment>) } }} />
            <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid rgba(0,0,0,0.1)', borderRadius: 0 }}>
              <Table size="small">
                <TableHead sx={{ bgcolor: '#f5f5f5' }}>
                  <TableRow>
                    <TableCell><strong>ID / Nombre</strong></TableCell>
                    <TableCell><strong>Correo Electrónico</strong></TableCell>
                    <TableCell><strong>Policy Enlazada</strong></TableCell>
                    <TableCell align="center"><strong>Seguridad</strong></TableCell>
                    <TableCell align="center"><strong>Estado</strong></TableCell>
                    <TableCell align="center"><strong>Acciones</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {usuarios.filter(u => u.nombre.toLowerCase().includes(searchTerm.toLowerCase())).map((usr) => (
                    <TableRow key={usr.id} hover>
                      <TableCell>
                        <Typography variant="body2" sx={{ fontWeight: 'bold' }}>{usr.nombre}</Typography>
                        <Typography variant="caption" color="text.secondary">{usr.codigo}</Typography>
                      </TableCell>
                      <TableCell>{usr.email}</TableCell>
                      <TableCell><Chip label={getPolicyName(usr.policyId)} size="small" color="primary" variant="outlined" sx={{ borderRadius: 0, fontWeight: 'bold' }} /></TableCell>
                      <TableCell align="center">
                        {usr.mfa ? <Chip label="MFA Activo" color="success" size="small" sx={{ borderRadius: 0 }} /> : <Chip label="MFA Inactivo" color="error" size="small" sx={{ borderRadius: 0 }} />}
                      </TableCell>
                      <TableCell align="center"><Chip label={usr.estado} color={usr.estado === 'Activo' ? 'success' : 'warning'} size="small" sx={{ borderRadius: 0 }} /></TableCell>
                      <TableCell align="center">
                        <Tooltip title="Editar Cuenta"><IconButton color="secondary" onClick={() => abrirEdicionUsuario(usr)} sx={{ borderRadius: 0 }}><ManageAccountsIcon /></IconButton></Tooltip>
                        <Tooltip title="Ver Trazabilidad"><IconButton color="primary" onClick={() => { setUsuarioSel(usr); setDrawerAbierto(true); }} sx={{ borderRadius: 0 }}><HistoryIcon /></IconButton></Tooltip>
                        <Tooltip title="Eliminar Totalmente"><IconButton color="error" onClick={() => eliminarUsuarioTotalmente(usr.id, usr.nombre)} sx={{ borderRadius: 0 }}><DeleteIcon /></IconButton></Tooltip>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        )}

        {tabActual === 1 && (
          <Box sx={{ flexGrow: 1 }}>
            <Alert severity="info" sx={{ borderRadius: 0, mb: 3 }}>Una Policy agrupa un conjunto de capacidades. Modificar una Policy afectará a todos los usuarios que la tengan asignada.</Alert>
            <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid rgba(0,0,0,0.1)', borderRadius: 0 }}>
              <Table size="small">
                <TableHead sx={{ bgcolor: '#e3f2fd' }}>
                  <TableRow>
                    <TableCell><strong>ID Policy</strong></TableCell>
                    <TableCell><strong>Nombre y Descripción</strong></TableCell>
                    <TableCell><strong>Carga de Permisos</strong></TableCell>
                    <TableCell align="center"><strong>Acciones</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {policies.map((pol) => (
                    <TableRow key={pol.id} hover>
                      <TableCell><Typography variant="body2" sx={{ fontWeight: 'bold' }}>{pol.codigo}</Typography></TableCell>
                      <TableCell>
                        <Typography variant="body2" sx={{ fontWeight: 'bold' }}>{pol.nombre}</Typography>
                        <Typography variant="caption" color="text.secondary">{pol.descripcion}</Typography>
                      </TableCell>
                      <TableCell><Chip label={`${pol.capacidades.length} Capacidades asociadas`} size="small" color="info" variant="outlined" sx={{ borderRadius: 0 }} /></TableCell>
                      <TableCell align="center">
                        <Tooltip title="Editar Paquete de Permisos"><IconButton color="secondary" onClick={() => abrirEdicionPolicy(pol)} sx={{ borderRadius: 0 }}><EditIcon /></IconButton></Tooltip>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        )}
      </Paper>

      {/* MODAL USUARIO */}
      <Dialog open={modalUsuarioAbierto} onClose={() => setModalUsuarioAbierto(false)} maxWidth="sm" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: '#101F33', color: 'white' }}>{modoUsuario === 'Crear' ? 'Crear Usuario' : `Editar: ${formUsuario.nombre}`}</DialogTitle>
        <DialogContent sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 3 }}>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <TextField label="Nombre Completo" fullWidth value={formUsuario.nombre || ''} onChange={e => setFormUsuario({...formUsuario, nombre: e.target.value})} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
            <TextField label="Correo Electrónico" fullWidth value={formUsuario.email || ''} onChange={e => setFormUsuario({...formUsuario, email: e.target.value})} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
          </Box>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <TextField select label="Paquete de Policy" fullWidth value={formUsuario.policyId || ''} onChange={(e) => setFormUsuario({ ...formUsuario, policyId: e.target.value as any })} slotProps={{ input: { sx: { borderRadius: 0, fontWeight: 'bold', color: 'primary.main' } } }}>
              {policies.map(p => <MenuItem key={p.id} value={p.id}>{p.nombre}</MenuItem>)}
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
        </DialogContent>
        <DialogActions sx={{ p: 3, bgcolor: '#f9f9f9' }}>
          <Button onClick={() => setModalUsuarioAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cancelar</Button>
          <Button onClick={preGuardarUsuario} variant="contained" color="primary" startIcon={<SaveIcon />} sx={{ borderRadius: 0 }}>Guardar Perfil</Button>
        </DialogActions>
      </Dialog>

      {/* MODAL GESTIÓN DE POLICIES */}
      <Dialog open={modalPolicyAbierto} onClose={() => setModalPolicyAbierto(false)} maxWidth="md" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: '#0288d1', color: 'white' }}>{modoPolicy === 'Crear' ? 'Diseñar Nueva Policy' : `Editar Policy: ${formPolicy.nombre}`}</DialogTitle>
        <DialogContent sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 3 }}>
          <TextField label="Nombre de la Policy" fullWidth value={formPolicy.nombre || ''} onChange={e => setFormPolicy({...formPolicy, nombre: e.target.value})} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
          <TextField label="Descripción" fullWidth multiline rows={2} value={formPolicy.descripcion || ''} onChange={e => setFormPolicy({...formPolicy, descripcion: e.target.value})} slotProps={{ input: { sx: { borderRadius: 0 } } }} />
          
          <Divider />
          <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: 'primary.main' }}>Catálogo de Capacidades (Permisos Granulares)</Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, p: 2, border: '1px solid #e0e0e0', bgcolor: 'rgba(0,0,0,0.02)' }}>
            {CATALOGO_CAPACIDADES.map(capacidad => (
              <Box key={capacidad} sx={{ display: 'flex', alignItems: 'center', width: '45%', bgcolor: '#fff', p: 0.5, border: '1px solid #eee' }}>
                <Checkbox checked={formPolicy.capacidades?.includes(capacidad) || false} onChange={e => toggleCapacidad(capacidad, e.target.checked)} size="small" />
                <Typography variant="body2" sx={{ fontSize: '0.8rem', fontFamily: 'monospace' }}>{capacidad}</Typography>
              </Box>
            ))}
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3, bgcolor: '#f9f9f9' }}>
          <Button onClick={() => setModalPolicyAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cancelar</Button>
          <Button onClick={guardarPolicy} variant="contained" color="secondary" startIcon={<PolicyIcon />} sx={{ borderRadius: 0 }}>Guardar Policy</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={modalLogAbierto} onClose={() => setModalLogAbierto(false)} maxWidth="sm" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: 0 } }}>
        <DialogTitle sx={{ bgcolor: 'warning.main', color: 'white', display: 'flex', alignItems: 'center', gap: 1 }}>
          <HistoryIcon /> Añadir Contexto del Cambio
        </DialogTitle>
        <DialogContent sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Alert severity="warning" sx={{ borderRadius: 0 }}>Las alteraciones en los accesos de usuario deben ser auditables. Indique la justificación administrativa.</Alert>
          <TextField label="Nota de Contexto / Ticket" fullWidth multiline rows={3} value={notaContexto} onChange={e => setNotaContexto(e.target.value)} placeholder="Ej: Aprobación de RRHH Ticket #4021." slotProps={{ input: { sx: { borderRadius: 0 } } }} />
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setModalLogAbierto(false)} color="inherit" sx={{ borderRadius: 0 }}>Cancelar Guardado</Button>
          <Button onClick={confirmarGuardado} variant="contained" color="warning" sx={{ borderRadius: 0 }}>Confirmar y Guardar Registro</Button>
        </DialogActions>
      </Dialog>

      <Drawer anchor="right" open={drawerAbierto} onClose={() => setDrawerAbierto(false)} sx={{ '& .MuiDrawer-paper': { width: { xs: '100%', sm: 600 }, maxWidth: '100%' } }}>
        <Box sx={{ width: '100%', p: 4, bgcolor: '#101F33', color: 'white', height: '100%', overflowY: 'auto' }}>
          {usuarioSel && (
            <>
              <Typography variant="h6" color="primary.light" sx={{ mb: 3 }}><HistoryIcon sx={{ verticalAlign: 'middle', mr: 1 }} /> Auditoría de Perfil de Usuario</Typography>
              <Typography variant="body2" sx={{ mb: 4, wordBreak: 'break-word' }}><strong>Usuario ID:</strong> {usuarioSel.codigo} ({usuarioSel.nombre})</Typography>
              <Divider sx={{ mb: 3, borderColor: 'rgba(255,255,255,0.2)' }} />
              <List disablePadding>
                {usuarioSel.logs.map((log, i) => (
                  <ListItem key={i} sx={{ px: 0, borderBottom: '1px solid rgba(255,255,255,0.05)', flexDirection: 'column', alignItems: 'flex-start' }}>
                    <ListItemText primary={<Typography variant="body2" sx={{ fontWeight: 'bold', color: 'white', wordBreak: 'break-word' }}>{log.accion}</Typography>} secondary={<Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', display: 'block', mt: 0.5 }}>{log.fecha} — Por: {log.usuario}</Typography>} />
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