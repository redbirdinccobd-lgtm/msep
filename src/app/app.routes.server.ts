import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  { path: 'admin', renderMode: RenderMode.Client },
  { path: 'card', renderMode: RenderMode.Client },
  { path: 'verify', renderMode: RenderMode.Client },
  { path: 'share', renderMode: RenderMode.Client },
  { path: '**', renderMode: RenderMode.Prerender },
];
