import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive, RouterOutlet, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../core/auth.service';
import { ErpApiService } from '../core/erp-api.service';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="shell" [class.sidebar-open]="mobileMenuOpen()">
      <div class="sidebar-overlay" (click)="mobileMenuOpen.set(false)"></div>

      <aside class="sidebar">
        <div class="brand">
          <div class="brand-mark">N</div>
          <div>
            <div class="brand-name">Nexus ERP</div>
            <div class="brand-sub">Enterprise Suite</div>
          </div>
        </div>

        <nav class="nav">
          <div class="nav-group-label">Overview</div>
          <a routerLink="/dashboard" routerLinkActive="active" class="nav-item" (click)="mobileMenuOpen.set(false)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>
            <span>Dashboard</span>
          </a>

          <div class="nav-group-label">Operations</div>
          <a routerLink="/inventory" routerLinkActive="active" class="nav-item" (click)="mobileMenuOpen.set(false)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>
            <span>Inventory</span>
            @if (lowStockCount() > 0) {
              <span class="nav-pill">{{ lowStockCount() }}</span>
            }
          </a>

          @if (auth.hasAnyRole('ADMIN', 'PURCHASE_MANAGER', 'INVENTORY_MANAGER')) {
            <a routerLink="/purchases" routerLinkActive="active" class="nav-item" (click)="mobileMenuOpen.set(false)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
              <span>Purchases</span>
            </a>
          }

          @if (auth.hasAnyRole('ADMIN', 'SALES_MANAGER', 'INVENTORY_MANAGER')) {
            <a routerLink="/sales" routerLinkActive="active" class="nav-item" (click)="mobileMenuOpen.set(false)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
              <span>Sales</span>
            </a>
          }

          @if (auth.hasAnyRole('ADMIN', 'HR_MANAGER')) {
            <div class="nav-group-label">Organization</div>
            <a routerLink="/employees" routerLinkActive="active" class="nav-item" (click)="mobileMenuOpen.set(false)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
              <span>Employees & RBAC</span>
            </a>
          }
        </nav>

        <div class="sidebar-footer">
          <div class="user-card">
            <div class="avatar">{{ userInitials() }}</div>
            <div class="user-meta">
              <div class="user-name">{{ auth.currentUser()?.fullName }}</div>
              <div class="user-role">{{ auth.primaryRoleLabel() }}</div>
            </div>
          </div>
          <button type="button" class="logout-btn" (click)="auth.logout()" title="Sign out">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <div class="main">
        <header class="topbar">
          <div class="topbar-left">
            <button type="button" class="menu-toggle" (click)="mobileMenuOpen.set(!mobileMenuOpen())" aria-label="Toggle navigation">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
            </button>
            <div class="breadcrumb">{{ pageTitle() }}</div>
          </div>

          <div class="topbar-right">
            @if (lowStockCount() > 0) {
              <a [routerLink]="['/inventory']" [queryParams]="{ lowStock: 'true' }" class="alert-chip">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                <span>{{ lowStockCount() }} Low Stock</span>
              </a>
            }
            <span class="role-pill">{{ auth.primaryRoleLabel() }}</span>
          </div>
        </header>

        <main class="content">
          <router-outlet></router-outlet>
        </main>
      </div>
    </div>
  `,
  styles: [`
    .shell { display: flex; min-height: 100vh; }
    .sidebar {
      width: var(--sidebar-width);
      background: var(--bg-sidebar);
      color: var(--text-on-dark);
      display: flex;
      flex-direction: column;
      position: fixed;
      inset: 0 auto 0 0;
      z-index: 40;
      transition: transform 0.2s ease;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 11px;
      padding: 18px 20px;
      border-bottom: 1px solid rgba(255,255,255,0.08);
    }
    .brand-mark {
      width: 34px; height: 34px; border-radius: 8px;
      background: var(--primary); color: #fff;
      font-weight: 700; font-size: 16px;
      display: grid; place-items: center;
    }
    .brand-name { font-size: 15px; font-weight: 700; color: #fff; letter-spacing: -0.02em; }
    .brand-sub { font-size: 11px; color: var(--text-on-dark-muted); }

    .nav { flex: 1; padding: 14px 12px; display: flex; flex-direction: column; gap: 3px; overflow-y: auto; }
    .nav-group-label {
      font-size: 10.5px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em;
      color: #64748b; padding: 12px 10px 4px;
    }
    .nav-item {
      display: flex; align-items: center; gap: 11px;
      padding: 9px 11px; border-radius: 7px;
      color: #cbd5e1; font-size: 13.5px; font-weight: 500;
      transition: all 0.14s ease; position: relative;
    }
    .nav-item svg { width: 17px; height: 17px; flex-shrink: 0; opacity: 0.85; }
    .nav-item:hover { background: var(--bg-sidebar-hover); color: #fff; }
    .nav-item.active {
      background: var(--bg-sidebar-active); color: #fff;
      box-shadow: inset 3px 0 0 #2dd4bf;
    }
    .nav-item.active svg { color: #2dd4bf; opacity: 1; }
    .nav-pill {
      margin-left: auto; background: #e11d48; color: #fff;
      font-size: 11px; font-weight: 600; padding: 1px 7px; border-radius: 999px;
    }

    .sidebar-footer { padding: 14px 12px; border-top: 1px solid rgba(255,255,255,0.08); display: flex; flex-direction: column; gap: 8px; }
    .user-card { display: flex; align-items: center; gap: 10px; padding: 6px 8px; }
    .avatar {
      width: 32px; height: 32px; border-radius: 999px;
      background: #1e3a56; color: #5eead4; font-size: 12px; font-weight: 700;
      display: grid; place-items: center; flex-shrink: 0;
    }
    .user-meta { min-width: 0; }
    .user-name { font-size: 13px; font-weight: 600; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .user-role { font-size: 11px; color: var(--text-on-dark-muted); text-transform: capitalize; }
    .logout-btn {
      width: 100%; display: flex; align-items: center; justify-content: center; gap: 7px;
      background: rgba(255,255,255,0.06); color: #cbd5e1;
      border: 1px solid rgba(255,255,255,0.1); border-radius: 7px;
      padding: 7px 10px; font-family: var(--font-sans); font-size: 12.5px; cursor: pointer;
    }
    .logout-btn svg { width: 15px; height: 15px; }
    .logout-btn:hover { background: rgba(255,255,255,0.12); color: #fff; }

    .main { flex: 1; margin-left: var(--sidebar-width); display: flex; flex-direction: column; min-width: 0; }
    .topbar {
      height: var(--topbar-height); background: var(--bg-surface);
      border-bottom: 1px solid var(--border-color);
      padding: 0 28px; display: flex; align-items: center; justify-content: space-between;
      position: sticky; top: 0; z-index: 20;
    }
    .topbar-left, .topbar-right { display: flex; align-items: center; gap: 12px; }
    .breadcrumb { font-size: 14px; font-weight: 600; color: var(--text-primary); }
    .alert-chip {
      display: inline-flex; align-items: center; gap: 6px;
      background: var(--warning-bg); color: var(--warning);
      border: 1px solid #fde68a; border-radius: 999px;
      padding: 5px 11px; font-size: 12px; font-weight: 600;
    }
    .alert-chip svg { width: 14px; height: 14px; }
    .role-pill {
      font-size: 11.5px; font-weight: 600; color: var(--primary);
      background: var(--primary-soft); border: 1px solid #99f6e4;
      padding: 4px 10px; border-radius: 999px; text-transform: capitalize;
    }
    .content { padding: 24px 28px; flex: 1; max-width: 1440px; width: 100%; margin: 0 auto; }

    .menu-toggle {
      display: none; background: transparent; border: 1px solid var(--border-strong);
      border-radius: 6px; padding: 6px; cursor: pointer; color: var(--text-primary);
    }
    .menu-toggle svg { width: 18px; height: 18px; display: block; }
    .sidebar-overlay { display: none; }

    @media (max-width: 960px) {
      .sidebar { transform: translateX(-100%); }
      .shell.sidebar-open .sidebar { transform: translateX(0); }
      .shell.sidebar-open .sidebar-overlay {
        display: block; position: fixed; inset: 0; background: rgba(15,23,42,0.45); z-index: 30;
      }
      .main { margin-left: 0; }
      .menu-toggle { display: inline-flex; }
      .topbar { padding: 0 16px; }
      .content { padding: 18px 16px; }
    }
  `]
})
export class ShellComponent implements OnInit {
  lowStockCount = signal(0);
  mobileMenuOpen = signal(false);
  pageTitle = signal('Executive Dashboard');

  constructor(
    public auth: AuthService,
    private api: ErpApiService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.updateTitle(this.router.url);
    this.refreshLowStockCount();
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe((e: any) => {
      this.updateTitle(e.urlAfterRedirects || e.url);
      this.refreshLowStockCount();
    });
  }

  userInitials(): string {
    const name = this.auth.currentUser()?.fullName ?? 'U';
    return name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  }

  private refreshLowStockCount(): void {
    this.api.getLowStockProducts().subscribe({
      next: (items) => this.lowStockCount.set(items.length),
      error: () => {}
    });
  }

  private updateTitle(url: string): void {
    if (url.includes('/inventory')) this.pageTitle.set('Inventory & Stock Ledger');
    else if (url.includes('/purchases')) this.pageTitle.set('Procurement & Purchase Orders');
    else if (url.includes('/sales')) this.pageTitle.set('Sales & Order Fulfillment');
    else if (url.includes('/employees')) this.pageTitle.set('Employees, Departments & RBAC');
    else this.pageTitle.set('Executive Dashboard');
  }
}
