import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ErpApiService } from '../../core/erp-api.service';
import { AuthService } from '../../core/auth.service';
import { Category, InventoryMovement, PageResponse, Product, Warehouse } from '../../core/models';

@Component({
  selector: 'app-inventory',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-header">
      <div>
        <h1>Inventory Management</h1>
        <p>Track SKUs across warehouses, monitor low-stock thresholds, adjust quantities atomically, and audit stock movements.</p>
      </div>
      <div class="header-actions">
        @if (canEdit()) {
          <button type="button" class="btn btn-secondary" (click)="openCategoryModal()">+ Category</button>
          <button type="button" class="btn btn-secondary" (click)="openWarehouseModal()">+ Warehouse</button>
          <button type="button" class="btn btn-primary" (click)="openProductModal()">+ New Product</button>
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
      <button type="button" class="tab-btn" [class.active]="tab() === 'products'" (click)="switchTab('products')">Products Catalog</button>
      <button type="button" class="tab-btn" [class.active]="tab() === 'movements'" (click)="switchTab('movements')">Stock Movement Ledger</button>
      <button type="button" class="tab-btn" [class.active]="tab() === 'setup'" (click)="switchTab('setup')">Categories & Warehouses</button>
    </div>

    @if (tab() === 'products') {
      <div class="card">
        <div class="toolbar">
          <input class="input" [(ngModel)]="search" (keyup.enter)="loadProducts(0)" placeholder="Search by SKU or product name...">
          <select class="select" [(ngModel)]="selectedCategoryId" (change)="loadProducts(0)">
            <option [ngValue]="null">All Categories</option>
            @for (c of categories(); track c.id) {
              <option [ngValue]="c.id">{{ c.name }}</option>
            }
          </select>
          <select class="select" [(ngModel)]="selectedWarehouseId" (change)="loadProducts(0)">
            <option [ngValue]="null">All Warehouses</option>
            @for (w of warehouses(); track w.id) {
              <option [ngValue]="w.id">{{ w.code }} — {{ w.name }}</option>
            }
          </select>
          <button type="button" class="toggle-chip" [class.active]="lowStockOnly" (click)="toggleLowStock()">
            Low Stock Only
          </button>
          <button type="button" class="btn btn-primary" (click)="loadProducts(0)">Search</button>
        </div>

        @if (productsPage(); as page) {
          @if (page.content.length === 0) {
            <div class="empty-state">
              <strong>No matching products found</strong>
              <span>Try adjusting your search query or filters.</span>
            </div>
          } @else {
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Warehouse</th>
                    <th class="num">Unit Price</th>
                    <th class="num">On Hand</th>
                    <th class="num">Reorder</th>
                    <th>Status</th>
                    @if (canEdit()) {
                      <th class="num">Actions</th>
                    }
                  </tr>
                </thead>
                <tbody>
                  @for (p of page.content; track p.id) {
                    <tr>
                      <td>
                        <div class="cell-primary">{{ p.name }}</div>
                        <div class="cell-sub mono">{{ p.sku }}</div>
                      </td>
                      <td>{{ p.categoryName }}</td>
                      <td>
                        <div class="mono">{{ p.warehouseCode }}</div>
                        <div class="cell-sub">{{ p.warehouseName }}</div>
                      </td>
                      <td class="num mono">{{ p.unitPrice | currency:'USD' }}</td>
                      <td class="num mono" style="font-weight: 600;" [style.color]="p.stockQuantity === 0 ? 'var(--danger)' : (p.lowStock ? 'var(--warning)' : 'var(--text-primary)')">
                        {{ p.stockQuantity }} {{ p.unitOfMeasure }}
                      </td>
                      <td class="num mono">{{ p.reorderLevel }}</td>
                      <td>
                        <span class="badge" [ngClass]="severityClass(p.alertSeverity)">
                          {{ p.alertSeverity }}
                        </span>
                      </td>
                      @if (canEdit()) {
                        <td>
                          <div class="row-actions">
                            <button type="button" class="btn btn-sm btn-secondary" (click)="openAdjustModal(p)">Adjust</button>
                            <button type="button" class="btn btn-sm btn-ghost" (click)="openProductModal(p)">Edit</button>
                          </div>
                        </td>
                      }
                    </tr>
                  }
                </tbody>
              </table>
            </div>

            <div class="pagination">
              <span>Showing {{ page.content.length }} of {{ page.totalElements }} products (Page {{ page.page + 1 }} of {{ page.totalPages || 1 }})</span>
              <div class="pagination-controls">
                <button type="button" class="btn btn-sm btn-secondary" [disabled]="page.first" (click)="loadProducts(page.page - 1)">Previous</button>
                <button type="button" class="btn btn-sm btn-secondary" [disabled]="page.last" (click)="loadProducts(page.page + 1)">Next</button>
              </div>
            </div>
          }
        }
      </div>
    }

    @if (tab() === 'movements') {
      <div class="card">
        <div class="toolbar">
          <select class="select" [(ngModel)]="movementTypeFilter" (change)="loadMovements(0)">
            <option value="">All Movement Types</option>
            <option value="PURCHASE_IN">Purchase In</option>
            <option value="SALE_OUT">Sale Out</option>
            <option value="SALE_RETURN_IN">Sale Return In</option>
            <option value="ADJUSTMENT_IN">Adjustment In</option>
            <option value="ADJUSTMENT_OUT">Adjustment Out</option>
          </select>
          <button type="button" class="btn btn-secondary" (click)="loadMovements(0)">Refresh</button>
        </div>
        @if (movementsPage(); as page) {
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Product</th>
                  <th>Type</th>
                  <th class="num">Delta</th>
                  <th class="num">Balance After</th>
                  <th>Reference</th>
                  <th>Notes / Actor</th>
                </tr>
              </thead>
              <tbody>
                @for (m of page.content; track m.id) {
                  <tr>
                    <td class="mono cell-sub">{{ m.createdAt | date:'short' }}</td>
                    <td>
                      <div class="cell-primary">{{ m.productName }}</div>
                      <div class="cell-sub mono">{{ m.productSku }}</div>
                    </td>
                    <td><span class="badge" [ngClass]="m.quantityDelta >= 0 ? 'badge-success' : 'badge-info'">{{ m.movementType.replace('_', ' ') }}</span></td>
                    <td class="num mono" style="font-weight: 600;" [style.color]="m.quantityDelta >= 0 ? 'var(--success)' : 'var(--danger)'">
                      {{ m.quantityDelta > 0 ? '+' : '' }}{{ m.quantityDelta }}
                    </td>
                    <td class="num mono">{{ m.balanceAfter }}</td>
                    <td>
                      <div class="mono">{{ m.referenceId || '—' }}</div>
                      <div class="cell-sub">{{ m.referenceType }}</div>
                    </td>
                    <td>
                      <div>{{ m.notes || '—' }}</div>
                      <div class="cell-sub">by {{ m.createdByUsername }}</div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <div class="pagination">
            <span>Showing {{ page.content.length }} of {{ page.totalElements }} entries</span>
            <div class="pagination-controls">
              <button type="button" class="btn btn-sm btn-secondary" [disabled]="page.first" (click)="loadMovements(page.page - 1)">Previous</button>
              <button type="button" class="btn btn-sm btn-secondary" [disabled]="page.last" (click)="loadMovements(page.page + 1)">Next</button>
            </div>
          </div>
        }
      </div>
    }

    @if (tab() === 'setup') {
      <div class="setup-grid">
        <div class="card">
          <div class="card-header">
            <div class="card-title">Categories ({{ categories().length }})</div>
            @if (canEdit()) {
              <button type="button" class="btn btn-sm btn-primary" (click)="openCategoryModal()">+ Add</button>
            }
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Name</th><th>Description</th></tr></thead>
              <tbody>
                @for (c of categories(); track c.id) {
                  <tr><td class="cell-primary">{{ c.name }}</td><td class="cell-sub">{{ c.description || '—' }}</td></tr>
                }
              </tbody>
            </table>
          </div>
        </div>
        <div class="card">
          <div class="card-header">
            <div class="card-title">Warehouses ({{ warehouses().length }})</div>
            @if (canEdit()) {
              <button type="button" class="btn btn-sm btn-primary" (click)="openWarehouseModal()">+ Add</button>
            }
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Code</th><th>Name / Location</th><th class="num">Capacity</th></tr></thead>
              <tbody>
                @for (w of warehouses(); track w.id) {
                  <tr>
                    <td class="mono">{{ w.code }}</td>
                    <td><div class="cell-primary">{{ w.name }}</div><div class="cell-sub">{{ w.location }}</div></td>
                    <td class="num mono">{{ w.capacity | number }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    }

    <!-- Product Modal -->
    @if (productModalOpen()) {
      <div class="modal-backdrop" (click)="productModalOpen.set(false)">
        <div class="modal-dialog modal-lg" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>{{ editingProductId ? 'Edit Product' : 'New Product' }}</h3>
            <button type="button" class="btn btn-sm btn-ghost" (click)="productModalOpen.set(false)">✕</button>
          </div>
          <form (ngSubmit)="saveProduct()">
            <div class="modal-body form-grid">
              <div class="form-field">
                <label>SKU *</label>
                <input class="input mono" name="sku" [(ngModel)]="productForm.sku" required placeholder="ELC-NEW-001">
              </div>
              <div class="form-field">
                <label>Product Name *</label>
                <input class="input" name="name" [(ngModel)]="productForm.name" required>
              </div>
              <div class="form-field">
                <label>Category *</label>
                <select class="select" name="categoryId" [(ngModel)]="productForm.categoryId" required>
                  @for (c of categories(); track c.id) { <option [ngValue]="c.id">{{ c.name }}</option> }
                </select>
              </div>
              <div class="form-field">
                <label>Warehouse *</label>
                <select class="select" name="warehouseId" [(ngModel)]="productForm.warehouseId" required>
                  @for (w of warehouses(); track w.id) { <option [ngValue]="w.id">{{ w.code }} — {{ w.name }}</option> }
                </select>
              </div>
              <div class="form-field">
                <label>Selling Unit Price *</label>
                <input class="input" type="number" step="0.01" min="0" name="unitPrice" [(ngModel)]="productForm.unitPrice" required>
              </div>
              <div class="form-field">
                <label>Cost Price *</label>
                <input class="input" type="number" step="0.01" min="0" name="costPrice" [(ngModel)]="productForm.costPrice" required>
              </div>
              @if (!editingProductId) {
                <div class="form-field">
                  <label>Opening Stock</label>
                  <input class="input" type="number" min="0" name="initialStock" [(ngModel)]="productForm.initialStock">
                </div>
              }
              <div class="form-field">
                <label>Reorder Threshold *</label>
                <input class="input" type="number" min="0" name="reorderLevel" [(ngModel)]="productForm.reorderLevel" required>
              </div>
              <div class="form-field">
                <label>Unit of Measure *</label>
                <input class="input" name="unitOfMeasure" [(ngModel)]="productForm.unitOfMeasure" required placeholder="UNIT / PACK / ROLL">
              </div>
              <div class="form-field full">
                <label>Description</label>
                <input class="input" name="description" [(ngModel)]="productForm.description">
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" (click)="productModalOpen.set(false)">Cancel</button>
              <button type="submit" class="btn btn-primary">{{ editingProductId ? 'Save Changes' : 'Create Product' }}</button>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- Adjust Stock Modal -->
    @if (adjustModalProduct(); as prod) {
      <div class="modal-backdrop" (click)="adjustModalProduct.set(null)">
        <div class="modal-dialog" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>Adjust Stock — {{ prod.sku }}</h3>
            <button type="button" class="btn btn-sm btn-ghost" (click)="adjustModalProduct.set(null)">✕</button>
          </div>
          <form (ngSubmit)="submitAdjustment()">
            <div class="modal-body" style="display:flex;flex-direction:column;gap:14px;">
              <div class="alert alert-warning" style="margin:0;">
                <span>Current stock for <strong>{{ prod.name }}</strong>: <span class="mono">{{ prod.stockQuantity }} {{ prod.unitOfMeasure }}</span></span>
              </div>
              <div class="form-field">
                <label>Quantity Delta (+ to add, - to deduct)</label>
                <input class="input mono" type="number" name="delta" [(ngModel)]="adjustDelta" required>
              </div>
              <div class="form-field">
                <label>Audit Reason *</label>
                <input class="input" name="reason" [(ngModel)]="adjustReason" required placeholder="e.g. Cycle count reconciliation, damaged goods">
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" (click)="adjustModalProduct.set(null)">Cancel</button>
              <button type="submit" class="btn btn-primary">Apply Adjustment</button>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- Category Modal -->
    @if (categoryModalOpen()) {
      <div class="modal-backdrop" (click)="categoryModalOpen.set(false)">
        <div class="modal-dialog" (click)="$event.stopPropagation()">
          <div class="modal-header"><h3>New Category</h3><button type="button" class="btn btn-sm btn-ghost" (click)="categoryModalOpen.set(false)">✕</button></div>
          <form (ngSubmit)="saveCategory()">
            <div class="modal-body" style="display:flex;flex-direction:column;gap:14px;">
              <div class="form-field"><label>Name *</label><input class="input" name="catName" [(ngModel)]="categoryForm.name" required></div>
              <div class="form-field"><label>Description</label><input class="input" name="catDesc" [(ngModel)]="categoryForm.description"></div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" (click)="categoryModalOpen.set(false)">Cancel</button>
              <button type="submit" class="btn btn-primary">Create Category</button>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- Warehouse Modal -->
    @if (warehouseModalOpen()) {
      <div class="modal-backdrop" (click)="warehouseModalOpen.set(false)">
        <div class="modal-dialog" (click)="$event.stopPropagation()">
          <div class="modal-header"><h3>New Warehouse</h3><button type="button" class="btn btn-sm btn-ghost" (click)="warehouseModalOpen.set(false)">✕</button></div>
          <form (ngSubmit)="saveWarehouse()">
            <div class="modal-body form-grid">
              <div class="form-field"><label>Code *</label><input class="input mono" name="whCode" [(ngModel)]="warehouseForm.code" required placeholder="WH-HYD-01"></div>
              <div class="form-field"><label>Capacity *</label><input class="input" type="number" min="1" name="whCap" [(ngModel)]="warehouseForm.capacity" required></div>
              <div class="form-field full"><label>Name *</label><input class="input" name="whName" [(ngModel)]="warehouseForm.name" required></div>
              <div class="form-field full"><label>Location *</label><input class="input" name="whLoc" [(ngModel)]="warehouseForm.location" required></div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" (click)="warehouseModalOpen.set(false)">Cancel</button>
              <button type="submit" class="btn btn-primary">Create Warehouse</button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [`
    .setup-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
    @media (max-width: 900px) { .setup-grid { grid-template-columns: 1fr; } }
  `]
})
export class InventoryComponent implements OnInit {
  tab = signal<'products' | 'movements' | 'setup'>('products');
  categories = signal<Category[]>([]);
  warehouses = signal<Warehouse[]>([]);
  productsPage = signal<PageResponse<Product> | null>(null);
  movementsPage = signal<PageResponse<InventoryMovement> | null>(null);

  search = '';
  selectedCategoryId: number | null = null;
  selectedWarehouseId: number | null = null;
  lowStockOnly = false;
  movementTypeFilter = '';

  feedback = signal('');
  feedbackType = signal<'success' | 'error'>('success');

  productModalOpen = signal(false);
  editingProductId: number | null = null;
  productForm: any = {};

  adjustModalProduct = signal<Product | null>(null);
  adjustDelta = 10;
  adjustReason = '';

  categoryModalOpen = signal(false);
  categoryForm = { name: '', description: '' };

  warehouseModalOpen = signal(false);
  warehouseForm = { code: '', name: '', location: '', capacity: 5000 };

  constructor(
    private api: ErpApiService,
    private auth: AuthService,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      if (params['lowStock'] === 'true') this.lowStockOnly = true;
      if (params['tab'] === 'movements') this.tab.set('movements');
      this.loadLookups();
      this.loadProducts(0);
      if (this.tab() === 'movements') this.loadMovements(0);
    });
  }

  canEdit(): boolean {
    return this.auth.hasAnyRole('ADMIN', 'INVENTORY_MANAGER');
  }

  switchTab(t: 'products' | 'movements' | 'setup'): void {
    this.tab.set(t);
    if (t === 'movements') this.loadMovements(0);
    if (t === 'products') this.loadProducts(0);
  }

  toggleLowStock(): void {
    this.lowStockOnly = !this.lowStockOnly;
    this.loadProducts(0);
  }

  loadLookups(): void {
    this.api.getCategories().subscribe((c) => this.categories.set(c));
    this.api.getWarehouses().subscribe((w) => this.warehouses.set(w));
  }

  loadProducts(page: number): void {
    this.api.getProducts({
      q: this.search,
      categoryId: this.selectedCategoryId,
      warehouseId: this.selectedWarehouseId,
      lowStockOnly: this.lowStockOnly,
      page,
      size: 8
    }).subscribe({
      next: (res) => this.productsPage.set(res),
      error: (err) => this.notify(err?.error?.message || 'Could not load products.', 'error')
    });
  }

  loadMovements(page: number): void {
    this.api.getMovements({ type: this.movementTypeFilter, page, size: 12 }).subscribe({
      next: (res) => this.movementsPage.set(res),
      error: (err) => this.notify(err?.error?.message || 'Could not load movements.', 'error')
    });
  }

  openProductModal(p?: Product): void {
    this.editingProductId = p ? p.id : null;
    this.productForm = p
      ? {
          sku: p.sku, name: p.name, description: p.description || '',
          categoryId: p.categoryId, warehouseId: p.warehouseId,
          unitPrice: p.unitPrice, costPrice: p.costPrice,
          reorderLevel: p.reorderLevel, unitOfMeasure: p.unitOfMeasure, active: p.active
        }
      : {
          sku: '', name: '', description: '',
          categoryId: this.categories()[0]?.id ?? null,
          warehouseId: this.warehouses()[0]?.id ?? null,
          unitPrice: 100, costPrice: 60, initialStock: 0, reorderLevel: 10, unitOfMeasure: 'UNIT', active: true
        };
    this.productModalOpen.set(true);
  }

  saveProduct(): void {
    const req = this.editingProductId
      ? this.api.updateProduct(this.editingProductId, this.productForm)
      : this.api.createProduct(this.productForm);
    req.subscribe({
      next: () => {
        this.productModalOpen.set(false);
        this.notify(this.editingProductId ? 'Product updated successfully.' : 'Product created successfully.', 'success');
        this.loadProducts(this.productsPage()?.page ?? 0);
      },
      error: (err) => this.notify(err?.error?.message || 'Could not save product.', 'error')
    });
  }

  openAdjustModal(p: Product): void {
    this.adjustModalProduct.set(p);
    this.adjustDelta = 10;
    this.adjustReason = '';
  }

  submitAdjustment(): void {
    const prod = this.adjustModalProduct();
    if (!prod) return;
    this.api.adjustStock(prod.id, Number(this.adjustDelta), this.adjustReason).subscribe({
      next: () => {
        this.adjustModalProduct.set(null);
        this.notify(`Stock adjusted for ${prod.sku}.`, 'success');
        this.loadProducts(this.productsPage()?.page ?? 0);
      },
      error: (err) => this.notify(err?.error?.message || 'Adjustment failed.', 'error')
    });
  }

  openCategoryModal(): void {
    this.categoryForm = { name: '', description: '' };
    this.categoryModalOpen.set(true);
  }

  saveCategory(): void {
    this.api.createCategory(this.categoryForm).subscribe({
      next: () => {
        this.categoryModalOpen.set(false);
        this.loadLookups();
        this.notify('Category created.', 'success');
      },
      error: (err) => this.notify(err?.error?.message || 'Could not create category.', 'error')
    });
  }

  openWarehouseModal(): void {
    this.warehouseForm = { code: '', name: '', location: '', capacity: 5000 };
    this.warehouseModalOpen.set(true);
  }

  saveWarehouse(): void {
    this.api.createWarehouse(this.warehouseForm).subscribe({
      next: () => {
        this.warehouseModalOpen.set(false);
        this.loadLookups();
        this.notify('Warehouse created.', 'success');
      },
      error: (err) => this.notify(err?.error?.message || 'Could not create warehouse.', 'error')
    });
  }

  severityClass(severity: string): string {
    if (severity === 'CRITICAL') return 'badge-danger';
    if (severity === 'LOW') return 'badge-warning';
    if (severity === 'INACTIVE') return 'badge-neutral';
    return 'badge-success';
  }

  private notify(msg: string, type: 'success' | 'error'): void {
    this.feedback.set(msg);
    this.feedbackType.set(type);
  }
}
