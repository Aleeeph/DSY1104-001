package cl.sonidovivo.service;

import cl.sonidovivo.dto.AuthDto.LoginSolicitud;
import cl.sonidovivo.dto.AuthDto.RegistroSolicitud;
import cl.sonidovivo.dto.AuthDto.SesionRespuesta;
import cl.sonidovivo.dto.UsuarioDto;
import cl.sonidovivo.exception.NegocioException;
import cl.sonidovivo.model.Rol;
import cl.sonidovivo.model.Usuario;
import cl.sonidovivo.repository.UsuarioRepository;
import cl.sonidovivo.security.JwtService;
import cl.sonidovivo.util.Validaciones;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UsuarioRepository usuarios;
    private final PasswordEncoder encoder;
    private final JwtService jwt;

    public AuthService(UsuarioRepository usuarios, PasswordEncoder encoder, JwtService jwt) {
        this.usuarios = usuarios;
        this.encoder = encoder;
        this.jwt = jwt;
    }

    @Transactional(readOnly = true)
    public SesionRespuesta login(LoginSolicitud s) {
        Usuario u = usuarios.findByEmailIgnoreCase(s.email().trim()).orElse(null);
        if (u == null || !encoder.matches(s.password(), u.getPasswordHash())) {
            throw new NegocioException(HttpStatus.UNAUTHORIZED, "Correo o contraseña incorrectos.");
        }
        if (!u.isActivo()) {
            throw new NegocioException(HttpStatus.FORBIDDEN, "Tu cuenta está desactivada. Contacta al administrador.");
        }
        return sesion(u);
    }

    /** El registro público siempre crea usuarios con rol Cliente. */
    @Transactional
    public SesionRespuesta registrar(RegistroSolicitud s) {
        Map<String, String> errores = new LinkedHashMap<>();
        if (!Validaciones.telefonoValido(s.telefono())) {
            errores.put("telefono", "Ingresa un celular chileno válido, ej: +56 9 1234 5678.");
        }
        if (!Validaciones.passwordValida(s.password())) {
            errores.put("password", "La contraseña debe tener al menos 8 caracteres, con letras y números.");
        }
        if (!errores.isEmpty()) {
            throw new NegocioException(HttpStatus.BAD_REQUEST, "Revisa los datos ingresados.", errores);
        }
        String email = s.email().trim().toLowerCase();
        if (usuarios.existsByEmailIgnoreCase(email)) {
            throw new NegocioException(HttpStatus.CONFLICT, "Ya existe un usuario con ese correo.",
                    Map.of("email", "Ya existe un usuario con ese correo."));
        }
        Usuario u = new Usuario();
        u.setNombre(s.nombre().trim());
        u.setEmail(email);
        u.setTelefono(s.telefono().trim());
        u.setRol(Rol.CLIENTE);
        u.setActivo(true);
        u.setPasswordHash(encoder.encode(s.password()));
        usuarios.save(u);
        return sesion(u);
    }

    @Transactional(readOnly = true)
    public UsuarioDto.Respuesta perfil(Long id) {
        Usuario u = usuarios.findById(id)
                .orElseThrow(() -> new NegocioException(HttpStatus.UNAUTHORIZED, "La cuenta no existe."));
        return UsuarioDto.Respuesta.desde(u);
    }

    private SesionRespuesta sesion(Usuario u) {
        JwtService.Emitido emitido = jwt.generar(u);
        return new SesionRespuesta(emitido.token(), "Bearer", emitido.expiraEn(), UsuarioDto.Respuesta.desde(u));
    }
}
