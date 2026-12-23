package com.enterprise.erp.inventory.service;

import com.enterprise.erp.common.dto.PageResponse;
import com.enterprise.erp.common.exception.BusinessException;
import com.enterprise.erp.common.exception.InsufficientStockException;
import com.enterprise.erp.common.exception.ResourceNotFoundException;
import com.enterprise.erp.inventory.dto.InventoryDtos.*;
import com.enterprise.erp.inventory.model.*;
import com.enterprise.erp.inventory.repository.CategoryRepository;
import com.enterprise.erp.inventory.repository.InventoryMovementRepository;
import com.enterprise.erp.inventory.repository.ProductRepository;
import com.enterprise.erp.inventory.repository.WarehouseRepository;
import com.enterprise.erp.security.model.User;
import com.enterprise.erp.security.service.CurrentUserProvider;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;

@Service
public class InventoryService {

    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of("name", "sku", "stockQuantity", "unitPrice", "updatedAt");

    private final CategoryRepository categoryRepository;
    private final WarehouseRepository warehouseRepository;
    private final ProductRepository productRepository;
    private final InventoryMovementRepository movementRepository;
    private final CurrentUserProvider currentUserProvider;

    public InventoryService(
            CategoryRepository categoryRepository,
            WarehouseRepository warehouseRepository,
            ProductRepository productRepository,
            InventoryMovementRepository movementRepository,
            CurrentUserProvider currentUserProvider
    ) {
        this.categoryRepository = categoryRepository;
        this.warehouseRepository = warehouseRepository;
        this.productRepository = productRepository;
        this.movementRepository = movementRepository;
        this.currentUserProvider = currentUserProvider;
    }

    // Categories
    @Transactional(readOnly = true)
    public List<CategoryDto> listCategories() {
        return categoryRepository.findAll(Sort.by("name").ascending()).stream()
                .map(c -> new CategoryDto(c.getId(), c.getName(), c.getDescription()))
                .toList();
    }

    @Transactional
    public CategoryDto createCategory(CategoryRequest request) {
        if (categoryRepository.existsByNameIgnoreCase(request.name().trim())) {
            throw new BusinessException("Category already exists: " + request.name());
        }
        Category category = new Category();
        category.setName(request.name().trim());
        category.setDescription(request.description());
        Category saved = categoryRepository.save(category);
        return new CategoryDto(saved.getId(), saved.getName(), saved.getDescription());
    }

    // Warehouses
    @Transactional(readOnly = true)
    public List<WarehouseDto> listWarehouses() {
        return warehouseRepository.findAll(Sort.by("code").ascending()).stream()
                .map(w -> new WarehouseDto(w.getId(), w.getCode(), w.getName(), w.getLocation(), w.getCapacity()))
                .toList();
    }

    @Transactional
    public WarehouseDto createWarehouse(WarehouseRequest request) {
        if (warehouseRepository.existsByCodeIgnoreCase(request.code().trim())) {
            throw new BusinessException("Warehouse code already exists: " + request.code());
        }
        Warehouse warehouse = new Warehouse();
        warehouse.setCode(request.code().trim().toUpperCase());
        warehouse.setName(request.name().trim());
        warehouse.setLocation(request.location().trim());
        warehouse.setCapacity(request.capacity());
        Warehouse saved = warehouseRepository.save(warehouse);
        return new WarehouseDto(saved.getId(), saved.getCode(), saved.getName(), saved.getLocation(), saved.getCapacity());
    }

