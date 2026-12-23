package com.enterprise.erp.sales.repository;

import com.enterprise.erp.sales.model.SalesOrder;
import com.enterprise.erp.sales.model.SalesOrderStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface SalesOrderRepository extends JpaRepository<SalesOrder, Long> {

    @Query("""
            SELECT so FROM SalesOrder so
            JOIN FETCH so.customer
            LEFT JOIN FETCH so.createdBy
            LEFT JOIN FETCH so.items i
            LEFT JOIN FETCH i.product
            WHERE so.id = :id
            """)
    Optional<SalesOrder> findByIdWithDetails(@Param("id") Long id);

    @Query(
            value = """
                    SELECT so FROM SalesOrder so
                    JOIN FETCH so.customer c
                    WHERE (:q IS NULL OR LOWER(so.soNumber) LIKE LOWER(CONCAT('%', :q, '%'))
                        OR LOWER(c.name) LIKE LOWER(CONCAT('%', :q, '%')))
                      AND (:status IS NULL OR so.status = :status)
                    """,
            countQuery = """
                    SELECT COUNT(so) FROM SalesOrder so
                    WHERE (:q IS NULL OR LOWER(so.soNumber) LIKE LOWER(CONCAT('%', :q, '%'))
                        OR LOWER(so.customer.name) LIKE LOWER(CONCAT('%', :q, '%')))
                      AND (:status IS NULL OR so.status = :status)
                    """
    )
    Page<SalesOrder> search(@Param("q") String q, @Param("status") SalesOrderStatus status, Pageable pageable);

    long countByStatusIn(List<SalesOrderStatus> statuses);

    @Query("SELECT COALESCE(SUM(so.totalAmount), 0) FROM SalesOrder so WHERE so.status IN ('CONFIRMED', 'SHIPPED', 'DELIVERED')")
    BigDecimal sumConfirmedRevenue();

    @Query("SELECT COALESCE(MAX(so.id), 0) FROM SalesOrder so")
    long findMaxId();
}
