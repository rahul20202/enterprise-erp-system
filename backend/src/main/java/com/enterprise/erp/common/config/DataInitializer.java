package com.enterprise.erp.common.config;

import com.enterprise.erp.employee.model.Department;
import com.enterprise.erp.employee.model.Employee;
import com.enterprise.erp.employee.model.EmployeeStatus;
import com.enterprise.erp.employee.repository.DepartmentRepository;
import com.enterprise.erp.employee.repository.EmployeeRepository;
import com.enterprise.erp.inventory.model.*;
import com.enterprise.erp.inventory.repository.CategoryRepository;
import com.enterprise.erp.inventory.repository.InventoryMovementRepository;
import com.enterprise.erp.inventory.repository.ProductRepository;
import com.enterprise.erp.inventory.repository.WarehouseRepository;
import com.enterprise.erp.purchase.model.*;
import com.enterprise.erp.purchase.repository.PurchaseOrderRepository;
import com.enterprise.erp.purchase.repository.SupplierRepository;
import com.enterprise.erp.sales.model.*;
import com.enterprise.erp.sales.repository.CustomerRepository;
import com.enterprise.erp.sales.repository.SalesOrderRepository;
import com.enterprise.erp.security.model.Role;
import com.enterprise.erp.security.model.RoleName;
import com.enterprise.erp.security.model.User;
import com.enterprise.erp.security.repository.RoleRepository;
import com.enterprise.erp.security.repository.UserRepository;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Component
public class DataInitializer implements ApplicationRunner {

    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final DepartmentRepository departmentRepository;
    private final EmployeeRepository employeeRepository;
    private final CategoryRepository categoryRepository;
    private final WarehouseRepository warehouseRepository;
    private final ProductRepository productRepository;
    private final SupplierRepository supplierRepository;
    private final PurchaseOrderRepository purchaseOrderRepository;
    private final CustomerRepository customerRepository;
    private final SalesOrderRepository salesOrderRepository;
    private final InventoryMovementRepository movementRepository;

