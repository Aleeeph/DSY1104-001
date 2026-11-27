package cl.sonidovivo.config;

import cl.sonidovivo.model.Categoria;
import cl.sonidovivo.model.EstadoPedido;
import cl.sonidovivo.model.Pedido;
import cl.sonidovivo.model.PedidoItem;
import cl.sonidovivo.model.Producto;
import cl.sonidovivo.model.Rol;
import cl.sonidovivo.model.Usuario;
import cl.sonidovivo.repository.CategoriaRepository;
import cl.sonidovivo.repository.PedidoRepository;
import cl.sonidovivo.repository.ProductoRepository;
import cl.sonidovivo.repository.UsuarioRepository;
import cl.sonidovivo.service.PedidoService;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.io.InputStream;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Carga datos iniciales de demostración cuando las tablas están vacías: usuarios de los tres roles,
 * catálogo de 51 productos en 10 categorías y cuatro pedidos de ejemplo.
 */
@Component
public class DataInitializer implements CommandLineRunner {

    record SeedProducto(String codigo, String categoria, String nombre, String marca, String modelo,
                        int stock, int precio, String descripcion) {
    }

    record SeedCatalogo(List<String> categorias, List<SeedProducto> productos) {
    }

    private final UsuarioRepository usuarios;
    private final CategoriaRepository categorias;
    private final ProductoRepository productos;
    private final PedidoRepository pedidos;
    private final PasswordEncoder encoder;
    private final ObjectMapper mapper;
    private final boolean habilitado;
    private final ZoneId zona;

    public DataInitializer(UsuarioRepository usuarios, CategoriaRepository categorias, ProductoRepository productos,
                           PedidoRepository pedidos, PasswordEncoder encoder, ObjectMapper mapper,
                           @Value("${app.seed.habilitado}") boolean habilitado,
                           @Value("${app.zona-horaria}") String zona) {
        this.usuarios = usuarios;
        this.categorias = categorias;
        this.productos = productos;
        this.pedidos = pedidos;
        this.encoder = encoder;
        this.mapper = mapper;
        this.habilitado = habilitado;
        this.zona = ZoneId.of(zona);
    }

    @Override
    @Transactional
    public void run(String... args) throws IOException {
        if (!habilitado) {
            return;
        }
        if (usuarios.count() == 0) {
            crearUsuario("Dueño Sonido Vivo", "admin@sonidovivo.cl", "+56 9 1111 1111", Rol.ADMINISTRADOR, "Admin123");
            crearUsuario("Vendedor Demo", "vendedor@sonidovivo.cl", "+56 9 2222 2222", Rol.VENDEDOR, "Vendedor123");
            crearUsuario("Cliente Demo", "cliente@sonidovivo.cl", "+56 9 3333 3333", Rol.CLIENTE, "Cliente123");
        }
        if (categorias.count() == 0) {
            cargarCatalogo();
        }
        if (pedidos.count() == 0) {
            crearPedidosDemo();
        }
    }

    private void crearUsuario(String nombre, String email, String telefono, Rol rol, String clave) {
        Usuario u = new Usuario();
        u.setNombre(nombre);
        u.setEmail(email);
        u.setTelefono(telefono);
        u.setRol(rol);
        u.setActivo(true);
        u.setPasswordHash(encoder.encode(clave));
        usuarios.save(u);
    }

    private void cargarCatalogo() throws IOException {
        SeedCatalogo seed;
        try (InputStream in = new ClassPathResource("seed/productos.json").getInputStream()) {
            seed = mapper.readValue(in, SeedCatalogo.class);
        }
        Map<String, Categoria> porNombre = new HashMap<>();
        for (String nombre : seed.categorias()) {
            porNombre.put(nombre, categorias.save(new Categoria(nombre)));
        }
        for (SeedProducto s : seed.productos()) {
            Producto p = new Producto();
            p.setCodigo(s.codigo());
            p.setCategoria(porNombre.get(s.categoria()));
            p.setNombre(s.nombre());
            p.setMarca(s.marca());
            p.setModelo(s.modelo());
            p.setStock(s.stock());
            p.setPrecio(s.precio());
            p.setDescripcion(s.descripcion());
            productos.save(p);
        }
    }

    /** Pedidos de ejemplo para que el historial y los reportes no estén vacíos. No descuentan stock. */
    private void crearPedidosDemo() {
        Usuario cliente = usuarios.findByEmailIgnoreCase("cliente@sonidovivo.cl").orElse(null);
        if (cliente == null || productos.count() == 0) {
            return;
        }
        crearPedidoDemo(cliente, 20, Map.of("GA001", 1, "AC001", 2), "despacho", EstadoPedido.ENTREGADO,
                "STK458812", "Starken");
        crearPedidoDemo(cliente, 9, Map.of("MI001", 2), "retiro", EstadoPedido.ENTREGADO, null, null);
        crearPedidoDemo(cliente, 3, Map.of("PE001", 1, "AC007", 1), "despacho", EstadoPedido.DESPACHADO,
                "CHX771203", "Chilexpress");
        crearPedidoDemo(cliente, 1, Map.of("AM001", 1), "retiro", EstadoPedido.EN_PREPARACION, null, null);
    }

    private void crearPedidoDemo(Usuario cliente, int dias, Map<String, Integer> lineas, String tipo,
                                 EstadoPedido estado, String tracking, String courier) {
        boolean despacho = "despacho".equals(tipo);
        Pedido p = new Pedido();
        p.setUsuario(cliente);
        p.setClienteNombre(cliente.getNombre());
        p.setClienteEmail(cliente.getEmail());
        p.setClienteTelefono(cliente.getTelefono());
        p.setTipoEntrega(tipo);
        p.setDireccion(despacho ? "Av. Los Carrera 1234" : null);
        p.setComuna(despacho ? "Concepción" : null);
        p.setRegion(despacho ? "Biobío" : null);
        p.setCourier(courier);
        p.setMetodoPago("transferencia");
        p.setNroOperacion("OP107919");
        p.setTracking(tracking);
        p.setEstado(estado);
        p.setFecha(haceDias(dias));

        int subtotal = 0;
        for (Map.Entry<String, Integer> l : lineas.entrySet()) {
            Producto prod = productos.findById(l.getKey()).orElseThrow();
            PedidoItem item = new PedidoItem();
            item.setCodigo(prod.getCodigo());
            item.setNombre(prod.getNombre());
            item.setCategoria(prod.getCategoria().getNombre());
            item.setPrecio(prod.getPrecio());
            item.setCantidad(l.getValue());
            p.agregarItem(item);
            subtotal += prod.getPrecio() * l.getValue();
        }
        int envio = PedidoService.calcularEnvio(subtotal, tipo);
        p.setSubtotal(subtotal);
        p.setEnvio(envio);
        p.setTotal(subtotal + envio);

        p.registrarEstado(EstadoPedido.EN_PREPARACION, haceDias(dias));
        if (estado != EstadoPedido.EN_PREPARACION) {
            p.registrarEstado(EstadoPedido.DESPACHADO, haceDias(dias - 1));
        }
        if (estado == EstadoPedido.ENTREGADO) {
            p.registrarEstado(EstadoPedido.ENTREGADO, haceDias(Math.max(dias - 3, 0)));
        }
        pedidos.saveAndFlush(p);
        p.setCodigo(String.format("PV-%04d", p.getId()));
    }

    private Instant haceDias(int dias) {
        return LocalDate.now(zona).minusDays(dias).atTime(12, 0).atZone(zona).toInstant();
    }
}
