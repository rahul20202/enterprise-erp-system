package com.enterprise.erp.inventory.controller;

import com.enterprise.erp.common.dto.PageResponse;
import com.enterprise.erp.inventory.dto.InventoryDtos.*;
import com.enterprise.erp.inventory.model.MovementType;
import com.enterprise.erp.inventory.service.InventoryService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/inventory")
public class InventoryController {

    private final InventoryService inventoryService;

    public InventoryController(InventoryService inventoryService) {
        this.inventoryService = inventoryService;
    }

    // Categories
    @GetMapping("/categories")
    public List<CategoryDto> listCategories() {
        return inventoryService.listCategories();
    }

    @PostMapping("/categories")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN', 'INVENTORY_MANAGER')")
    public CategoryDto createCategory(@Valid @RequestBody CategoryRequest request) {
        return inventoryService.createCategory(request);
    }

    // Warehouses
    @GetMapping("/warehouses")
    public List<WarehouseDto> listWarehouses() {
        return inventoryService.listWarehouses();
    }

    @PostMapping("/warehouses")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN', 'INVENTORY_MANAGER')")
    public WarehouseDto createWarehouse(@Valid @RequestBody WarehouseRequest request) {
        return inventoryService.createWarehouse(request);
    }

    // Products
    @GetMapping("/products")
    public PageResponse<ProductDto> searchProducts(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) Long warehouseId,
            @RequestParam(defaultValue = "false") boolean lowStockOnly,
            @RequestParam(defaultValue = "false") boolean activeOnly,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "name") String sortBy,
            @RequestParam(defaultValue = "asc") String direction
    ) {
        return inventoryService.searchProducts(q, categoryId, warehouseId, lowStockOnly, activeOnly, page, size, sortBy, direction);
    }

    @GetMapping("/products/{id}")
    public ProductDto getProduct(@PathVariable Long id) {
        return inventoryService.getProduct(id);
    }

    @GetMapping("/products/low-stock")
    public List<ProductDto> getLowStockAlerts() {
        return inventoryService.getLowStockAlerts();
    }

    @PostMapping("/products")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN', 'INVENTORY_MANAGER')")
    public ProductDto createProduct(@Valid @RequestBody ProductRequest request) {
        return inventoryService.createProduct(request);
    }

    @PutMapping("/products/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVENTORY_MANAGER')")
    public ProductDto updateProduct(@PathVariable Long id, @Valid @RequestBody ProductRequest request) {
        return inventoryService.updateProduct(id, request);
    }

    @PostMapping("/products/{id}/adjust")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVENTORY_MANAGER')")
    public ProductDto adjustStock(@PathVariable Long id, @Valid @RequestBody StockAdjustmentRequest request) {
        return inventoryService.adjustStock(id, request);
    }

    // Audit Ledger
    @GetMapping("/movements")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVENTORY_MANAGER', 'PURCHASE_MANAGER', 'SALES_MANAGER')")
    public PageResponse<InventoryMovementDto> listMovements(
            @RequestParam(required = false) Long productId,
            @RequestParam(required = false) MovementType type,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size
    ) {
        return inventoryService.listMovements(productId, type, page, size);
    }
}
