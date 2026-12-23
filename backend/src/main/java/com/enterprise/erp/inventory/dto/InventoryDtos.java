package com.enterprise.erp.inventory.dto;

import com.enterprise.erp.inventory.model.MovementType;
import com.enterprise.erp.inventory.model.ReferenceType;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.Instant;

public class InventoryDtos {

    public record CategoryDto(Long id, String name, String description) {}

    public record CategoryRequest(
            @NotBlank @Size(max = 100) String name,
            @Size(max = 255) String description
    ) {}

    public record WarehouseDto(Long id, String code, String name, String location, Integer capacity) {}

    public record WarehouseRequest(
            @NotBlank @Size(max = 20) String code,
            @NotBlank @Size(max = 120) String name,
            @NotBlank @Size(max = 200) String location,
            @NotNull @Min(1) Integer capacity
    ) {}

    public record ProductDto(
            Long id,
            String sku,
            String name,
            String description,
            Long categoryId,
            String categoryName,
            Long warehouseId,
            String warehouseCode,
            String warehouseName,
            BigDecimal unitPrice,
            BigDecimal costPrice,
            Integer stockQuantity,
            Integer reorderLevel,
            String unitOfMeasure,
            boolean active,
            boolean lowStock,
            String alertSeverity,
            Instant updatedAt
    ) {}

    public record ProductRequest(
            @NotBlank @Size(max = 40) String sku,
            @NotBlank @Size(max = 150) String name,
            @Size(max = 500) String description,
            @NotNull Long categoryId,
            @NotNull Long warehouseId,
            @NotNull @DecimalMin("0.00") BigDecimal unitPrice,
            @NotNull @DecimalMin("0.00") BigDecimal costPrice,
            @Min(0) Integer initialStock,
            @NotNull @Min(0) Integer reorderLevel,
            @NotBlank @Size(max = 20) String unitOfMeasure,
            Boolean active
    ) {}

    public record StockAdjustmentRequest(
            @NotNull Integer quantityDelta,
            @NotBlank @Size(max = 255) String reason
    ) {}

    public record InventoryMovementDto(
            Long id,
            Long productId,
            String productSku,
            String productName,
            MovementType movementType,
            Integer quantityDelta,
            Integer balanceAfter,
            ReferenceType referenceType,
            String referenceId,
            String notes,
            String createdByUsername,
            Instant createdAt
    ) {}
}
