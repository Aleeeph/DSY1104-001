import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth, rutaInicio } from '../context/AuthContext.jsx';
import FormField from '../components/FormField.jsx';
import { validarLogin } from '../utils/validators.js';

export default function Login() {
  const { usuario, login, motivoSalida, limpiarMotivo } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [datos, setDatos] = useState({ email: '', password: '' });
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (usuario) return <Navigate to={rutaInicio(usuario)} replace />;

  const cambiar = (e) => setDatos({ ...datos, [e.target.name]: e.target.value });

  const enviar = async (e) => {
    e.preventDefault();
    setErrorGeneral('');
    limpiarMotivo();
    const errs = validarLogin(datos);
    setErrores(errs);
    if (Object.keys(errs).length) return;
    setEnviando(true);
    try {
      const u = await login(datos);
      navigate(location.state?.desde || rutaInicio(u), { replace: true });
    } catch (err) {
      setErrorGeneral(err.message);
      setEnviando(false);
    }
  };

  return (
    <div className="row justify-content-center">
      <div className="col-12 col-md-8 col-lg-5">
        <div className="card sv-card">
          <div className="card-body p-4">
            <h1 className="h3 mb-1">Iniciar sesión</h1>
            <p className="text-muted">Accede para ver el catálogo y gestionar tus pedidos.</p>
            {motivoSalida && (
              <div className="alert alert-warning" role="status">
                {motivoSalida}
              </div>
            )}
            {errorGeneral && (
              <div className="alert alert-danger" role="alert">
                {errorGeneral}
              </div>
            )}
            <form onSubmit={enviar} noValidate>
              <FormField label="Correo electrónico" name="email" type="email" value={datos.email} onChange={cambiar} error={errores.email} autoComplete="email" />
              <FormField label="Contraseña" name="password" type="password" value={datos.password} onChange={cambiar} error={errores.password} autoComplete="current-password" />
              <button type="submit" className="btn btn-dark w-100" disabled={enviando}>
                Ingresar
              </button>
            </form>
            <p className="mt-3 mb-0 text-center">
              ¿No tienes cuenta? <Link to="/registro">Regístrate como cliente</Link>
            </p>
          </div>
        </div>
        <div className="card mt-3 bg-light">
          <div className="card-body small">
            <strong>Cuentas de demostración</strong>
            <ul className="mb-0 mt-1">
              <li>Administrador: admin@sonidovivo.cl / Admin123</li>
              <li>Vendedor: vendedor@sonidovivo.cl / Vendedor123</li>
              <li>Cliente: cliente@sonidovivo.cl / Cliente123</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
