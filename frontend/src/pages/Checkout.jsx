import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { crearPedido } from '../services/orderService.js';
import FormField from '../components/FormField.jsx';
import { validarCheckout } from '../utils/validators.js';
import { calcularEnvio, calcularTotal } from '../utils/cart.js';
import { formatCLP } from '../utils/format.js';
import { REGIONES } from '../utils/regiones.js';

export default function Checkout() {
  const { usuario } = useAuth();
  const { items, subtotal, vaciar } = useCart();
  const navigate = useNavigate();
  const [datos, setDatos] = useState({
    nombre: usuario?.nombre || '',
    email: usuario?.email || '',
    telefono: usuario?.telefono || '',
    tipoEntrega: 'despacho',
    direccion: '',
    comuna: '',
    region: '',
    courier: 'Starken',
    metodoPago: 'transferencia',
    nroOperacion: '',
  });
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (items.length === 0) return <Navigate to="/carrito" replace />;

  const envio = calcularEnvio(subtotal, datos.tipoEntrega);
  const total = calcularTotal(subtotal, datos.tipoEntrega);

  const cambiar = (e) => {
    const { name, value } = e.target;
    const nuevo = { ...datos, [name]: value };
    // El pago en tienda solo existe con retiro: si cambia a despacho, vuelve a transferencia.
    if (name === 'tipoEntrega' && value === 'despacho' && nuevo.metodoPago === 'pago_tienda') nuevo.metodoPago = 'transferencia';
    setDatos(nuevo);
  };

  const enviar = async (e) => {
    e.preventDefault();
    setErrorGeneral('');
    const errs = validarCheckout(datos);
    setErrores(errs);
    if (Object.keys(errs).length) return;
    setEnviando(true);
    try {
      const pedido = await crearPedido({ items, datos });
      navigate(`/pedido/${pedido.id}`, { replace: true, state: { nuevo: true } });
      vaciar();
    } catch (err) {
      if (err.errores && Object.keys(err.errores).length) setErrores(err.errores);
      else setErrorGeneral(err.message);
      setEnviando(false);
    }
  };

  return (
    <>
      <h1 className="h3 mb-3">Confirmar pedido</h1>
      {errorGeneral && (
        <div className="alert alert-danger" role="alert">
          {errorGeneral} <Link to="/carrito">Revisar carrito</Link>
        </div>
      )}
      <form onSubmit={enviar} noValidate>
        <div className="row g-4">
          <div className="col-12 col-lg-8">
            <fieldset className="card card-body sv-card mb-3">
              <legend className="h5">1. Datos de contacto</legend>
              <div className="row">
                <FormField className="col-md-6" label="Nombre de quien recibe" name="nombre" value={datos.nombre} onChange={cambiar} error={errores.nombre} />
                <FormField className="col-md-6" label="Celular" name="telefono" type="tel" value={datos.telefono} onChange={cambiar} error={errores.telefono} placeholder="+56 9 1234 5678" />
                <FormField className="col-12" label="Correo electrónico" name="email" type="email" value={datos.email} onChange={cambiar} error={errores.email} />
              </div>
            </fieldset>

            <fieldset className="card card-body sv-card mb-3">
              <legend className="h5">2. Entrega</legend>
              <div className="mb-3" role="radiogroup" aria-label="Tipo de entrega">
                <div className="form-check">
                  <input className="form-check-input" type="radio" id="entrega-despacho" name="tipoEntrega" value="despacho" checked={datos.tipoEntrega === 'despacho'} onChange={cambiar} />
                  <label className="form-check-label" htmlFor="entrega-despacho">Despacho a domicilio por courier</label>
                </div>
                <div className="form-check">
                  <input className="form-check-input" type="radio" id="entrega-retiro" name="tipoEntrega" value="retiro" checked={datos.tipoEntrega === 'retiro'} onChange={cambiar} />
                  <label className="form-check-label" htmlFor="entrega-retiro">Retiro en tienda (Viña del Mar) · sin costo</label>
                </div>
                {errores.tipoEntrega && <div className="text-danger small" role="alert">{errores.tipoEntrega}</div>}
              </div>
              {datos.tipoEntrega === 'despacho' ? (
                <div className="row">
                  <FormField className="col-12" label="Dirección (calle y número)" name="direccion" value={datos.direccion} onChange={cambiar} error={errores.direccion} />
                  <FormField className="col-md-6" label="Comuna" name="comuna" value={datos.comuna} onChange={cambiar} error={errores.comuna} />
                  <FormField className="col-md-6" label="Región" name="region" as="select" value={datos.region} onChange={cambiar} error={errores.region}>
                    <option value="">Selecciona una región</option>
                    {REGIONES.map((r) => <option key={r} value={r}>{r}</option>)}
                  </FormField>
                  <FormField className="col-md-6" label="Courier" name="courier" as="select" value={datos.courier} onChange={cambiar} error={errores.courier}>
                    <option value="Starken">Starken</option>
                    <option value="Chilexpress">Chilexpress</option>
                  </FormField>
                </div>
              ) : (
                <div className="alert alert-light border mb-0">
                  Retirarás tu pedido en <strong>Sonido Vivo, Viña del Mar</strong>. Te avisaremos cuando esté listo. Revisa la <Link to="/ubicacion">ubicación y cómo llegar</Link>.
                </div>
              )}
            </fieldset>

            <fieldset className="card card-body sv-card mb-3">
              <legend className="h5">3. Pago</legend>
              <div className="mb-3" role="radiogroup" aria-label="Método de pago">
                <div className="form-check">
                  <input className="form-check-input" type="radio" id="pago-transferencia" name="metodoPago" value="transferencia" checked={datos.metodoPago === 'transferencia'} onChange={cambiar} />
                  <label className="form-check-label" htmlFor="pago-transferencia">Transferencia bancaria</label>
                </div>
                <div className="form-check">
                  <input className="form-check-input" type="radio" id="pago-tienda" name="metodoPago" value="pago_tienda" checked={datos.metodoPago === 'pago_tienda'} onChange={cambiar} />
                  <label className="form-check-label" htmlFor="pago-tienda">Pagar en tienda al retirar (solo retiro)</label>
                </div>
                {errores.metodoPago && <div className="text-danger small" role="alert">{errores.metodoPago}</div>}
              </div>
              {datos.metodoPago === 'transferencia' && (
                <>
                  <div className="alert alert-light border small">
                    Transfiere a la cuenta de Sonido Vivo: <strong>Banco Demo · Cuenta corriente 000-123456-7 · pagos@sonidovivo.cl</strong>. Luego ingresa el N° de operación del comprobante.
                  </div>
                  <FormField label="N° de operación del comprobante" name="nroOperacion" value={datos.nroOperacion} onChange={cambiar} error={errores.nroOperacion} placeholder="Ej: 84512367" />
                </>
              )}
            </fieldset>
          </div>

          <div className="col-12 col-lg-4">
            <div className="card sv-card">
              <div className="card-body">
                <h2 className="h5">Resumen del pedido</h2>
                <ul className="list-unstyled small">
                  {items.map((i) => (
                    <li key={i.codigo} className="d-flex justify-content-between">
                      <span>{i.cantidad} × {i.nombre}</span>
                      <span>{formatCLP(i.precio * i.cantidad)}</span>
                    </li>
                  ))}
                </ul>
                <hr />
                <div className="d-flex justify-content-between"><span>Subtotal</span><span>{formatCLP(subtotal)}</span></div>
                <div className="d-flex justify-content-between"><span>Envío</span><span data-testid="envio">{envio === 0 ? 'Gratis' : formatCLP(envio)}</span></div>
                <div className="d-flex justify-content-between fs-5 fw-bold mt-2"><span>Total</span><span data-testid="total">{formatCLP(total)}</span></div>
                <button type="submit" className="btn btn-dark w-100 mt-3" disabled={enviando}>Confirmar pedido</button>
              </div>
            </div>
          </div>
        </div>
      </form>
    </>
  );
}
