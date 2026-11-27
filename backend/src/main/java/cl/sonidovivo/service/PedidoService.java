package cl.sonidovivo.service;

import cl.sonidovivo.dto.PedidoDto;
import cl.sonidovivo.exception.NegocioException;
import cl.sonidovivo.model.EstadoPedido;
import cl.sonidovivo.model.Pedido;
import cl.sonidovivo.model.PedidoItem;
import cl.sonidovivo.model.Producto;
import cl.sonidovivo.model.Rol;
import cl.sonidovivo.model.Usuario;
import cl.sonidovivo.repository.PedidoRepository;
import cl.sonidovivo.repository.ProductoRepository;
import cl.sonidovivo.repository.UsuarioRepository;
import cl.sonidovivo.security.UsuarioActual;
import cl.sonidovivo.util.Validaciones;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PedidoService {

    public static final int ENVIO_COSTO = 5990;
    public static final int ENVIO_GRATIS_DESDE = 150000;
    private static final Set<String> COURIERS = Set.of("Starken", "Chilexpress");

    private final PedidoRepository pedidos;
    private final ProductoRepository productos;
    private final UsuarioRepository usuarios;

    public PedidoService(PedidoRepository pedidos, ProductoRepository productos, UsuarioRepository usuarios) {
        this.pedidos = pedidos;
        this.productos = productos;
        this.usuarios = usuarios;
    }

    /** Retiro en tienda: $0. Despacho: $5.990, gratis desde $150.000. */
    public static int calcularEnvio(int subtotal, String tipoEntrega) {
        if (!"despacho".equals(tipoEntrega)) {
            return 0;
        }
        return subtotal >= ENVIO_GRATIS_DESDE || subtotal == 0 ? 0 : ENVIO_COSTO;
    }

    /**
     * Crea el pedido en una sola transacción: valida los datos, bloquea los productos, comprueba el stock,
     * descuenta las unidades y registra el primer estado. Si algo falla no se descuenta ningún producto.
     */
    @Transactional
    public PedidoDto.Respuesta crear(UsuarioActual actual, PedidoDto.Solicitud s) {
        validarDatos(s);

        Map<String, Integer> cantidades = new LinkedHashMap<>();
        for (PedidoDto.ItemSolicitud item : s.items()) {
            cantidades.merge(item.codigo().trim(), item.cantidad(), Integer::sum);
        }
        Map<String, Producto> porCodigo = productos.bloquearPorCodigos(cantidades.keySet()).stream()
                .collect(Collectors.toMap(Producto::getCodigo, Function.identity()));

        for (Map.Entry<String, Integer> e : cantidades.entrySet()) {
            Producto p = porCodigo.get(e.getKey());
            if (p == null) {
                throw new NegocioException(HttpStatus.CONFLICT, "El producto " + e.getKey() + " ya no existe.");
            }
            if (p.getStock() < e.getValue()) {
                throw new NegocioException(HttpStatus.CONFLICT,
                        "Stock insuficiente para \"" + p.getNombre() + "\": quedan " + p.getStock() + " unidad(es).");
            }
        }

        Usuario usuario = usuarios.findById(actual.id())
                .orElseThrow(() -> new NegocioException(HttpStatus.UNAUTHORIZED, "La cuenta no existe."));
        Instant ahora = Instant.now();
        boolean despacho = "despacho".equals(s.tipoEntrega());

        Pedido pedido = new Pedido();
        pedido.setUsuario(usuario);
        pedido.setClienteNombre(s.nombre().trim());
        pedido.setClienteEmail(s.email().trim());
        pedido.setClienteTelefono(s.telefono().trim());
        pedido.setTipoEntrega(s.tipoEntrega());
        pedido.setDireccion(despacho ? s.direccion().trim() : null);
        pedido.setComuna(despacho ? s.comuna().trim() : null);
        pedido.setRegion(despacho ? s.region().trim() : null);
        pedido.setCourier(despacho ? s.courier() : null);
        pedido.setMetodoPago(s.metodoPago());
        pedido.setNroOperacion("transferencia".equals(s.metodoPago()) ? s.nroOperacion().trim() : null);
        pedido.setEstado(EstadoPedido.EN_PREPARACION);
        pedido.setFecha(ahora);

        int subtotal = 0;
        for (Map.Entry<String, Integer> e : cantidades.entrySet()) {
            Producto p = porCodigo.get(e.getKey());
            p.setStock(p.getStock() - e.getValue());
            PedidoItem item = new PedidoItem();
            item.setCodigo(p.getCodigo());
            item.setNombre(p.getNombre());
            item.setCategoria(p.getCategoria().getNombre());
            item.setPrecio(p.getPrecio());
            item.setCantidad(e.getValue());
            pedido.agregarItem(item);
            subtotal += p.getPrecio() * e.getValue();
        }
        int envio = calcularEnvio(subtotal, s.tipoEntrega());
        pedido.setSubtotal(subtotal);
        pedido.setEnvio(envio);
        pedido.setTotal(subtotal + envio);
        pedido.registrarEstado(EstadoPedido.EN_PREPARACION, ahora);

        pedidos.saveAndFlush(pedido);
        pedido.setCodigo(String.format("PV-%04d", pedido.getId()));
        return PedidoDto.Respuesta.desde(pedido);
    }

    @Transactional(readOnly = true)
    public List<PedidoDto.Respuesta> listarTodos() {
        return pedidos.findAllByOrderByFechaDesc().stream().map(PedidoDto.Respuesta::desde).toList();
    }

    @Transactional(readOnly = true)
    public List<PedidoDto.Respuesta> listarDeUsuario(Long usuarioId) {
        return pedidos.findByUsuarioIdOrderByFechaDesc(usuarioId).stream().map(PedidoDto.Respuesta::desde).toList();
    }

    /** Un cliente solo puede ver sus propios pedidos; el personal puede ver todos. */
    @Transactional(readOnly = true)
    public PedidoDto.Respuesta obtener(String codigo, UsuarioActual actual) {
        Pedido p = buscar(codigo);
        if (actual.rol() == Rol.CLIENTE && !p.getUsuario().getId().equals(actual.id())) {
            throw new NegocioException(HttpStatus.FORBIDDEN, "No tienes permiso para ver este pedido.");
        }
        return PedidoDto.Respuesta.desde(p);
    }

    /** Avanza el estado en orden. Un despacho exige número de seguimiento al pasar a Despachado. */
    @Transactional
    public PedidoDto.Respuesta actualizarEstado(String codigo, PedidoDto.EstadoSolicitud s) {
        Pedido p = buscar(codigo);
        EstadoPedido destino = EstadoPedido.desdeEtiqueta(s.estado());
        EstadoPedido siguiente = p.getEstado().siguiente();
        if (siguiente == null || destino != siguiente) {
            throw new NegocioException(HttpStatus.CONFLICT,
                    "Solo se puede pasar de \"" + p.getEstado().getEtiqueta() + "\" al estado siguiente.");
        }
        String tracking = s.tracking() == null ? "" : s.tracking().trim();
        boolean pideTracking = destino == EstadoPedido.DESPACHADO && "despacho".equals(p.getTipoEntrega());
        if (pideTracking && (tracking.length() < 5 || tracking.length() > 40)) {
            throw new NegocioException(HttpStatus.BAD_REQUEST,
                    "Ingresa el número de seguimiento del courier (mínimo 5 caracteres).",
                    Map.of("tracking", "Ingresa el número de seguimiento (5 a 40 caracteres)."));
        }
        p.setEstado(destino);
        if (pideTracking) {
            p.setTracking(tracking);
        }
        p.registrarEstado(destino, Instant.now());
        return PedidoDto.Respuesta.desde(pedidos.save(p));
    }

    private Pedido buscar(String codigo) {
        return pedidos.findByCodigo(codigo)
                .orElseThrow(() -> new NegocioException(HttpStatus.NOT_FOUND, "No encontramos el pedido " + codigo + "."));
    }

    private void validarDatos(PedidoDto.Solicitud s) {
        Map<String, String> e = new LinkedHashMap<>();
        if (!Validaciones.telefonoValido(s.telefono())) {
            e.put("telefono", "Ingresa un celular chileno válido, ej: +56 9 1234 5678.");
        }
        String tipo = s.tipoEntrega();
        if (!"despacho".equals(tipo) && !"retiro".equals(tipo)) {
            e.put("tipoEntrega", "Selecciona despacho o retiro en tienda.");
        }
        if ("despacho".equals(tipo)) {
            if (Validaciones.vacio(s.direccion()) || s.direccion().trim().length() < 5) {
                e.put("direccion", "Ingresa la dirección de despacho (calle y número).");
            }
            if (Validaciones.vacio(s.comuna())) {
                e.put("comuna", "Ingresa la comuna.");
            }
            if (Validaciones.vacio(s.region())) {
                e.put("region", "Selecciona la región.");
            }
            if (s.courier() == null || !COURIERS.contains(s.courier())) {
                e.put("courier", "Selecciona un courier.");
            }
        }
        String pago = s.metodoPago();
        if (!"transferencia".equals(pago) && !"pago_tienda".equals(pago)) {
            e.put("metodoPago", "Selecciona un método de pago.");
        } else if ("pago_tienda".equals(pago) && !"retiro".equals(tipo)) {
            e.put("metodoPago", "El pago en tienda solo está disponible con retiro en tienda.");
        } else if ("transferencia".equals(pago) && !Validaciones.operacionValida(s.nroOperacion())) {
            e.put("nroOperacion", "Ingresa el N° de operación del comprobante (6 a 20 letras o números).");
        }
        if (!e.isEmpty()) {
            throw new NegocioException(HttpStatus.BAD_REQUEST, "Revisa los datos del pedido.", e);
        }
    }
}
