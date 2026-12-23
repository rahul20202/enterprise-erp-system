package com.enterprise.erp.sales.service;

import com.enterprise.erp.common.dto.PageResponse;
import com.enterprise.erp.common.exception.BusinessException;
import com.enterprise.erp.common.exception.InsufficientStockException;
import com.enterprise.erp.common.exception.ResourceNotFoundException;
import com.enterprise.erp.inventory.model.MovementType;
import com.enterprise.erp.inventory.model.Product;
import com.enterprise.erp.inventory.model.ReferenceType;
import com.enterprise.erp.inventory.repository.ProductRepository;
import com.enterprise.erp.inventory.service.InventoryService;
import com.enterprise.erp.sales.dto.SalesDtos.*;
import com.enterprise.erp.sales.model.*;
import com.enterprise.erp.sales.repository.CustomerRepository;
import com.enterprise.erp.sales.repository.SalesOrderRepository;
import com.enterprise.erp.security.model.User;
import com.enterprise.erp.security.service.CurrentUserProvider;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
public class SalesService {

    private static final BigDecimal DEFAULT_TAX_RATE = new BigDecimal("10.00");

    private final CustomerRepository customerRepository;
    private final SalesOrderRepository salesOrderRepository;
    private final ProductRepository productRepository;
    private final InventoryService inventoryService;
    private final CurrentUserProvider currentUserProvider;

    public SalesService(
            CustomerRepository customerRepository,
            SalesOrderRepository salesOrderRepository,
            ProductRepository productRepository,
            InventoryService inventoryService,
            CurrentUserProvider currentUserProvider
    ) {
        this.customerRepository = customerRepository;
        this.salesOrderRepository = salesOrderRepository;
        this.productRepository = productRepository;
        this.inventoryService = inventoryService;
        this.currentUserProvider = currentUserProvider;
    }

