import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Paperbase from './layout/Paperbase';
import Content from './layout/Content';

// Vistas del menu lateral
import IncidentesView from './pages/IncidentesView';
import ArcoView from './pages/ArcoView';
import UsuariosView from './pages/UsuariosView';
import AuditoriasView from './pages/AuditoriasView';
import SeguimientoView from './pages/SeguimientoView';
import DocumentacionView from './pages/DocumentacionView';
import Dashboard from './pages/Dashboard';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Login />} />

        <Route element={<Paperbase />}>
          <Route path="/fuentes" element={<DocumentacionView />} />
          <Route path="/seguimiento" element={<SeguimientoView />} />
          <Route path="/incidentes" element={<IncidentesView />} />
          <Route path="/arco" element={<ArcoView />} />
          <Route path="/usuarios" element={<UsuariosView />} />
          <Route path="/auditorias" element={<AuditoriasView />} />
          <Route path="/dashboard" element={<Dashboard />} />
        </Route>

        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Router>
  );
}

export default App;