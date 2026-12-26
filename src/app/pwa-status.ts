import { ChangeDetectionStrategy, Component, DestroyRef, PLATFORM_ID, inject, signal } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-pwa-status',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  template: `
    @if (!online()) {
      <div class="bg-amber-950/95 border-b border-amber-400/40 px-4 py-1.5 text-[11px] font-semibold text-amber-100 flex items-center justify-center gap-2">
        <mat-icon class="!text-sm text-amber-300">cloud_off</mat-icon>
        <span>অফলাইন মোড — সংযোগ ফিরে এলে স্বয়ংক্রিয়ভাবে সিঙ্ক হবে (Offline Mode)</span>
      </div>
    }
    @if (updateReady()) {
      <div class="bg-sky-950/95 border-b border-sky-400/40 px-4 py-1.5 text-[11px] font-semibold text-sky-100 flex flex-wrap items-center justify-center gap-3">
        <span class="flex items-center gap-1.5">
          <mat-icon class="!text-sm text-sky-300">system_update</mat-icon>
          <span>নতুন ভার্সন প্রস্তুত আছে!</span>
        </span>
        <button type="button" (click)="reloadApp()" class="px-2.5 py-0.5 rounded-lg bg-[#eab93f] text-[#040814] font-extrabold text-[11px] hover:brightness-110">
          আপডেট করুন
        </button>
      </div>
    }
  `,
})
export class PwaStatusComponent {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly online = signal(true);
  protected readonly updateReady = signal(false);

  constructor() {
    if (!isPlatformBrowser(this.platformId)) return;
    this.online.set(navigator.onLine);

    const onOnline = () => this.online.set(true);
    const onOffline = () => this.online.set(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistration().then((reg) => {
        if (!reg) return;
        if (reg.waiting) this.updateReady.set(true);
        reg.addEventListener('updatefound', () => {
          const worker = reg.installing;
          if (!worker) return;
          worker.addEventListener('statechange', () => {
            if (worker.state === 'installed' && navigator.serviceWorker.controller) {
              this.updateReady.set(true);
            }
          });
        });
      }).catch(() => { /* ignore */ });
    }

    this.destroyRef.onDestroy(() => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    });
  }

  reloadApp() {
    if (!isPlatformBrowser(this.platformId)) return;
    window.location.reload();
  }
}
