package cl.sonidovivo.controller;

import cl.sonidovivo.dto.AuthDto.LoginSolicitud;
import cl.sonidovivo.dto.AuthDto.RegistroSolicitud;
import cl.sonidovivo.dto.AuthDto.SesionRespuesta;
import cl.sonidovivo.dto.UsuarioDto;
import cl.sonidovivo.security.UsuarioActual;
import cl.sonidovivo.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
@Tag(name = "Autenticación")
public class AuthController {

    private final AuthService auth;

    public AuthController(AuthService auth) {
        this.auth = auth;
    }

    @PostMapping("/login")
    @Operation(summary = "Inicia sesión y entrega un token JWT")
    public SesionRespuesta login(@Valid @RequestBody LoginSolicitud solicitud) {
        return auth.login(solicitud);
    }

    @PostMapping("/registro")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Registra un cliente nuevo y entrega un token JWT")
    public SesionRespuesta registro(@Valid @RequestBody RegistroSolicitud solicitud) {
        return auth.registrar(solicitud);
    }

    @GetMapping("/me")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Devuelve el usuario de la sesión actual")
    public UsuarioDto.Respuesta me(@AuthenticationPrincipal UsuarioActual actual) {
        return auth.perfil(actual.id());
    }
}
