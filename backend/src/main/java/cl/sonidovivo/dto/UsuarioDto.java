package cl.sonidovivo.dto;

import cl.sonidovivo.model.Usuario;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class UsuarioDto {

    private UsuarioDto() {
    }

    public record Respuesta(Long id, String nombre, String email, String telefono, String rol, boolean activo) {
        public static Respuesta desde(Usuario u) {
            return new Respuesta(u.getId(), u.getNombre(), u.getEmail(), u.getTelefono() == null ? "" : u.getTelefono(),
                    u.getRol().getEtiqueta(), u.isActivo());
        }
    }

    public record Solicitud(
            @NotBlank(message = "Ingresa el nombre completo.")
            @Size(min = 3, max = 120, message = "El nombre debe tener entre 3 y 120 caracteres.")
            String nombre,
            @NotBlank(message = "Ingresa un correo electrónico válido.")
            @Email(message = "Ingresa un correo electrónico válido.")
            @Size(max = 150, message = "El correo no puede superar los 150 caracteres.")
            String email,
            String telefono,
            @NotBlank(message = "Selecciona un rol.") String rol,
            String password) {
    }

    public record EstadoSolicitud(@NotNull(message = "Indica si el usuario queda activo.") Boolean activo) {
    }
}
