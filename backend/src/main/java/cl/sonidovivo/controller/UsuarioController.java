package cl.sonidovivo.controller;

import cl.sonidovivo.dto.UsuarioDto;
import cl.sonidovivo.security.UsuarioActual;
import cl.sonidovivo.service.UsuarioService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/usuarios")
@Tag(name = "Usuarios (Administrador)")
@SecurityRequirement(name = "bearerAuth")
public class UsuarioController {

    private final UsuarioService usuarios;

    public UsuarioController(UsuarioService usuarios) {
        this.usuarios = usuarios;
    }

    @GetMapping
    @Operation(summary = "Lista los usuarios")
    public List<UsuarioDto.Respuesta> listar() {
        return usuarios.listar();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtiene un usuario")
    public UsuarioDto.Respuesta obtener(@PathVariable Long id) {
        return usuarios.obtener(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Crea un usuario con el rol indicado")
    public UsuarioDto.Respuesta crear(@Valid @RequestBody UsuarioDto.Solicitud solicitud) {
        return usuarios.crear(solicitud);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Edita un usuario y su rol")
    public UsuarioDto.Respuesta actualizar(@PathVariable Long id, @Valid @RequestBody UsuarioDto.Solicitud solicitud) {
        return usuarios.actualizar(id, solicitud);
    }

    @PatchMapping("/{id}/estado")
    @Operation(summary = "Activa o desactiva un usuario")
    public UsuarioDto.Respuesta cambiarEstado(@PathVariable Long id,
                                              @Valid @RequestBody UsuarioDto.EstadoSolicitud solicitud,
                                              @AuthenticationPrincipal UsuarioActual actual) {
        return usuarios.cambiarEstado(id, solicitud.activo(), actual);
    }
}