    public DataInitializer(
            RoleRepository roleRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            DepartmentRepository departmentRepository,
            EmployeeRepository employeeRepository,
            CategoryRepository categoryRepository,
            WarehouseRepository warehouseRepository,
            ProductRepository productRepository,
            SupplierRepository supplierRepository,
            PurchaseOrderRepository purchaseOrderRepository,
            CustomerRepository customerRepository,
            SalesOrderRepository salesOrderRepository,
            InventoryMovementRepository movementRepository
    ) {
        this.roleRepository = roleRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.departmentRepository = departmentRepository;
        this.employeeRepository = employeeRepository;
        this.categoryRepository = categoryRepository;
        this.warehouseRepository = warehouseRepository;
        this.productRepository = productRepository;
        this.supplierRepository = supplierRepository;
        this.purchaseOrderRepository = purchaseOrderRepository;
        this.customerRepository = customerRepository;
        this.salesOrderRepository = salesOrderRepository;
        this.movementRepository = movementRepository;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (roleRepository.count() > 0) {
            return;
        }

        // 1. Roles
        for (RoleName rn : RoleName.values()) {
            roleRepository.save(new Role(rn));
        }
        Map<RoleName, Role> roles = roleRepository.findAll().stream()
                .collect(Collectors.toMap(Role::getName, r -> r));

        // 2. Demo Users (one per role)
        User admin = createUser("admin", "admin@nexus-erp.local", "Admin@123", "Aarav Mehta", Set.of(roles.get(RoleName.ROLE_ADMIN)));
        User invMgr = createUser("inventory", "inventory@nexus-erp.local", "Inventory@123", "Priya Nair", Set.of(roles.get(RoleName.ROLE_INVENTORY_MANAGER)));
        User purMgr = createUser("purchase", "purchase@nexus-erp.local", "Purchase@123", "Rohan Kulkarni", Set.of(roles.get(RoleName.ROLE_PURCHASE_MANAGER)));
        User salesMgr = createUser("sales", "sales@nexus-erp.local", "Sales@123", "Ananya Sharma", Set.of(roles.get(RoleName.ROLE_SALES_MANAGER)));
        User hrMgr = createUser("hr", "hr@nexus-erp.local", "HrManager@123", "Vikram Desai", Set.of(roles.get(RoleName.ROLE_HR_MANAGER)));

        // 3. Departments
        Department ops = createDepartment("OPS", "Operations", "Warehouse logistics and fulfillment operations");
        Department proc = createDepartment("PROC", "Procurement", "Vendor management and purchase ordering");
        Department salesDept = createDepartment("SALES", "Sales & Accounts", "Enterprise sales and customer success");
        Department hrDept = createDepartment("HR", "Human Resources", "Talent, payroll, and people operations");
        Department itDept = createDepartment("IT", "Information Technology", "ERP systems and enterprise infrastructure");

        // 4. Employees
        createEmployee("EMP-1001", "Aarav", "Mehta", "admin@nexus-erp.local", "+91-98201-10001", "VP Operations & ERP Admin", itDept, admin, LocalDate.of(2022, 3, 14), "145000.00", EmployeeStatus.ACTIVE);
        createEmployee("EMP-1002", "Priya", "Nair", "inventory@nexus-erp.local", "+91-98201-10002", "Inventory Operations Lead", ops, invMgr, LocalDate.of(2022, 7, 1), "92000.00", EmployeeStatus.ACTIVE);
        createEmployee("EMP-1003", "Rohan", "Kulkarni", "purchase@nexus-erp.local", "+91-98201-10003", "Senior Procurement Manager", proc, purMgr, LocalDate.of(2023, 1, 9), "98000.00", EmployeeStatus.ACTIVE);
        createEmployee("EMP-1004", "Ananya", "Sharma", "sales@nexus-erp.local", "+91-98201-10004", "Enterprise Sales Director", salesDept, salesMgr, LocalDate.of(2021, 11, 22), "118000.00", EmployeeStatus.ACTIVE);
        createEmployee("EMP-1005", "Vikram", "Desai", "hr@nexus-erp.local", "+91-98201-10005", "HR Operations Manager", hrDept, hrMgr, LocalDate.of(2022, 9, 5), "95000.00", EmployeeStatus.ACTIVE);
        createEmployee("EMP-1006", "Neha", "Verma", "neha.verma@nexus-erp.local", "+91-98201-10006", "Warehouse Supervisor", ops, null, LocalDate.of(2023, 4, 17), "62000.00", EmployeeStatus.ACTIVE);
        createEmployee("EMP-1007", "Siddharth", "Joshi", "siddharth.j@nexus-erp.local", "+91-98201-10007", "Supply Chain Analyst", proc, null, LocalDate.of(2023, 8, 2), "74000.00", EmployeeStatus.ACTIVE);
        createEmployee("EMP-1008", "Kavya", "Iyer", "kavya.iyer@nexus-erp.local", "+91-98201-10008", "Account Executive", salesDept, null, LocalDate.of(2024, 2, 12), "68000.00", EmployeeStatus.ACTIVE);
        createEmployee("EMP-1009", "Arjun", "Reddy", "arjun.reddy@nexus-erp.local", "+91-98201-10009", "Systems Engineer", itDept, null, LocalDate.of(2024, 5, 20), "86000.00", EmployeeStatus.ACTIVE);
        createEmployee("EMP-1010", "Meera", "Patel", "meera.patel@nexus-erp.local", "+91-98201-10010", "Payroll Specialist", hrDept, null, LocalDate.of(2023, 10, 9), "59000.00", EmployeeStatus.ON_LEAVE);
        createEmployee("EMP-1011", "Dev", "Malhotra", "dev.m@nexus-erp.local", "+91-98201-10011", "Logistics Coordinator", ops, null, LocalDate.of(2024, 7, 15), "54000.00", EmployeeStatus.ACTIVE);
        createEmployee("EMP-1012", "Ishita", "Bose", "ishita.bose@nexus-erp.local", "+91-98201-10012", "Procurement Specialist", proc, null, LocalDate.of(2024, 9, 2), "61000.00", EmployeeStatus.ACTIVE);

        // 5. Categories
        Category electronics = createCategory("Electronics", "Enterprise computing, networking, and peripheral hardware");
        Category office = createCategory("Office Equipment", "Ergonomic workstations, seating, and studio equipment");
        Category industrial = createCategory("Industrial Tools", "Precision warehouse, packaging, and safety hardware");
        Category consumables = createCategory("Consumables", "Printer supplies, cables, labels, and packaging stock");

        // 6. Warehouses
        Warehouse whNorth = createWarehouse("WH-BLR-01", "Bengaluru Central Hub", "Whitefield Logistics Park, Bengaluru", 15000);
        Warehouse whWest = createWarehouse("WH-MUM-01", "Mumbai West Depot", "Bhiwandi Industrial Zone, Mumbai", 12000);
        Warehouse whDelhi = createWarehouse("WH-DEL-01", "NCR North Fulfillment", "Sector 63, Noida", 10000);

        // 7. Products (include CRITICAL out-of-stock and LOW stock items for alerts!)
        Product p1 = createProduct("ELC-LAP-001", "ProBook 14 Enterprise Laptop", "14-inch business laptop, 16GB RAM, 512GB NVMe", electronics, whNorth, "1150.00", "820.00", 42, 15, "UNIT", admin);
        Product p2 = createProduct("ELC-MON-002", "UltraView 27\" 4K Monitor", "IPS UHD display with USB-C 90W power delivery", electronics, whNorth, "420.00", "290.00", 8, 12, "UNIT", admin);
        Product p3 = createProduct("ELC-DOC-003", "Thunderbolt 4 Dock Station", "Dual 4K dock with Gigabit Ethernet", electronics, whWest, "185.00", "118.00", 0, 10, "UNIT", admin);
        Product p4 = createProduct("ELC-NET-004", "Managed 24-Port PoE Switch", "Layer 2+ gigabit enterprise rack switch", electronics, whDelhi, "640.00", "465.00", 19, 8, "UNIT", admin);
        Product p5 = createProduct("OFF-CHR-005", "AeroFlex Ergonomic Chair", "Mesh lumbar support task chair", office, whWest, "340.00", "210.00", 34, 10, "UNIT", admin);
        Product p6 = createProduct("OFF-DSK-006", "Motorized Standing Desk", "Dual-motor oak frame height-adjustable desk", office, whNorth, "590.00", "385.00", 5, 8, "UNIT", admin);
        Product p7 = createProduct("OFF-PRJ-007", "Laser Conference Projector", "4500 lumens WUXGA meeting room projector", office, whDelhi, "890.00", "640.00", 11, 5, "UNIT", admin);
        Product p8 = createProduct("IND-SCN-008", "Handheld Barcode Scanner", "Wireless 2D QR & EAN warehouse scanner", industrial, whNorth, "125.00", "76.00", 6, 15, "UNIT", admin);
        Product p9 = createProduct("IND-PRT-009", "Thermal Label Printer", "Direct thermal 4x6 shipping label printer", industrial, whWest, "215.00", "140.00", 23, 8, "UNIT", admin);
        Product p10 = createProduct("IND-PLT-010", "Hydraulic Pallet Jack", "2500 kg steel fork warehouse pallet truck", industrial, whDelhi, "480.00", "320.00", 3, 5, "UNIT", admin);
        Product p11 = createProduct("IND-SAF-011", "ANSI Safety Helmet Pack", "Pack of 10 high-visibility industrial hard hats", industrial, whWest, "145.00", "88.00", 28, 10, "PACK", admin);
        Product p12 = createProduct("CON-TNR-012", "Laser Toner Cartridge XL", "High-yield black toner cartridge (10k pages)", consumables, whNorth, "95.00", "52.00", 4, 20, "UNIT", admin);
        Product p13 = createProduct("CON-LBL-013", "Shipping Label Roll 4x6", "500 adhesive thermal labels per roll", consumables, whWest, "18.50", "9.20", 140, 40, "ROLL", admin);
        Product p14 = createProduct("CON-CAB-014", "Cat6A Ethernet Patch Cable", "3-meter shielded enterprise patch cord", consumables, whDelhi, "12.00", "5.50", 0, 30, "UNIT", admin);
        Product p15 = createProduct("CON-BOX-015", "Corrugated Shipping Box M", "Bundle of 25 heavy-duty double-wall cartons", consumables, whNorth, "38.00", "21.00", 64, 20, "BUNDLE", admin);
        Product p16 = createProduct("ELC-UPS-016", "Smart Rack UPS 3000VA", "Online double-conversion battery backup unit", electronics, whDelhi, "1290.00", "940.00", 9, 4, "UNIT", admin);

        // 8. Suppliers
        Supplier s1 = createSupplier("SUP-001", "Zenith Tech Distributors", "Karan Bhatia", "orders@zenithtech.example", "+91-80-4401-2200", "Electronic City Phase 1, Bengaluru");
        Supplier s2 = createSupplier("SUP-002", "PrimeWork Furniture Co.", "Sneha Kapoor", "sales@primework.example", "+91-22-6612-8840", "Lower Parel, Mumbai");
        Supplier s3 = createSupplier("SUP-003", "Apex Industrial Supply", "Manoj Tiwari", "procurement@apexind.example", "+91-11-4902-3310", "Okhla Industrial Area, New Delhi");
        Supplier s4 = createSupplier("SUP-004", "Pacific Consumables Ltd", "Divya Menon", "dispatch@pacificcons.example", "+91-80-2845-7721", "Peenya Industrial Estate, Bengaluru");

        // 9. Customers
        Customer c1 = createCustomer("CUS-001", "Meridian FinTech Corp", "Nikhil Rao", "ap@meridianfintech.example", "+91-80-4110-9001", "MG Road, Bengaluru");
        Customer c2 = createCustomer("CUS-002", "Solaris Healthcare Systems", "Dr. Aditi Sen", "supply@solarishealth.example", "+91-22-2650-4412", "Bandra Kurla Complex, Mumbai");
        Customer c3 = createCustomer("CUS-003", "Vanguard Retail Group", "Tarun Grover", "buying@vanguardretail.example", "+91-124-489-1200", "Cyber City, Gurugram");
        Customer c4 = createCustomer("CUS-004", "Stratos Cloud Labs", "Riya Chatterjee", "ops@stratoslabs.example", "+91-40-6789-3300", "HITEC City, Hyderabad");

        // 10. Purchase Orders (mix of RECEIVED, ORDERED, DRAFT)
        seedPurchaseOrder("PO-2026-0001", s1, PurchaseOrderStatus.RECEIVED, LocalDate.of(2026, 11, 18), LocalDate.of(2026, 11, 28),
                Instant.now().minusSeconds(86400L * 14), purMgr, "Quarterly hardware replenishment",
                List.of(new PoSeedLine(p1, 20, "820.00"), new PoSeedLine(p4, 10, "465.00")));

        seedPurchaseOrder("PO-2026-0002", s2, PurchaseOrderStatus.RECEIVED, LocalDate.of(2026, 11, 25), LocalDate.of(2026, 12, 4),
                Instant.now().minusSeconds(86400L * 7), purMgr, "Office expansion order",
                List.of(new PoSeedLine(p5, 15, "210.00"), new PoSeedLine(p7, 4, "640.00")));

        seedPurchaseOrder("PO-2026-0003", s1, PurchaseOrderStatus.ORDERED, LocalDate.of(2026, 12, 16), LocalDate.of(2026, 12, 28),
                null, purMgr, "Urgent restock for out-of-stock docks & monitors",
                List.of(new PoSeedLine(p3, 25, "118.00"), new PoSeedLine(p2, 16, "290.00")));

        seedPurchaseOrder("PO-2026-0004", s4, PurchaseOrderStatus.DRAFT, LocalDate.of(2026, 12, 22), LocalDate.of(2027, 1, 5),
                null, purMgr, "Low-stock toner and Cat6A cable reorder draft",
                List.of(new PoSeedLine(p12, 40, "52.00"), new PoSeedLine(p14, 100, "5.50")));

        // 11. Sales Orders (mix of DELIVERED, SHIPPED, CONFIRMED, PENDING)
        seedSalesOrder("SO-2026-0001", c1, SalesOrderStatus.DELIVERED, LocalDate.of(2026, 11, 20),
                Instant.now().minusSeconds(86400L * 18), Instant.now().minusSeconds(86400L * 15),
                salesMgr, "New engineering team onboarding kit",
                List.of(new SoSeedLine(p1, 10), new SoSeedLine(p5, 10)));

        seedSalesOrder("SO-2026-0002", c2, SalesOrderStatus.SHIPPED, LocalDate.of(2026, 12, 8),
                Instant.now().minusSeconds(86400L * 3), null,
                salesMgr, "Hospital IT network upgrade",
                List.of(new SoSeedLine(p4, 5), new SoSeedLine(p16, 2)));

        seedSalesOrder("SO-2026-0003", c3, SalesOrderStatus.CONFIRMED, LocalDate.of(2026, 12, 19),
                null, null,
                salesMgr, "Regional fulfillment center supplies",
                List.of(new SoSeedLine(p9, 6), new SoSeedLine(p13, 25), new SoSeedLine(p15, 12)));

        seedSalesOrder("SO-2026-0004", c4, SalesOrderStatus.PENDING, LocalDate.of(2026, 12, 22),
                null, null,
                salesMgr, "Pending stock confirmation for studio upgrade",
                List.of(new SoSeedLine(p1, 5), new SoSeedLine(p7, 2)));
    }

