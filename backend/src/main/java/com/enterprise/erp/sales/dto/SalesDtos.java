package com.enterprise.erp.sales.dto;

import com.enterprise.erp.sales.model.SalesOrderStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public class SalesDtos {

    public record CustomerDto(
            Long id,
            String code,
            String name,
            String contactName,
            String email,
            String phone,
            String address,
            boolean active
    ) {}

    public record CustomerRequest(
            @NotBlank @Size(max = 30) String code,
            @NotBlank @Size(max = 150) String name,
            @Size(max = 120) String contactName,
            @NotBlank @Email @Size(max = 120) String email,
            @Size(max = 30) String phone,
            @Size(max = 255) String address,
            Boolean active
    ) {}

    public record SalesOrderItemRequest(
            @NotNull Long productId,
            @NotNull @Min(1) Integer quantity
    ) {}

    public record CreateSalesOrderRequest(
            @NotNull Long customerId,
            LocalDate orderDate,
            @DecimalMin("0.00") @DecimalMax("30.00") BigDecimal taxRatePercent,
            @Size(max = 500) String notes,
            @NotEmpty @Valid List<SalesOrderItemRequest> items
    ) {}

    public record SalesOrderItemDto(
            Long id,
            Long productId,
            String productSku,
            String productName,
            Integer availableStock,
            Integer quantity,
            BigDecimal unitPrice,
            BigDecimal lineTotal
    ) {}

    public record SalesOrderSummaryDto(
            Long id,
            String soNumber,
            Long customerId,
            String customerName,
            SalesOrderStatus status,
            LocalDate orderDate,
            BigDecimal subtotal,
            BigDecimal taxAmount,
            BigDecimal totalAmount,
            int itemCount
    ) {}

    public record SalesOrderDetailDto(
            Long id,
            String soNumber,
            Long customerId,
            String customerName,
            SalesOrderStatus status,
            LocalDate orderDate,
            Instant shippedAt,
            Instant deliveredAt,
            BigDecimal subtotal,
            BigDecimal taxAmount,
            BigDecimal totalAmount,
            String notes,
            String createdByUsername,
            List<SalesOrderItemDto> items,
            Instant createdAt
    ) {}
}
