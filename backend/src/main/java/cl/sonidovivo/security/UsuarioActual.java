package cl.sonidovivo.security;

import cl.sonidovivo.model.Rol;

/** Usuario autenticado de la solicitud en curso (principal del contexto de seguridad). */
public record UsuarioActual(Long id, String email, Rol rol) {
}
