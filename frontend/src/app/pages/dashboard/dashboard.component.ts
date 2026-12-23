import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ErpApiService } from '../../core/erp-api.service';
import { AuthService } from '../../core/auth.service';
import { DashboardSummary } from '../../core/models';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="page-header">
      <div>
        <h1>Welcome back, {{ auth.currentUser()?.fullName }}</h1>
        <p>Live operational snapshot across inventory, procurement, sales, and workforce modules.</p>
      </div>
      <div class="header-actions">
        <a routerLink="/inventory" [queryParams]="{ lowStock: 'true' }" class="btn btn-secondary">
          Review Low Stock
        </a>
        @if (auth.hasAnyRole('ADMIN', 'PURCHASE_MANAGER')) {
          <a routerLink="/purchases" class="btn btn-primary">+ New Purchase Order</a>
        }
      </div>
    </div>

    @if (error()) {
      <div class="alert alert-error">{{ error() }}</div>
    }

    @if (loading()) {
      <div class="card card-body empty-state">
        <span class="spinner"></span>
        <p style="margin-top: 10px;">Loading dashboard metrics...</p>
      </div>
    } @else {
      @if (summary(); as s) {
      <div class="kpi-grid">
        <div class="card kpi-card">
          <div class="kpi-label">Inventory Value</div>
          <div class="kpi-value">{{ s.totalInventoryValue | currency:'USD':'symbol':'1.0-0' }}</div>
          <div class="kpi-foot">{{ s.activeProducts }} active SKUs in stock</div>
        </div>

        <div class="card kpi-card" [class.kpi-alert]="s.lowStockCount > 0">
          <div class="kpi-label">Low-Stock Alerts</div>
          <div class="kpi-value">{{ s.lowStockCount }}</div>
          <div class="kpi-foot">
            <a routerLink="/inventory" [queryParams]="{ lowStock: 'true' }">View replenishment queue →</a>
          </div>
        </div>

        <div class="card kpi-card">
          <div class="kpi-label">Confirmed Sales Revenue</div>
          <div class="kpi-value">{{ s.confirmedSalesRevenue | currency:'USD':'symbol':'1.0-0' }}</div>
          <div class="kpi-foot">{{ s.pendingSalesOrders }} open sales orders</div>
        </div>

        <div class="card kpi-card">
          <div class="kpi-label">Received Purchases</div>
          <div class="kpi-value">{{ s.receivedPurchaseValue | currency:'USD':'symbol':'1.0-0' }}</div>
          <div class="kpi-foot">{{ s.openPurchaseOrders }} open purchase orders</div>
        </div>

        <div class="card kpi-card">
          <div class="kpi-label">Active Employees</div>
          <div class="kpi-value">{{ s.activeEmployees }}</div>
          <div class="kpi-foot">Across 5 core departments</div>
        </div>
      </div>

      <!-- Clean financial comparison bar visualization -->
      <div class="card" style="margin-bottom: 20px;">
        <div class="card-header">
          <div>
            <div class="card-title">Capital & Order Value Breakdown</div>
            <div class="card-subtitle">Relative value of on-hand inventory, received purchases, and confirmed sales revenue.</div>
          </div>
        </div>
        <div class="card-body bar-chart">
          @for (bar of valueBars(s); track bar.label) {
            <div class="bar-row">
              <div class="bar-label">{{ bar.label }}</div>
              <div class="bar-track">
                <div class="bar-fill" [style.width.%]="bar.pct" [style.background]="bar.color"></div>
              </div>
              <div class="bar-val mono">{{ bar.value | currency:'USD':'symbol':'1.0-0' }}</div>
            </div>
          }
        </div>
      </div>

      <div class="dash-grid">
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">Low-Stock Alerts</div>
              <div class="card-subtitle">SKUs at or below configured reorder threshold.</div>
            </div>
            <a routerLink="/inventory" [queryParams]="{ lowStock: 'true' }" class="btn btn-sm btn-secondary">All Alerts</a>
          </div>
          @if (s.lowStockAlerts.length === 0) {
            <div class="empty-state">
              <strong>All stock levels healthy</strong>
              <span>No active products are currently below reorder threshold.</span>
            </div>
          } @else {
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Warehouse</th>
                    <th class="num">On Hand</th>
                    <th class="num">Reorder</th>
                    <th>Severity</th>
                  </tr>
                </thead>
                <tbody>
                  @for (p of s.lowStockAlerts; track p.id) {
                    <tr>
                      <td>
                        <div class="cell-primary">{{ p.name }}</div>
                        <div class="cell-sub mono">{{ p.sku }}</div>
                      </td>
                      <td><span class="mono">{{ p.warehouseCode }}</span></td>
                      <td class="num mono" [style.color]="p.stockQuantity === 0 ? 'var(--danger)' : 'var(--warning)'" style="font-weight: 600;">
                        {{ p.stockQuantity }}
                      </td>
                      <td class="num mono">{{ p.reorderLevel }}</td>
                      <td>
                        <span class="badge" [ngClass]="p.alertSeverity === 'CRITICAL' ? 'badge-danger' : 'badge-warning'">
                          {{ p.alertSeverity }}
                        </span>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">Recent Stock Movements</div>
              <div class="card-subtitle">Immutable audit trail across POs, SOs, and adjustments.</div>
            </div>
            <a routerLink="/inventory" [queryParams]="{ tab: 'movements' }" class="btn btn-sm btn-secondary">Full Ledger</a>
          </div>
          @if (s.recentMovements.length === 0) {
            <div class="empty-state"><strong>No stock movements recorded yet</strong></div>
          } @else {
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>SKU / Reference</th>
                    <th>Type</th>
                    <th class="num">Delta</th>
                    <th class="num">Balance</th>
                  </tr>
                </thead>
                <tbody>
                  @for (m of s.recentMovements; track m.id) {
                    <tr>
                      <td>
                        <div class="cell-primary">{{ m.productSku }}</div>
                        <div class="cell-sub">{{ m.referenceId || m.referenceType }}</div>
                      </td>
                      <td>
                        <span class="badge" [ngClass]="movementBadge(m.movementType)">
                          {{ m.movementType.replace('_', ' ') }}
                        </span>
                      </td>
                      <td class="num mono" [style.color]="m.quantityDelta >= 0 ? 'var(--success)' : 'var(--danger)'" style="font-weight: 600;">
                        {{ m.quantityDelta > 0 ? '+' : '' }}{{ m.quantityDelta }}
                      </td>
                      <td class="num mono">{{ m.balanceAfter }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      </div>
      }
    }
  `,
  styles: [`
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
      gap: 14px;
      margin-bottom: 20px;
    }
    .kpi-card { padding: 18px 20px; display: flex; flex-direction: column; gap: 6px; }
    .kpi-alert { background: #fffdf5; border-color: #fde68a; }
    .kpi-label { font-size: 12px; font-weight: 600; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.04em; }
    .kpi-value { font-size: 26px; font-weight: 700; color: var(--text-primary); font-variant-numeric: tabular-nums; letter-spacing: -0.02em; }
    .kpi-foot { font-size: 12.5px; color: var(--text-secondary); }

    .bar-chart { display: flex; flex-direction: column; gap: 14px; }
    .bar-row { display: grid; grid-template-columns: 185px 1fr 110px; align-items: center; gap: 14px; }
    .bar-label { font-size: 13px; font-weight: 500; color: var(--text-secondary); }
    .bar-track { height: 14px; background: var(--bg-subtle); border: 1px solid var(--border-color); border-radius: 999px; overflow: hidden; }
    .bar-fill { height: 100%; border-radius: 999px; transition: width 0.4s ease; }
    .bar-val { font-weight: 600; text-align: right; color: var(--text-primary); }

    .dash-grid { display: grid; grid-template-columns: 1.05fr 1fr; gap: 18px; }
    @media (max-width: 1120px) {
      .dash-grid { grid-template-columns: 1fr; }
    }
    @media (max-width: 640px) {
      .bar-row { grid-template-columns: 1fr; gap: 6px; }
      .bar-val { text-align: left; }
    }
  `]
})
export class DashboardComponent implements OnInit {
  summary = signal<DashboardSummary | null>(null);
  loading = signal(true);
  error = signal('');

  constructor(public auth: AuthService, private api: ErpApiService) {}

  ngOnInit(): void {
    this.api.getDashboardSummary().subscribe({
      next: (data) => {
        this.summary.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err?.error?.message || 'Failed to load dashboard summary.');
        this.loading.set(false);
      }
    });
  }

  valueBars(s: DashboardSummary) {
    const inv = Number(s.totalInventoryValue || 0);
    const rev = Number(s.confirmedSalesRevenue || 0);
    const pur = Number(s.receivedPurchaseValue || 0);
    const max = Math.max(inv, rev, pur, 1);
    return [
      { label: 'On-Hand Inventory Value', value: inv, pct: Math.max((inv / max) * 100, 2), color: '#0f766e' },
      { label: 'Confirmed Sales Revenue', value: rev, pct: Math.max((rev / max) * 100, 2), color: '#0369a1' },
      { label: 'Received Purchases', value: pur, pct: Math.max((pur / max) * 100, 2), color: '#475569' }
    ];
  }

  movementBadge(type: string): string {
    if (type === 'PURCHASE_IN' || type === 'SALE_RETURN_IN' || type === 'ADJUSTMENT_IN') return 'badge-success';
    if (type === 'SALE_OUT') return 'badge-info';
    return 'badge-warning';
  }
}
