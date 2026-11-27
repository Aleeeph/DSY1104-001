package cl.sonidovivo.security;

import cl.sonidovivo.model.Usuario;
import cl.sonidovivo.repository.UsuarioRepository;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import java.util.Optional;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Lee el encabezado Authorization: Bearer, valida el token y carga el usuario en el contexto de seguridad.
 * El rol se toma de la base de datos (no del token) para que un cambio de rol o una desactivación
 * tengan efecto inmediato.
 */
public class JwtAuthFilter extends OncePerRequestFilter {

    public static final String ATRIBUTO_ERROR = "sv.jwt.error";

    private final JwtService jwtService;
    private final UsuarioRepository usuarios;

    public JwtAuthFilter(JwtService jwtService, UsuarioRepository usuarios) {
        this.jwtService = jwtService;
        this.usuarios = usuarios;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String encabezado = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (encabezado != null && encabezado.startsWith("Bearer ")) {
            try {
                Claims claims = jwtService.leer(encabezado.substring(7).trim());
                Optional<Usuario> usuario = usuarios.findById(Long.valueOf(claims.getSubject()));
                if (usuario.isPresent() && usuario.get().isActivo()) {
                    Usuario u = usuario.get();
                    UsuarioActual principal = new UsuarioActual(u.getId(), u.getEmail(), u.getRol());
                    UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                            principal, null, List.of(new SimpleGrantedAuthority("ROLE_" + u.getRol().name())));
                    SecurityContextHolder.getContext().setAuthentication(auth);
                } else {
                    request.setAttribute(ATRIBUTO_ERROR, "La cuenta no existe o está desactivada.");
                }
            } catch (ExpiredJwtException e) {
                request.setAttribute(ATRIBUTO_ERROR, "La sesión expiró. Inicia sesión nuevamente.");
            } catch (JwtException | IllegalArgumentException e) {
                request.setAttribute(ATRIBUTO_ERROR, "La sesión no es válida. Inicia sesión nuevamente.");
            }
        }
        chain.doFilter(request, response);
    }
}
