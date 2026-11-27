package cl.sonidovivo.service;

import cl.sonidovivo.dto.ProductoDto;
import cl.sonidovivo.exception.NegocioException;
import cl.sonidovivo.model.Categoria;
import cl.sonidovivo.model.Producto;
import cl.sonidovivo.repository.CategoriaRepository;
import cl.sonidovivo.repository.ProductoRepository;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProductoService {

    private final ProductoRepository productos;
    private final CategoriaRepository categorias;

    public ProductoService(ProductoRepository productos, CategoriaRepository categorias) {
        this.productos = productos;
        this.categorias = categorias;
    }

    @Transactional(readOnly = true)
    public List<ProductoDto.Respuesta> listar() {
        return productos.findAllByOrderByCodigoAsc().stream().map(ProductoDto.Respuesta::desde).toList();
    }

    @Transactional(readOnly = true)
    public List<ProductoDto.CategoriaRespuesta> listarCategorias() {
        return categorias.findAllByOrderByNombreAsc().stream().map(ProductoDto.CategoriaRespuesta::desde).toList();
    }

    @Transactional(readOnly = true)
    public ProductoDto.Respuesta obtener(String codigo) {
        return ProductoDto.Respuesta.desde(buscar(codigo));
    }

    @Transactional
    public ProductoDto.Respuesta crear(ProductoDto.Solicitud s) {
        if (s.codigo() == null || s.codigo().isBlank()) {
            throw new NegocioException(HttpStatus.BAD_REQUEST, "Datos de producto inválidos.",
                    Map.of("codigo", "El código debe tener 2 letras mayúsculas y 3 números, ej: GA006."));
        }
        String codigo = s.codigo().trim();
        if (productos.existsById(codigo)) {
            throw new NegocioException(HttpStatus.CONFLICT, "Ya existe un producto con ese código.",
                    Map.of("codigo", "Ya existe un producto con ese código."));
        }
        Producto p = new Producto();
        p.setCodigo(codigo);
        aplicar(p, s);
        return ProductoDto.Respuesta.desde(productos.save(p));
    }

    @Transactional
    public ProductoDto.Respuesta actualizar(String codigo, ProductoDto.Solicitud s) {
        Producto p = buscar(codigo);
        aplicar(p, s);
        return ProductoDto.Respuesta.desde(productos.save(p));
    }

    @Transactional
    public void eliminar(String codigo) {
        productos.delete(buscar(codigo));
    }

    @Transactional
    public ProductoDto.Respuesta actualizarStock(String codigo, int stock) {
        Producto p = buscar(codigo);
        p.setStock(stock);
        return ProductoDto.Respuesta.desde(productos.save(p));
    }

    private Producto buscar(String codigo) {
        return productos.findById(codigo)
                .orElseThrow(() -> new NegocioException(HttpStatus.NOT_FOUND, "El producto no existe."));
    }

    private void aplicar(Producto p, ProductoDto.Solicitud s) {
        Categoria categoria = categorias.findByNombre(s.categoria().trim())
                .orElseThrow(() -> new NegocioException(HttpStatus.BAD_REQUEST, "Datos de producto inválidos.",
                        Map.of("categoria", "Selecciona una categoría válida.")));
        p.setCategoria(categoria);
        p.setNombre(s.nombre().trim());
        p.setMarca(s.marca().trim());
        p.setModelo(s.modelo().trim());
        p.setStock(s.stock());
        p.setPrecio(s.precio());
        p.setDescripcion(s.descripcion().trim());
    }
}