    // Products
    @Transactional(readOnly = true)
    public PageResponse<ProductDto> searchProducts(
            String q,
            Long categoryId,
            Long warehouseId,
            boolean lowStockOnly,
            boolean activeOnly,
            int page,
            int size,
            String sortBy,
            String direction
    ) {
        String safeSort = ALLOWED_SORT_FIELDS.contains(sortBy) ? sortBy : "name";
        Sort sort = "desc".equalsIgnoreCase(direction) ? Sort.by(safeSort).descending() : Sort.by(safeSort).ascending();
        String normalizedQ = (q == null || q.isBlank()) ? null : q.trim();
        var pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), sort);
        return PageResponse.from(
                productRepository.search(normalizedQ, categoryId, warehouseId, lowStockOnly, activeOnly, pageable)
                        .map(this::toProductDto)
        );
    }

    @Transactional(readOnly = true)
    public ProductDto getProduct(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + id));
        return toProductDto(product);
    }

    @Transactional(readOnly = true)
    public List<ProductDto> getLowStockAlerts() {
        return productRepository.findLowStockProducts().stream()
                .map(this::toProductDto)
                .toList();
    }

    @Transactional
    public ProductDto createProduct(ProductRequest request) {
        if (productRepository.existsBySkuIgnoreCase(request.sku().trim())) {
            throw new BusinessException("SKU already exists: " + request.sku());
        }
        Category category = categoryRepository.findById(request.categoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + request.categoryId()));
        Warehouse warehouse = warehouseRepository.findById(request.warehouseId())
                .orElseThrow(() -> new ResourceNotFoundException("Warehouse not found: " + request.warehouseId()));

        int initialStock = request.initialStock() == null ? 0 : request.initialStock();
        Product product = new Product();
        product.setSku(request.sku().trim().toUpperCase());
        product.setName(request.name().trim());
        product.setDescription(request.description());
        product.setCategory(category);
        product.setWarehouse(warehouse);
        product.setUnitPrice(request.unitPrice());
        product.setCostPrice(request.costPrice());
        product.setStockQuantity(initialStock);
        product.setReorderLevel(request.reorderLevel());
        product.setUnitOfMeasure(request.unitOfMeasure().trim().toUpperCase());
        product.setActive(request.active() == null || request.active());
        Product saved = productRepository.save(product);

        if (initialStock > 0) {
            recordMovement(
                    saved,
                    MovementType.ADJUSTMENT_IN,
                    initialStock,
                    initialStock,
                    ReferenceType.MANUAL_ADJUSTMENT,
                    saved.getSku(),
                    "Initial opening stock",
                    currentUserProvider.getCurrentUser().orElse(null)
            );
        }
        return toProductDto(saved);
    }

    @Transactional
    public ProductDto updateProduct(Long id, ProductRequest request) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + id));
        String newSku = request.sku().trim().toUpperCase();
        if (!product.getSku().equalsIgnoreCase(newSku) && productRepository.existsBySkuIgnoreCase(newSku)) {
            throw new BusinessException("SKU already exists: " + newSku);
        }
        Category category = categoryRepository.findById(request.categoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + request.categoryId()));
        Warehouse warehouse = warehouseRepository.findById(request.warehouseId())
                .orElseThrow(() -> new ResourceNotFoundException("Warehouse not found: " + request.warehouseId()));

        product.setSku(newSku);
        product.setName(request.name().trim());
        product.setDescription(request.description());
        product.setCategory(category);
        product.setWarehouse(warehouse);
        product.setUnitPrice(request.unitPrice());
        product.setCostPrice(request.costPrice());
        product.setReorderLevel(request.reorderLevel());
        product.setUnitOfMeasure(request.unitOfMeasure().trim().toUpperCase());
        if (request.active() != null) {
            product.setActive(request.active());
        }
        return toProductDto(productRepository.save(product));
    }

    @Transactional
    public ProductDto adjustStock(Long productId, StockAdjustmentRequest request) {
        if (request.quantityDelta() == 0) {
            throw new BusinessException("Adjustment delta cannot be zero.");
        }
        Product product = productRepository.findByIdForUpdate(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + productId));

        int updatedQty = product.getStockQuantity() + request.quantityDelta();
        if (updatedQty < 0) {
            throw new InsufficientStockException(
                    "Insufficient stock for " + product.getSku() + ". Available: " + product.getStockQuantity()
                            + ", requested deduction: " + Math.abs(request.quantityDelta())
            );
        }
        product.setStockQuantity(updatedQty);
        Product saved = productRepository.save(product);

        MovementType type = request.quantityDelta() > 0 ? MovementType.ADJUSTMENT_IN : MovementType.ADJUSTMENT_OUT;
        recordMovement(
                saved,
                type,
                request.quantityDelta(),
                updatedQty,
                ReferenceType.MANUAL_ADJUSTMENT,
                saved.getSku(),
                request.reason().trim(),
                currentUserProvider.getCurrentUser().orElse(null)
        );
        return toProductDto(saved);
    }

    @Transactional(readOnly = true)
    public PageResponse<InventoryMovementDto> listMovements(Long productId, MovementType type, int page, int size) {
        var pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100));
        return PageResponse.from(
                movementRepository.search(productId, type, pageable).map(this::toMovementDto)
        );
    }

    public void recordMovement(
            Product product,
            MovementType type,
            int delta,
            int balanceAfter,
            ReferenceType refType,
            String refId,
            String notes,
            User actor
    ) {
        InventoryMovement movement = new InventoryMovement();
        movement.setProduct(product);
        movement.setMovementType(type);
        movement.setQuantityDelta(delta);
        movement.setBalanceAfter(balanceAfter);
        movement.setReferenceType(refType);
        movement.setReferenceId(refId);
        movement.setNotes(notes);
        movement.setCreatedBy(actor);
        movementRepository.save(movement);
    }

    public ProductDto toProductDto(Product p) {
        boolean lowStock = p.isLowStock();
        String severity = !p.isActive() ? "INACTIVE"
                : p.getStockQuantity() == 0 ? "CRITICAL"
                : lowStock ? "LOW" : "OK";
        return new ProductDto(
                p.getId(),
                p.getSku(),
                p.getName(),
                p.getDescription(),
                p.getCategory().getId(),
                p.getCategory().getName(),
                p.getWarehouse().getId(),
                p.getWarehouse().getCode(),
                p.getWarehouse().getName(),
                p.getUnitPrice(),
                p.getCostPrice(),
                p.getStockQuantity(),
                p.getReorderLevel(),
                p.getUnitOfMeasure(),
                p.isActive(),
                lowStock,
                severity,
                p.getUpdatedAt()
        );
    }

    public InventoryMovementDto toMovementDto(InventoryMovement m) {
        return new InventoryMovementDto(
                m.getId(),
                m.getProduct().getId(),
                m.getProduct().getSku(),
                m.getProduct().getName(),
                m.getMovementType(),
                m.getQuantityDelta(),
                m.getBalanceAfter(),
                m.getReferenceType(),
                m.getReferenceId(),
                m.getNotes(),
                m.getCreatedBy() != null ? m.getCreatedBy().getUsername() : "system",
                m.getCreatedAt()
        );
    }
}
