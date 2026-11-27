import { useMemo, useState } from 'react';
import { listarProductos, listarCategorias, filtrarProductos } from '../services/productService.js';
import { useCarga } from '../hooks/useCarga.js';
import EstadoCarga from '../components/EstadoCarga.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import ProductCard from '../components/ProductCard.jsx';

const SIN_DATOS = [];
const FILTROS_INICIALES = { texto: '', categoria: '', marca: '', soloDisponibles: false, precioMax: '', orden: '' };

export default function Catalogo() {
  const { usuario } = useAuth();
  const { agregar } = useCart();
  const { datos, cargando, error, recargar } = useCarga(async () => {
    const [productos, categorias] = await Promise.all([listarProductos(), listarCategorias()]);
    return { productos, categorias };
  }, []);
  const productos = datos?.productos ?? SIN_DATOS;
  const categorias = datos?.categorias ?? SIN_DATOS;
  const [filtros, setFiltros] = useState(FILTROS_INICIALES);
  const [aviso, setAviso] = useState('');

  const marcas = useMemo(() => [...new Set(productos.map((p) => p.marca))].sort((a, b) => a.localeCompare(b, 'es')), [productos]);
  const visibles = useMemo(() => filtrarProductos(productos, filtros), [productos, filtros]);
  const puedeComprar = usuario?.rol === 'Cliente';
  if (!datos) return <EstadoCarga cargando={cargando} error={error} onReintentar={recargar} />;

  const cambiar = (e) => {
    const { name, type, checked, value } = e.target;
    setFiltros({ ...filtros, [name]: type === 'checkbox' ? checked : value });
  };

  const agregarAlCarrito = (producto) => {
    agregar(producto, 1);
    setAviso(`"${producto.nombre}" se agregó al carrito.`);
  };

  return (
    <>
      <div className="mb-3">
        <h1 className="h3 mb-1">Catálogo de productos</h1>
        <p className="text-muted mb-0">Precios en pesos chilenos y disponibilidad actualizada.</p>
      </div>

      <form className="card card-body mb-3 sv-card" role="search" aria-label="Filtros del catálogo" onSubmit={(e) => e.preventDefault()}>
        <div className="row g-2">
          <div className="col-12 col-lg-4">
            <label htmlFor="f-texto" className="form-label small mb-1">Buscar</label>
            <input id="f-texto" name="texto" type="search" className="form-control" placeholder="Nombre, marca, modelo o código" value={filtros.texto} onChange={cambiar} />
          </div>
          <div className="col-6 col-lg-2">
            <label htmlFor="f-categoria" className="form-label small mb-1">Categoría</label>
            <select id="f-categoria" name="categoria" className="form-select" value={filtros.categoria} onChange={cambiar}>
              <option value="">Todas</option>
              {categorias.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="col-6 col-lg-2">
            <label htmlFor="f-marca" className="form-label small mb-1">Marca</label>
            <select id="f-marca" name="marca" className="form-select" value={filtros.marca} onChange={cambiar}>
              <option value="">Todas</option>
              {marcas.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <div className="col-6 col-lg-2">
            <label htmlFor="f-precio" className="form-label small mb-1">Precio máximo</label>
            <input id="f-precio" name="precioMax" type="number" min="0" step="1000" className="form-control" placeholder="Sin límite" value={filtros.precioMax} onChange={cambiar} />
          </div>
          <div className="col-6 col-lg-2">
            <label htmlFor="f-orden" className="form-label small mb-1">Ordenar por</label>
            <select id="f-orden" name="orden" className="form-select" value={filtros.orden} onChange={cambiar}>
              <option value="">Relevancia</option>
              <option value="precio-asc">Precio: menor a mayor</option>
              <option value="precio-desc">Precio: mayor a menor</option>
              <option value="nombre">Nombre (A-Z)</option>
            </select>
          </div>
        </div>
        <div className="d-flex flex-wrap justify-content-between align-items-center mt-3 gap-2">
          <div className="form-check">
            <input id="f-disp" name="soloDisponibles" type="checkbox" className="form-check-input" checked={filtros.soloDisponibles} onChange={cambiar} />
            <label htmlFor="f-disp" className="form-check-label">Solo productos con stock</label>
          </div>
          <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setFiltros(FILTROS_INICIALES)}>
            Limpiar filtros
          </button>
        </div>
      </form>

      <div aria-live="polite">
        {aviso && (
          <div className="alert alert-success alert-dismissible" role="status">
            {aviso}
            <button type="button" className="btn-close" aria-label="Cerrar aviso" onClick={() => setAviso('')} />
          </div>
        )}
      </div>

      <p className="text-muted small" data-testid="resultados">{visibles.length} producto(s) encontrado(s)</p>

      {visibles.length === 0 ? (
        <div className="alert alert-info">No encontramos productos con esos filtros. Prueba con otra búsqueda.</div>
      ) : (
        <div className="row g-3">
          {visibles.map((p) => (
            <div key={p.codigo} className="col-12 col-sm-6 col-lg-4 col-xl-3">
              <ProductCard producto={p} puedeComprar={puedeComprar} onAgregar={agregarAlCarrito} />
            </div>
          ))}
        </div>
      )}
    </>
  );
}
