package com.enterprise.erp.purchase.repository;

import com.enterprise.erp.purchase.model.Supplier;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SupplierRepository extends JpaRepository<Supplier, Long> {
    boolean existsByCodeIgnoreCase(String code);
    boolean existsByEmailIgnoreCase(String email);

    @Query("""
            SELECT s FROM Supplier s
            WHERE (:q IS NULL OR LOWER(s.name) LIKE LOWER(CONCAT('%', :q, '%'))
                OR LOWER(s.code) LIKE LOWER(CONCAT('%', :q, '%'))
                OR LOWER(s.email) LIKE LOWER(CONCAT('%', :q, '%')))
              AND (:activeOnly = false OR s.active = true)
            """)
    Page<Supplier> search(@Param("q") String q, @Param("activeOnly") boolean activeOnly, Pageable pageable);
}
