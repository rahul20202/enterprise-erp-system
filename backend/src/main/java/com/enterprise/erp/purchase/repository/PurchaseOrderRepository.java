package com.enterprise.erp.purchase.repository;

import com.enterprise.erp.purchase.model.PurchaseOrder;
import com.enterprise.erp.purchase.model.PurchaseOrderStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface PurchaseOrderRepository extends JpaRepository<PurchaseOrder, Long> {

    @Query("""
            SELECT po FROM PurchaseOrder po
            JOIN FETCH po.supplier
            LEFT JOIN FETCH po.createdBy
            LEFT JOIN FETCH po.items i
            LEFT JOIN FETCH i.product
            WHERE po.id = :id
            """)
    Optional<PurchaseOrder> findByIdWithDetails(@Param("id") Long id);

    @Query(
            value = """
                    SELECT po FROM PurchaseOrder po
                    JOIN FETCH po.supplier s
                    WHERE (:q IS NULL OR LOWER(po.poNumber) LIKE LOWER(CONCAT('%', :q, '%'))
                        OR LOWER(s.name) LIKE LOWER(CONCAT('%', :q, '%')))
                      AND (:status IS NULL OR po.status = :status)
                    """,
            countQuery = """
                    SELECT COUNT(po) FROM PurchaseOrder po
                    WHERE (:q IS NULL OR LOWER(po.poNumber) LIKE LOWER(CONCAT('%', :q, '%'))
                        OR LOWER(po.supplier.name) LIKE LOWER(CONCAT('%', :q, '%')))
                      AND (:status IS NULL OR po.status = :status)
                    """
    )
    Page<PurchaseOrder> search(@Param("q") String q, @Param("status") PurchaseOrderStatus status, Pageable pageable);

    long countByStatusIn(List<PurchaseOrderStatus> statuses);

    @Query("SELECT COALESCE(SUM(po.totalAmount), 0) FROM PurchaseOrder po WHERE po.status = 'RECEIVED'")
    BigDecimal sumReceivedPurchaseValue();

    @Query("SELECT COALESCE(MAX(po.id), 0) FROM PurchaseOrder po")
    long findMaxId();
}
