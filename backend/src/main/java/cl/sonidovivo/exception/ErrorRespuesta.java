package cl.sonidovivo.exception;

import java.time.Instant;
import java.util.Map;

/** Cuerpo estándar de las respuestas de error de la API. */
public record ErrorRespuesta(int estado, String mensaje, Map<String, String> errores, Instant fecha) {

    public static ErrorRespuesta de(int estado, String mensaje, Map<String, String> errores) {
        return new ErrorRespuesta(estado, mensaje, errores, Instant.now());
    }
}
