package com.enterprise.erp.dashboard.controller;

import com.enterprise.erp.employee.model.EmployeeStatus;
import com.enterprise.erp.employee.repository.EmployeeRepository;
import com.enterprise.erp.inventory.dto.InventoryDtos.InventoryMovementDto;
import com.enterprise.erp.inventory.dto.InventoryDtos.ProductDto;
import com.enterprise.erp.inventory.repository.InventoryMovementRepository;
import com.enterprise.erp.inventory.repository.ProductRepository;
import com.enterprise.erp.inventory.service.InventoryService;
import com.enterprise.erp.purchase.model.PurchaseOrderStatus;
import com.enterprise.erp.purchase.repository.PurchaseOrderRepository;
import com.enterprise.erp.sales.model.SalesOrderStatus;
import com.enterprise.erp.sales.repository.SalesOrderRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final ProductRepository productRepository;
    private final PurchaseOrderRepository purchaseOrderRepository;
    private final SalesOrderRepository salesOrderRepository;
    private final EmployeeRepository employeeRepository;
    private final InventoryMovementRepository movementRepository;
    private final InventoryService inventoryService;

    public DashboardController(
            ProductRepository productRepository,
            PurchaseOrderRepository purchaseOrderRepository,
            SalesOrderRepository salesOrderRepository,
            EmployeeRepository employeeRepository,
            InventoryMovementRepository movementRepository,
            InventoryService inventoryService
    ) {
        this.productRepository = productRepository;
        this.purchaseOrderRepository = purchaseOrderRepository;
        this.salesOrderRepository = salesOrderRepository;
        this.employeeRepository = employeeRepository;
        this.movementRepository = movementRepository;
        this.inventoryService = inventoryService;
    }

    public record DashboardSummaryDto(
            long activeProducts,
            long lowStockCount,
            BigDecimal totalInventoryValue,
            long openPurchaseOrders,
            BigDecimal receivedPurchaseValue,
            long pendingSalesOrders,
            BigDecimal confirmedSalesRevenue,
            long activeEmployees,
            List<ProductDto> lowStockAlerts,
            List<InventoryMovementDto> recentMovements
    ) {}

    @GetMapping("/summary")
    @Transactional(readOnly = true)
    public DashboardSummaryDto getSummary() {
        List<ProductDto> lowStockAlerts = productRepository.findLowStockProducts().stream()
                .limit(8)
                .map(inventoryService::toProductDto)
                .toList();

        List<InventoryMovementDto> recentMovements = movementRepository
                .search(null, null, PageRequest.of(0, 8))
                .getContent()
                .stream()
                .map(inventoryService::toMovementDto)
                .toList();

        return new DashboardSummaryDto(
                productRepository.countActiveProducts(),
                productRepository.countLowStockProducts(),
                productRepository.calculateTotalInventoryValue(),
                purchaseOrderRepository.countByStatusIn(List.of(PurchaseOrderStatus.DRAFT, PurchaseOrderStatus.ORDERED)),
                purchaseOrderRepository.sumReceivedPurchaseValue(),
                salesOrderRepository.countByStatusIn(List.of(SalesOrderStatus.PENDING, SalesOrderStatus.CONFIRMED)),
                salesOrderRepository.sumConfirmedRevenue(),
                employeeRepository.countByStatus(EmployeeStatus.ACTIVE),
                lowStockAlerts,
                recentMovements
        );
    }
}
