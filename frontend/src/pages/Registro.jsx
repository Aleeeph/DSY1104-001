import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth, rutaInicio } from '../context/AuthContext.jsx';
import FormField from '../components/FormField.jsx';
import { validarRegistro } from '../utils/validators.js';

export default function Registro() {
  const { usuario, registrar } = useAuth();
  const navigate = useNavigate();
  const [datos, setDatos] = useState({ nombre: '', email: '', telefono: '', password: '', confirmar: '' });
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');

  if (usuario) return <Navigate to={rutaInicio(usuario)} replace />;

  const cambiar = (e) => setDatos({ ...datos, [e.target.name]: e.target.value });

  const enviar = (e) => {
    e.preventDefault();
    setErrorGeneral('');
    const errs = validarRegistro(datos);
    setErrores(errs);
    if (Object.keys(errs).length) return;
    try {
      const u = registrar(datos);
      navigate(rutaInicio(u), { replace: true });
    } catch (err) {
      if (err.errores) setErrores(err.errores);
      else setErrorGeneral(err.message);
    }
  };

  return (
    <div className="row justify-content-center">
      <div className="col-12 col-md-9 col-lg-6">
        <div className="card sv-card shadow-sm">
          <div className="card-body p-4">
            <h1 className="h3 mb-1">Crear cuenta de cliente</h1>
            <p className="text-muted">Con tu cuenta podrás hacer pedidos y ver el historial de tus compras.</p>
            {errorGeneral && (
              <div className="alert alert-danger" role="alert">
                {errorGeneral}
              </div>
            )}
            <form onSubmit={enviar} noValidate>
              <FormField label="Nombre completo" name="nombre" value={datos.nombre} onChange={cambiar} error={errores.nombre} autoComplete="name" />
              <FormField label="Correo electrónico" name="email" type="email" value={datos.email} onChange={cambiar} error={errores.email} autoComplete="email" />
              <FormField label="Celular" name="telefono" type="tel" value={datos.telefono} onChange={cambiar} error={errores.telefono} placeholder="+56 9 1234 5678" help="Lo usaremos para coordinar tu despacho o retiro." />
              <div className="row">
                <FormField className="col-md-6" label="Contraseña" name="password" type="password" value={datos.password} onChange={cambiar} error={errores.password} autoComplete="new-password" help="Mínimo 8 caracteres, con letras y números." />
                <FormField className="col-md-6" label="Repetir contraseña" name="confirmar" type="password" value={datos.confirmar} onChange={cambiar} error={errores.confirmar} autoComplete="new-password" />
              </div>
              <button type="submit" className="btn btn-dark w-100">
                Crear cuenta
              </button>
            </form>
            <p className="mt-3 mb-0 text-center">
              ¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
