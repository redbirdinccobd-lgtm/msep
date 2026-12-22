import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: 'verify', loadComponent: () => import('./verify-doc').then((m) => m.VerifyDocComponent) },
  { path: 'share', loadComponent: () => import('./shared-view').then((m) => m.SharedViewComponent) },
  { path: '', loadComponent: () => import('./dashboard').then((m) => m.DashboardComponent) },
  { path: '**', redirectTo: '' },
];
