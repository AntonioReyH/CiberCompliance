import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Paperbase from './layout/Paperbase';
import IncidentesView from './pages/IncidentesView';
import UsuariosView from './pages/UsuariosView';
import AuditoriasView from './pages/AuditoriasView';
import SeguimientoView from './pages/SeguimientoView';
import DocumentacionView from './pages/DocumentacionView';
import Dashboard from './pages/Dashboard';
import { usePermissions, CAPACIDADES } from './hooks/usePermissions';

function ProtectedRoute({
  children,
  requiredAny = [],
}: {
  children: React.ReactElement;
  requiredAny?: string[];
}) {
  const token = localStorage.getItem('access_token');
  const { canAny } = usePermissions();

  if (!token) return <Navigate to="/" replace />;
  if (requiredAny.length > 0 && !canAny(requiredAny)) {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
}

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Login />} />

        <Route element={<Paperbase />}>
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/fuentes"
            element={
              <ProtectedRoute requiredAny={[CAPACIDADES.LEYES_LEER, CAPACIDADES.NORMAS_LEER]}>
                <DocumentacionView />
              </ProtectedRoute>
            }
          />
          <Route
            path="/seguimiento"
            element={
              <ProtectedRoute requiredAny={[CAPACIDADES.MATRIZ_LEER]}>
                <SeguimientoView />
              </ProtectedRoute>
            }
          />
          <Route
            path="/incidentes"
            element={
              <ProtectedRoute requiredAny={[CAPACIDADES.INCIDENTES_LEER]}>
                <IncidentesView />
              </ProtectedRoute>
            }
          />
          <Route
            path="/usuarios"
            element={
              <ProtectedRoute requiredAny={[CAPACIDADES.USUARIOS_GESTIONAR]}>
                <UsuariosView />
              </ProtectedRoute>
            }
          />
          <Route
            path="/auditorias"
            element={
              <ProtectedRoute requiredAny={[CAPACIDADES.AUDITORIA_VER_LOGS]}>
                <AuditoriasView />
              </ProtectedRoute>
            }
          />
        </Route>

        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Router>
  );
}

export default App;