# Nexus ERP — Enterprise Resource Planning System

A full-stack **Enterprise Resource Planning (ERP)** web application built with **Spring Boot 3**, **Spring Security (JWT + RBAC)**, **Angular 19**, **MySQL 8**, and **Vanilla CSS**.

It implements **Inventory**, **Purchase**, **Sales**, and **Employee / HR** modules over a normalized **3NF relational schema** with **transactional order processing**, **deadlock-free pessimistic row locking**, **immutable stock movement auditing**, and **real-time low-stock alerts**.

---

## Architecture Overview

```mermaid
flowchart LR
    UI["Angular 19 SPA<br/>(HTML / Vanilla CSS / RxJS)"]
    NGX["Nginx Reverse Proxy<br/>(/api -> :8080)"]
    SEC["Spring Security 6<br/>(JWT Filter + URL & Method RBAC)"]
    API["Spring Boot 3 REST API<br/>(Inventory | Purchase | Sales | Employee | Dashboard)"]
    TX["@Transactional Services<br/>(Pessimistic Write Locks)"]
    DB[("MySQL 8.0<br/>(3NF Schema via Flyway)")]

    UI -->|HTTPS / Bearer JWT| NGX
    NGX --> SEC
    SEC --> API
    API --> TX
    TX --> DB
```

---

## Key Features

- **Role-Based Access Control (RBAC)**
  - Stateless **JWT authentication** (`HS256` / `HS384`, BCrypt password hashing).
  - 5 roles (`ROLE_ADMIN`, `ROLE_INVENTORY_MANAGER`, `ROLE_PURCHASE_MANAGER`, `ROLE_SALES_MANAGER`, `ROLE_HR_MANAGER`).
  - **Defense-in-depth**: enforced at Spring Security URL filter rules (`SecurityConfig`), controller `@PreAuthorize` annotations, and Angular route guards (`roleGuard`).
  - Admin user provisioning & account enable/disable panel.

- **Inventory Management**
  - Normalized **Categories**, **Warehouses**, **Products**, and immutable **Inventory Movements** audit ledger.
  - Server-side **search**, category/warehouse **filters**, **Low-Stock Only toggle**, sorting, and **pagination**.
  - Automatic low-stock alert severity (`CRITICAL` when stock is `0`, `LOW` when `stock <= reorderLevel`).
  - Manual stock adjustments recorded atomically inside `@Transactional` with balance-after snapshots.

- **Purchase Module (Procurement)**
  - Supplier directory CRUD with search & pagination.
  - Multi-line Purchase Order lifecycle: `DRAFT` → `ORDERED` → `RECEIVED` (or `CANCELLED`).
  - **Transactional Receiving**: verifies state transition (blocks double-receive), acquires `PESSIMISTIC_WRITE` locks on referenced products sorted by ID (prevents deadlocks), increments stock levels, and writes `PURCHASE_IN` ledger entries.

- **Sales Module (Order Fulfillment)**
  - Customer directory CRUD with search & pagination.
  - Multi-line Sales Order lifecycle: `PENDING` → `CONFIRMED` → `SHIPPED` → `DELIVERED` (or `CANCELLED`).
  - **Transactional Order Confirmation**: locks all referenced products sorted by ID, verifies stock across *every* line item, rolls back the entire transaction with HTTP `409 Conflict` if *any* item lacks stock, decrements quantities, and writes `SALE_OUT` entries.
  - Cancelling a `CONFIRMED` order atomically restores stock and logs `SALE_RETURN_IN` entries.

- **Employee & HR Module**
  - Departments and Employee directory with search, department/status filters, and pagination.
  - Optional 1-to-1 link between employees and ERP user accounts.

- **Executive Angular Dashboard**
  - Cross-module KPI summary cards (Inventory Value, Low-Stock Alerts, Confirmed Sales Revenue, Received Purchases, Active Employees).
  - Capital & Order Value breakdown bar chart.
  - Actionable Low-Stock Alert queue and Recent Stock Movements feed.
  - Live low-stock notification badge in the top bar and sidebar.

---

## Normalized 3NF Database Schema

The full DDL is maintained in both [`V1__init_schema.sql`](backend/src/main/resources/db/migration/V1__init_schema.sql) (Flyway) and [`docs/schema.sql`](docs/schema.sql).

```mermaid
erDiagram
    roles ||--o{ user_roles : grants
    users ||--o{ user_roles : has
    departments ||--o{ employees : contains
    users ||--o| employees : linked_to
    categories ||--o{ products : classifies
    warehouses ||--o{ products : stores
    suppliers ||--o{ purchase_orders : supplies
    purchase_orders ||--|{ purchase_order_items : contains
    products ||--o{ purchase_order_items : ordered_in
    customers ||--o{ sales_orders : places
    sales_orders ||--|{ sales_order_items : contains
    products ||--o{ sales_order_items : sold_in
    products ||--o{ inventory_movements : tracks
    users ||--o{ inventory_movements : recorded_by
```

