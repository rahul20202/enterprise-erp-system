import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ErpApiService } from '../../core/erp-api.service';
import { AuthService } from '../../core/auth.service';
import { Customer, PageResponse, Product, SalesOrderDetail, SalesOrderSummary } from '../../core/models';

@Component({
  selector: 'app-sales',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-header">
      <div>
        <h1>Sales & Order Fulfillment</h1>
        <p>Create customer sales orders with live stock checks and transactional allocation that rolls back completely if stock is insufficient.</p>
      </div>
      <div class="header-actions">
        @if (canManageSales()) {
          <button type="button" class="btn btn-secondary" (click)="openCustomerModal()">+ Customer</button>
          <button type="button" class="btn btn-primary" (click)="openSoModal()">+ New Sales Order</button>
        }
      </div>
    </div>

    @if (feedback()) {
      <div class="alert" [ngClass]="feedbackType() === 'error' ? 'alert-error' : 'alert-success'">
        <span>{{ feedback() }}</span>
        <button type="button" class="btn btn-sm btn-ghost" (click)="feedback.set('')">Dismiss</button>
      </div>
    }

    <div class="tabs">
      <button type="button" class="tab-btn" [class.active]="tab() === 'orders'" (click)="switchTab('orders')">Sales Orders</button>
      <button type="button" class="tab-btn" [class.active]="tab() === 'customers'" (click)="switchTab('customers')">Customers</button>
    </div>

    @if (tab() === 'orders') {
      <div class="card">
        <div class="toolbar">
          <input class="input" [(ngModel)]="orderSearch" (keyup.enter)="loadOrders(0)" placeholder="Search by SO number or customer...">
          <select class="select" [(ngModel)]="orderStatus" (change)="loadOrders(0)">
            <option value="">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="SHIPPED">Shipped</option>
            <option value="DELIVERED">Delivered</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
          <button type="button" class="btn btn-primary" (click)="loadOrders(0)">Search</button>
        </div>

        @if (ordersPage(); as page) {
          @if (page.content.length === 0) {
            <div class="empty-state"><strong>No sales orders match your filter</strong></div>
          } @else {
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>SO Number</th>
                    <th>Customer</th>
                    <th>Order Date</th>
                    <th class="num">Items</th>
                    <th class="num">Subtotal</th>
                    <th class="num">Tax</th>
                    <th class="num">Total</th>
                    <th>Status</th>
                    <th class="num">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  @for (so of page.content; track so.id) {
                    <tr>
                      <td class="mono cell-primary">{{ so.soNumber }}</td>
                      <td>{{ so.customerName }}</td>
                      <td class="mono">{{ so.orderDate }}</td>
                      <td class="num mono">{{ so.itemCount }}</td>
                      <td class="num mono">{{ so.subtotal | currency:'USD' }}</td>
                      <td class="num mono cell-sub">{{ so.taxAmount | currency:'USD' }}</td>
                      <td class="num mono" style="font-weight:600;">{{ so.totalAmount | currency:'USD' }}</td>
                      <td><span class="badge" [ngClass]="statusClass(so.status)">{{ so.status }}</span></td>
                      <td>
                        <div class="row-actions">
                          <button type="button" class="btn btn-sm btn-secondary" (click)="viewOrder(so.id)">View</button>
                          @if (so.status === 'PENDING' && canManageSales()) {
                            <button type="button" class="btn btn-sm btn-primary" (click)="confirmSo(so.id)">Confirm</button>
                          }
                          @if (so.status === 'CONFIRMED') {
                            <button type="button" class="btn btn-sm btn-success" (click)="shipSo(so.id)">Ship</button>
                          }
                          @if (so.status === 'SHIPPED') {
                            <button type="button" class="btn btn-sm btn-success" (click)="deliverSo(so.id)">Deliver</button>
                          }
                        </div>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
            <div class="pagination">
              <span>Showing {{ page.content.length }} of {{ page.totalElements }} orders</span>
              <div class="pagination-controls">
                <button type="button" class="btn btn-sm btn-secondary" [disabled]="page.first" (click)="loadOrders(page.page - 1)">Previous</button>
                <button type="button" class="btn btn-sm btn-secondary" [disabled]="page.last" (click)="loadOrders(page.page + 1)">Next</button>
              </div>
            </div>
          }
        }
      </div>
    }

    @if (tab() === 'customers') {
      <div class="card">
        <div class="toolbar">
          <input class="input" [(ngModel)]="customerSearch" (keyup.enter)="loadCustomers(0)" placeholder="Search customers...">
          <button type="button" class="btn btn-primary" (click)="loadCustomers(0)">Search</button>
        </div>
        @if (customersPage(); as page) {
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Code</th><th>Customer</th><th>Contact</th><th>Phone</th><th>Status</th></tr></thead>
              <tbody>
                @for (c of page.content; track c.id) {
                  <tr>
                    <td class="mono">{{ c.code }}</td>
                    <td><div class="cell-primary">{{ c.name }}</div><div class="cell-sub">{{ c.address || '—' }}</div></td>
                    <td><div>{{ c.contactName || '—' }}</div><div class="cell-sub">{{ c.email }}</div></td>
                    <td class="mono">{{ c.phone || '—' }}</td>
                    <td><span class="badge" [ngClass]="c.active ? 'badge-success' : 'badge-neutral'">{{ c.active ? 'ACTIVE' : 'INACTIVE' }}</span></td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <div class="pagination">
            <span>Showing {{ page.content.length }} of {{ page.totalElements }} customers</span>
            <div class="pagination-controls">
              <button type="button" class="btn btn-sm btn-secondary" [disabled]="page.first" (click)="loadCustomers(page.page - 1)">Previous</button>
              <button type="button" class="btn btn-sm btn-secondary" [disabled]="page.last" (click)="loadCustomers(page.page + 1)">Next</button>
            </div>
          </div>
        }
      </div>
    }

    <!-- Create Sales Order Modal -->
    @if (soModalOpen()) {
      <div class="modal-backdrop" (click)="soModalOpen.set(false)">
        <div class="modal-dialog modal-lg" (click)="$event.stopPropagation()">
          <div class="modal-header"><h3>New Sales Order</h3><button type="button" class="btn btn-sm btn-ghost" (click)="soModalOpen.set(false)">✕</button></div>
          <form (ngSubmit)="createSo()">
            <div class="modal-body" style="display:flex;flex-direction:column;gap:16px;">
              <div class="form-grid">
                <div class="form-field">
                  <label>Customer *</label>
                  <select class="select" name="customerId" [(ngModel)]="soForm.customerId" required>
                    @for (c of allCustomers(); track c.id) { <option [ngValue]="c.id">{{ c.name }}</option> }
                  </select>
                </div>
                <div class="form-field">
                  <label>Tax Rate (%)</label>
                  <input class="input mono" type="number" step="0.5" min="0" max="30" name="taxRate" [(ngModel)]="soForm.taxRatePercent">
                </div>
                <div class="form-field full">
                  <label>Notes</label>
                  <input class="input" name="notes" [(ngModel)]="soForm.notes" placeholder="Delivery instructions or PO reference">
                </div>
              </div>

              <div>
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                  <strong>Line Items</strong>
                  <button type="button" class="btn btn-sm btn-secondary" (click)="addSoLine()">+ Add Line</button>
                </div>
                @for (line of soForm.items; track $index) {
                  <div class="line-row">
                    <select class="select" [(ngModel)]="line.productId" [name]="'sprod_' + $index" required>
                      @for (p of allProducts(); track p.id) {
                        <option [ngValue]="p.id">{{ p.sku }} — {{ p.name }} (Avail: {{ p.stockQuantity }} · {{ p.unitPrice | currency:'USD' }})</option>
                      }
                    </select>
                    <input class="input mono" type="number" min="1" [(ngModel)]="line.quantity" [name]="'sqty_' + $index" required>
                    <span class="mono cell-sub" style="text-align:right;">{{ lineSubtotal(line) | currency:'USD' }}</span>
                    <button type="button" class="btn btn-sm btn-danger" [disabled]="soForm.items.length <= 1" (click)="soForm.items.splice($index, 1)">✕</button>
                  </div>
                }
                <div class="totals-box mono">
                  <div><span>Subtotal:</span><span>{{ estimateSubtotal() | currency:'USD' }}</span></div>
                  <div><span>Tax ({{ soForm.taxRatePercent }}%):</span><span>{{ estimateTax() | currency:'USD' }}</span></div>
                  <div class="grand"><span>Total:</span><span>{{ estimateSubtotal() + estimateTax() | currency:'USD' }}</span></div>
                </div>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" (click)="soModalOpen.set(false)">Cancel</button>
              <button type="submit" class="btn btn-primary">Create Pending Order</button>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- Sales Order Detail Modal -->
    @if (selectedSo(); as detail) {
      <div class="modal-backdrop" (click)="selectedSo.set(null)">
        <div class="modal-dialog modal-lg" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <div>
              <h3>{{ detail.soNumber }}</h3>
              <span class="cell-sub">Customer: {{ detail.customerName }} · Created by {{ detail.createdByUsername }}</span>
            </div>
            <span class="badge" [ngClass]="statusClass(detail.status)">{{ detail.status }}</span>
          </div>
          <div class="modal-body">
            <div class="table-wrap" style="border:1px solid var(--border-color);border-radius:var(--radius-sm);">
              <table class="data-table">
                <thead><tr><th>SKU</th><th>Product</th><th class="num">On Hand</th><th class="num">Qty</th><th class="num">Unit Price</th><th class="num">Line Total</th></tr></thead>
                <tbody>
                  @for (i of detail.items; track i.id) {
                    <tr>
                      <td class="mono">{{ i.productSku }}</td>
                      <td>{{ i.productName }}</td>
                      <td class="num mono" [style.color]="detail.status === 'PENDING' && i.availableStock < i.quantity ? 'var(--danger)' : 'var(--text-secondary)'">{{ i.availableStock }}</td>
                      <td class="num mono">{{ i.quantity }}</td>
                      <td class="num mono">{{ i.unitPrice | currency:'USD' }}</td>
                      <td class="num mono" style="font-weight:600;">{{ i.lineTotal | currency:'USD' }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
            <div class="totals-box mono" style="margin-top:14px;">
              <div><span>Subtotal:</span><span>{{ detail.subtotal | currency:'USD' }}</span></div>
              <div><span>Tax:</span><span>{{ detail.taxAmount | currency:'USD' }}</span></div>
              <div class="grand"><span>Total:</span><span>{{ detail.totalAmount | currency:'USD' }}</span></div>
            </div>
          </div>
          <div class="modal-footer">
            @if ((detail.status === 'PENDING' || detail.status === 'CONFIRMED') && canManageSales()) {
              <button type="button" class="btn btn-danger" (click)="cancelSo(detail.id)">Cancel Order{{ detail.status === 'CONFIRMED' ? ' & Restore Stock' : '' }}</button>
            }
            @if (detail.status === 'PENDING' && canManageSales()) {
              <button type="button" class="btn btn-primary" (click)="confirmSo(detail.id)">Confirm & Allocate Stock</button>
            }
            @if (detail.status === 'CONFIRMED') {
              <button type="button" class="btn btn-success" (click)="shipSo(detail.id)">Mark Shipped</button>
            }
            @if (detail.status === 'SHIPPED') {
              <button type="button" class="btn btn-success" (click)="deliverSo(detail.id)">Mark Delivered</button>
            }
            <button type="button" class="btn btn-secondary" (click)="selectedSo.set(null)">Close</button>
          </div>
        </div>
      </div>
    }

    <!-- Customer Modal -->
    @if (customerModalOpen()) {
      <div class="modal-backdrop" (click)="customerModalOpen.set(false)">
        <div class="modal-dialog" (click)="$event.stopPropagation()">
          <div class="modal-header"><h3>New Customer</h3><button type="button" class="btn btn-sm btn-ghost" (click)="customerModalOpen.set(false)">✕</button></div>
          <form (ngSubmit)="saveCustomer()">
            <div class="modal-body form-grid">
              <div class="form-field"><label>Code *</label><input class="input mono" name="cusCode" [(ngModel)]="customerForm.code" required placeholder="CUS-005"></div>
              <div class="form-field"><label>Company Name *</label><input class="input" name="cusName" [(ngModel)]="customerForm.name" required></div>
              <div class="form-field"><label>Contact Name</label><input class="input" name="cusContact" [(ngModel)]="customerForm.contactName"></div>
              <div class="form-field"><label>Email *</label><input class="input" type="email" name="cusEmail" [(ngModel)]="customerForm.email" required></div>
              <div class="form-field"><label>Phone</label><input class="input" name="cusPhone" [(ngModel)]="customerForm.phone"></div>
              <div class="form-field full"><label>Address</label><input class="input" name="cusAddr" [(ngModel)]="customerForm.address"></div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" (click)="customerModalOpen.set(false)">Cancel</button>
              <button type="submit" class="btn btn-primary">Create Customer</button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [`
    .line-row { display: grid; grid-template-columns: 1fr 90px 100px auto; gap: 8px; margin-bottom: 8px; align-items: center; }
    .totals-box { margin-left: auto; max-width: 280px; display: flex; flex-direction: column; gap: 4px; font-size: 13px; margin-top: 12px; }
    .totals-box div { display: flex; justify-content: space-between; }
    .totals-box .grand { font-size: 15px; font-weight: 700; border-top: 1px solid var(--border-color); padding-top: 6px; margin-top: 4px; }
    @media (max-width: 640px) { .line-row { grid-template-columns: 1fr 1fr; } }
  `]
})
export class SalesComponent implements OnInit {
  tab = signal<'orders' | 'customers'>('orders');
  ordersPage = signal<PageResponse<SalesOrderSummary> | null>(null);
  customersPage = signal<PageResponse<Customer> | null>(null);
  allCustomers = signal<Customer[]>([]);
  allProducts = signal<Product[]>([]);
  selectedSo = signal<SalesOrderDetail | null>(null);

  orderSearch = '';
  orderStatus = '';
  customerSearch = '';

  feedback = signal('');
  feedbackType = signal<'success' | 'error'>('success');

  soModalOpen = signal(false);
  soForm: any = { customerId: null, taxRatePercent: 10, notes: '', items: [] };

  customerModalOpen = signal(false);
  customerForm = { code: '', name: '', contactName: '', email: '', phone: '', address: '' };

  constructor(private api: ErpApiService, private auth: AuthService) {}

  ngOnInit(): void {
    this.loadOrders(0);
    this.api.getCustomers('', 0, 100).subscribe((res) => this.allCustomers.set(res.content));
    this.api.getProducts({ page: 0, size: 100 }).subscribe((res) => this.allProducts.set(res.content));
  }

  canManageSales(): boolean {
    return this.auth.hasAnyRole('ADMIN', 'SALES_MANAGER');
  }

  switchTab(t: 'orders' | 'customers'): void {
    this.tab.set(t);
    if (t === 'orders') this.loadOrders(0);
    else this.loadCustomers(0);
  }

  loadOrders(page: number): void {
    this.api.getSalesOrders(this.orderSearch, this.orderStatus, page, 8).subscribe({
      next: (res) => this.ordersPage.set(res),
      error: (err) => this.notify(err?.error?.message || 'Could not load sales orders.', 'error')
    });
  }

  loadCustomers(page: number): void {
    this.api.getCustomers(this.customerSearch, page, 8).subscribe({
      next: (res) => this.customersPage.set(res),
      error: (err) => this.notify(err?.error?.message || 'Could not load customers.', 'error')
    });
  }

  viewOrder(id: number): void {
    this.api.getSalesOrder(id).subscribe((d) => this.selectedSo.set(d));
  }

  openSoModal(): void {
    const firstProd = this.allProducts()[0];
    this.soForm = {
      customerId: this.allCustomers()[0]?.id ?? null,
      taxRatePercent: 10,
      notes: '',
      items: firstProd ? [{ productId: firstProd.id, quantity: 1 }] : []
    };
    this.soModalOpen.set(true);
  }

  addSoLine(): void {
    const prod = this.allProducts()[0];
    if (prod) this.soForm.items.push({ productId: prod.id, quantity: 1 });
  }

  lineSubtotal(line: any): number {
    const p = this.allProducts().find((x) => x.id === Number(line.productId));
    return p ? p.unitPrice * Number(line.quantity || 0) : 0;
  }

  estimateSubtotal(): number {
    return this.soForm.items.reduce((sum: number, l: any) => sum + this.lineSubtotal(l), 0);
  }

  estimateTax(): number {
    return this.estimateSubtotal() * (Number(this.soForm.taxRatePercent || 0) / 100);
  }

  createSo(): void {
    this.api.createSalesOrder(this.soForm).subscribe({
      next: (created) => {
        this.soModalOpen.set(false);
        this.notify(`Sales order ${created.soNumber} created.`, 'success');
        this.loadOrders(0);
      },
      error: (err) => this.notify(err?.error?.message || 'Could not create sales order.', 'error')
    });
  }

  confirmSo(id: number): void {
    this.api.confirmSalesOrder(id).subscribe({
      next: (so) => {
        this.selectedSo.set(so);
        this.notify(`Order ${so.soNumber} confirmed and stock allocated atomically.`, 'success');
        this.loadOrders(this.ordersPage()?.page ?? 0);
        this.api.getProducts({ page: 0, size: 100 }).subscribe((res) => this.allProducts.set(res.content));
      },
      error: (err) => this.notify(err?.error?.message || 'Insufficient stock — transaction rolled back.', 'error')
    });
  }

  shipSo(id: number): void {
    this.api.shipSalesOrder(id).subscribe({
      next: (so) => {
        this.selectedSo.set(so);
        this.notify(`Order ${so.soNumber} marked as shipped.`, 'success');
        this.loadOrders(this.ordersPage()?.page ?? 0);
      },
      error: (err) => this.notify(err?.error?.message || 'Could not ship order.', 'error')
    });
  }

  deliverSo(id: number): void {
    this.api.deliverSalesOrder(id).subscribe({
      next: (so) => {
        this.selectedSo.set(so);
        this.notify(`Order ${so.soNumber} marked as delivered.`, 'success');
        this.loadOrders(this.ordersPage()?.page ?? 0);
      },
      error: (err) => this.notify(err?.error?.message || 'Could not deliver order.', 'error')
    });
  }

  cancelSo(id: number): void {
    this.api.cancelSalesOrder(id).subscribe({
      next: (so) => {
        this.selectedSo.set(so);
        this.notify(`Order ${so.soNumber} cancelled.`, 'success');
        this.loadOrders(this.ordersPage()?.page ?? 0);
        this.api.getProducts({ page: 0, size: 100 }).subscribe((res) => this.allProducts.set(res.content));
      },
      error: (err) => this.notify(err?.error?.message || 'Could not cancel order.', 'error')
    });
  }

  openCustomerModal(): void {
    this.customerForm = { code: '', name: '', contactName: '', email: '', phone: '', address: '' };
    this.customerModalOpen.set(true);
  }

  saveCustomer(): void {
    this.api.createCustomer(this.customerForm).subscribe({
      next: () => {
        this.customerModalOpen.set(false);
        this.notify('Customer added.', 'success');
        this.api.getCustomers('', 0, 100).subscribe((res) => this.allCustomers.set(res.content));
        if (this.tab() === 'customers') this.loadCustomers(0);
      },
      error: (err) => this.notify(err?.error?.message || 'Could not create customer.', 'error')
    });
  }

  statusClass(status: string): string {
    if (status === 'DELIVERED') return 'badge-success';
    if (status === 'CONFIRMED' || status === 'SHIPPED') return 'badge-info';
    if (status === 'CANCELLED') return 'badge-danger';
    return 'badge-warning';
  }

  private notify(msg: string, type: 'success' | 'error'): void {
    this.feedback.set(msg);
    this.feedbackType.set(type);
  }
}
