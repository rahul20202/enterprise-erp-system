package com.enterprise.erp.purchase.service;

import com.enterprise.erp.common.dto.PageResponse;
import com.enterprise.erp.common.exception.BusinessException;
import com.enterprise.erp.common.exception.ResourceNotFoundException;
import com.enterprise.erp.inventory.model.MovementType;
import com.enterprise.erp.inventory.model.Product;
import com.enterprise.erp.inventory.model.ReferenceType;
import com.enterprise.erp.inventory.repository.ProductRepository;
import com.enterprise.erp.inventory.service.InventoryService;
import com.enterprise.erp.purchase.dto.PurchaseDtos.*;
import com.enterprise.erp.purchase.model.*;
import com.enterprise.erp.purchase.repository.PurchaseOrderRepository;
import com.enterprise.erp.purchase.repository.SupplierRepository;
import com.enterprise.erp.security.model.User;
import com.enterprise.erp.security.service.CurrentUserProvider;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
public class PurchaseService {

    private final SupplierRepository supplierRepository;
    private final PurchaseOrderRepository purchaseOrderRepository;
    private final ProductRepository productRepository;
    private final InventoryService inventoryService;
    private final CurrentUserProvider currentUserProvider;

    public PurchaseService(
            SupplierRepository supplierRepository,
            PurchaseOrderRepository purchaseOrderRepository,
            ProductRepository productRepository,
            InventoryService inventoryService,
            CurrentUserProvider currentUserProvider
    ) {
        this.supplierRepository = supplierRepository;
        this.purchaseOrderRepository = purchaseOrderRepository;
        this.productRepository = productRepository;
        this.inventoryService = inventoryService;
        this.currentUserProvider = currentUserProvider;
    }

