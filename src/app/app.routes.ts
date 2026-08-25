import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'dashboard', loadComponent: () => import('./pages/dashboard/dashboard.page').then(m => m.DashboardPage) },
  { path: 'cierres', loadComponent: () => import('./pages/cierres/cierres.page').then(m => m.CierresPage) },
  { path: 'cierres/:id', loadComponent: () => import('./pages/cierre-detalle/cierre-detalle.page').then(m => m.CierreDetallePage) },
  { path: 'reportes', loadComponent: () => import('./pages/reportes/reportes.page').then(m => m.ReportesPage) },
  { path: 'mensual', loadComponent: () => import('./pages/mensual/mensual.page').then(m => m.MensualPage) },
  { path: 'movimientos', loadComponent: () => import('./pages/movimientos/movimientos.page').then(m => m.MovimientosPage) },
];
