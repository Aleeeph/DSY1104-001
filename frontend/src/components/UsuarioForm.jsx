import { useState } from 'react';
import FormField from './FormField.jsx';
import { validarUsuario } from '../utils/validators.js';
import { ROLES } from '../services/userService.js';

const VACIO = { nombre: '', email: '', telefono: '', rol: 'Vendedor', password: '' };

/** Formulario de alta y edición de usuarios del sistema (solo Administrador). */
export default function UsuarioForm({ usuario, onGuardar, onCancelar }) {
  const esNuevo = !usuario;
  const [datos, setDatos] = useState(usuario ? { ...usuario, password: '' } : VACIO);
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');

  const cambiar = (e) => setDatos({ ...datos, [e.target.name]: e.target.value });

  const enviar = async (e) => {
    e.preventDefault();
    setErrorGeneral('');
    const errs = validarUsuario(datos, { esNuevo });
    setErrores(errs);
    if (Object.keys(errs).length) return;
    try {
      await onGuardar(datos);
    } catch (err) {
      if (err.errores && Object.keys(err.errores).length) setErrores(err.errores);
      else setErrorGeneral(err.message);
    }
  };

  return (
    <form onSubmit={enviar} noValidate className="card card-body sv-card mb-4" aria-label={esNuevo ? 'Nuevo usuario' : 'Editar usuario'}>
      <h2 className="h5">{esNuevo ? 'Nuevo usuario' : `Editar a ${usuario.nombre}`}</h2>
      {errorGeneral && <div className="alert alert-danger" role="alert">{errorGeneral}</div>}
      <div className="row">
        <FormField className="col-md-6" label="Nombre completo" name="nombre" value={datos.nombre} onChange={cambiar} error={errores.nombre} />
        <FormField className="col-md-6" label="Correo electrónico" name="email" type="email" value={datos.email} onChange={cambiar} error={errores.email} />
        <FormField className="col-md-4" label="Celular (opcional)" name="telefono" type="tel" value={datos.telefono} onChange={cambiar} error={errores.telefono} />
        <FormField className="col-md-4" label="Rol" name="rol" as="select" value={datos.rol} onChange={cambiar} error={errores.rol}>
          {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
        </FormField>
        <FormField
          className="col-md-4"
          label={esNuevo ? 'Contraseña' : 'Nueva contraseña (opcional)'}
          name="password"
          type="password"
          value={datos.password}
          onChange={cambiar}
          error={errores.password}
          autoComplete="new-password"
          help={esNuevo ? undefined : 'Déjala vacía para mantener la actual.'}
        />
      </div>
      <div className="d-flex gap-2">
        <button type="submit" className="btn btn-dark">{esNuevo ? 'Crear usuario' : 'Guardar cambios'}</button>
        <button type="button" className="btn btn-outline-secondary" onClick={onCancelar}>Cancelar</button>
      </div>
    </form>
  );
}
