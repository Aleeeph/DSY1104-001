package cl.sonidovivo.dto;

import java.util.List;

public final class ReporteDto {

    private ReporteDto() {
    }

    public record CategoriaMonto(String categoria, long monto) {
    }

    public record TopProducto(String codigo, String nombre, int unidades, long monto) {
    }

    public record ResumenVentas(int cantidadPedidos, long totalVentas, long ticketPromedio,
                                List<CategoriaMonto> porCategoria, List<TopProducto> topProductos) {
    }
}
