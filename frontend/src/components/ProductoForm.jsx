import { useState } from 'react';
import FormField from './FormField.jsx';
import { validarProducto } from '../utils/validators.js';

const VACIO = { codigo: '', categoria: '', nombre: '', marca: '', modelo: '', stock: '', precio: '', descripcion: '' };

/** Formulario de alta y edición de productos (solo Administrador). */
export default function ProductoForm({ producto, categorias = [], onGuardar, onCancelar }) {
  const esNuevo = !producto;
  const [datos, setDatos] = useState(producto ? { ...producto } : VACIO);
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');

  const cambiar = (e) => setDatos({ ...datos, [e.target.name]: e.target.value });

  const enviar = async (e) => {
    e.preventDefault();
    setErrorGeneral('');
    const errs = validarProducto(datos, { esNuevo });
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
    <form onSubmit={enviar} noValidate className="card card-body sv-card mb-4" aria-label={esNuevo ? 'Nuevo producto' : 'Editar producto'}>
      <h2 className="h5">{esNuevo ? 'Nuevo producto' : `Editar ${producto.codigo}`}</h2>
      {errorGeneral && <div className="alert alert-danger" role="alert">{errorGeneral}</div>}
      <div className="row">
        <FormField className="col-md-3" label="Código" name="codigo" value={datos.codigo} onChange={cambiar} error={errores.codigo} disabled={!esNuevo} placeholder="GA006" />
        <FormField className="col-md-5" label="Nombre" name="nombre" value={datos.nombre} onChange={cambiar} error={errores.nombre} />
        <FormField className="col-md-4" label="Categoría" name="categoria" as="select" value={datos.categoria} onChange={cambiar} error={errores.categoria}>
          <option value="">Selecciona una categoría</option>
          {categorias.map((c) => <option key={c} value={c}>{c}</option>)}
        </FormField>
        <FormField className="col-md-4" label="Marca" name="marca" value={datos.marca} onChange={cambiar} error={errores.marca} />
        <FormField className="col-md-4" label="Modelo" name="modelo" value={datos.modelo} onChange={cambiar} error={errores.modelo} />
        <FormField className="col-md-2" label="Stock" name="stock" type="number" min="0" value={datos.stock} onChange={cambiar} error={errores.stock} />
        <FormField className="col-md-2" label="Precio (CLP)" name="precio" type="number" min="1" value={datos.precio} onChange={cambiar} error={errores.precio} />
        <FormField className="col-12" label="Descripción" name="descripcion" as="textarea" rows="2" value={datos.descripcion} onChange={cambiar} error={errores.descripcion} />
      </div>
      <div className="d-flex gap-2">
        <button type="submit" className="btn btn-dark">{esNuevo ? 'Crear producto' : 'Guardar cambios'}</button>
        <button type="button" className="btn btn-outline-secondary" onClick={onCancelar}>Cancelar</button>
      </div>
    </form>
  );
}
