import { useState } from 'react';
import { listarUsuarios, crearUsuario, actualizarUsuario, cambiarEstadoUsuario } from '../services/userService.js';
import { useAuth } from '../context/AuthContext.jsx';
import UsuarioForm from '../components/UsuarioForm.jsx';

export default function Usuarios() {
  const { usuario: actual } = useAuth();
  const [usuarios, setUsuarios] = useState(() => listarUsuarios());
  const [formulario, setFormulario] = useState(null);
  const [aviso, setAviso] = useState('');
  const [error, setError] = useState('');

  const recargar = (mensaje = '') => {
    setUsuarios(listarUsuarios());
    setAviso(mensaje);
    setError('');
  };

  const guardar = (datos) => {
    if (formulario.usuario) {
      actualizarUsuario(formulario.usuario.id, datos);
      recargar('Usuario actualizado.');
    } else {
      crearUsuario(datos);
      recargar('Usuario creado.');
    }
    setFormulario(null);
  };

  const alternar = (u) => {
    try {
      cambiarEstadoUsuario(u.id, !u.activo);
      recargar(`Usuario ${u.activo ? 'desactivado' : 'activado'}.`);
    } catch (err) {
      setAviso('');
      setError(err.message);
    }
  };

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <div>
          <h1 className="h3 mb-1">Usuarios del sistema</h1>
          <p className="text-muted mb-0">Crea, edita, desactiva y asigna roles.</p>
        </div>
        {!formulario && <button type="button" className="btn btn-dark" onClick={() => setFormulario({})}>+ Nuevo usuario</button>}
      </div>

      {formulario && <UsuarioForm usuario={formulario.usuario} onGuardar={guardar} onCancelar={() => setFormulario(null)} />}
      {aviso && <div className="alert alert-success" role="status">{aviso}</div>}
      {error && <div className="alert alert-danger" role="alert">{error}</div>}

      <div className="table-responsive">
        <table className="table table-hover align-middle">
          <thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Estado</th><th>Acciones</th></tr></thead>
          <tbody>
            {usuarios.map((u) => (
              <tr key={u.id}>
                <td className="fw-semibold">{u.nombre}</td>
                <td>{u.email}</td>
                <td><span className="badge text-bg-secondary">{u.rol}</span></td>
                <td>{u.activo ? <span className="badge text-bg-success">Activo</span> : <span className="badge text-bg-danger">Desactivado</span>}</td>
                <td className="text-nowrap">
                  <button type="button" className="btn btn-outline-dark btn-sm me-1" onClick={() => setFormulario({ usuario: u })} aria-label={`Editar a ${u.nombre}`}>Editar</button>
                  <button
                    type="button"
                    className={`btn btn-sm ${u.activo ? 'btn-outline-danger' : 'btn-outline-success'}`}
                    onClick={() => alternar(u)}
                    disabled={u.id === actual.id}
                    title={u.id === actual.id ? 'No puedes desactivar tu propia cuenta' : undefined}
                    aria-label={`${u.activo ? 'Desactivar' : 'Activar'} a ${u.nombre}`}
                  >
                    {u.activo ? 'Desactivar' : 'Activar'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
