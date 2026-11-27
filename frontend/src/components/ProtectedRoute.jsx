import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth, rutaInicio } from '../context/AuthContext.jsx';

/**
 * Protege rutas: sin sesión redirige al login; con un rol no permitido redirige al inicio del usuario.
 * Si `roles` no se indica, basta con estar autenticado. Mientras se valida la sesión guardada no decide.
 */
export default function ProtectedRoute({ roles }) {
  const { usuario, cargando } = useAuth();
  const location = useLocation();

  if (cargando) {
    return (
      <div className="text-muted py-4" role="status">
        Verificando sesión...
      </div>
    );
  }
  if (!usuario) return <Navigate to="/login" replace state={{ desde: location.pathname }} />;
  if (roles && !roles.includes(usuario.rol)) return <Navigate to={rutaInicio(usuario)} replace />;
  return <Outlet />;
}
