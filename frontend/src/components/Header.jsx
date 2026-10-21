import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';

function enlacesPorRol(rol) {
  const comunes = [
    { to: '/catalogo', texto: 'Catálogo' },
    { to: '/ubicacion', texto: 'Tienda' },
  ];
  if (rol === 'Cliente') {
    return [...comunes, { to: '/mis-pedidos', texto: 'Mis pedidos' }];
  }
  if (rol === 'Vendedor') {
    return [{ to: '/gestion/pedidos', texto: 'Pedidos' }, { to: '/gestion/inventario', texto: 'Inventario' }, ...comunes];
  }
  if (rol === 'Administrador') {
    return [
      { to: '/admin/reportes', texto: 'Reportes' },
      { to: '/gestion/pedidos', texto: 'Pedidos' },
      { to: '/gestion/inventario', texto: 'Inventario' },
      { to: '/admin/usuarios', texto: 'Usuarios' },
      ...comunes,
    ];
  }
  return [];
}

export default function Header() {
  const { usuario, logout } = useAuth();
  const { cantidad } = useCart();
  const [abierto, setAbierto] = useState(false);
  const navigate = useNavigate();

  const cerrar = () => setAbierto(false);
  const salir = () => {
    cerrar();
    logout();
    navigate('/login');
  };

  return (
    <header className="sv-header">
      <nav className="navbar navbar-expand-lg navbar-dark" aria-label="Navegación principal">
        <div className="container">
          <Link className="navbar-brand sv-brand" to={usuario ? '/' : '/login'} onClick={cerrar}>
            <span aria-hidden="true">🎸</span> Sonido <span className="sv-accent">Vivo</span>
          </Link>
          <button
            className="navbar-toggler"
            type="button"
            aria-controls="menu-principal"
            aria-expanded={abierto}
            aria-label="Mostrar u ocultar menú"
            onClick={() => setAbierto((v) => !v)}
          >
            <span className="navbar-toggler-icon" />
          </button>
          <div id="menu-principal" className={`collapse navbar-collapse${abierto ? ' show' : ''}`}>
            <ul className="navbar-nav me-auto mb-2 mb-lg-0">
              {enlacesPorRol(usuario?.rol).map((l) => (
                <li className="nav-item" key={l.to}>
                  <NavLink className="nav-link" to={l.to} onClick={cerrar}>
                    {l.texto}
                  </NavLink>
                </li>
              ))}
            </ul>
            <div className="d-flex align-items-lg-center flex-column flex-lg-row gap-2">
              {usuario ? (
                <>
                  {usuario.rol === 'Cliente' && (
                    <Link to="/carrito" className="btn btn-outline-light btn-sm position-relative" onClick={cerrar}>
                      🛒 Carrito
                      {cantidad > 0 && (
                        <span className="badge rounded-pill bg-warning text-dark ms-2" aria-label={`${cantidad} productos en el carrito`}>
                          {cantidad}
                        </span>
                      )}
                    </Link>
                  )}
                  <span className="text-light small" data-testid="usuario-activo">
                    {usuario.nombre} · <span className="badge text-bg-secondary">{usuario.rol}</span>
                  </span>
                  <button type="button" className="btn btn-warning btn-sm" onClick={salir}>
                    Cerrar sesión
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" className="btn btn-outline-light btn-sm" onClick={cerrar}>
                    Ingresar
                  </Link>
                  <Link to="/registro" className="btn btn-warning btn-sm" onClick={cerrar}>
                    Crear cuenta
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
}