    // Suppliers
    @Transactional(readOnly = true)
    public PageResponse<SupplierDto> searchSuppliers(String q, boolean activeOnly, int page, int size) {
        String normalizedQ = (q == null || q.isBlank()) ? null : q.trim();
        var pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), Sort.by("name").ascending());
        return PageResponse.from(supplierRepository.search(normalizedQ, activeOnly, pageable).map(this::toSupplierDto));
    }

    @Transactional
    public SupplierDto createSupplier(SupplierRequest request) {
        String code = request.code().trim().toUpperCase();
        if (supplierRepository.existsByCodeIgnoreCase(code)) {
            throw new BusinessException("Supplier code already exists: " + code);
        }
        if (supplierRepository.existsByEmailIgnoreCase(request.email().trim())) {
            throw new BusinessException("Supplier email already exists: " + request.email());
        }
        Supplier s = new Supplier();
        s.setCode(code);
        s.setName(request.name().trim());
        s.setContactName(request.contactName());
        s.setEmail(request.email().trim());
        s.setPhone(request.phone());
        s.setAddress(request.address());
        s.setActive(request.active() == null || request.active());
        return toSupplierDto(supplierRepository.save(s));
    }

    @Transactional
    public SupplierDto updateSupplier(Long id, SupplierRequest request) {
        Supplier s = supplierRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Supplier not found: " + id));
        String code = request.code().trim().toUpperCase();
        if (!s.getCode().equalsIgnoreCase(code) && supplierRepository.existsByCodeIgnoreCase(code)) {
            throw new BusinessException("Supplier code already exists: " + code);
        }
        s.setCode(code);
        s.setName(request.name().trim());
        s.setContactName(request.contactName());
        s.setEmail(request.email().trim());
        s.setPhone(request.phone());
        s.setAddress(request.address());
        if (request.active() != null) {
            s.setActive(request.active());
        }
        return toSupplierDto(supplierRepository.save(s));
    }

    // Purchase Orders
    @Transactional(readOnly = true)
    public PageResponse<PurchaseOrderSummaryDto> searchOrders(String q, PurchaseOrderStatus status, int page, int size) {
        String normalizedQ = (q == null || q.isBlank()) ? null : q.trim();
        var pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), Sort.by("createdAt").descending());
        return PageResponse.from(
                purchaseOrderRepository.search(normalizedQ, status, pageable).map(this::toSummaryDto)
        );
    }

    @Transactional(readOnly = true)
    public PurchaseOrderDetailDto getOrder(Long id) {
        PurchaseOrder po = purchaseOrderRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Purchase order not found: " + id));
        return toDetailDto(po);
    }

    @Transactional
    public PurchaseOrderDetailDto createOrder(CreatePurchaseOrderRequest request) {
        Supplier supplier = supplierRepository.findById(request.supplierId())
                .orElseThrow(() -> new ResourceNotFoundException("Supplier not found: " + request.supplierId()));
        if (!supplier.isActive()) {
            throw new BusinessException("Cannot create order for inactive supplier: " + supplier.getName());
        }

        Set<Long> seenProducts = new HashSet<>();
        PurchaseOrder po = new PurchaseOrder();
        LocalDate orderDate = request.orderDate() != null ? request.orderDate() : LocalDate.now();
        po.setPoNumber(generatePoNumber(orderDate.getYear()));
        po.setSupplier(supplier);
        po.setStatus(PurchaseOrderStatus.DRAFT);
        po.setOrderDate(orderDate);
        po.setExpectedDate(request.expectedDate());
        po.setNotes(request.notes());
        po.setCreatedBy(currentUserProvider.getCurrentUser().orElse(null));

        BigDecimal total = BigDecimal.ZERO;
        for (PurchaseOrderItemRequest itemReq : request.items()) {
            if (!seenProducts.add(itemReq.productId())) {
                throw new BusinessException("Duplicate product ID in purchase order: " + itemReq.productId());
            }
            Product product = productRepository.findById(itemReq.productId())
                    .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + itemReq.productId()));

            BigDecimal lineTotal = itemReq.unitCost().multiply(BigDecimal.valueOf(itemReq.quantity()));
            PurchaseOrderItem item = new PurchaseOrderItem();
            item.setProduct(product);
            item.setQuantity(itemReq.quantity());
            item.setUnitCost(itemReq.unitCost());
            item.setLineTotal(lineTotal);
            po.addItem(item);
            total = total.add(lineTotal);
        }
        po.setTotalAmount(total);
        PurchaseOrder saved = purchaseOrderRepository.save(po);
        return toDetailDto(saved);
    }

    @Transactional
    public PurchaseOrderDetailDto submitOrder(Long id) {
        PurchaseOrder po = purchaseOrderRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Purchase order not found: " + id));
        if (po.getStatus() != PurchaseOrderStatus.DRAFT) {
            throw new BusinessException("Only DRAFT purchase orders can be submitted. Current status: " + po.getStatus());
        }
        po.setStatus(PurchaseOrderStatus.ORDERED);
        return toDetailDto(purchaseOrderRepository.save(po));
    }

    /**
     * Atomically receives a purchase order:
     * 1. Validates state transition (ORDERED -> RECEIVED only, preventing double-receive).
     * 2. Locks all referenced products in ascending ID order to avoid deadlocks.
     * 3. Increments stock levels and inserts immutable INVENTORY_MOVEMENTS audit entries.
     */
    @Transactional
    public PurchaseOrderDetailDto receiveOrder(Long id) {
        PurchaseOrder po = purchaseOrderRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Purchase order not found: " + id));
        if (po.getStatus() != PurchaseOrderStatus.ORDERED) {
            throw new BusinessException("Only ORDERED purchase orders can be received. Current status: " + po.getStatus());
        }

        User actor = currentUserProvider.getCurrentUser().orElse(null);
        List<PurchaseOrderItem> orderedItems = po.getItems().stream()
                .sorted(Comparator.comparing(i -> i.getProduct().getId()))
                .toList();

        for (PurchaseOrderItem item : orderedItems) {
            Product lockedProduct = productRepository.findByIdForUpdate(item.getProduct().getId())
                    .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + item.getProduct().getId()));
            int newQty = lockedProduct.getStockQuantity() + item.getQuantity();
            lockedProduct.setStockQuantity(newQty);
            productRepository.save(lockedProduct);

            inventoryService.recordMovement(
                    lockedProduct,
                    MovementType.PURCHASE_IN,
                    item.getQuantity(),
                    newQty,
                    ReferenceType.PURCHASE_ORDER,
                    po.getPoNumber(),
                    "Received from supplier " + po.getSupplier().getName(),
                    actor
            );
        }

        po.setStatus(PurchaseOrderStatus.RECEIVED);
        po.setReceivedAt(Instant.now());
        return toDetailDto(purchaseOrderRepository.save(po));
    }

    @Transactional
    public PurchaseOrderDetailDto cancelOrder(Long id) {
        PurchaseOrder po = purchaseOrderRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Purchase order not found: " + id));
        if (po.getStatus() == PurchaseOrderStatus.RECEIVED) {
            throw new BusinessException("Received purchase orders cannot be cancelled.");
        }
        if (po.getStatus() == PurchaseOrderStatus.CANCELLED) {
            throw new BusinessException("Purchase order is already cancelled.");
        }
        po.setStatus(PurchaseOrderStatus.CANCELLED);
        return toDetailDto(purchaseOrderRepository.save(po));
    }

    private String generatePoNumber(int year) {
        long nextSeq = purchaseOrderRepository.findMaxId() + 1;
        return String.format("PO-%d-%04d", year, nextSeq);
    }

    private SupplierDto toSupplierDto(Supplier s) {
        return new SupplierDto(s.getId(), s.getCode(), s.getName(), s.getContactName(),
                s.getEmail(), s.getPhone(), s.getAddress(), s.isActive());
    }

    private PurchaseOrderSummaryDto toSummaryDto(PurchaseOrder po) {
        return new PurchaseOrderSummaryDto(
                po.getId(),
                po.getPoNumber(),
                po.getSupplier().getId(),
                po.getSupplier().getName(),
                po.getStatus(),
                po.getOrderDate(),
                po.getExpectedDate(),
                po.getReceivedAt(),
                po.getTotalAmount(),
                po.getItems().size()
        );
    }

    private PurchaseOrderDetailDto toDetailDto(PurchaseOrder po) {
        List<PurchaseOrderItemDto> items = po.getItems().stream()
                .map(i -> new PurchaseOrderItemDto(
                        i.getId(),
                        i.getProduct().getId(),
                        i.getProduct().getSku(),
                        i.getProduct().getName(),
                        i.getQuantity(),
                        i.getUnitCost(),
                        i.getLineTotal()
                ))
                .toList();
        return new PurchaseOrderDetailDto(
                po.getId(),
                po.getPoNumber(),
                po.getSupplier().getId(),
                po.getSupplier().getName(),
                po.getStatus(),
                po.getOrderDate(),
                po.getExpectedDate(),
                po.getReceivedAt(),
                po.getTotalAmount(),
                po.getNotes(),
                po.getCreatedBy() != null ? po.getCreatedBy().getUsername() : "system",
                items,
                po.getCreatedAt()
        );
    }
}
