package cl.sonidovivo.service;

import cl.sonidovivo.dto.UsuarioDto;
import cl.sonidovivo.exception.NegocioException;
import cl.sonidovivo.model.Rol;
import cl.sonidovivo.model.Usuario;
import cl.sonidovivo.repository.UsuarioRepository;
import cl.sonidovivo.security.UsuarioActual;
import cl.sonidovivo.util.Validaciones;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UsuarioService {

    private final UsuarioRepository usuarios;
    private final PasswordEncoder encoder;

    public UsuarioService(UsuarioRepository usuarios, PasswordEncoder encoder) {
        this.usuarios = usuarios;
        this.encoder = encoder;
    }

    @Transactional(readOnly = true)
    public List<UsuarioDto.Respuesta> listar() {
        return usuarios.findAll().stream()
                .sorted((a, b) -> Long.compare(a.getId(), b.getId()))
                .map(UsuarioDto.Respuesta::desde)
                .toList();
    }

    @Transactional(readOnly = true)
    public UsuarioDto.Respuesta obtener(Long id) {
        return UsuarioDto.Respuesta.desde(buscar(id));
    }

    @Transactional
    public UsuarioDto.Respuesta crear(UsuarioDto.Solicitud s) {
        Rol rol = Rol.desdeEtiqueta(s.rol());
        validar(s, true, null);
        Usuario u = new Usuario();
        aplicar(u, s, rol);
        u.setActivo(true);
        u.setPasswordHash(encoder.encode(s.password()));
        return UsuarioDto.Respuesta.desde(usuarios.save(u));
    }

    @Transactional
    public UsuarioDto.Respuesta actualizar(Long id, UsuarioDto.Solicitud s) {
        Usuario u = buscar(id);
        Rol rol = Rol.desdeEtiqueta(s.rol());
        validar(s, false, id);
        if (u.getRol() == Rol.ADMINISTRADOR && u.isActivo() && rol != Rol.ADMINISTRADOR
                && usuarios.countByRolAndActivoTrue(Rol.ADMINISTRADOR) <= 1) {
            throw new NegocioException(HttpStatus.CONFLICT, "No se puede quitar el rol al único administrador activo.");
        }
        aplicar(u, s, rol);
        if (!Validaciones.vacio(s.password())) {
            u.setPasswordHash(encoder.encode(s.password()));
        }
        return UsuarioDto.Respuesta.desde(usuarios.save(u));
    }

    @Transactional
    public UsuarioDto.Respuesta cambiarEstado(Long id, boolean activo, UsuarioActual actual) {
        Usuario u = buscar(id);
        if (!activo) {
            if (u.getId().equals(actual.id())) {
                throw new NegocioException(HttpStatus.CONFLICT, "No puedes desactivar tu propia cuenta.");
            }
            if (u.getRol() == Rol.ADMINISTRADOR && u.isActivo()
                    && usuarios.countByRolAndActivoTrue(Rol.ADMINISTRADOR) <= 1) {
                throw new NegocioException(HttpStatus.CONFLICT, "No se puede desactivar al único administrador activo.");
            }
        }
        u.setActivo(activo);
        return UsuarioDto.Respuesta.desde(usuarios.save(u));
    }

    private Usuario buscar(Long id) {
        return usuarios.findById(id)
                .orElseThrow(() -> new NegocioException(HttpStatus.NOT_FOUND, "El usuario no existe."));
    }

    private void aplicar(Usuario u, UsuarioDto.Solicitud s, Rol rol) {
        u.setNombre(s.nombre().trim());
        u.setEmail(s.email().trim().toLowerCase());
        u.setTelefono(s.telefono() == null ? "" : s.telefono().trim());
        u.setRol(rol);
    }

    private void validar(UsuarioDto.Solicitud s, boolean esNuevo, Long idActual) {
        Map<String, String> errores = new LinkedHashMap<>();
        if (!Validaciones.vacio(s.telefono()) && !Validaciones.telefonoValido(s.telefono())) {
            errores.put("telefono", "El celular no es válido, ej: +56 9 1234 5678.");
        }
        if ((esNuevo || !Validaciones.vacio(s.password())) && !Validaciones.passwordValida(s.password())) {
            errores.put("password", "La contraseña debe tener al menos 8 caracteres, con letras y números.");
        }
        if (!errores.isEmpty()) {
            throw new NegocioException(HttpStatus.BAD_REQUEST, "Datos de usuario inválidos.", errores);
        }
        usuarios.findByEmailIgnoreCase(s.email().trim()).ifPresent(existente -> {
            if (idActual == null || !existente.getId().equals(idActual)) {
                throw new NegocioException(HttpStatus.CONFLICT, "Ya existe un usuario con ese correo.",
                        Map.of("email", "Ya existe un usuario con ese correo."));
            }
        });
    }
}
