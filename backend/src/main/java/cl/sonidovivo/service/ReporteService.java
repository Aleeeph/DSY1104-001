package cl.sonidovivo.service;

import cl.sonidovivo.dto.ReporteDto;
import cl.sonidovivo.model.Pedido;
import cl.sonidovivo.model.PedidoItem;
import cl.sonidovivo.repository.PedidoRepository;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ReporteService {

    private static final class Acumulado {
        private final String codigo;
        private final String nombre;
        private int unidades;
        private long monto;

        private Acumulado(String codigo, String nombre) {
            this.codigo = codigo;
            this.nombre = nombre;
        }
    }

    private final PedidoRepository pedidos;
    private final ZoneId zona;

    public ReporteService(PedidoRepository pedidos, @Value("${app.zona-horaria}") String zona) {
        this.pedidos = pedidos;
        this.zona = ZoneId.of(zona);
    }

    /** Resumen de ventas entre dos fechas inclusivas (null = sin límite). */
    @Transactional(readOnly = true)
    public ReporteDto.ResumenVentas ventas(LocalDate desde, LocalDate hasta) {
        List<Pedido> filtrados = pedidos.findAllByOrderByFechaDesc().stream()
                .filter(p -> {
                    LocalDate dia = LocalDate.ofInstant(p.getFecha(), zona);
                    return (desde == null || !dia.isBefore(desde)) && (hasta == null || !dia.isAfter(hasta));
                })
                .toList();

        long total = filtrados.stream().mapToLong(Pedido::getTotal).sum();
        Map<String, Long> porCategoria = new HashMap<>();
        Map<String, Acumulado> porProducto = new HashMap<>();
        for (Pedido p : filtrados) {
            for (PedidoItem i : p.getItems()) {
                long monto = (long) i.getPrecio() * i.getCantidad();
                porCategoria.merge(i.getCategoria(), monto, Long::sum);
                Acumulado a = porProducto.computeIfAbsent(i.getCodigo(), c -> new Acumulado(c, i.getNombre()));
                a.unidades += i.getCantidad();
                a.monto += monto;
            }
        }
        List<ReporteDto.CategoriaMonto> categorias = porCategoria.entrySet().stream()
                .map(e -> new ReporteDto.CategoriaMonto(e.getKey(), e.getValue()))
                .sorted(Comparator.comparingLong(ReporteDto.CategoriaMonto::monto).reversed())
                .toList();
        List<ReporteDto.TopProducto> top = porProducto.values().stream()
                .sorted(Comparator.comparingInt((Acumulado a) -> a.unidades).reversed()
                        .thenComparing(Comparator.comparingLong((Acumulado a) -> a.monto).reversed()))
                .limit(5)
                .map(a -> new ReporteDto.TopProducto(a.codigo, a.nombre, a.unidades, a.monto))
                .toList();
        long ticket = filtrados.isEmpty() ? 0 : Math.round((double) total / filtrados.size());
        return new ReporteDto.ResumenVentas(filtrados.size(), total, ticket, categorias, top);
    }
}
