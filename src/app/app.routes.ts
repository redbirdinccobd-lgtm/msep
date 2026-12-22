import { Routes } from '@angular/router';

const CHUNK_RELOAD_KEY = 'se_chunk_reload_ts';

function isChunkLoadError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  return (
    msg.includes('Failed to fetch dynamically imported module') ||
    msg.includes('Importing a module script failed') ||
    msg.includes('ChunkLoadError') ||
    msg.includes('Loading chunk')
  );
}

async function retryImport<T>(importer: () => Promise<T>, retries = 2): Promise<T> {
  try {
    return await importer();
  } catch (err) {
    if (!isChunkLoadError(err)) {
      throw err;
    }
    if (retries > 0 && typeof window !== 'undefined') {
      const delay = retries === 2 ? 400 : 1200;
      await new Promise((resolve) => setTimeout(resolve, delay));
      return retryImport(importer, retries - 1);
    }
    if (typeof window !== 'undefined') {
      try {
        const last = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || '0');
        if (Date.now() - last > 15000) {
          sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
          window.location.reload();
        }
      } catch {
        /* ignore storage restrictions */
      }
    }
    throw err;
  }
}

export const routes: Routes = [
  { path: 'card', loadComponent: () => retryImport(() => import('./business-card')).then((m) => m.BusinessCardComponent) },
  { path: 'verify', loadComponent: () => retryImport(() => import('./verify-doc')).then((m) => m.VerifyDocComponent) },
  { path: 'share', loadComponent: () => retryImport(() => import('./shared-view')).then((m) => m.SharedViewComponent) },
  { path: 'admin', loadComponent: () => retryImport(() => import('./dashboard')).then((m) => m.DashboardComponent) },
  { path: '', loadComponent: () => retryImport(() => import('./landing-page')).then((m) => m.LandingPageComponent) },
  { path: '**', redirectTo: '' },
];
