package cl.sonidovivo.exception;

import java.util.Map;
import org.springframework.http.HttpStatus;

/** Error de regla de negocio o de validación, con el estado HTTP que corresponde. */
public class NegocioException extends RuntimeException {

    private final HttpStatus estado;
    private final Map<String, String> errores;

    public NegocioException(HttpStatus estado, String mensaje) {
        this(estado, mensaje, Map.of());
    }

    public NegocioException(HttpStatus estado, String mensaje, Map<String, String> errores) {
        super(mensaje);
        this.estado = estado;
        this.errores = errores;
    }

    public HttpStatus getEstado() {
        return estado;
    }

    public Map<String, String> getErrores() {
        return errores;
    }
}
