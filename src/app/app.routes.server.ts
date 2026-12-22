import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  { path: 'verify', renderMode: RenderMode.Client },
  { path: 'share', renderMode: RenderMode.Client },
  { path: '**', renderMode: RenderMode.Prerender },
];
