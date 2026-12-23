import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ErpApiService } from '../../core/erp-api.service';
import { AuthService } from '../../core/auth.service';
import { Department, Employee, PageResponse, UserSummary } from '../../core/models';

@Component({
  selector: 'app-employees',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-header">
      <div>
        <h1>Employees, Departments & Access Control</h1>
        <p>Manage workforce records, organizational departments, and role-based user accounts.</p>
      </div>
      <div class="header-actions">
        <button type="button" class="btn btn-secondary" (click)="openDeptModal()">+ Department</button>
        @if (tab() === 'users' && isAdmin()) {
          <button type="button" class="btn btn-primary" (click)="openUserModal()">+ New User Account</button>
        } @else {
          <button type="button" class="btn btn-primary" (click)="openEmpModal()">+ New Employee</button>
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
      <button type="button" class="tab-btn" [class.active]="tab() === 'employees'" (click)="switchTab('employees')">Employee Directory</button>
      <button type="button" class="tab-btn" [class.active]="tab() === 'departments'" (click)="switchTab('departments')">Departments</button>
      @if (isAdmin()) {
        <button type="button" class="tab-btn" [class.active]="tab() === 'users'" (click)="switchTab('users')">RBAC Users & Roles</button>
      }
    </div>

    @if (tab() === 'employees') {
      <div class="card">
        <div class="toolbar">
          <input class="input" [(ngModel)]="empSearch" (keyup.enter)="loadEmployees(0)" placeholder="Search by name, email, code, or title...">
          <select class="select" [(ngModel)]="selectedDeptId" (change)="loadEmployees(0)">
            <option [ngValue]="null">All Departments</option>
            @for (d of departments(); track d.id) {
              <option [ngValue]="d.id">{{ d.name }}</option>
            }
          </select>
          <select class="select" [(ngModel)]="empStatusFilter" (change)="loadEmployees(0)">
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="ON_LEAVE">On Leave</option>
            <option value="TERMINATED">Terminated</option>
          </select>
          <button type="button" class="btn btn-primary" (click)="loadEmployees(0)">Search</button>
        </div>

        @if (employeesPage(); as page) {
          @if (page.content.length === 0) {
            <div class="empty-state"><strong>No employees found</strong></div>
          } @else {
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Job Title</th>
                    <th>Department</th>
                    <th>Hire Date</th>
                    <th class="num">Salary</th>
                    <th>Status</th>
                    <th class="num">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  @for (e of page.content; track e.id) {
                    <tr>
                      <td>
                        <div class="cell-primary">{{ e.fullName }}</div>
                        <div class="cell-sub mono">{{ e.employeeCode }} · {{ e.email }}</div>
                      </td>
                      <td>{{ e.jobTitle }}</td>
                      <td>
                        <span class="mono">{{ e.departmentCode }}</span>
                        <div class="cell-sub">{{ e.departmentName }}</div>
                      </td>
                      <td class="mono">{{ e.hireDate }}</td>
                      <td class="num mono">{{ e.salary | currency:'USD':'symbol':'1.0-0' }}</td>
                      <td><span class="badge" [ngClass]="empStatusClass(e.status)">{{ e.status.replace('_', ' ') }}</span></td>
                      <td>
                        <div class="row-actions">
                          <button type="button" class="btn btn-sm btn-secondary" (click)="openEmpModal(e)">Edit</button>
                        </div>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
            <div class="pagination">
              <span>Showing {{ page.content.length }} of {{ page.totalElements }} employees</span>
              <div class="pagination-controls">
                <button type="button" class="btn btn-sm btn-secondary" [disabled]="page.first" (click)="loadEmployees(page.page - 1)">Previous</button>
                <button type="button" class="btn btn-sm btn-secondary" [disabled]="page.last" (click)="loadEmployees(page.page + 1)">Next</button>
              </div>
            </div>
          }
        }
      </div>
    }

    @if (tab() === 'departments') {
      <div class="card">
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Code</th><th>Department Name</th><th>Description</th></tr></thead>
            <tbody>
              @for (d of departments(); track d.id) {
                <tr>
                  <td class="mono">{{ d.code }}</td>
                  <td class="cell-primary">{{ d.name }}</td>
                  <td class="cell-sub">{{ d.description || '—' }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    }

    @if (tab() === 'users' && isAdmin()) {
      <div class="card">
        <div class="toolbar">
          <input class="input" [(ngModel)]="userSearch" (keyup.enter)="loadUsers(0)" placeholder="Search user accounts...">
          <button type="button" class="btn btn-primary" (click)="loadUsers(0)">Search</button>
        </div>
        @if (usersPage(); as page) {
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>User</th><th>Email</th><th>Assigned Roles</th><th>Status</th><th class="num">Actions</th></tr></thead>
              <tbody>
                @for (u of page.content; track u.id) {
                  <tr>
                    <td>
                      <div class="cell-primary">{{ u.fullName }}</div>
                      <div class="cell-sub mono">&#64;{{ u.username }}</div>
                    </td>
                    <td>{{ u.email }}</td>
                    <td>
                      <div style="display:flex;gap:5px;flex-wrap:wrap;">
                        @for (r of u.roles; track r) {
                          <span class="badge badge-info">{{ r.replace('ROLE_', '') }}</span>
                        }
                      </div>
                    </td>
                    <td><span class="badge" [ngClass]="u.active ? 'badge-success' : 'badge-danger'">{{ u.active ? 'ACTIVE' : 'DISABLED' }}</span></td>
                    <td>
                      <div class="row-actions">
                        <button type="button" class="btn btn-sm btn-secondary" (click)="toggleUserActive(u)">
                          {{ u.active ? 'Disable' : 'Enable' }}
                        </button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <div class="pagination">
            <span>Showing {{ page.content.length }} of {{ page.totalElements }} accounts</span>
            <div class="pagination-controls">
              <button type="button" class="btn btn-sm btn-secondary" [disabled]="page.first" (click)="loadUsers(page.page - 1)">Previous</button>
              <button type="button" class="btn btn-sm btn-secondary" [disabled]="page.last" (click)="loadUsers(page.page + 1)">Next</button>
            </div>
          </div>
        }
      </div>
    }

    <!-- Employee Modal -->
    @if (empModalOpen()) {
      <div class="modal-backdrop" (click)="empModalOpen.set(false)">
        <div class="modal-dialog modal-lg" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>{{ editingEmpId ? 'Edit Employee' : 'New Employee' }}</h3>
            <button type="button" class="btn btn-sm btn-ghost" (click)="empModalOpen.set(false)">✕</button>
          </div>
          <form (ngSubmit)="saveEmployee()">
            <div class="modal-body form-grid">
              <div class="form-field"><label>Employee Code *</label><input class="input mono" name="empCode" [(ngModel)]="empForm.employeeCode" required placeholder="EMP-1013"></div>
              <div class="form-field">
                <label>Department *</label>
                <select class="select" name="deptId" [(ngModel)]="empForm.departmentId" required>
                  @for (d of departments(); track d.id) { <option [ngValue]="d.id">{{ d.name }}</option> }
                </select>
              </div>
              <div class="form-field"><label>First Name *</label><input class="input" name="firstName" [(ngModel)]="empForm.firstName" required></div>
              <div class="form-field"><label>Last Name *</label><input class="input" name="lastName" [(ngModel)]="empForm.lastName" required></div>
              <div class="form-field"><label>Email *</label><input class="input" type="email" name="empEmail" [(ngModel)]="empForm.email" required></div>
              <div class="form-field"><label>Phone</label><input class="input" name="empPhone" [(ngModel)]="empForm.phone"></div>
              <div class="form-field"><label>Job Title *</label><input class="input" name="jobTitle" [(ngModel)]="empForm.jobTitle" required></div>
              <div class="form-field"><label>Hire Date *</label><input class="input" type="date" name="hireDate" [(ngModel)]="empForm.hireDate" required></div>
              <div class="form-field"><label>Annual Salary *</label><input class="input mono" type="number" step="100" min="0" name="salary" [(ngModel)]="empForm.salary" required></div>
              <div class="form-field">
                <label>Status</label>
                <select class="select" name="status" [(ngModel)]="empForm.status">
                  <option value="ACTIVE">Active</option>
                  <option value="ON_LEAVE">On Leave</option>
                  <option value="TERMINATED">Terminated</option>
                </select>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" (click)="empModalOpen.set(false)">Cancel</button>
              <button type="submit" class="btn btn-primary">{{ editingEmpId ? 'Save Changes' : 'Create Employee' }}</button>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- Department Modal -->
    @if (deptModalOpen()) {
      <div class="modal-backdrop" (click)="deptModalOpen.set(false)">
        <div class="modal-dialog" (click)="$event.stopPropagation()">
          <div class="modal-header"><h3>New Department</h3><button type="button" class="btn btn-sm btn-ghost" (click)="deptModalOpen.set(false)">✕</button></div>
          <form (ngSubmit)="saveDept()">
            <div class="modal-body form-grid">
              <div class="form-field"><label>Code *</label><input class="input mono" name="dCode" [(ngModel)]="deptForm.code" required placeholder="FIN"></div>
              <div class="form-field"><label>Name *</label><input class="input" name="dName" [(ngModel)]="deptForm.name" required placeholder="Finance"></div>
              <div class="form-field full"><label>Description</label><input class="input" name="dDesc" [(ngModel)]="deptForm.description"></div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" (click)="deptModalOpen.set(false)">Cancel</button>
              <button type="submit" class="btn btn-primary">Create Department</button>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- Create User Modal (Admin RBAC) -->
    @if (userModalOpen()) {
      <div class="modal-backdrop" (click)="userModalOpen.set(false)">
        <div class="modal-dialog" (click)="$event.stopPropagation()">
          <div class="modal-header"><h3>New RBAC User Account</h3><button type="button" class="btn btn-sm btn-ghost" (click)="userModalOpen.set(false)">✕</button></div>
          <form (ngSubmit)="saveUser()">
            <div class="modal-body form-grid">
              <div class="form-field"><label>Username *</label><input class="input mono" name="uName" [(ngModel)]="userForm.username" required minlength="3"></div>
              <div class="form-field"><label>Full Name *</label><input class="input" name="uFull" [(ngModel)]="userForm.fullName" required></div>
              <div class="form-field"><label>Email *</label><input class="input" type="email" name="uEmail" [(ngModel)]="userForm.email" required></div>
              <div class="form-field"><label>Password (min 8 chars) *</label><input class="input" type="password" name="uPass" [(ngModel)]="userForm.password" required minlength="8"></div>
              <div class="form-field full">
                <label>Primary Role *</label>
                <select class="select" name="uRole" [(ngModel)]="userForm.role" required>
                  @for (r of availableRoles(); track r) {
                    <option [value]="r">{{ r.replace('ROLE_', '') }}</option>
                  }
                </select>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" (click)="userModalOpen.set(false)">Cancel</button>
              <button type="submit" class="btn btn-primary">Provision Account</button>
            </div>
          </form>
        </div>
      </div>
    }
  `
})
export class EmployeesComponent implements OnInit {
  tab = signal<'employees' | 'departments' | 'users'>('employees');
  departments = signal<Department[]>([]);
  employeesPage = signal<PageResponse<Employee> | null>(null);
  usersPage = signal<PageResponse<UserSummary> | null>(null);
  availableRoles = signal<string[]>([]);

  empSearch = '';
  selectedDeptId: number | null = null;
  empStatusFilter = '';
  userSearch = '';

  feedback = signal('');
  feedbackType = signal<'success' | 'error'>('success');

  empModalOpen = signal(false);
  editingEmpId: number | null = null;
  empForm: any = {};

  deptModalOpen = signal(false);
  deptForm = { code: '', name: '', description: '' };

  userModalOpen = signal(false);
  userForm = { username: '', fullName: '', email: '', password: '', role: 'ROLE_INVENTORY_MANAGER' };

  constructor(private api: ErpApiService, private auth: AuthService) {}

  ngOnInit(): void {
    this.loadDepartments();
    this.loadEmployees(0);
    if (this.isAdmin()) {
      this.api.getRoles().subscribe((r) => this.availableRoles.set(r));
    }
  }

  isAdmin(): boolean {
    return this.auth.hasAnyRole('ADMIN');
  }

  switchTab(t: 'employees' | 'departments' | 'users'): void {
    this.tab.set(t);
    if (t === 'employees') this.loadEmployees(0);
    if (t === 'departments') this.loadDepartments();
    if (t === 'users') this.loadUsers(0);
  }

  loadDepartments(): void {
    this.api.getDepartments().subscribe((d) => this.departments.set(d));
  }

  loadEmployees(page: number): void {
    this.api.getEmployees(this.empSearch, this.selectedDeptId, this.empStatusFilter, page, 8).subscribe({
      next: (res) => this.employeesPage.set(res),
      error: (err) => this.notify(err?.error?.message || 'Could not load employees.', 'error')
    });
  }

  loadUsers(page: number): void {
    this.api.getUsers(this.userSearch, page, 10).subscribe({
      next: (res) => this.usersPage.set(res),
      error: (err) => this.notify(err?.error?.message || 'Could not load user accounts.', 'error')
    });
  }

  openEmpModal(e?: Employee): void {
    this.editingEmpId = e ? e.id : null;
    this.empForm = e
      ? {
          employeeCode: e.employeeCode, firstName: e.firstName, lastName: e.lastName,
          email: e.email, phone: e.phone || '', jobTitle: e.jobTitle,
          departmentId: e.departmentId, hireDate: e.hireDate, salary: e.salary, status: e.status
        }
      : {
          employeeCode: '', firstName: '', lastName: '', email: '', phone: '', jobTitle: '',
          departmentId: this.departments()[0]?.id ?? null,
          hireDate: new Date().toISOString().slice(0, 10), salary: 65000, status: 'ACTIVE'
        };
    this.empModalOpen.set(true);
  }

  saveEmployee(): void {
    const req = this.editingEmpId
      ? this.api.updateEmployee(this.editingEmpId, this.empForm)
      : this.api.createEmployee(this.empForm);
    req.subscribe({
      next: () => {
        this.empModalOpen.set(false);
        this.notify(this.editingEmpId ? 'Employee updated.' : 'Employee created.', 'success');
        this.loadEmployees(this.employeesPage()?.page ?? 0);
      },
      error: (err) => this.notify(err?.error?.message || 'Could not save employee.', 'error')
    });
  }

  openDeptModal(): void {
    this.deptForm = { code: '', name: '', description: '' };
    this.deptModalOpen.set(true);
  }

  saveDept(): void {
    this.api.createDepartment(this.deptForm).subscribe({
      next: () => {
        this.deptModalOpen.set(false);
        this.loadDepartments();
        this.notify('Department created.', 'success');
      },
      error: (err) => this.notify(err?.error?.message || 'Could not create department.', 'error')
    });
  }

  openUserModal(): void {
    this.userForm = { username: '', fullName: '', email: '', password: '', role: 'ROLE_INVENTORY_MANAGER' };
    this.userModalOpen.set(true);
  }

  saveUser(): void {
    this.api.createUser({
      username: this.userForm.username,
      fullName: this.userForm.fullName,
      email: this.userForm.email,
      password: this.userForm.password,
      roles: [this.userForm.role]
    }).subscribe({
      next: () => {
        this.userModalOpen.set(false);
        this.loadUsers(0);
        this.notify('User account provisioned.', 'success');
      },
      error: (err) => this.notify(err?.error?.message || 'Could not create user.', 'error')
    });
  }

  toggleUserActive(u: UserSummary): void {
    this.api.updateUserRoles(u.id, u.roles, !u.active).subscribe({
      next: () => {
        this.loadUsers(this.usersPage()?.page ?? 0);
        this.notify(`Account @${u.username} ${u.active ? 'disabled' : 'enabled'}.`, 'success');
      },
      error: (err) => this.notify(err?.error?.message || 'Could not update user.', 'error')
    });
  }

  empStatusClass(status: string): string {
    if (status === 'ACTIVE') return 'badge-success';
    if (status === 'ON_LEAVE') return 'badge-warning';
    return 'badge-danger';
  }

  private notify(msg: string, type: 'success' | 'error'): void {
    this.feedback.set(msg);
    this.feedbackType.set(type);
  }
}
