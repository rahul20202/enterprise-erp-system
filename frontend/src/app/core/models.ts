export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface UserSummary {
  id: number;
  username: string;
  email: string;
  fullName: string;
  active: boolean;
  roles: string[];
}

export interface LoginResponse {
  token: string;
  tokenType: string;
  expiresInMs: number;
  user: UserSummary;
}

export interface Category {
  id: number;
  name: string;
  description?: string;
}

export interface Warehouse {
  id: number;
  code: string;
  name: string;
  location: string;
  capacity: number;
}

export interface Product {
  id: number;
  sku: string;
  name: string;
  description?: string;
  categoryId: number;
  categoryName: string;
  warehouseId: number;
  warehouseCode: string;
  warehouseName: string;
  unitPrice: number;
  costPrice: number;
  stockQuantity: number;
  reorderLevel: number;
  unitOfMeasure: string;
  active: boolean;
  lowStock: boolean;
  alertSeverity: 'OK' | 'LOW' | 'CRITICAL' | 'INACTIVE';
  updatedAt: string;
}

export interface InventoryMovement {
  id: number;
  productId: number;
  productSku: string;
  productName: string;
  movementType: 'PURCHASE_IN' | 'SALE_OUT' | 'SALE_RETURN_IN' | 'ADJUSTMENT_IN' | 'ADJUSTMENT_OUT';
  quantityDelta: number;
  balanceAfter: number;
  referenceType: string;
  referenceId: string;
  notes: string;
  createdByUsername: string;
  createdAt: string;
}

export interface Supplier {
  id: number;
  code: string;
  name: string;
  contactName?: string;
  email: string;
  phone?: string;
  address?: string;
  active: boolean;
}

export interface PurchaseOrderItem {
  id: number;
  productId: number;
  productSku: string;
  productName: string;
  quantity: number;
  unitCost: number;
  lineTotal: number;
}

export interface PurchaseOrderSummary {
  id: number;
  poNumber: string;
  supplierId: number;
  supplierName: string;
  status: 'DRAFT' | 'ORDERED' | 'RECEIVED' | 'CANCELLED';
  orderDate: string;
  expectedDate?: string;
  receivedAt?: string;
  totalAmount: number;
  itemCount: number;
}

export interface PurchaseOrderDetail extends PurchaseOrderSummary {
  notes?: string;
  createdByUsername: string;
  items: PurchaseOrderItem[];
  createdAt: string;
}

export interface Customer {
  id: number;
  code: string;
  name: string;
  contactName?: string;
  email: string;
  phone?: string;
  address?: string;
  active: boolean;
}

export interface SalesOrderItem {
  id: number;
  productId: number;
  productSku: string;
  productName: string;
  availableStock: number;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface SalesOrderSummary {
  id: number;
  soNumber: string;
  customerId: number;
  customerName: string;
  status: 'PENDING' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
  orderDate: string;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  itemCount: number;
}

export interface SalesOrderDetail extends SalesOrderSummary {
  shippedAt?: string;
  deliveredAt?: string;
  notes?: string;
  createdByUsername: string;
  items: SalesOrderItem[];
  createdAt: string;
}

export interface Department {
  id: number;
  code: string;
  name: string;
  description?: string;
}

export interface Employee {
  id: number;
  employeeCode: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone?: string;
  jobTitle: string;
  departmentId: number;
  departmentCode: string;
  departmentName: string;
  hireDate: string;
  salary: number;
  status: 'ACTIVE' | 'ON_LEAVE' | 'TERMINATED';
}

export interface DashboardSummary {
  activeProducts: number;
  lowStockCount: number;
  totalInventoryValue: number;
  openPurchaseOrders: number;
  receivedPurchaseValue: number;
  pendingSalesOrders: number;
  confirmedSalesRevenue: number;
  activeEmployees: number;
  lowStockAlerts: Product[];
  recentMovements: InventoryMovement[];
}
