package cl.sonidovivo.repository;

import cl.sonidovivo.model.Producto;
import jakarta.persistence.LockModeType;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProductoRepository extends JpaRepository<Producto, String> {

    List<Producto> findAllByOrderByCodigoAsc();

    /** Lee los productos con bloqueo de escritura para descontar stock sin doble venta. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Producto p where p.codigo in :codigos order by p.codigo")
    List<Producto> bloquearPorCodigos(@Param("codigos") Collection<String> codigos);
}