    private User createUser(String username, String email, String rawPassword, String fullName, Set<Role> roles) {
        User u = new User();
        u.setUsername(username);
        u.setEmail(email);
        u.setPasswordHash(passwordEncoder.encode(rawPassword));
        u.setFullName(fullName);
        u.setActive(true);
        u.setRoles(roles);
        return userRepository.save(u);
    }

    private Department createDepartment(String code, String name, String desc) {
        Department d = new Department();
        d.setCode(code);
        d.setName(name);
        d.setDescription(desc);
        return departmentRepository.save(d);
    }

    private void createEmployee(String code, String first, String last, String email, String phone,
                                String title, Department dept, User user, LocalDate hireDate,
                                String salary, EmployeeStatus status) {
        Employee e = new Employee();
        e.setEmployeeCode(code);
        e.setFirstName(first);
        e.setLastName(last);
        e.setEmail(email);
        e.setPhone(phone);
        e.setJobTitle(title);
        e.setDepartment(dept);
        e.setUser(user);
        e.setHireDate(hireDate);
        e.setSalary(new BigDecimal(salary));
        e.setStatus(status);
        employeeRepository.save(e);
    }

    private Category createCategory(String name, String desc) {
        Category c = new Category();
        c.setName(name);
        c.setDescription(desc);
        return categoryRepository.save(c);
    }

