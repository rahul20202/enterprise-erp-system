package com.enterprise.erp.inventory.repository;

import com.enterprise.erp.inventory.model.InventoryMovement;
import com.enterprise.erp.inventory.model.MovementType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface InventoryMovementRepository extends JpaRepository<InventoryMovement, Long> {

    @Query(
            value = """
                    SELECT m FROM InventoryMovement m
                    JOIN FETCH m.product p
                    LEFT JOIN FETCH m.createdBy u
                    WHERE (:productId IS NULL OR p.id = :productId)
                      AND (:type IS NULL OR m.movementType = :type)
                    ORDER BY m.createdAt DESC, m.id DESC
                    """,
            countQuery = """
                    SELECT COUNT(m) FROM InventoryMovement m
                    WHERE (:productId IS NULL OR m.product.id = :productId)
                      AND (:type IS NULL OR m.movementType = :type)
                    """
    )
    Page<InventoryMovement> search(
            @Param("productId") Long productId,
            @Param("type") MovementType type,
            Pageable pageable
    );
}
