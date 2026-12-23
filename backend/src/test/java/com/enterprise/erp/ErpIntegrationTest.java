package com.enterprise.erp;

import com.enterprise.erp.inventory.model.Product;
import com.enterprise.erp.inventory.repository.ProductRepository;
import com.enterprise.erp.purchase.model.PurchaseOrderStatus;
import com.enterprise.erp.purchase.repository.SupplierRepository;
import com.enterprise.erp.sales.repository.CustomerRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ErpIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private SupplierRepository supplierRepository;

    @Autowired
    private CustomerRepository customerRepository;

    private String loginAndGetToken(String username, String password) throws Exception {
        String body = objectMapper.writeValueAsString(java.util.Map.of(
                "username", username,
                "password", password
        ));
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andReturn();
        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        return json.get("token").asText();
    }

    @Test
    void unauthenticatedAccessIsRejected() throws Exception {
        mockMvc.perform(get("/api/inventory/products"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/dashboard/summary"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void rbacPreventsCrossModuleUnauthorizedWritesAndReads() throws Exception {
        String salesToken = loginAndGetToken("sales", "Sales@123");
        String hrToken = loginAndGetToken("hr", "HrManager@123");

        // Sales manager cannot access HR employees list or admin users
        mockMvc.perform(get("/api/employees")
                        .header("Authorization", "Bearer " + salesToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/admin/users")
                        .header("Authorization", "Bearer " + salesToken))
                .andExpect(status().isForbidden());

        // HR manager can view employees but cannot create purchase orders
        mockMvc.perform(get("/api/employees")
                        .header("Authorization", "Bearer " + hrToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(12));

        mockMvc.perform(post("/api/purchases/orders")
                        .header("Authorization", "Bearer " + hrToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void inventorySearchPaginationAndLowStockAlertsWork() throws Exception {
        String token = loginAndGetToken("inventory", "Inventory@123");
        long expectedLowStock = productRepository.countLowStockProducts();
        assertThat(expectedLowStock).isGreaterThanOrEqualTo(6);

        mockMvc.perform(get("/api/inventory/products")
                        .param("page", "0")
                        .param("size", "5")
                        .param("lowStockOnly", "true")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(5))
                .andExpect(jsonPath("$.totalElements").value(expectedLowStock));

        mockMvc.perform(get("/api/inventory/products/low-stock")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].alertSeverity").value("CRITICAL"));
    }

    @Test
    void transactionalPurchaseOrderReceiveIncrementsStockAndBlocksDoubleReceive() throws Exception {
        String token = loginAndGetToken("purchase", "Purchase@123");
        Product product = productRepository.findBySkuIgnoreCase("ELC-DOC-003").orElseThrow();
        int initialStock = product.getStockQuantity();
        Long supplierId = supplierRepository.findAll().get(0).getId();

        String createPo = """
                {
                  "supplierId": %d,
                  "notes": "Integration test restock",
                  "items": [
                    { "productId": %d, "quantity": 12, "unitCost": 115.00 }
                  ]
                }
                """.formatted(supplierId, product.getId());

        MvcResult created = mockMvc.perform(post("/api/purchases/orders")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createPo))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("DRAFT"))
                .andReturn();
        long poId = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asLong();

        // Submit DRAFT -> ORDERED
        mockMvc.perform(post("/api/purchases/orders/{id}/submit", poId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(PurchaseOrderStatus.ORDERED.name()));

        // Receive ORDERED -> RECEIVED (must increment stock by 12)
        mockMvc.perform(post("/api/purchases/orders/{id}/receive", poId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(PurchaseOrderStatus.RECEIVED.name()));

        Product afterReceive = productRepository.findById(product.getId()).orElseThrow();
        assertThat(afterReceive.getStockQuantity()).isEqualTo(initialStock + 12);

        // Double receive must fail with 400 and leave stock untouched
        mockMvc.perform(post("/api/purchases/orders/{id}/receive", poId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isBadRequest());

        Product afterDouble = productRepository.findById(product.getId()).orElseThrow();
        assertThat(afterDouble.getStockQuantity()).isEqualTo(initialStock + 12);
    }

    @Test
    void transactionalSalesOrderRollsBackOnInsufficientStockAndRestoresOnCancel() throws Exception {
        String token = loginAndGetToken("sales", "Sales@123");
        Product sufficientProduct = productRepository.findBySkuIgnoreCase("CON-LBL-013").orElseThrow();
        Product scarceProduct = productRepository.findBySkuIgnoreCase("IND-PLT-010").orElseThrow();
        int initialSufficient = sufficientProduct.getStockQuantity();
        int initialScarce = scarceProduct.getStockQuantity();
        Long customerId = customerRepository.findAll().get(0).getId();

        // 1. Order with one available product and one over-requested product MUST rollback BOTH
        String failingSo = """
                {
                  "customerId": %d,
                  "items": [
                    { "productId": %d, "quantity": 5 },
                    { "productId": %d, "quantity": %d }
                  ]
                }
                """.formatted(customerId, sufficientProduct.getId(), scarceProduct.getId(), initialScarce + 100);

        MvcResult failCreated = mockMvc.perform(post("/api/sales/orders")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(failingSo))
                .andExpect(status().isCreated())
                .andReturn();
        long failSoId = objectMapper.readTree(failCreated.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(post("/api/sales/orders/{id}/confirm", failSoId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isConflict());

        // Confirm first line item was rolled back completely!
        assertThat(productRepository.findById(sufficientProduct.getId()).orElseThrow().getStockQuantity())
                .isEqualTo(initialSufficient);
        assertThat(productRepository.findById(scarceProduct.getId()).orElseThrow().getStockQuantity())
                .isEqualTo(initialScarce);

        // 2. Valid order confirms (decrements stock) and cancels (restores stock atomically)
        String okSo = """
                {
                  "customerId": %d,
                  "items": [
                    { "productId": %d, "quantity": 4 }
                  ]
                }
                """.formatted(customerId, sufficientProduct.getId());

        MvcResult okCreated = mockMvc.perform(post("/api/sales/orders")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(okSo))
                .andExpect(status().isCreated())
                .andReturn();
        long okSoId = objectMapper.readTree(okCreated.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(post("/api/sales/orders/{id}/confirm", okSoId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CONFIRMED"));

        assertThat(productRepository.findById(sufficientProduct.getId()).orElseThrow().getStockQuantity())
                .isEqualTo(initialSufficient - 4);

        mockMvc.perform(post("/api/sales/orders/{id}/cancel", okSoId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));

        assertThat(productRepository.findById(sufficientProduct.getId()).orElseThrow().getStockQuantity())
                .isEqualTo(initialSufficient);
    }

    @Test
    void dashboardSummaryReturnsAggregatedKpis() throws Exception {
        String token = loginAndGetToken("admin", "Admin@123");
        mockMvc.perform(get("/api/dashboard/summary")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.activeProducts").value(16))
                .andExpect(jsonPath("$.lowStockCount").isNumber())
                .andExpect(jsonPath("$.activeEmployees").isNumber())
                .andExpect(jsonPath("$.lowStockAlerts").isArray())
                .andExpect(jsonPath("$.recentMovements").isArray());
    }
}