    private Warehouse createWarehouse(String code, String name, String location, int capacity) {
        Warehouse w = new Warehouse();
        w.setCode(code);
        w.setName(name);
        w.setLocation(location);
        w.setCapacity(capacity);
        return warehouseRepository.save(w);
    }

    private Product createProduct(String sku, String name, String desc, Category cat, Warehouse wh,
                                  String price, String cost, int stock, int reorder, String uom, User actor) {
        Product p = new Product();
        p.setSku(sku);
        p.setName(name);
        p.setDescription(desc);
        p.setCategory(cat);
        p.setWarehouse(wh);
        p.setUnitPrice(new BigDecimal(price));
        p.setCostPrice(new BigDecimal(cost));
        p.setStockQuantity(stock);
        p.setReorderLevel(reorder);
        p.setUnitOfMeasure(uom);
        p.setActive(true);
        Product saved = productRepository.save(p);

        if (stock > 0) {
            InventoryMovement m = new InventoryMovement();
            m.setProduct(saved);
            m.setMovementType(MovementType.ADJUSTMENT_IN);
            m.setQuantityDelta(stock);
            m.setBalanceAfter(stock);
            m.setReferenceType(ReferenceType.INITIAL_SEED);
            m.setReferenceId(sku);
            m.setNotes("Opening inventory balance");
            m.setCreatedBy(actor);
            movementRepository.save(m);
        }
        return saved;
    }

