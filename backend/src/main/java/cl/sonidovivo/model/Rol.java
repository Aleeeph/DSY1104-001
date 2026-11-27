package cl.sonidovivo.model;

import cl.sonidovivo.exception.NegocioException;
import java.util.Map;
import org.springframework.http.HttpStatus;

public enum Rol {
    ADMINISTRADOR("Administrador"),
    VENDEDOR("Vendedor"),
    CLIENTE("Cliente");

    private final String etiqueta;

    Rol(String etiqueta) {
        this.etiqueta = etiqueta;
    }

    public String getEtiqueta() {
        return etiqueta;
    }

    public static Rol desdeEtiqueta(String valor) {
        for (Rol r : values()) {
            if (r.etiqueta.equalsIgnoreCase(valor) || r.name().equalsIgnoreCase(valor)) {
                return r;
            }
        }
        throw new NegocioException(HttpStatus.BAD_REQUEST, "Rol no válido.", Map.of("rol", "Selecciona un rol."));
    }
}
