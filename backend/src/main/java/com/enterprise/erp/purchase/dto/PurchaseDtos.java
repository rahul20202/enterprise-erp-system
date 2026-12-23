package com.enterprise.erp.purchase.dto;

import com.enterprise.erp.purchase.model.PurchaseOrderStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public class PurchaseDtos {

    public record SupplierDto(
            Long id,
            String code,
            String name,
            String contactName,
            String email,
            String phone,
            String address,
            boolean active
    ) {}

    public record SupplierRequest(
            @NotBlank @Size(max = 30) String code,
            @NotBlank @Size(max = 150) String name,
            @Size(max = 120) String contactName,
            @NotBlank @Email @Size(max = 120) String email,
            @Size(max = 30) String phone,
            @Size(max = 255) String address,
            Boolean active
    ) {}

    public record PurchaseOrderItemRequest(
            @NotNull Long productId,
            @NotNull @Min(1) Integer quantity,
            @NotNull @DecimalMin("0.00") BigDecimal unitCost
    ) {}

    public record CreatePurchaseOrderRequest(
            @NotNull Long supplierId,
            LocalDate orderDate,
            LocalDate expectedDate,
            @Size(max = 500) String notes,
            @NotEmpty @Valid List<PurchaseOrderItemRequest> items
    ) {}

    public record PurchaseOrderItemDto(
            Long id,
            Long productId,
            String productSku,
            String productName,
            Integer quantity,
            BigDecimal unitCost,
            BigDecimal lineTotal
    ) {}

    public record PurchaseOrderSummaryDto(
            Long id,
            String poNumber,
            Long supplierId,
            String supplierName,
            PurchaseOrderStatus status,
            LocalDate orderDate,
            LocalDate expectedDate,
            Instant receivedAt,
            BigDecimal totalAmount,
            int itemCount
    ) {}

    public record PurchaseOrderDetailDto(
            Long id,
            String poNumber,
            Long supplierId,
            String supplierName,
            PurchaseOrderStatus status,
            LocalDate orderDate,
            LocalDate expectedDate,
            Instant receivedAt,
            BigDecimal totalAmount,
            String notes,
            String createdByUsername,
            List<PurchaseOrderItemDto> items,
            Instant createdAt
    ) {}
}
