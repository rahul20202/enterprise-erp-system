import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';

interface DemoAccount {
  label: string;
  role: string;
  username: string;
  password: string;
  scope: string;
}

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="login-page">
      <section class="login-visual">
        <div class="visual-brand">
          <div class="brand-mark">N</div>
          <span>Nexus ERP</span>
        </div>
        <div class="visual-copy">
          <h1>Unified operations for inventory, procurement, sales, and workforce.</h1>
          <p>
            Built on a normalized 3NF MySQL schema with transactional stock locking,
            Spring Security JWT role-based access control, and real-time low-stock alerts.
          </p>
        </div>
        <div class="feature-list">
          <div class="feature-item">
            <span class="dot"></span>
            <div>
              <strong>Transactional Order Integrity</strong>
              <span>Pessimistic row locking prevents overselling and guarantees atomic rollbacks.</span>
            </div>
          </div>
          <div class="feature-item">
            <span class="dot"></span>
            <div>
              <strong>Immutable Stock Ledger</strong>
              <span>Every purchase receipt, sale allocation, and adjustment is audited with balance-after snapshots.</span>
            </div>
          </div>
          <div class="feature-item">
            <span class="dot"></span>
            <div>
              <strong>Strict 5-Role RBAC</strong>
              <span>Dedicated permissions enforced across Spring Security filters and Angular route guards.</span>
            </div>
          </div>
        </div>
      </section>

      <section class="login-panel">
        <div class="login-card">
          <h2>Sign in to workspace</h2>
          <p class="subtitle">Enter your credentials or select a demo role to explore.</p>

          @if (error()) {
            <div class="alert alert-error">{{ error() }}</div>
          }

          <form (ngSubmit)="submit()" class="login-form">
            <div class="form-field">
              <label for="username">Username</label>
              <input id="username" name="username" class="input" [(ngModel)]="username" required autocomplete="username" placeholder="e.g. admin">
            </div>
            <div class="form-field">
              <label for="password">Password</label>
              <input id="password" name="password" type="password" class="input" [(ngModel)]="password" required autocomplete="current-password" placeholder="Enter password">
            </div>
            <button type="submit" class="btn btn-primary submit-btn" [disabled]="loading()">
              @if (loading()) {
                <span class="spinner" style="border-top-color:#fff;border-color:rgba(255,255,255,0.35);"></span>
                Signing in...
              } @else {
                Sign in
              }
            </button>
          </form>

          <div class="demo-section">
            <div class="demo-heading">Quick-fill demo accounts</div>
            <div class="demo-grid">
              @for (acc of demoAccounts; track acc.username) {
                <button type="button" class="demo-btn" (click)="fillDemo(acc)">
                  <div class="demo-top">
                    <strong>{{ acc.label }}</strong>
                    <span class="mono">{{ acc.username }}</span>
                  </div>
                  <span class="demo-scope">{{ acc.scope }}</span>
                </button>
              }
            </div>
          </div>
        </div>
      </section>
    </div>
  `,
  styles: [`
    .login-page {
      min-height: 100vh;
      display: grid;
      grid-template-columns: 1.05fr 1fr;
    }
    .login-visual {
      background: #0f1e2e;
      color: #f8fafc;
      padding: 48px 56px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 32px;
    }
    .visual-brand { display: flex; align-items: center; gap: 12px; font-size: 18px; font-weight: 700; color: #fff; }
    .brand-mark {
      width: 36px; height: 36px; border-radius: 9px;
      background: var(--primary); color: #fff;
      display: grid; place-items: center; font-size: 18px; font-weight: 700;
    }
    .visual-copy h1 { color: #fff; font-size: 32px; line-height: 1.2; letter-spacing: -0.025em; margin-bottom: 16px; }
    .visual-copy p { color: #94a3b8; font-size: 15px; line-height: 1.65; max-width: 500px; }
    .feature-list { display: flex; flex-direction: column; gap: 16px; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 24px; }
    .feature-item { display: flex; align-items: flex-start; gap: 12px; }
    .dot { width: 8px; height: 8px; border-radius: 999px; background: #2dd4bf; margin-top: 6px; flex-shrink: 0; }
    .feature-item strong { display: block; color: #f1f5f9; font-size: 13.5px; }
    .feature-item span { display: block; color: #94a3b8; font-size: 12.5px; margin-top: 2px; }

    .login-panel {
      background: var(--bg-canvas);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 36px;
    }
    .login-card {
      width: 100%;
      max-width: 440px;
      background: var(--bg-surface);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-lg);
      box-shadow: var(--shadow-md);
      padding: 32px;
    }
    .login-card h2 { font-size: 22px; font-weight: 700; }
    .subtitle { color: var(--text-muted); font-size: 13.5px; margin: 4px 0 20px; }
    .login-form { display: flex; flex-direction: column; gap: 14px; }
    .submit-btn { width: 100%; padding: 10px 14px; font-size: 14px; margin-top: 4px; }

    .demo-section { margin-top: 24px; padding-top: 20px; border-top: 1px solid var(--border-color); }
    .demo-heading { font-size: 11.5px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; color: var(--text-muted); margin-bottom: 10px; }
    .demo-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .demo-btn {
      text-align: left; background: var(--bg-subtle); border: 1px solid var(--border-color);
      border-radius: var(--radius-sm); padding: 9px 11px; cursor: pointer;
      transition: all 0.14s ease; font-family: var(--font-sans);
    }
    .demo-btn:hover { border-color: var(--primary); background: var(--primary-soft); }
    .demo-top { display: flex; justify-content: space-between; align-items: center; gap: 6px; }
    .demo-top strong { font-size: 12.5px; color: var(--text-primary); }
    .demo-top span { font-size: 11px; color: var(--primary); }
    .demo-scope { display: block; font-size: 11px; color: var(--text-muted); margin-top: 2px; }

    @media (max-width: 900px) {
      .login-page { grid-template-columns: 1fr; }
      .login-visual { padding: 32px 24px; }
      .visual-copy h1 { font-size: 24px; }
      .login-panel { padding: 20px; }
    }
  `]
})
export class LoginComponent {
  username = '';
  password = '';
  loading = signal(false);
  error = signal('');

  demoAccounts: DemoAccount[] = [
    { label: 'Administrator', role: 'ADMIN', username: 'admin', password: 'Admin@123', scope: 'Full system & RBAC' },
    { label: 'Inventory Mgr', role: 'INVENTORY_MANAGER', username: 'inventory', password: 'Inventory@123', scope: 'Stock & movements' },
    { label: 'Purchase Mgr', role: 'PURCHASE_MANAGER', username: 'purchase', password: 'Purchase@123', scope: 'Suppliers & POs' },
    { label: 'Sales Mgr', role: 'SALES_MANAGER', username: 'sales', password: 'Sales@123', scope: 'Customers & SOs' },
    { label: 'HR Manager', role: 'HR_MANAGER', username: 'hr', password: 'HrManager@123', scope: 'Employees & depts' }
  ];

  constructor(private auth: AuthService, private router: Router) {
    if (this.auth.isAuthenticated()) {
      this.router.navigate(['/dashboard']);
    }
  }

  fillDemo(acc: DemoAccount): void {
    this.username = acc.username;
    this.password = acc.password;
    this.error.set('');
  }

  submit(): void {
    if (!this.username.trim() || !this.password) {
      this.error.set('Please enter both username and password.');
      return;
    }
    this.loading.set(true);
    this.error.set('');
    this.auth.login(this.username.trim(), this.password).subscribe({
      next: () => {
        this.loading.set(false);
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err?.error?.message || 'Unable to sign in. Please verify your credentials.');
      }
    });
  }
}
