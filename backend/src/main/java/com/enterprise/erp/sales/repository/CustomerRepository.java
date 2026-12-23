package com.enterprise.erp.sales.repository;

import com.enterprise.erp.sales.model.Customer;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CustomerRepository extends JpaRepository<Customer, Long> {
    boolean existsByCodeIgnoreCase(String code);
    boolean existsByEmailIgnoreCase(String email);

    @Query("""
            SELECT c FROM Customer c
            WHERE (:q IS NULL OR LOWER(c.name) LIKE LOWER(CONCAT('%', :q, '%'))
                OR LOWER(c.code) LIKE LOWER(CONCAT('%', :q, '%'))
                OR LOWER(c.email) LIKE LOWER(CONCAT('%', :q, '%')))
              AND (:activeOnly = false OR c.active = true)
            """)
    Page<Customer> search(@Param("q") String q, @Param("activeOnly") boolean activeOnly, Pageable pageable);
}