---

## RBAC Permission Matrix

| Module / Endpoint | ADMIN | INVENTORY_MANAGER | PURCHASE_MANAGER | SALES_MANAGER | HR_MANAGER |
|---|:---:|:---:|:---:|:---:|:---:|
| Dashboard Summary | Read | Read | Read | Read | Read |
| Inventory Products / Alerts | Full | Full | Read | Read | Read |
| Inventory Stock Ledger | Read | Read | Read | Read | — |
| Suppliers & Purchase Orders | Full | Read + Receive | Full | — | — |
| Customers & Sales Orders | Full | Read + Ship/Deliver | — | Full | — |
| Employees Directory | Full | — | — | — | Full |
| Departments | Full | Read | Read | Read | Full |
| Admin Users & Roles | Full | — | — | — | — |

---

## Demo Accounts (Seeded Automatically)

| Role | Username | Password | Scope |
|---|---|---|---|
| **Administrator** | `admin` | `Admin@123` | Full ERP access & RBAC user management |
| **Inventory Manager** | `inventory` | `Inventory@123` | Products, warehouses, stock adjustments, receive/ship |
| **Purchase Manager** | `purchase` | `Purchase@123` | Suppliers, create/submit/receive purchase orders |
| **Sales Manager** | `sales` | `Sales@123` | Customers, create/confirm/ship/cancel sales orders |
| **HR Manager** | `hr` | `HrManager@123` | Departments & employee directory |

---

## Running the Project

### Option 1: Docker Compose (Recommended — MySQL 8 + Backend + Angular Nginx)

```bash
cp .env.example .env
docker compose up --build
```

- **Frontend**: http://localhost
- **REST API**: http://localhost:8080/api
- **Swagger UI**: http://localhost:8080/swagger-ui.html

### Option 2: Local Development (Zero-DB Quick Start with H2 MySQL Mode)

**Backend** (defaults to `dev` profile using H2 in `MODE=MySQL` with Flyway migrations & seed data):
```bash
cd backend
mvn spring-boot:run
```
To connect to a local **MySQL 8.0** instance instead:
```bash
SPRING_PROFILES_ACTIVE=mysql \
SPRING_DATASOURCE_URL="jdbc:mysql://localhost:3306/erp_db?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC" \
SPRING_DATASOURCE_USERNAME=erp_user \
SPRING_DATASOURCE_PASSWORD=erp_pass \
mvn spring-boot:run
```

**Frontend**:
```bash
cd frontend
npm install
npm start
```
Open http://localhost:4200 (API requests proxy cleanly to `http://localhost:8080`).

---

## Key REST API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/login` | Authenticate and receive JWT token |
| `GET` | `/api/auth/me` | Current user profile and roles |
| `GET` | `/api/dashboard/summary` | Cross-module KPIs, low-stock alerts, recent movements |
| `GET` | `/api/inventory/products` | Paginated search (`q`, `categoryId`, `warehouseId`, `lowStockOnly`) |
| `GET` | `/api/inventory/products/low-stock` | Low-stock & out-of-stock alerts sorted by severity |
| `POST` | `/api/inventory/products/{id}/adjust` | Transactional manual stock adjustment |
| `GET` | `/api/inventory/movements` | Paginated immutable stock audit ledger |
| `POST` | `/api/purchases/orders` | Create draft multi-line purchase order |
| `POST` | `/api/purchases/orders/{id}/submit` | Transition `DRAFT` → `ORDERED` |
| `POST` | `/api/purchases/orders/{id}/receive` | Atomically receive PO & increment inventory |
| `POST` | `/api/sales/orders` | Create pending multi-line sales order with tax |
| `POST` | `/api/sales/orders/{id}/confirm` | Atomically lock, validate & deduct stock (409 rollback if short) |
| `POST` | `/api/sales/orders/{id}/ship` | Transition `CONFIRMED` → `SHIPPED` |
| `POST` | `/api/sales/orders/{id}/deliver` | Transition `SHIPPED` → `DELIVERED` |
| `POST` | `/api/sales/orders/{id}/cancel` | Cancel order (restores stock if previously `CONFIRMED`) |
| `GET` | `/api/employees` | Paginated employee search (`q`, `departmentId`, `status`) |
| `GET/POST` | `/api/admin/users` | Admin RBAC user provisioning & role management |

---

## Testing

```bash
cd backend
mvn -B test
```

Integration tests (`ErpIntegrationTest`) verify:
1. Unauthenticated request rejection (`401`).
2. Defense-in-depth RBAC rejection across modules (`403`).
3. Server-side search, pagination, and `CRITICAL` low-stock alerts.
4. Transactional PO receiving (`+stock`) and double-receive prevention (`400`).
5. Atomic multi-line Sales Order rollback on insufficient stock (`409`) and full stock restoration upon cancellation.
6. Aggregated dashboard KPI endpoint.

---

## CI/CD

GitHub Actions workflow ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs Maven verification/tests and the Angular production build on every push and pull request.
