import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  Category, Customer, DashboardSummary, Department, Employee,
  InventoryMovement, PageResponse, Product, PurchaseOrderDetail,
  PurchaseOrderSummary, SalesOrderDetail, SalesOrderSummary,
  Supplier, UserSummary, Warehouse
} from './models';

@Injectable({ providedIn: 'root' })
export class ErpApiService {
  constructor(private http: HttpClient) {}

  // Dashboard
  getDashboardSummary(): Observable<DashboardSummary> {
    return this.http.get<DashboardSummary>('/api/dashboard/summary');
  }

  // Inventory
  getCategories(): Observable<Category[]> {
    return this.http.get<Category[]>('/api/inventory/categories');
  }

  createCategory(body: { name: string; description?: string }): Observable<Category> {
    return this.http.post<Category>('/api/inventory/categories', body);
  }

  getWarehouses(): Observable<Warehouse[]> {
    return this.http.get<Warehouse[]>('/api/inventory/warehouses');
  }

  createWarehouse(body: { code: string; name: string; location: string; capacity: number }): Observable<Warehouse> {
    return this.http.post<Warehouse>('/api/inventory/warehouses', body);
  }

  getProducts(opts: {
    q?: string;
    categoryId?: number | null;
    warehouseId?: number | null;
    lowStockOnly?: boolean;
    page?: number;
    size?: number;
    sortBy?: string;
    direction?: string;
  }): Observable<PageResponse<Product>> {
    let params = new HttpParams()
      .set('page', String(opts.page ?? 0))
      .set('size', String(opts.size ?? 8))
      .set('sortBy', opts.sortBy ?? 'name')
      .set('direction', opts.direction ?? 'asc')
      .set('lowStockOnly', String(!!opts.lowStockOnly));
    if (opts.q?.trim()) params = params.set('q', opts.q.trim());
    if (opts.categoryId) params = params.set('categoryId', String(opts.categoryId));
    if (opts.warehouseId) params = params.set('warehouseId', String(opts.warehouseId));
    return this.http.get<PageResponse<Product>>('/api/inventory/products', { params });
  }

  getLowStockProducts(): Observable<Product[]> {
    return this.http.get<Product[]>('/api/inventory/products/low-stock');
  }

  createProduct(body: Record<string, unknown>): Observable<Product> {
    return this.http.post<Product>('/api/inventory/products', body);
  }

  updateProduct(id: number, body: Record<string, unknown>): Observable<Product> {
    return this.http.put<Product>(`/api/inventory/products/${id}`, body);
  }

  adjustStock(id: number, quantityDelta: number, reason: string): Observable<Product> {
    return this.http.post<Product>(`/api/inventory/products/${id}/adjust`, { quantityDelta, reason });
  }

  getMovements(opts: { productId?: number | null; type?: string; page?: number; size?: number }): Observable<PageResponse<InventoryMovement>> {
    let params = new HttpParams()
      .set('page', String(opts.page ?? 0))
      .set('size', String(opts.size ?? 12));
    if (opts.productId) params = params.set('productId', String(opts.productId));
    if (opts.type) params = params.set('type', opts.type);
    return this.http.get<PageResponse<InventoryMovement>>('/api/inventory/movements', { params });
  }

  // Purchases
  getSuppliers(q?: string, page = 0, size = 10): Observable<PageResponse<Supplier>> {
    let params = new HttpParams().set('page', String(page)).set('size', String(size));
    if (q?.trim()) params = params.set('q', q.trim());
    return this.http.get<PageResponse<Supplier>>('/api/purchases/suppliers', { params });
  }

  createSupplier(body: Record<string, unknown>): Observable<Supplier> {
    return this.http.post<Supplier>('/api/purchases/suppliers', body);
  }

  updateSupplier(id: number, body: Record<string, unknown>): Observable<Supplier> {
    return this.http.put<Supplier>(`/api/purchases/suppliers/${id}`, body);
  }

  getPurchaseOrders(q?: string, status?: string, page = 0, size = 8): Observable<PageResponse<PurchaseOrderSummary>> {
    let params = new HttpParams().set('page', String(page)).set('size', String(size));
    if (q?.trim()) params = params.set('q', q.trim());
    if (status) params = params.set('status', status);
    return this.http.get<PageResponse<PurchaseOrderSummary>>('/api/purchases/orders', { params });
  }

  getPurchaseOrder(id: number): Observable<PurchaseOrderDetail> {
    return this.http.get<PurchaseOrderDetail>(`/api/purchases/orders/${id}`);
  }

  createPurchaseOrder(body: Record<string, unknown>): Observable<PurchaseOrderDetail> {
    return this.http.post<PurchaseOrderDetail>('/api/purchases/orders', body);
  }

