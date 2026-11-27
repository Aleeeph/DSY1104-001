package cl.sonidovivo;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import cl.sonidovivo.model.Rol;
import cl.sonidovivo.model.Usuario;
import cl.sonidovivo.security.JwtService;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import java.time.Instant;
import org.junit.jupiter.api.Test;

class JwtServiceTest {

    private static final String SECRETO = "clave-de-prueba-unitaria-con-32-bytes-o-mas";

    private Usuario usuario() {
        Usuario u = new Usuario();
        u.setNombre("Vendedor Demo");
        u.setEmail("vendedor@sonidovivo.cl");
        u.setRol(Rol.VENDEDOR);
        return u;
    }

    @Test
    void rechazaSecretosCortos() {
        assertThrows(IllegalStateException.class, () -> new JwtService("corto", 60));
    }

    @Test
    void emiteTokenConRolYVigencia() {
        JwtService jwt = new JwtService(SECRETO, 60);
        JwtService.Emitido emitido = jwt.generar(usuario());
        Claims claims = jwt.leer(emitido.token());
        assertEquals("VENDEDOR", claims.get("rol", String.class));
        assertEquals("vendedor@sonidovivo.cl", claims.get("email", String.class));
        assertTrue(emitido.expiraEn().isAfter(Instant.now()));
    }

    @Test
    void rechazaTokenFirmadoConOtraClave() {
        JwtService emisor = new JwtService("otra-clave-distinta-de-32-bytes-o-mas-1234", 60);
        JwtService lector = new JwtService(SECRETO, 60);
        String token = emisor.generar(usuario()).token();
        assertThrows(JwtException.class, () -> lector.leer(token));
    }

    @Test
    void rechazaTokenExpirado() {
        JwtService jwt = new JwtService(SECRETO, -5);
        String token = jwt.generar(usuario()).token();
        assertThrows(JwtException.class, () -> jwt.leer(token));
    }
}
