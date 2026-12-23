package com.enterprise.erp.inventory.repository;

import com.enterprise.erp.inventory.model.Product;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, Long> {

    boolean existsBySkuIgnoreCase(String sku);

    Optional<Product> findBySkuIgnoreCase(String sku);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Product p WHERE p.id = :id")
    Optional<Product> findByIdForUpdate(@Param("id") Long id);

    @Query(
            value = """
                    SELECT p FROM Product p
                    JOIN FETCH p.category c
                    JOIN FETCH p.warehouse w
                    WHERE (:q IS NULL OR LOWER(p.name) LIKE LOWER(CONCAT('%', :q, '%'))
                        OR LOWER(p.sku) LIKE LOWER(CONCAT('%', :q, '%')))
                      AND (:categoryId IS NULL OR c.id = :categoryId)
                      AND (:warehouseId IS NULL OR w.id = :warehouseId)
                      AND (:lowStockOnly = false OR (p.active = true AND p.stockQuantity <= p.reorderLevel))
                      AND (:activeOnly = false OR p.active = true)
                    """,
            countQuery = """
                    SELECT COUNT(p) FROM Product p
                    WHERE (:q IS NULL OR LOWER(p.name) LIKE LOWER(CONCAT('%', :q, '%'))
                        OR LOWER(p.sku) LIKE LOWER(CONCAT('%', :q, '%')))
                      AND (:categoryId IS NULL OR p.category.id = :categoryId)
                      AND (:warehouseId IS NULL OR p.warehouse.id = :warehouseId)
                      AND (:lowStockOnly = false OR (p.active = true AND p.stockQuantity <= p.reorderLevel))
                      AND (:activeOnly = false OR p.active = true)
                    """
    )
    Page<Product> search(
            @Param("q") String q,
            @Param("categoryId") Long categoryId,
            @Param("warehouseId") Long warehouseId,
            @Param("lowStockOnly") boolean lowStockOnly,
            @Param("activeOnly") boolean activeOnly,
            Pageable pageable
    );

    @Query("""
            SELECT p FROM Product p
            JOIN FETCH p.category
            JOIN FETCH p.warehouse
            WHERE p.active = true AND p.stockQuantity <= p.reorderLevel
            ORDER BY p.stockQuantity ASC, p.name ASC
            """)
    List<Product> findLowStockProducts();

    @Query("SELECT COUNT(p) FROM Product p WHERE p.active = true")
    long countActiveProducts();

    @Query("SELECT COUNT(p) FROM Product p WHERE p.active = true AND p.stockQuantity <= p.reorderLevel")
    long countLowStockProducts();

    @Query("SELECT COALESCE(SUM(p.costPrice * p.stockQuantity), 0) FROM Product p WHERE p.active = true")
    BigDecimal calculateTotalInventoryValue();
}
