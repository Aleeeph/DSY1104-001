package cl.sonidovivo.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;

public final class AuthDto {

    private AuthDto() {
    }

    public record LoginSolicitud(
            @NotBlank(message = "Ingresa tu correo electrónico.")
            @Email(message = "El correo no tiene un formato válido.")
            String email,
            @NotBlank(message = "Ingresa tu contraseña.") String password) {
    }

    public record RegistroSolicitud(
            @NotBlank(message = "Ingresa tu nombre completo.")
            @Size(min = 3, max = 120, message = "El nombre debe tener entre 3 y 120 caracteres.")
            String nombre,
            @NotBlank(message = "Ingresa un correo electrónico válido.")
            @Email(message = "Ingresa un correo electrónico válido.")
            @Size(max = 150, message = "El correo no puede superar los 150 caracteres.")
            String email,
            @NotBlank(message = "Ingresa un celular chileno válido, ej: +56 9 1234 5678.") String telefono,
            @NotBlank(message = "Ingresa una contraseña.") String password) {
    }

    public record SesionRespuesta(String token, String tipo, Instant expiraEn, UsuarioDto.Respuesta usuario) {
    }
}
