package cl.sonidovivo.model;

import cl.sonidovivo.exception.NegocioException;
import java.util.Map;
import org.springframework.http.HttpStatus;

public enum EstadoPedido {
    EN_PREPARACION("En preparación"),
    DESPACHADO("Despachado"),
    ENTREGADO("Entregado");

    private final String etiqueta;

    EstadoPedido(String etiqueta) {
        this.etiqueta = etiqueta;
    }

    public String getEtiqueta() {
        return etiqueta;
    }

    /** Estado que sigue en el flujo, o null si el pedido ya está finalizado. */
    public EstadoPedido siguiente() {
        EstadoPedido[] todos = values();
        return ordinal() + 1 < todos.length ? todos[ordinal() + 1] : null;
    }

    public static EstadoPedido desdeEtiqueta(String valor) {
        for (EstadoPedido e : values()) {
            if (e.etiqueta.equalsIgnoreCase(valor) || e.name().equalsIgnoreCase(valor)) {
                return e;
            }
        }
        throw new NegocioException(HttpStatus.BAD_REQUEST, "Estado de pedido no válido.",
                Map.of("estado", "Estado no válido."));
    }
}
