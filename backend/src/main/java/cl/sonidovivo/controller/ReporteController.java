package cl.sonidovivo.controller;

import cl.sonidovivo.dto.ReporteDto;
import cl.sonidovivo.exception.NegocioException;
import cl.sonidovivo.service.ReporteService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.time.LocalDate;
import java.util.Map;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/reportes")
@Tag(name = "Reportes (Administrador)")
@SecurityRequirement(name = "bearerAuth")
public class ReporteController {

    private final ReporteService reportes;

    public ReporteController(ReporteService reportes) {
        this.reportes = reportes;
    }

    @GetMapping("/ventas")
    @Operation(summary = "Resumen de ventas por período (fechas aaaa-mm-dd, inclusivas)")
    public ReporteDto.ResumenVentas ventas(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta) {
        if (desde != null && hasta != null && desde.isAfter(hasta)) {
            throw new NegocioException(HttpStatus.BAD_REQUEST,
                    "La fecha \"desde\" no puede ser posterior a la fecha \"hasta\".",
                    Map.of("desde", "Debe ser anterior o igual a \"hasta\"."));
        }
        return reportes.ventas(desde, hasta);
    }
}
