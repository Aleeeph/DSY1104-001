package cl.sonidovivo.dto;

import cl.sonidovivo.model.Categoria;
import cl.sonidovivo.model.Producto;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class ProductoDto {

    private ProductoDto() {
    }

    public record Respuesta(String codigo, String categoria, String nombre, String marca, String modelo,
                            int stock, int precio, String descripcion) {
        public static Respuesta desde(Producto p) {
            return new Respuesta(p.getCodigo(), p.getCategoria().getNombre(), p.getNombre(), p.getMarca(),
                    p.getModelo(), p.getStock(), p.getPrecio(), p.getDescripcion());
        }
    }

    /** El código solo se usa al crear; al actualizar se toma de la ruta. */
    public record Solicitud(
            @Pattern(regexp = "^[A-Z]{2}\\d{3}$",
                    message = "El código debe tener 2 letras mayúsculas y 3 números, ej: GA006.")
            String codigo,
            @NotBlank(message = "Selecciona una categoría.") String categoria,
            @NotBlank(message = "Ingresa el nombre del producto.")
            @Size(min = 3, max = 150, message = "El nombre debe tener entre 3 y 150 caracteres.")
            String nombre,
            @NotBlank(message = "Ingresa la marca.") @Size(max = 80, message = "La marca es demasiado larga.")
            String marca,
            @NotBlank(message = "Ingresa el modelo.") @Size(max = 80, message = "El modelo es demasiado largo.")
            String modelo,
            @NotNull(message = "El stock debe ser un número entero mayor o igual a 0.")
            @Min(value = 0, message = "El stock debe ser un número entero mayor o igual a 0.")
            Integer stock,
            @NotNull(message = "El precio debe ser un número entero mayor a 0.")
            @Min(value = 1, message = "El precio debe ser un número entero mayor a 0.")
            Integer precio,
            @NotBlank(message = "Ingresa una descripción breve.")
            @Size(max = 500, message = "La descripción no puede superar los 500 caracteres.")
            String descripcion) {
    }

    public record StockSolicitud(
            @NotNull(message = "Ingresa un entero mayor o igual a 0.")
            @Min(value = 0, message = "Ingresa un entero mayor o igual a 0.")
            Integer stock) {
    }

    public record CategoriaRespuesta(Long id, String nombre) {
        public static CategoriaRespuesta desde(Categoria c) {
            return new CategoriaRespuesta(c.getId(), c.getNombre());
        }
    }
}
