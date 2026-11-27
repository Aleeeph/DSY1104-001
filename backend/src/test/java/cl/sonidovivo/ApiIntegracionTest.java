package cl.sonidovivo;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import javax.crypto.SecretKey;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

/** Pruebas de integración de la API: seguridad por rol, CRUD, pedidos y reglas de negocio (H2 en memoria). */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ApiIntegracionTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ObjectMapper mapper;

    @Value("${app.jwt.secret}")
    private String secreto;

    // ---------- utilidades ----------

    private JsonNode json(ResultActions r) throws Exception {
        return mapper.readTree(r.andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8));
    }

    private String token(String email, String password) throws Exception {
        String cuerpo = mapper.writeValueAsString(Map.of("email", email, "password", password));
        ResultActions r = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(cuerpo))
                .andExpect(status().isOk());
        return json(r).get("token").asText();
    }

    private String admin() throws Exception {
        return "Bearer " + token("admin@sonidovivo.cl", "Admin123");
    }

    private String vendedor() throws Exception {
        return "Bearer " + token("vendedor@sonidovivo.cl", "Vendedor123");
    }

    private String cliente() throws Exception {
        return "Bearer " + token("cliente@sonidovivo.cl", "Cliente123");
    }

    private int stock(String codigo, String auth) throws Exception {
        return json(mvc.perform(get("/api/productos/" + codigo).header("Authorization", auth))
                .andExpect(status().isOk())).get("stock").asInt();
    }

    private Map<String, Object> pedido(String codigo, int cantidad, boolean despacho) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("items", List.of(Map.of("codigo", codigo, "cantidad", cantidad)));
        m.put("nombre", "Cliente Demo");
        m.put("email", "cliente@sonidovivo.cl");
        m.put("telefono", "+56 9 3333 3333");
        m.put("tipoEntrega", despacho ? "despacho" : "retiro");
        if (despacho) {
            m.put("direccion", "Calle 123");
            m.put("comuna", "Viña del Mar");
            m.put("region", "Valparaíso");
            m.put("courier", "Starken");
        }
        m.put("metodoPago", "transferencia");
        m.put("nroOperacion", "ABC12345");
        return m;
    }

    private ResultActions crearPedido(String auth, Map<String, Object> datos) throws Exception {
        return mvc.perform(post("/api/pedidos").header("Authorization", auth)
                .contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(datos)));
    }

    // ---------- autenticación ----------

    @Test
    void loginCorrectoEntregaTokenYUsuario() throws Exception {
        String cuerpo = mapper.writeValueAsString(Map.of("email", "admin@sonidovivo.cl", "password", "Admin123"));
        JsonNode r = json(mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(cuerpo))
                .andExpect(status().isOk()));
        assertEquals("Bearer", r.get("tipo").asText());
        assertEquals("Administrador", r.get("usuario").get("rol").asText());
        assertEquals(false, r.get("usuario").has("passwordHash"));
    }

    @Test
    void loginConClaveIncorrectaDevuelve401() throws Exception {
        String cuerpo = mapper.writeValueAsString(Map.of("email", "admin@sonidovivo.cl", "password", "Incorrecta1"));
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(cuerpo))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void loginSinDatosDevuelve400ConErroresPorCampo() throws Exception {
        JsonNode r = json(mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest()));
        assertEquals(true, r.get("errores").has("email"));
        assertEquals(true, r.get("errores").has("password"));
    }

    @Test
    void registroCreaSiempreUnCliente() throws Exception {
        Map<String, Object> datos = Map.of("nombre", "Ana Pérez", "email", "ana.registro@mail.cl",
                "telefono", "+56 9 8765 4321", "password", "Clave1234", "rol", "Administrador");
        JsonNode r = json(mvc.perform(post("/api/auth/registro").contentType(MediaType.APPLICATION_JSON)
                .content(mapper.writeValueAsString(datos))).andExpect(status().isCreated()));
        assertEquals("Cliente", r.get("usuario").get("rol").asText());
        mvc.perform(post("/api/auth/registro").contentType(MediaType.APPLICATION_JSON)
                .content(mapper.writeValueAsString(datos))).andExpect(status().isConflict());
    }

    // ---------- sesión inválida ----------

    @Test
    void sinTokenDevuelve401() throws Exception {
        mvc.perform(get("/api/productos")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/auth/me")).andExpect(status().isUnauthorized());
    }

    @Test
    void tokenManipuladoDevuelve401() throws Exception {
        String t = admin().substring(7);
        String manipulado = t.substring(0, t.length() - 3) + (t.endsWith("AAA") ? "BBB" : "AAA");
        mvc.perform(get("/api/productos").header("Authorization", "Bearer " + manipulado))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void tokenExpiradoDevuelve401() throws Exception {
        SecretKey clave = Keys.hmacShaKeyFor(secreto.getBytes(StandardCharsets.UTF_8));
        String expirado = Jwts.builder().subject("1")
                .issuedAt(new Date(System.currentTimeMillis() - 7_200_000L))
                .expiration(new Date(System.currentTimeMillis() - 3_600_000L))
                .signWith(clave).compact();
        mvc.perform(get("/api/productos").header("Authorization", "Bearer " + expirado))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void meDevuelveElUsuarioDeLaSesion() throws Exception {
        JsonNode r = json(mvc.perform(get("/api/auth/me").header("Authorization", vendedor()))
                .andExpect(status().isOk()));
        assertEquals("Vendedor", r.get("rol").asText());
    }

    // ---------- autorización por rol ----------

    @Test
    void clienteNoAccedeAUsuariosNiReportes() throws Exception {
        String c = cliente();
        mvc.perform(get("/api/usuarios").header("Authorization", c)).andExpect(status().isForbidden());
        mvc.perform(get("/api/reportes/ventas").header("Authorization", c)).andExpect(status().isForbidden());
        mvc.perform(get("/api/pedidos").header("Authorization", c)).andExpect(status().isForbidden());
    }

    @Test
    void vendedorNoAccedeAUsuariosNiReportes() throws Exception {
        String v = vendedor();
        mvc.perform(get("/api/usuarios").header("Authorization", v)).andExpect(status().isForbidden());
        mvc.perform(get("/api/reportes/ventas").header("Authorization", v)).andExpect(status().isForbidden());
    }

    @Test
    void adminAccedeAUsuariosYReportes() throws Exception {
        String a = admin();
        JsonNode usuarios = json(mvc.perform(get("/api/usuarios").header("Authorization", a))
                .andExpect(status().isOk()));
        assertEquals(true, usuarios.size() >= 3);
        mvc.perform(get("/api/reportes/ventas").header("Authorization", a)).andExpect(status().isOk());
    }

    // ---------- productos ----------

    @Test
    void vendedorActualizaStockPeroNoEliminaProductos() throws Exception {
        String v = vendedor();
        mvc.perform(patch("/api/productos/GA001/stock").header("Authorization", v)
                .contentType(MediaType.APPLICATION_JSON).content("{\"stock\":20}")).andExpect(status().isOk());
        assertEquals(20, stock("GA001", v));
        mvc.perform(delete("/api/productos/GA001").header("Authorization", v)).andExpect(status().isForbidden());
    }

    @Test
    void stockNegativoSeRechazaConValidacion() throws Exception {
        mvc.perform(patch("/api/productos/GA002/stock").header("Authorization", vendedor())
                .contentType(MediaType.APPLICATION_JSON).content("{\"stock\":-1}")).andExpect(status().isBadRequest());
    }

    @Test
    void adminRealizaElCrudCompletoDeProductos() throws Exception {
        String a = admin();
        Map<String, Object> p = new LinkedHashMap<>();
        p.put("codigo", "ZZ001");
        p.put("categoria", "Accesorios");
        p.put("nombre", "Producto de prueba");
        p.put("marca", "Marca");
        p.put("modelo", "M1");
        p.put("stock", 5);
        p.put("precio", 10000);
        p.put("descripcion", "Descripción de prueba");
        String cuerpo = mapper.writeValueAsString(p);

        mvc.perform(post("/api/productos").header("Authorization", a).contentType(MediaType.APPLICATION_JSON)
                .content(cuerpo)).andExpect(status().isCreated());
        mvc.perform(post("/api/productos").header("Authorization", a).contentType(MediaType.APPLICATION_JSON)
                .content(cuerpo)).andExpect(status().isConflict());

        p.put("stock", 7);
        p.put("precio", 12000);
        JsonNode actualizado = json(mvc.perform(put("/api/productos/ZZ001").header("Authorization", a)
                .contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(p)))
                .andExpect(status().isOk()));
        assertEquals(7, actualizado.get("stock").asInt());
        assertEquals(12000, actualizado.get("precio").asInt());

        mvc.perform(delete("/api/productos/ZZ001").header("Authorization", a)).andExpect(status().isNoContent());
        mvc.perform(get("/api/productos/ZZ001").header("Authorization", a)).andExpect(status().isNotFound());
    }

    @Test
    void productoConCodigoInvalidoSeRechaza() throws Exception {
        Map<String, Object> p = new LinkedHashMap<>();
        p.put("codigo", "abc");
        p.put("categoria", "Accesorios");
        p.put("nombre", "Producto de prueba");
        p.put("marca", "Marca");
        p.put("modelo", "M1");
        p.put("stock", 5);
        p.put("precio", 10000);
        p.put("descripcion", "Descripción");
        JsonNode r = json(mvc.perform(post("/api/productos").header("Authorization", admin())
                .contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(p)))
                .andExpect(status().isBadRequest()));
        assertEquals(true, r.get("errores").has("codigo"));
    }

    // ---------- pedidos ----------

    @Test
    void clienteConfirmaPedidoYSeDescuentaElStock() throws Exception {
        String c = cliente();
        int antes = stock("GA005", c);
        JsonNode r = json(crearPedido(c, pedido("GA005", 2, false)).andExpect(status().isCreated()));
        assertEquals("En preparación", r.get("estado").asText());
        assertEquals(79990 * 2, r.get("total").asInt());
        assertEquals(antes - 2, stock("GA005", c));
    }

    @Test
    void elServidorUsaElPrecioDelCatalogo() throws Exception {
        String c = cliente();
        Map<String, Object> datos = pedido("AC002", 1, false);
        JsonNode r = json(crearPedido(c, datos).andExpect(status().isCreated()));
        JsonNode producto = json(mvc.perform(get("/api/productos/AC002").header("Authorization", c)));
        assertEquals(producto.get("precio").asInt(), r.get("items").get(0).get("precio").asInt());
    }

    @Test
    void stockInsuficienteDevuelve409YNoDescuenta() throws Exception {
        String c = cliente();
        int antes = stock("GA003", c);
        crearPedido(c, pedido("GA003", antes + 50, false)).andExpect(status().isConflict());
        assertEquals(antes, stock("GA003", c));
    }

    @Test
    void despachoSinDireccionDevuelve400() throws Exception {
        Map<String, Object> datos = pedido("GA004", 1, true);
        datos.remove("direccion");
        JsonNode r = json(crearPedido(cliente(), datos).andExpect(status().isBadRequest()));
        assertEquals(true, r.get("errores").has("direccion"));
    }

    @Test
    void soloElClienteCreaPedidos() throws Exception {
        crearPedido(vendedor(), pedido("GA004", 1, false)).andExpect(status().isForbidden());
        crearPedido(admin(), pedido("GA004", 1, false)).andExpect(status().isForbidden());
    }

    @Test
    void clienteNoVePedidosDeOtroCliente() throws Exception {
        Map<String, Object> otro = Map.of("nombre", "Otro Cliente", "email", "otro.cliente@mail.cl",
                "telefono", "+56 9 1111 2222", "password", "Clave1234");
        String t = json(mvc.perform(post("/api/auth/registro").contentType(MediaType.APPLICATION_JSON)
                .content(mapper.writeValueAsString(otro))).andExpect(status().isCreated())).get("token").asText();
        mvc.perform(get("/api/pedidos/PV-0001").header("Authorization", "Bearer " + t))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/pedidos/PV-0001").header("Authorization", cliente())).andExpect(status().isOk());
        mvc.perform(get("/api/pedidos/PV-0001").header("Authorization", vendedor())).andExpect(status().isOk());
    }

    @Test
    void vendedorAvanzaElEstadoYElDespachoExigeSeguimiento() throws Exception {
        String codigo = json(crearPedido(cliente(), pedido("GA004", 1, true)).andExpect(status().isCreated()))
                .get("id").asText();
        String v = vendedor();
        String ruta = "/api/pedidos/" + codigo + "/estado";

        mvc.perform(patch(ruta).header("Authorization", v).contentType(MediaType.APPLICATION_JSON)
                .content("{\"estado\":\"Entregado\"}")).andExpect(status().isConflict());
        mvc.perform(patch(ruta).header("Authorization", v).contentType(MediaType.APPLICATION_JSON)
                .content("{\"estado\":\"Despachado\",\"tracking\":\"\"}")).andExpect(status().isBadRequest());
        JsonNode despachado = json(mvc.perform(patch(ruta).header("Authorization", v)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"estado\":\"Despachado\",\"tracking\":\"STK123456\"}")).andExpect(status().isOk()));
        assertEquals("STK123456", despachado.get("tracking").asText());
        assertEquals(2, despachado.get("historial").size());

        mvc.perform(patch(ruta).header("Authorization", cliente()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"estado\":\"Entregado\"}")).andExpect(status().isForbidden());
    }

    // ---------- usuarios ----------

    @Test
    void noSePuedeDesactivarAlUnicoAdministradorNiLaPropiaCuenta() throws Exception {
        String a = admin();
        mvc.perform(patch("/api/usuarios/1/estado").header("Authorization", a)
                .contentType(MediaType.APPLICATION_JSON).content("{\"activo\":false}"))
                .andExpect(status().isConflict());
    }

    @Test
    void usuarioDesactivadoPierdeElAccesoConSuTokenVigente() throws Exception {
        String a = admin();
        Map<String, Object> nuevo = Map.of("nombre", "Vendedor Temporal", "email", "temporal@sonidovivo.cl",
                "telefono", "", "rol", "Vendedor", "password", "Temporal123");
        JsonNode creado = json(mvc.perform(post("/api/usuarios").header("Authorization", a)
                .contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(nuevo)))
                .andExpect(status().isCreated()));
        String tokenTemporal = "Bearer " + token("temporal@sonidovivo.cl", "Temporal123");
        mvc.perform(get("/api/productos").header("Authorization", tokenTemporal)).andExpect(status().isOk());

        mvc.perform(patch("/api/usuarios/" + creado.get("id").asLong() + "/estado").header("Authorization", a)
                .contentType(MediaType.APPLICATION_JSON).content("{\"activo\":false}")).andExpect(status().isOk());
        mvc.perform(get("/api/productos").header("Authorization", tokenTemporal))
                .andExpect(status().isUnauthorized());
    }
}
