import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Paperbase from './layout/Paperbase';
import Content from './layout/Content';

// Vistas del menu lateral
import IncidentesView from './pages/IncidentesView';
import EvaluacionView from './pages/EvaluacionView';
import ArcoView from './pages/ArcoView';
import UsuariosView from './pages/UsuariosView';
import LeyesView from './pages/LeyesView';
import ControlesView from './pages/ControlesView';
import AuditoriasView from './pages/AuditoriasView';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Login />} />

        <Route element={<Paperbase />}>
          <Route path="/dashboard" element={<Content />} />
          <Route path="/leyes" element={<LeyesView />} />
          <Route path="/controles" element={<ControlesView />} />
          <Route path="/evaluacion" element={<EvaluacionView />} />
          {/* AQUÍ INYECTAMOS EL COMPONENTE REAL */}
          <Route path="/incidentes" element={<IncidentesView />} />
          <Route path="/arco" element={<ArcoView />} />
          <Route path="/usuarios" element={<UsuariosView />} />
          <Route path="/auditorias" element={<AuditoriasView />} />
        </Route>

        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Router>
  );
}

export default App;