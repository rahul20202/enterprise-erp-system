import { Routes } from '@angular/router';
import { authGuard, roleGuard } from './core/auth.guard';
import { ShellComponent } from './layout/shell.component';
import { LoginComponent } from './pages/login/login.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { InventoryComponent } from './pages/inventory/inventory.component';
import { PurchasesComponent } from './pages/purchases/purchases.component';
import { SalesComponent } from './pages/sales/sales.component';
import { EmployeesComponent } from './pages/employees/employees.component';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  {
    path: '',
    component: ShellComponent,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: DashboardComponent },
      { path: 'inventory', component: InventoryComponent },
      {
        path: 'purchases',
        component: PurchasesComponent,
        canActivate: [roleGuard('ADMIN', 'PURCHASE_MANAGER', 'INVENTORY_MANAGER')]
      },
      {
        path: 'sales',
        component: SalesComponent,
        canActivate: [roleGuard('ADMIN', 'SALES_MANAGER', 'INVENTORY_MANAGER')]
      },
      {
        path: 'employees',
        component: EmployeesComponent,
        canActivate: [roleGuard('ADMIN', 'HR_MANAGER')]
      }
    ]
  },
  { path: '**', redirectTo: 'dashboard' }
];