    // Customers
    @Transactional(readOnly = true)
    public PageResponse<CustomerDto> searchCustomers(String q, boolean activeOnly, int page, int size) {
        String normalizedQ = (q == null || q.isBlank()) ? null : q.trim();
        var pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), Sort.by("name").ascending());
        return PageResponse.from(customerRepository.search(normalizedQ, activeOnly, pageable).map(this::toCustomerDto));
    }

    @Transactional
    public CustomerDto createCustomer(CustomerRequest request) {
        String code = request.code().trim().toUpperCase();
        if (customerRepository.existsByCodeIgnoreCase(code)) {
            throw new BusinessException("Customer code already exists: " + code);
        }
        if (customerRepository.existsByEmailIgnoreCase(request.email().trim())) {
            throw new BusinessException("Customer email already exists: " + request.email());
        }
        Customer c = new Customer();
        c.setCode(code);
        c.setName(request.name().trim());
        c.setContactName(request.contactName());
        c.setEmail(request.email().trim());
        c.setPhone(request.phone());
        c.setAddress(request.address());
        c.setActive(request.active() == null || request.active());
        return toCustomerDto(customerRepository.save(c));
    }

    @Transactional
    public CustomerDto updateCustomer(Long id, CustomerRequest request) {
        Customer c = customerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found: " + id));
        String code = request.code().trim().toUpperCase();
        if (!c.getCode().equalsIgnoreCase(code) && customerRepository.existsByCodeIgnoreCase(code)) {
            throw new BusinessException("Customer code already exists: " + code);
        }
        c.setCode(code);
        c.setName(request.name().trim());
        c.setContactName(request.contactName());
        c.setEmail(request.email().trim());
        c.setPhone(request.phone());
        c.setAddress(request.address());
        if (request.active() != null) {
            c.setActive(request.active());
        }
        return toCustomerDto(customerRepository.save(c));
    }

    // Sales Orders
    @Transactional(readOnly = true)
    public PageResponse<SalesOrderSummaryDto> searchOrders(String q, SalesOrderStatus status, int page, int size) {
        String normalizedQ = (q == null || q.isBlank()) ? null : q.trim();
        var pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), Sort.by("createdAt").descending());
        return PageResponse.from(
                salesOrderRepository.search(normalizedQ, status, pageable).map(this::toSummaryDto)
        );
    }

    @Transactional(readOnly = true)
    public SalesOrderDetailDto getOrder(Long id) {
        SalesOrder so = salesOrderRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Sales order not found: " + id));
        return toDetailDto(so);
    }

    @Transactional
    public SalesOrderDetailDto createOrder(CreateSalesOrderRequest request) {
        Customer customer = customerRepository.findById(request.customerId())
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found: " + request.customerId()));
        if (!customer.isActive()) {
            throw new BusinessException("Cannot create sales order for inactive customer: " + customer.getName());
        }

        Set<Long> seenProducts = new HashSet<>();
        SalesOrder so = new SalesOrder();
        LocalDate orderDate = request.orderDate() != null ? request.orderDate() : LocalDate.now();
        so.setSoNumber(generateSoNumber(orderDate.getYear()));
        so.setCustomer(customer);
        so.setStatus(SalesOrderStatus.PENDING);
        so.setOrderDate(orderDate);
        so.setNotes(request.notes());
        so.setCreatedBy(currentUserProvider.getCurrentUser().orElse(null));

        BigDecimal subtotal = BigDecimal.ZERO;
        for (SalesOrderItemRequest itemReq : request.items()) {
            if (!seenProducts.add(itemReq.productId())) {
                throw new BusinessException("Duplicate product ID in sales order: " + itemReq.productId());
            }
            Product product = productRepository.findById(itemReq.productId())
                    .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + itemReq.productId()));
            if (!product.isActive()) {
                throw new BusinessException("Product is inactive: " + product.getSku());
            }

            BigDecimal lineTotal = product.getUnitPrice().multiply(BigDecimal.valueOf(itemReq.quantity()));
            SalesOrderItem item = new SalesOrderItem();
            item.setProduct(product);
            item.setQuantity(itemReq.quantity());
            item.setUnitPrice(product.getUnitPrice());
            item.setLineTotal(lineTotal);
            so.addItem(item);
            subtotal = subtotal.add(lineTotal);
        }

        BigDecimal taxRate = request.taxRatePercent() != null ? request.taxRatePercent() : DEFAULT_TAX_RATE;
        BigDecimal taxAmount = subtotal.multiply(taxRate)
                .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
        so.setSubtotal(subtotal);
        so.setTaxAmount(taxAmount);
        so.setTotalAmount(subtotal.add(taxAmount));

        return toDetailDto(salesOrderRepository.save(so));
    }

    /**
     * Atomically confirms a PENDING sales order with row-level pessimistic write locks:
     * 1. Locks all referenced products in ascending ID order to avoid deadlocks.
     * 2. Verifies sufficient stock for EVERY line item; throws InsufficientStockException
     *    (HTTP 409) to roll back the entire transaction if any item falls short.
     * 3. Decrements stock quantities and logs immutable INVENTORY_MOVEMENTS entries.
     */
    @Transactional
    public SalesOrderDetailDto confirmOrder(Long id) {
        SalesOrder so = salesOrderRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Sales order not found: " + id));
        if (so.getStatus() != SalesOrderStatus.PENDING) {
            throw new BusinessException("Only PENDING sales orders can be confirmed. Current status: " + so.getStatus());
        }

        User actor = currentUserProvider.getCurrentUser().orElse(null);
        List<SalesOrderItem> orderedItems = so.getItems().stream()
                .sorted(Comparator.comparing(i -> i.getProduct().getId()))
                .toList();

        for (SalesOrderItem item : orderedItems) {
            Product locked = productRepository.findByIdForUpdate(item.getProduct().getId())
                    .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + item.getProduct().getId()));
            if (locked.getStockQuantity() < item.getQuantity()) {
                throw new InsufficientStockException(
                        "Insufficient stock for " + locked.getSku() + " (" + locked.getName()
                                + "). Available: " + locked.getStockQuantity() + ", requested: " + item.getQuantity()
                );
            }
            int updatedQty = locked.getStockQuantity() - item.getQuantity();
            locked.setStockQuantity(updatedQty);
            productRepository.save(locked);

            inventoryService.recordMovement(
                    locked,
                    MovementType.SALE_OUT,
                    -item.getQuantity(),
                    updatedQty,
                    ReferenceType.SALES_ORDER,
                    so.getSoNumber(),
                    "Allocated to customer " + so.getCustomer().getName(),
                    actor
            );
        }

        so.setStatus(SalesOrderStatus.CONFIRMED);
        return toDetailDto(salesOrderRepository.save(so));
    }

    @Transactional
    public SalesOrderDetailDto shipOrder(Long id) {
        SalesOrder so = salesOrderRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Sales order not found: " + id));
        if (so.getStatus() != SalesOrderStatus.CONFIRMED) {
            throw new BusinessException("Only CONFIRMED sales orders can be shipped. Current status: " + so.getStatus());
        }
        so.setStatus(SalesOrderStatus.SHIPPED);
        so.setShippedAt(Instant.now());
        return toDetailDto(salesOrderRepository.save(so));
    }

    @Transactional
    public SalesOrderDetailDto deliverOrder(Long id) {
        SalesOrder so = salesOrderRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Sales order not found: " + id));
        if (so.getStatus() != SalesOrderStatus.SHIPPED) {
            throw new BusinessException("Only SHIPPED sales orders can be marked delivered. Current status: " + so.getStatus());
        }
        so.setStatus(SalesOrderStatus.DELIVERED);
        so.setDeliveredAt(Instant.now());
        return toDetailDto(salesOrderRepository.save(so));
    }

    /**
     * Cancels a PENDING or CONFIRMED sales order.
     * If CONFIRMED, atomically restores allocated stock back to inventory and writes SALE_RETURN_IN entries.
     */
    @Transactional
    public SalesOrderDetailDto cancelOrder(Long id) {
        SalesOrder so = salesOrderRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Sales order not found: " + id));
        if (so.getStatus() == SalesOrderStatus.SHIPPED || so.getStatus() == SalesOrderStatus.DELIVERED) {
            throw new BusinessException("Shipped or delivered sales orders cannot be cancelled.");
        }
        if (so.getStatus() == SalesOrderStatus.CANCELLED) {
            throw new BusinessException("Sales order is already cancelled.");
        }

        if (so.getStatus() == SalesOrderStatus.CONFIRMED) {
            User actor = currentUserProvider.getCurrentUser().orElse(null);
            List<SalesOrderItem> orderedItems = so.getItems().stream()
                    .sorted(Comparator.comparing(i -> i.getProduct().getId()))
                    .toList();

            for (SalesOrderItem item : orderedItems) {
                Product locked = productRepository.findByIdForUpdate(item.getProduct().getId())
                        .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + item.getProduct().getId()));
                int updatedQty = locked.getStockQuantity() + item.getQuantity();
                locked.setStockQuantity(updatedQty);
                productRepository.save(locked);

                inventoryService.recordMovement(
                        locked,
                        MovementType.SALE_RETURN_IN,
                        item.getQuantity(),
                        updatedQty,
                        ReferenceType.SALES_ORDER,
                        so.getSoNumber(),
                        "Stock restored due to order cancellation",
                        actor
                );
            }
        }

        so.setStatus(SalesOrderStatus.CANCELLED);
        return toDetailDto(salesOrderRepository.save(so));
    }

    private String generateSoNumber(int year) {
        long nextSeq = salesOrderRepository.findMaxId() + 1;
        return String.format("SO-%d-%04d", year, nextSeq);
    }

    private CustomerDto toCustomerDto(Customer c) {
        return new CustomerDto(c.getId(), c.getCode(), c.getName(), c.getContactName(),
                c.getEmail(), c.getPhone(), c.getAddress(), c.isActive());
    }

    private SalesOrderSummaryDto toSummaryDto(SalesOrder so) {
        return new SalesOrderSummaryDto(
                so.getId(),
                so.getSoNumber(),
                so.getCustomer().getId(),
                so.getCustomer().getName(),
                so.getStatus(),
                so.getOrderDate(),
                so.getSubtotal(),
                so.getTaxAmount(),
                so.getTotalAmount(),
                so.getItems().size()
        );
    }

    private SalesOrderDetailDto toDetailDto(SalesOrder so) {
        List<SalesOrderItemDto> items = so.getItems().stream()
                .map(i -> new SalesOrderItemDto(
                        i.getId(),
                        i.getProduct().getId(),
                        i.getProduct().getSku(),
                        i.getProduct().getName(),
                        i.getProduct().getStockQuantity(),
                        i.getQuantity(),
                        i.getUnitPrice(),
                        i.getLineTotal()
                ))
                .toList();
        return new SalesOrderDetailDto(
                so.getId(),
                so.getSoNumber(),
                so.getCustomer().getId(),
                so.getCustomer().getName(),
                so.getStatus(),
                so.getOrderDate(),
                so.getShippedAt(),
                so.getDeliveredAt(),
                so.getSubtotal(),
                so.getTaxAmount(),
                so.getTotalAmount(),
                so.getNotes(),
                so.getCreatedBy() != null ? so.getCreatedBy().getUsername() : "system",
                items,
                so.getCreatedAt()
        );
    }
}
