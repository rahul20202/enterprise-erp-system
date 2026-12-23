package com.enterprise.erp.sales.controller;

import com.enterprise.erp.common.dto.PageResponse;
import com.enterprise.erp.sales.dto.SalesDtos.*;
import com.enterprise.erp.sales.model.SalesOrderStatus;
import com.enterprise.erp.sales.service.SalesService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/sales")
public class SalesController {

    private final SalesService salesService;

    public SalesController(SalesService salesService) {
        this.salesService = salesService;
    }

    // Customers
    @GetMapping("/customers")
    @PreAuthorize("hasAnyRole('ADMIN', 'SALES_MANAGER', 'INVENTORY_MANAGER')")
    public PageResponse<CustomerDto> searchCustomers(
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "false") boolean activeOnly,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        return salesService.searchCustomers(q, activeOnly, page, size);
    }

    @PostMapping("/customers")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN', 'SALES_MANAGER')")
    public CustomerDto createCustomer(@Valid @RequestBody CustomerRequest request) {
        return salesService.createCustomer(request);
    }

    @PutMapping("/customers/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SALES_MANAGER')")
    public CustomerDto updateCustomer(@PathVariable Long id, @Valid @RequestBody CustomerRequest request) {
        return salesService.updateCustomer(id, request);
    }

    // Sales Orders
    @GetMapping("/orders")
    @PreAuthorize("hasAnyRole('ADMIN', 'SALES_MANAGER', 'INVENTORY_MANAGER')")
    public PageResponse<SalesOrderSummaryDto> searchOrders(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) SalesOrderStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        return salesService.searchOrders(q, status, page, size);
    }

    @GetMapping("/orders/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SALES_MANAGER', 'INVENTORY_MANAGER')")
    public SalesOrderDetailDto getOrder(@PathVariable Long id) {
        return salesService.getOrder(id);
    }

    @PostMapping("/orders")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN', 'SALES_MANAGER')")
    public SalesOrderDetailDto createOrder(@Valid @RequestBody CreateSalesOrderRequest request) {
        return salesService.createOrder(request);
    }

    @PostMapping("/orders/{id}/confirm")
    @PreAuthorize("hasAnyRole('ADMIN', 'SALES_MANAGER')")
    public SalesOrderDetailDto confirmOrder(@PathVariable Long id) {
        return salesService.confirmOrder(id);
    }

    @PostMapping("/orders/{id}/ship")
    @PreAuthorize("hasAnyRole('ADMIN', 'SALES_MANAGER', 'INVENTORY_MANAGER')")
    public SalesOrderDetailDto shipOrder(@PathVariable Long id) {
        return salesService.shipOrder(id);
    }

    @PostMapping("/orders/{id}/deliver")
    @PreAuthorize("hasAnyRole('ADMIN', 'SALES_MANAGER', 'INVENTORY_MANAGER')")
    public SalesOrderDetailDto deliverOrder(@PathVariable Long id) {
        return salesService.deliverOrder(id);
    }

    @PostMapping("/orders/{id}/cancel")
    @PreAuthorize("hasAnyRole('ADMIN', 'SALES_MANAGER')")
    public SalesOrderDetailDto cancelOrder(@PathVariable Long id) {
        return salesService.cancelOrder(id);
    }
}
