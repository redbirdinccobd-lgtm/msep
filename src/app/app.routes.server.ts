import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  { path: 'se-erp-console-9d23', renderMode: RenderMode.Client },
  { path: 'card', renderMode: RenderMode.Client },
  { path: 'verify', renderMode: RenderMode.Client },
  { path: 'share', renderMode: RenderMode.Client },
  { path: 'portal', renderMode: RenderMode.Client },
  { path: '**', renderMode: RenderMode.Server },
];
