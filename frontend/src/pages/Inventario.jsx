import { useMemo, useState } from 'react';
import {
  listarProductos, listarCategorias, filtrarProductos, actualizarStock, crearProducto,
  actualizarProducto, eliminarProducto, UMBRAL_STOCK_BAJO,
} from '../services/productService.js';
import { useCarga } from '../hooks/useCarga.js';
import EstadoCarga from '../components/EstadoCarga.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import StockBadge from '../components/StockBadge.jsx';
import ProductoForm from '../components/ProductoForm.jsx';
import { formatCLP } from '../utils/format.js';
import { validarStock } from '../utils/validators.js';

function FilaStock({ producto, onCambio, esAdmin, onEditar, onEliminar }) {
  const [valor, setValor] = useState(String(producto.stock));
  const [error, setError] = useState('');

  const guardar = async (e) => {
    e.preventDefault();
    const msg = validarStock(valor);
    setError(msg);
    if (msg) return;
    try {
      await actualizarStock(producto.codigo, Number(valor));
      onCambio(`Stock de ${producto.codigo} actualizado a ${Number(valor)}.`);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <tr>
      <td>{producto.codigo}</td>
      <td>
        <div className="fw-semibold">{producto.nombre}</div>
        <div className="small text-muted">{producto.marca} · {producto.categoria}</div>
      </td>
      <td className="text-end">{formatCLP(producto.precio)}</td>
      <td><StockBadge stock={producto.stock} /></td>
      <td style={{ minWidth: 190 }}>
        <form onSubmit={guardar} className="d-flex gap-1" aria-label={`Actualizar stock de ${producto.codigo}`}>
          <input
            type="number"
            min="0"
            className={`form-control form-control-sm${error ? ' is-invalid' : ''}`}
            aria-label={`Nuevo stock de ${producto.codigo}`}
            value={valor}
            onChange={(e) => setValor(e.target.value)}
          />
          <button type="submit" className="btn btn-dark btn-sm">Guardar</button>
        </form>
        {error && <div className="text-danger small" role="alert">{error}</div>}
      </td>
      {esAdmin && (
        <td className="text-nowrap">
          <button type="button" className="btn btn-outline-dark btn-sm me-1" onClick={() => onEditar(producto)} aria-label={`Editar ${producto.codigo}`}>Editar</button>
          <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => onEliminar(producto)} aria-label={`Eliminar ${producto.codigo}`}>Eliminar</button>
        </td>
      )}
    </tr>
  );
}

const SIN_DATOS = [];

export default function Inventario() {
  const { usuario } = useAuth();
  const esAdmin = usuario.rol === 'Administrador';
  const { datos, cargando, error: errorCarga, recargar } = useCarga(async () => {
    const [productos, categorias] = await Promise.all([listarProductos(), listarCategorias()]);
    return { productos, categorias };
  }, []);
  const [texto, setTexto] = useState('');
  const [categoria, setCategoria] = useState('');
  const [soloBajo, setSoloBajo] = useState(false);
  const [aviso, setAviso] = useState('');
  const [error, setError] = useState('');
  const [formulario, setFormulario] = useState(null); // null | { producto?: {...} }

  const productos = datos?.productos ?? SIN_DATOS;
  const categorias = datos?.categorias ?? SIN_DATOS;

  const visibles = useMemo(() => {
    const base = filtrarProductos(productos, { texto, categoria });
    return soloBajo ? base.filter((p) => p.stock <= UMBRAL_STOCK_BAJO) : base;
  }, [productos, texto, categoria, soloBajo]);

  if (!datos) return <EstadoCarga cargando={cargando} error={errorCarga} onReintentar={recargar} />;

  const refrescar = (mensaje = '') => {
    setError('');
    setAviso(mensaje);
    recargar();
  };

  const guardarProducto = async (datosForm) => {
    if (formulario.producto) {
      await actualizarProducto(formulario.producto.codigo, datosForm);
      refrescar(`Producto ${formulario.producto.codigo} actualizado.`);
    } else {
      const nuevo = await crearProducto(datosForm);
      refrescar(`Producto ${nuevo.codigo} creado.`);
    }
    setFormulario(null);
  };

  const eliminar = async (producto) => {
    if (!window.confirm(`¿Eliminar "${producto.nombre}" del catálogo? Esta acción no se puede deshacer.`)) return;
    try {
      await eliminarProducto(producto.codigo);
      refrescar(`Producto ${producto.codigo} eliminado.`);
    } catch (err) {
      setAviso('');
      setError(err.message);
    }
  };

  const bajos = productos.filter((p) => p.stock <= UMBRAL_STOCK_BAJO).length;

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <div>
          <h1 className="h3 mb-1">Inventario</h1>
          <p className="text-muted mb-0">{productos.length} productos · <span data-testid="stock-bajo">{bajos}</span> con stock bajo o agotado</p>
        </div>
        {esAdmin && !formulario && (
          <button type="button" className="btn btn-dark" onClick={() => setFormulario({})}>+ Nuevo producto</button>
        )}
      </div>

      {formulario && (
        <ProductoForm producto={formulario.producto} categorias={categorias} onGuardar={guardarProducto} onCancelar={() => setFormulario(null)} />
      )}

      {aviso && <div className="alert alert-success" role="status">{aviso}</div>}
      {error && <div className="alert alert-danger" role="alert">{error}</div>}

      <div className="row g-2 mb-3">
        <div className="col-12 col-md-5">
          <label htmlFor="inv-texto" className="form-label small mb-1">Buscar</label>
          <input id="inv-texto" type="search" className="form-control" placeholder="Nombre, marca o código" value={texto} onChange={(e) => setTexto(e.target.value)} />
        </div>
        <div className="col-12 col-md-4">
          <label htmlFor="inv-cat" className="form-label small mb-1">Categoría</label>
          <select id="inv-cat" className="form-select" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
            <option value="">Todas</option>
            {categorias.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="col-12 col-md-3 d-flex align-items-end">
          <div className="form-check">
            <input id="inv-bajo" type="checkbox" className="form-check-input" checked={soloBajo} onChange={(e) => setSoloBajo(e.target.checked)} />
            <label htmlFor="inv-bajo" className="form-check-label">Solo stock bajo (≤ {UMBRAL_STOCK_BAJO})</label>
          </div>
        </div>
      </div>

      <div className="table-responsive">
        <table className="table table-hover align-middle">
          <thead>
            <tr><th>Código</th><th>Producto</th><th className="text-end">Precio</th><th>Estado</th><th>Actualizar stock</th>{esAdmin && <th>Acciones</th>}</tr>
          </thead>
          <tbody>
            {visibles.map((p) => (
              <FilaStock
                key={`${p.codigo}-${p.stock}`}
                producto={p}
                esAdmin={esAdmin}
                onCambio={refrescar}
                onEditar={(prod) => setFormulario({ producto: prod })}
                onEliminar={eliminar}
              />
            ))}
          </tbody>
        </table>
      </div>
      {visibles.length === 0 && <div className="alert alert-info">No hay productos que coincidan con los filtros.</div>}
    </>
  );
}
