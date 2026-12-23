import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ErpApiService } from '../../core/erp-api.service';
import { AuthService } from '../../core/auth.service';
import { PageResponse, Product, PurchaseOrderDetail, PurchaseOrderSummary, Supplier } from '../../core/models';

@Component({
  selector: 'app-purchases',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-header">
      <div>
        <h1>Procurement & Purchase Orders</h1>
        <p>Manage suppliers and execute transactional purchase receiving that atomically increments stock and updates the audit ledger.</p>
      </div>
      <div class="header-actions">
        @if (canManagePO()) {
          <button type="button" class="btn btn-secondary" (click)="openSupplierModal()">+ Supplier</button>
          <button type="button" class="btn btn-primary" (click)="openPoModal()">+ New Purchase Order</button>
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
      <button type="button" class="tab-btn" [class.active]="tab() === 'orders'" (click)="switchTab('orders')">Purchase Orders</button>
      <button type="button" class="tab-btn" [class.active]="tab() === 'suppliers'" (click)="switchTab('suppliers')">Suppliers</button>
    </div>

    @if (tab() === 'orders') {
      <div class="card">
        <div class="toolbar">
          <input class="input" [(ngModel)]="orderSearch" (keyup.enter)="loadOrders(0)" placeholder="Search by PO number or supplier...">
          <select class="select" [(ngModel)]="orderStatus" (change)="loadOrders(0)">
            <option value="">All Statuses</option>
            <option value="DRAFT">Draft</option>
            <option value="ORDERED">Ordered</option>
            <option value="RECEIVED">Received</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
          <button type="button" class="btn btn-primary" (click)="loadOrders(0)">Search</button>
        </div>

        @if (ordersPage(); as page) {
          @if (page.content.length === 0) {
            <div class="empty-state"><strong>No purchase orders match your filter</strong></div>
          } @else {
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>PO Number</th>
                    <th>Supplier</th>
                    <th>Order Date</th>
                    <th>Expected</th>
                    <th class="num">Items</th>
                    <th class="num">Total</th>
                    <th>Status</th>
                    <th class="num">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  @for (po of page.content; track po.id) {
                    <tr>
                      <td class="mono cell-primary">{{ po.poNumber }}</td>
                      <td>{{ po.supplierName }}</td>
                      <td class="mono">{{ po.orderDate }}</td>
                      <td class="mono cell-sub">{{ po.expectedDate || '—' }}</td>
                      <td class="num mono">{{ po.itemCount }}</td>
                      <td class="num mono" style="font-weight: 600;">{{ po.totalAmount | currency:'USD' }}</td>
                      <td><span class="badge" [ngClass]="statusClass(po.status)">{{ po.status }}</span></td>
                      <td>
                        <div class="row-actions">
                          <button type="button" class="btn btn-sm btn-secondary" (click)="viewOrder(po.id)">View</button>
                          @if (po.status === 'DRAFT' && canManagePO()) {
                            <button type="button" class="btn btn-sm btn-primary" (click)="submitPo(po.id)">Submit</button>
                          }
                          @if (po.status === 'ORDERED') {
                            <button type="button" class="btn btn-sm btn-success" (click)="receivePo(po.id)">Receive</button>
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

    @if (tab() === 'suppliers') {
      <div class="card">
        <div class="toolbar">
          <input class="input" [(ngModel)]="supplierSearch" (keyup.enter)="loadSuppliers(0)" placeholder="Search suppliers...">
          <button type="button" class="btn btn-primary" (click)="loadSuppliers(0)">Search</button>
        </div>
        @if (suppliersPage(); as page) {
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Code</th><th>Supplier</th><th>Contact</th><th>Phone</th><th>Status</th></tr></thead>
              <tbody>
                @for (s of page.content; track s.id) {
                  <tr>
                    <td class="mono">{{ s.code }}</td>
                    <td><div class="cell-primary">{{ s.name }}</div><div class="cell-sub">{{ s.address || '—' }}</div></td>
                    <td><div>{{ s.contactName || '—' }}</div><div class="cell-sub">{{ s.email }}</div></td>
                    <td class="mono">{{ s.phone || '—' }}</td>
                    <td><span class="badge" [ngClass]="s.active ? 'badge-success' : 'badge-neutral'">{{ s.active ? 'ACTIVE' : 'INACTIVE' }}</span></td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <div class="pagination">
            <span>Showing {{ page.content.length }} of {{ page.totalElements }} suppliers</span>
            <div class="pagination-controls">
              <button type="button" class="btn btn-sm btn-secondary" [disabled]="page.first" (click)="loadSuppliers(page.page - 1)">Previous</button>
              <button type="button" class="btn btn-sm btn-secondary" [disabled]="page.last" (click)="loadSuppliers(page.page + 1)">Next</button>
            </div>
          </div>
        }
      </div>
    }

    <!-- Create PO Modal -->
    @if (poModalOpen()) {
      <div class="modal-backdrop" (click)="poModalOpen.set(false)">
        <div class="modal-dialog modal-lg" (click)="$event.stopPropagation()">
          <div class="modal-header"><h3>New Purchase Order</h3><button type="button" class="btn btn-sm btn-ghost" (click)="poModalOpen.set(false)">✕</button></div>
          <form (ngSubmit)="createPo()">
            <div class="modal-body" style="display:flex;flex-direction:column;gap:16px;">
              <div class="form-grid">
                <div class="form-field">
                  <label>Supplier *</label>
                  <select class="select" name="supplierId" [(ngModel)]="poForm.supplierId" required>
                    @for (s of allSuppliers(); track s.id) { <option [ngValue]="s.id">{{ s.name }}</option> }
                  </select>
                </div>
                <div class="form-field">
                  <label>Expected Delivery Date</label>
                  <input class="input" type="date" name="expectedDate" [(ngModel)]="poForm.expectedDate">
                </div>
                <div class="form-field full">
                  <label>Notes</label>
                  <input class="input" name="notes" [(ngModel)]="poForm.notes" placeholder="e.g. Q1 warehouse restock">
                </div>
              </div>

              <div>
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                  <strong>Line Items</strong>
                  <button type="button" class="btn btn-sm btn-secondary" (click)="addPoLine()">+ Add Line</button>
                </div>
                @for (line of poForm.items; track $index) {
                  <div class="line-row">
                    <select class="select" [(ngModel)]="line.productId" [name]="'prod_' + $index" (change)="syncLineCost(line)" required>
                      @for (p of allProducts(); track p.id) {
                        <option [ngValue]="p.id">{{ p.sku }} — {{ p.name }} (Stock: {{ p.stockQuantity }})</option>
                      }
                    </select>
                    <input class="input mono" type="number" min="1" [(ngModel)]="line.quantity" [name]="'qty_' + $index" placeholder="Qty" required>
                    <input class="input mono" type="number" step="0.01" min="0" [(ngModel)]="line.unitCost" [name]="'cost_' + $index" placeholder="Unit Cost" required>
                    <button type="button" class="btn btn-sm btn-danger" [disabled]="poForm.items.length <= 1" (click)="poForm.items.splice($index, 1)">✕</button>
                  </div>
                }
                <div style="text-align:right;margin-top:10px;font-weight:600;" class="mono">
                  Estimated Total: {{ estimatePoTotal() | currency:'USD' }}
                </div>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" (click)="poModalOpen.set(false)">Cancel</button>
              <button type="submit" class="btn btn-primary">Create Draft PO</button>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- PO Detail Modal -->
    @if (selectedPo(); as detail) {
      <div class="modal-backdrop" (click)="selectedPo.set(null)">
        <div class="modal-dialog modal-lg" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <div>
              <h3>{{ detail.poNumber }}</h3>
              <span class="cell-sub">Supplier: {{ detail.supplierName }} · Created by {{ detail.createdByUsername }}</span>
            </div>
            <span class="badge" [ngClass]="statusClass(detail.status)">{{ detail.status }}</span>
          </div>
          <div class="modal-body">
            <div class="table-wrap" style="border:1px solid var(--border-color);border-radius:var(--radius-sm);">
              <table class="data-table">
                <thead><tr><th>SKU</th><th>Product</th><th class="num">Qty</th><th class="num">Unit Cost</th><th class="num">Line Total</th></tr></thead>
                <tbody>
                  @for (i of detail.items; track i.id) {
                    <tr>
                      <td class="mono">{{ i.productSku }}</td>
                      <td>{{ i.productName }}</td>
                      <td class="num mono">{{ i.quantity }}</td>
                      <td class="num mono">{{ i.unitCost | currency:'USD' }}</td>
                      <td class="num mono" style="font-weight:600;">{{ i.lineTotal | currency:'USD' }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
            <div style="display:flex;justify-content:space-between;margin-top:14px;align-items:center;">
              <div class="cell-sub">{{ detail.notes || 'No notes' }}</div>
              <div style="font-size:16px;font-weight:700;" class="mono">Total: {{ detail.totalAmount | currency:'USD' }}</div>
            </div>
          </div>
          <div class="modal-footer">
            @if ((detail.status === 'DRAFT' || detail.status === 'ORDERED') && canManagePO()) {
              <button type="button" class="btn btn-danger" (click)="cancelPo(detail.id)">Cancel PO</button>
            }
            @if (detail.status === 'DRAFT' && canManagePO()) {
              <button type="button" class="btn btn-primary" (click)="submitPo(detail.id)">Submit Order</button>
            }
            @if (detail.status === 'ORDERED') {
              <button type="button" class="btn btn-success" (click)="receivePo(detail.id)">Receive & Update Stock</button>
            }
            <button type="button" class="btn btn-secondary" (click)="selectedPo.set(null)">Close</button>
          </div>
        </div>
      </div>
    }

    <!-- Supplier Modal -->
    @if (supplierModalOpen()) {
      <div class="modal-backdrop" (click)="supplierModalOpen.set(false)">
        <div class="modal-dialog" (click)="$event.stopPropagation()">
          <div class="modal-header"><h3>New Supplier</h3><button type="button" class="btn btn-sm btn-ghost" (click)="supplierModalOpen.set(false)">✕</button></div>
          <form (ngSubmit)="saveSupplier()">
            <div class="modal-body form-grid">
              <div class="form-field"><label>Code *</label><input class="input mono" name="supCode" [(ngModel)]="supplierForm.code" required placeholder="SUP-005"></div>
              <div class="form-field"><label>Company Name *</label><input class="input" name="supName" [(ngModel)]="supplierForm.name" required></div>
              <div class="form-field"><label>Contact Name</label><input class="input" name="supContact" [(ngModel)]="supplierForm.contactName"></div>
              <div class="form-field"><label>Email *</label><input class="input" type="email" name="supEmail" [(ngModel)]="supplierForm.email" required></div>
              <div class="form-field"><label>Phone</label><input class="input" name="supPhone" [(ngModel)]="supplierForm.phone"></div>
              <div class="form-field full"><label>Address</label><input class="input" name="supAddr" [(ngModel)]="supplierForm.address"></div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" (click)="supplierModalOpen.set(false)">Cancel</button>
              <button type="submit" class="btn btn-primary">Create Supplier</button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [`
    .line-row { display: grid; grid-template-columns: 1fr 90px 120px auto; gap: 8px; margin-bottom: 8px; align-items: center; }
    @media (max-width: 640px) { .line-row { grid-template-columns: 1fr 1fr; } }
  `]
})
export class PurchasesComponent implements OnInit {
  tab = signal<'orders' | 'suppliers'>('orders');
  ordersPage = signal<PageResponse<PurchaseOrderSummary> | null>(null);
  suppliersPage = signal<PageResponse<Supplier> | null>(null);
  allSuppliers = signal<Supplier[]>([]);
  allProducts = signal<Product[]>([]);
  selectedPo = signal<PurchaseOrderDetail | null>(null);

  orderSearch = '';
  orderStatus = '';
  supplierSearch = '';

  feedback = signal('');
  feedbackType = signal<'success' | 'error'>('success');

  poModalOpen = signal(false);
  poForm: any = { supplierId: null, expectedDate: '', notes: '', items: [] };

  supplierModalOpen = signal(false);
  supplierForm = { code: '', name: '', contactName: '', email: '', phone: '', address: '' };

  constructor(private api: ErpApiService, private auth: AuthService) {}

  ngOnInit(): void {
    this.loadOrders(0);
    this.api.getSuppliers('', 0, 100).subscribe((res) => this.allSuppliers.set(res.content));
    this.api.getProducts({ page: 0, size: 100 }).subscribe((res) => this.allProducts.set(res.content));
  }

  canManagePO(): boolean {
    return this.auth.hasAnyRole('ADMIN', 'PURCHASE_MANAGER');
  }

  switchTab(t: 'orders' | 'suppliers'): void {
    this.tab.set(t);
    if (t === 'orders') this.loadOrders(0);
    else this.loadSuppliers(0);
  }

  loadOrders(page: number): void {
    this.api.getPurchaseOrders(this.orderSearch, this.orderStatus, page, 8).subscribe({
      next: (res) => this.ordersPage.set(res),
      error: (err) => this.notify(err?.error?.message || 'Could not load purchase orders.', 'error')
    });
  }

  loadSuppliers(page: number): void {
    this.api.getSuppliers(this.supplierSearch, page, 8).subscribe({
      next: (res) => this.suppliersPage.set(res),
      error: (err) => this.notify(err?.error?.message || 'Could not load suppliers.', 'error')
    });
  }

  viewOrder(id: number): void {
    this.api.getPurchaseOrder(id).subscribe((d) => this.selectedPo.set(d));
  }

  openPoModal(): void {
    const firstProd = this.allProducts()[0];
    this.poForm = {
      supplierId: this.allSuppliers()[0]?.id ?? null,
      expectedDate: '',
      notes: '',
      items: firstProd ? [{ productId: firstProd.id, quantity: 10, unitCost: firstProd.costPrice }] : []
    };
    this.poModalOpen.set(true);
  }

  addPoLine(): void {
    const prod = this.allProducts()[0];
    if (prod) this.poForm.items.push({ productId: prod.id, quantity: 10, unitCost: prod.costPrice });
  }

  syncLineCost(line: any): void {
    const found = this.allProducts().find((p) => p.id === Number(line.productId));
    if (found) line.unitCost = found.costPrice;
  }

  estimatePoTotal(): number {
    return this.poForm.items.reduce((sum: number, i: any) => sum + Number(i.quantity || 0) * Number(i.unitCost || 0), 0);
  }

  createPo(): void {
    this.api.createPurchaseOrder(this.poForm).subscribe({
      next: (created) => {
        this.poModalOpen.set(false);
        this.notify(`Purchase order ${created.poNumber} created.`, 'success');
        this.loadOrders(0);
      },
      error: (err) => this.notify(err?.error?.message || 'Could not create PO.', 'error')
    });
  }

  submitPo(id: number): void {
    this.api.submitPurchaseOrder(id).subscribe({
      next: (po) => {
        this.selectedPo.set(po);
        this.notify(`PO ${po.poNumber} submitted to supplier.`, 'success');
        this.loadOrders(this.ordersPage()?.page ?? 0);
      },
      error: (err) => this.notify(err?.error?.message || 'Could not submit PO.', 'error')
    });
  }

  receivePo(id: number): void {
    this.api.receivePurchaseOrder(id).subscribe({
      next: (po) => {
        this.selectedPo.set(po);
        this.notify(`PO ${po.poNumber} received! Inventory stock incremented atomically.`, 'success');
        this.loadOrders(this.ordersPage()?.page ?? 0);
        this.api.getProducts({ page: 0, size: 100 }).subscribe((res) => this.allProducts.set(res.content));
      },
      error: (err) => this.notify(err?.error?.message || 'Could not receive PO.', 'error')
    });
  }

  cancelPo(id: number): void {
    this.api.cancelPurchaseOrder(id).subscribe({
      next: (po) => {
        this.selectedPo.set(po);
        this.notify(`PO ${po.poNumber} cancelled.`, 'success');
        this.loadOrders(this.ordersPage()?.page ?? 0);
      },
      error: (err) => this.notify(err?.error?.message || 'Could not cancel PO.', 'error')
    });
  }

  openSupplierModal(): void {
    this.supplierForm = { code: '', name: '', contactName: '', email: '', phone: '', address: '' };
    this.supplierModalOpen.set(true);
  }

  saveSupplier(): void {
    this.api.createSupplier(this.supplierForm).subscribe({
      next: () => {
        this.supplierModalOpen.set(false);
        this.notify('Supplier added.', 'success');
        this.api.getSuppliers('', 0, 100).subscribe((res) => this.allSuppliers.set(res.content));
        if (this.tab() === 'suppliers') this.loadSuppliers(0);
      },
      error: (err) => this.notify(err?.error?.message || 'Could not create supplier.', 'error')
    });
  }

  statusClass(status: string): string {
    if (status === 'RECEIVED') return 'badge-success';
    if (status === 'ORDERED') return 'badge-info';
    if (status === 'CANCELLED') return 'badge-danger';
    return 'badge-neutral';
  }

  private notify(msg: string, type: 'success' | 'error'): void {
    this.feedback.set(msg);
    this.feedbackType.set(type);
  }
}
