package cl.sonidovivo.controller;

import cl.sonidovivo.dto.ProductoDto;
import cl.sonidovivo.service.ProductoService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
@Tag(name = "Productos")
@SecurityRequirement(name = "bearerAuth")
public class ProductoController {

    private final ProductoService productos;

    public ProductoController(ProductoService productos) {
        this.productos = productos;
    }

    @GetMapping("/categorias")
    @Operation(summary = "Lista las categorías (cualquier usuario autenticado)")
    public List<ProductoDto.CategoriaRespuesta> categorias() {
        return productos.listarCategorias();
    }

    @GetMapping("/productos")
    @Operation(summary = "Lista el catálogo (cualquier usuario autenticado)")
    public List<ProductoDto.Respuesta> listar() {
        return productos.listar();
    }

    @GetMapping("/productos/{codigo}")
    @Operation(summary = "Obtiene un producto por código (cualquier usuario autenticado)")
    public ProductoDto.Respuesta obtener(@PathVariable String codigo) {
        return productos.obtener(codigo);
    }

    @PostMapping("/productos")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Crea un producto (Administrador)")
    public ProductoDto.Respuesta crear(@Valid @RequestBody ProductoDto.Solicitud solicitud) {
        return productos.crear(solicitud);
    }

    @PutMapping("/productos/{codigo}")
    @Operation(summary = "Actualiza un producto (Administrador)")
    public ProductoDto.Respuesta actualizar(@PathVariable String codigo,
                                            @Valid @RequestBody ProductoDto.Solicitud solicitud) {
        return productos.actualizar(codigo, solicitud);
    }

    @DeleteMapping("/productos/{codigo}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Elimina un producto (Administrador)")
    public void eliminar(@PathVariable String codigo) {
        productos.eliminar(codigo);
    }

    @PatchMapping("/productos/{codigo}/stock")
    @Operation(summary = "Actualiza el stock de un producto (Administrador y Vendedor)")
    public ProductoDto.Respuesta actualizarStock(@PathVariable String codigo,
                                                 @Valid @RequestBody ProductoDto.StockSolicitud solicitud) {
        return productos.actualizarStock(codigo, solicitud.stock());
    }
}
