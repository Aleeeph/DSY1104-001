package cl.sonidovivo.controller;

import cl.sonidovivo.dto.PedidoDto;
import cl.sonidovivo.security.UsuarioActual;
import cl.sonidovivo.service.PedidoService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/pedidos")
@Tag(name = "Pedidos")
@SecurityRequirement(name = "bearerAuth")
public class PedidoController {

    private final PedidoService pedidos;

    public PedidoController(PedidoService pedidos) {
        this.pedidos = pedidos;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Confirma un pedido y descuenta el stock (Cliente)")
    public PedidoDto.Respuesta crear(@Valid @RequestBody PedidoDto.Solicitud solicitud,
                                     @AuthenticationPrincipal UsuarioActual actual) {
        return pedidos.crear(actual, solicitud);
    }

    @GetMapping("/mis")
    @Operation(summary = "Lista los pedidos del cliente autenticado (Cliente)")
    public List<PedidoDto.Respuesta> mis(@AuthenticationPrincipal UsuarioActual actual) {
        return pedidos.listarDeUsuario(actual.id());
    }

    @GetMapping
    @Operation(summary = "Lista todos los pedidos (Administrador y Vendedor)")
    public List<PedidoDto.Respuesta> listar() {
        return pedidos.listarTodos();
    }

    @GetMapping("/{codigo}")
    @Operation(summary = "Obtiene un pedido: el cliente solo accede a los suyos")
    public PedidoDto.Respuesta obtener(@PathVariable String codigo, @AuthenticationPrincipal UsuarioActual actual) {
        return pedidos.obtener(codigo, actual);
    }

    @PatchMapping("/{codigo}/estado")
    @Operation(summary = "Avanza el estado del pedido (Administrador y Vendedor)")
    public PedidoDto.Respuesta actualizarEstado(@PathVariable String codigo,
                                                @Valid @RequestBody PedidoDto.EstadoSolicitud solicitud) {
        return pedidos.actualizarEstado(codigo, solicitud);
    }
}