  submitPurchaseOrder(id: number): Observable<PurchaseOrderDetail> {
    return this.http.post<PurchaseOrderDetail>(`/api/purchases/orders/${id}/submit`, {});
  }

  receivePurchaseOrder(id: number): Observable<PurchaseOrderDetail> {
    return this.http.post<PurchaseOrderDetail>(`/api/purchases/orders/${id}/receive`, {});
  }

  cancelPurchaseOrder(id: number): Observable<PurchaseOrderDetail> {
    return this.http.post<PurchaseOrderDetail>(`/api/purchases/orders/${id}/cancel`, {});
  }

  // Sales
  getCustomers(q?: string, page = 0, size = 10): Observable<PageResponse<Customer>> {
    let params = new HttpParams().set('page', String(page)).set('size', String(size));
    if (q?.trim()) params = params.set('q', q.trim());
    return this.http.get<PageResponse<Customer>>('/api/sales/customers', { params });
  }

  createCustomer(body: Record<string, unknown>): Observable<Customer> {
    return this.http.post<Customer>('/api/sales/customers', body);
  }

  updateCustomer(id: number, body: Record<string, unknown>): Observable<Customer> {
    return this.http.put<Customer>(`/api/sales/customers/${id}`, body);
  }

  getSalesOrders(q?: string, status?: string, page = 0, size = 8): Observable<PageResponse<SalesOrderSummary>> {
    let params = new HttpParams().set('page', String(page)).set('size', String(size));
    if (q?.trim()) params = params.set('q', q.trim());
    if (status) params = params.set('status', status);
    return this.http.get<PageResponse<SalesOrderSummary>>('/api/sales/orders', { params });
  }

  getSalesOrder(id: number): Observable<SalesOrderDetail> {
    return this.http.get<SalesOrderDetail>(`/api/sales/orders/${id}`);
  }

  createSalesOrder(body: Record<string, unknown>): Observable<SalesOrderDetail> {
    return this.http.post<SalesOrderDetail>('/api/sales/orders', body);
  }

  confirmSalesOrder(id: number): Observable<SalesOrderDetail> {
    return this.http.post<SalesOrderDetail>(`/api/sales/orders/${id}/confirm`, {});
  }

  shipSalesOrder(id: number): Observable<SalesOrderDetail> {
    return this.http.post<SalesOrderDetail>(`/api/sales/orders/${id}/ship`, {});
  }

  deliverSalesOrder(id: number): Observable<SalesOrderDetail> {
    return this.http.post<SalesOrderDetail>(`/api/sales/orders/${id}/deliver`, {});
  }

  cancelSalesOrder(id: number): Observable<SalesOrderDetail> {
    return this.http.post<SalesOrderDetail>(`/api/sales/orders/${id}/cancel`, {});
  }

  // Employees & Admin RBAC
  getDepartments(): Observable<Department[]> {
    return this.http.get<Department[]>('/api/employees/departments');
  }

  createDepartment(body: { code: string; name: string; description?: string }): Observable<Department> {
    return this.http.post<Department>('/api/employees/departments', body);
  }

  getEmployees(q?: string, departmentId?: number | null, status?: string, page = 0, size = 8): Observable<PageResponse<Employee>> {
    let params = new HttpParams().set('page', String(page)).set('size', String(size));
    if (q?.trim()) params = params.set('q', q.trim());
    if (departmentId) params = params.set('departmentId', String(departmentId));
    if (status) params = params.set('status', status);
    return this.http.get<PageResponse<Employee>>('/api/employees', { params });
  }

  createEmployee(body: Record<string, unknown>): Observable<Employee> {
    return this.http.post<Employee>('/api/employees', body);
  }

  updateEmployee(id: number, body: Record<string, unknown>): Observable<Employee> {
    return this.http.put<Employee>(`/api/employees/${id}`, body);
  }

  updateEmployeeStatus(id: number, status: string): Observable<Employee> {
    return this.http.patch<Employee>(`/api/employees/${id}/status`, {}, {
      params: new HttpParams().set('status', status)
    });
  }

  getUsers(q?: string, page = 0, size = 10): Observable<PageResponse<UserSummary>> {
    let params = new HttpParams().set('page', String(page)).set('size', String(size));
    if (q?.trim()) params = params.set('q', q.trim());
    return this.http.get<PageResponse<UserSummary>>('/api/admin/users', { params });
  }

  getRoles(): Observable<string[]> {
    return this.http.get<string[]>('/api/admin/users/roles');
  }

  createUser(body: { username: string; email: string; password: string; fullName: string; roles: string[] }): Observable<UserSummary> {
    return this.http.post<UserSummary>('/api/admin/users', body);
  }

  updateUserRoles(id: number, roles: string[], active: boolean): Observable<UserSummary> {
    return this.http.patch<UserSummary>(`/api/admin/users/${id}/roles`, { roles, active });
  }
}
