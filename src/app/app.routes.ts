import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: 'card', loadComponent: () => import('./business-card').then((m) => m.BusinessCardComponent) },
  { path: 'verify', loadComponent: () => import('./verify-doc').then((m) => m.VerifyDocComponent) },
  { path: 'share', loadComponent: () => import('./shared-view').then((m) => m.SharedViewComponent) },
  { path: 'admin', loadComponent: () => import('./dashboard').then((m) => m.DashboardComponent) },
  { path: '', loadComponent: () => import('./landing-page').then((m) => m.LandingPageComponent) },
  { path: '**', redirectTo: '' },
];