    private Supplier createSupplier(String code, String name, String contact, String email, String phone, String address) {
        Supplier s = new Supplier();
        s.setCode(code);
        s.setName(name);
        s.setContactName(contact);
        s.setEmail(email);
        s.setPhone(phone);
        s.setAddress(address);
        s.setActive(true);
        return supplierRepository.save(s);
    }

    private Customer createCustomer(String code, String name, String contact, String email, String phone, String address) {
        Customer c = new Customer();
        c.setCode(code);
        c.setName(name);
        c.setContactName(contact);
        c.setEmail(email);
        c.setPhone(phone);
        c.setAddress(address);
        c.setActive(true);
        return customerRepository.save(c);
    }

    private record PoSeedLine(Product product, int qty, String unitCost) {}
    private record SoSeedLine(Product product, int qty) {}

    private void seedPurchaseOrder(String poNumber, Supplier supplier, PurchaseOrderStatus status,
                                   LocalDate orderDate, LocalDate expectedDate, Instant receivedAt,
                                   User actor, String notes, List<PoSeedLine> lines) {
        PurchaseOrder po = new PurchaseOrder();
        po.setPoNumber(poNumber);
        po.setSupplier(supplier);
        po.setStatus(status);
        po.setOrderDate(orderDate);
        po.setExpectedDate(expectedDate);
        po.setReceivedAt(receivedAt);
        po.setNotes(notes);
        po.setCreatedBy(actor);

        BigDecimal total = BigDecimal.ZERO;
        for (PoSeedLine line : lines) {
            BigDecimal cost = new BigDecimal(line.unitCost());
            BigDecimal lineTotal = cost.multiply(BigDecimal.valueOf(line.qty()));
            PurchaseOrderItem item = new PurchaseOrderItem();
            item.setProduct(line.product());
            item.setQuantity(line.qty());
            item.setUnitCost(cost);
            item.setLineTotal(lineTotal);
            po.addItem(item);
            total = total.add(lineTotal);
        }
        po.setTotalAmount(total);
        purchaseOrderRepository.save(po);
    }

