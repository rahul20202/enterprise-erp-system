package com.enterprise.erp.purchase.controller;

import com.enterprise.erp.common.dto.PageResponse;
import com.enterprise.erp.purchase.dto.PurchaseDtos.*;
import com.enterprise.erp.purchase.model.PurchaseOrderStatus;
import com.enterprise.erp.purchase.service.PurchaseService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/purchases")
public class PurchaseController {

    private final PurchaseService purchaseService;

    public PurchaseController(PurchaseService purchaseService) {
        this.purchaseService = purchaseService;
    }

    // Suppliers
    @GetMapping("/suppliers")
    @PreAuthorize("hasAnyRole('ADMIN', 'PURCHASE_MANAGER', 'INVENTORY_MANAGER')")
    public PageResponse<SupplierDto> searchSuppliers(
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "false") boolean activeOnly,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        return purchaseService.searchSuppliers(q, activeOnly, page, size);
    }

    @PostMapping("/suppliers")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN', 'PURCHASE_MANAGER')")
    public SupplierDto createSupplier(@Valid @RequestBody SupplierRequest request) {
        return purchaseService.createSupplier(request);
    }

    @PutMapping("/suppliers/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'PURCHASE_MANAGER')")
    public SupplierDto updateSupplier(@PathVariable Long id, @Valid @RequestBody SupplierRequest request) {
        return purchaseService.updateSupplier(id, request);
    }

    // Purchase Orders
    @GetMapping("/orders")
    @PreAuthorize("hasAnyRole('ADMIN', 'PURCHASE_MANAGER', 'INVENTORY_MANAGER')")
    public PageResponse<PurchaseOrderSummaryDto> searchOrders(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) PurchaseOrderStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        return purchaseService.searchOrders(q, status, page, size);
    }

    @GetMapping("/orders/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'PURCHASE_MANAGER', 'INVENTORY_MANAGER')")
    public PurchaseOrderDetailDto getOrder(@PathVariable Long id) {
        return purchaseService.getOrder(id);
    }

    @PostMapping("/orders")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN', 'PURCHASE_MANAGER')")
    public PurchaseOrderDetailDto createOrder(@Valid @RequestBody CreatePurchaseOrderRequest request) {
        return purchaseService.createOrder(request);
    }

    @PostMapping("/orders/{id}/submit")
    @PreAuthorize("hasAnyRole('ADMIN', 'PURCHASE_MANAGER')")
    public PurchaseOrderDetailDto submitOrder(@PathVariable Long id) {
        return purchaseService.submitOrder(id);
    }

    @PostMapping("/orders/{id}/receive")
    @PreAuthorize("hasAnyRole('ADMIN', 'PURCHASE_MANAGER', 'INVENTORY_MANAGER')")
    public PurchaseOrderDetailDto receiveOrder(@PathVariable Long id) {
        return purchaseService.receiveOrder(id);
    }

    @PostMapping("/orders/{id}/cancel")
    @PreAuthorize("hasAnyRole('ADMIN', 'PURCHASE_MANAGER')")
    public PurchaseOrderDetailDto cancelOrder(@PathVariable Long id) {
        return purchaseService.cancelOrder(id);
    }
}
