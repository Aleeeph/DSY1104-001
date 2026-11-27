package cl.sonidovivo.dto;

import cl.sonidovivo.model.Pedido;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;

public final class PedidoDto {

    private PedidoDto() {
    }

    public record ItemSolicitud(
            @NotBlank(message = "Falta el código del producto.") String codigo,
            @NotNull(message = "Falta la cantidad.") @Min(value = 1, message = "La cantidad mínima es 1.")
            Integer cantidad) {
    }

    /** Los precios no se reciben: el servidor usa los precios vigentes del catálogo. */
    public record Solicitud(
            @NotEmpty(message = "El pedido no tiene productos.") @Valid List<ItemSolicitud> items,
            @NotBlank(message = "Ingresa el nombre de quien recibe el pedido.")
            @Size(min = 3, max = 120, message = "Ingresa el nombre de quien recibe el pedido.")
            String nombre,
            @NotBlank(message = "Ingresa un correo electrónico válido.")
            @Email(message = "Ingresa un correo electrónico válido.") String email,
            @NotBlank(message = "Ingresa un celular chileno válido, ej: +56 9 1234 5678.") String telefono,
            @NotBlank(message = "Selecciona despacho o retiro en tienda.") String tipoEntrega,
            @Size(max = 200, message = "La dirección es demasiado larga.") String direccion,
            @Size(max = 80, message = "La comuna es demasiado larga.") String comuna,
            @Size(max = 80, message = "La región es demasiado larga.") String region,
            String courier,
            @NotBlank(message = "Selecciona un método de pago.") String metodoPago,
            String nroOperacion) {
    }

    public record EstadoSolicitud(
            @NotBlank(message = "Indica el nuevo estado.") String estado,
            String tracking) {
    }

    public record ItemRespuesta(String codigo, String nombre, String categoria, int precio, int cantidad) {
    }

    public record HistorialRespuesta(String estado, Instant fecha) {
    }

    public record Respuesta(String id, Long usuarioId, String clienteNombre, String clienteEmail,
                            String clienteTelefono, List<ItemRespuesta> items, int subtotal, int envio, int total,
                            String tipoEntrega, String direccion, String comuna, String region, String courier,
                            String metodoPago, String nroOperacion, String estado, String tracking,
                            List<HistorialRespuesta> historial, Instant fecha) {

        public static Respuesta desde(Pedido p) {
            return new Respuesta(
                    p.getCodigo(),
                    p.getUsuario().getId(),
                    p.getClienteNombre(),
                    p.getClienteEmail(),
                    p.getClienteTelefono(),
                    p.getItems().stream()
                            .map(i -> new ItemRespuesta(i.getCodigo(), i.getNombre(), i.getCategoria(),
                                    i.getPrecio(), i.getCantidad()))
                            .toList(),
                    p.getSubtotal(),
                    p.getEnvio(),
                    p.getTotal(),
                    p.getTipoEntrega(),
                    vacioSiNulo(p.getDireccion()),
                    vacioSiNulo(p.getComuna()),
                    vacioSiNulo(p.getRegion()),
                    vacioSiNulo(p.getCourier()),
                    p.getMetodoPago(),
                    vacioSiNulo(p.getNroOperacion()),
                    p.getEstado().getEtiqueta(),
                    vacioSiNulo(p.getTracking()),
                    p.getHistorial().stream()
                            .map(h -> new HistorialRespuesta(h.getEstado().getEtiqueta(), h.getFecha()))
                            .toList(),
                    p.getFecha());
        }

        private static String vacioSiNulo(String valor) {
            return valor == null ? "" : valor;
        }
    }
}
