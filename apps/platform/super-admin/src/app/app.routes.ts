import { Routes } from '@angular/router';
import { platformAuthGuard, LoginShellComponent } from '@vialiq/platform-auth';

export const appRoutes: Routes = [
  {
    path: 'login',
    component: LoginShellComponent,
  },
  {
    path: '',
    loadComponent: () =>
      import('./layout/admin-shell.component').then((m) => m.AdminShellComponent),
    canActivate: [platformAuthGuard],
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'dashboard',
      },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./pages/dashboard/dashboard.component').then(
            (m) => m.DashboardComponent,
          ),
      },
      {
        path: 'tenants',
        loadComponent: () =>
          import('./pages/tenants/tenants.component').then(
            (m) => m.TenantsComponent,
          ),
      },
      {
        path: 'products',
        loadComponent: () =>
          import('./pages/products/products.component').then(
            (m) => m.ProductsComponent,
          ),
      },
      {
        path: 'operators',
        loadComponent: () =>
          import('./pages/operators/operators.component').then(
            (m) => m.OperatorsComponent,
          ),
      },
      {
        path: 'audit',
        loadComponent: () =>
          import('./pages/audit/audit.component').then(
            (m) => m.AuditComponent,
          ),
      },
    ],
  },
  {
    path: '**',
    redirectTo: 'dashboard',
  },
];