    private void seedSalesOrder(String soNumber, Customer customer, SalesOrderStatus status,
                                LocalDate orderDate, Instant shippedAt, Instant deliveredAt,
                                User actor, String notes, List<SoSeedLine> lines) {
        SalesOrder so = new SalesOrder();
        so.setSoNumber(soNumber);
        so.setCustomer(customer);
        so.setStatus(status);
        so.setOrderDate(orderDate);
        so.setShippedAt(shippedAt);
        so.setDeliveredAt(deliveredAt);
        so.setNotes(notes);
        so.setCreatedBy(actor);

        BigDecimal subtotal = BigDecimal.ZERO;
        for (SoSeedLine line : lines) {
            BigDecimal price = line.product().getUnitPrice();
            BigDecimal lineTotal = price.multiply(BigDecimal.valueOf(line.qty()));
            SalesOrderItem item = new SalesOrderItem();
            item.setProduct(line.product());
            item.setQuantity(line.qty());
            item.setUnitPrice(price);
            item.setLineTotal(lineTotal);
            so.addItem(item);
            subtotal = subtotal.add(lineTotal);
        }
        BigDecimal tax = subtotal.multiply(new BigDecimal("0.10")).setScale(2, RoundingMode.HALF_UP);
        so.setSubtotal(subtotal);
        so.setTaxAmount(tax);
        so.setTotalAmount(subtotal.add(tax));
        salesOrderRepository.save(so);
    }
}
