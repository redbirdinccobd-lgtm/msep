import { ChangeDetectionStrategy, Component, DestroyRef, PLATFORM_ID, inject, input, signal } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-pwa-install-button',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  template: `
    @if (!isInstalled()) {
      @if (isInstallable()) {
        <button
          type="button"
          (click)="install()"
          class="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/45 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 font-bold transition-colors whitespace-nowrap shrink-0"
          [class]="compact() ? 'text-[11px] py-1.5 px-2.5' : 'text-xs py-2 px-3.5 w-full justify-center'"
          aria-label="Install Android / PWA App">
          <mat-icon class="!text-base">install_mobile</mat-icon>
          <span>{{ compact() ? 'অ্যাপ' : 'Android অ্যাপ ইনস্টল করুন' }}</span>
        </button>
      } @else if (isIOS()) {
        <button
          type="button"
          (click)="showIosGuide.set(true)"
          class="inline-flex items-center gap-1.5 rounded-lg border border-[#d4af37]/35 bg-[#0c1428] hover:bg-[#142240] text-[#fde588] font-bold transition-colors whitespace-nowrap shrink-0"
          [class]="compact() ? 'text-[11px] py-1.5 px-2.5' : 'text-xs py-2 px-3.5 w-full justify-center'">
          <mat-icon class="!text-base">phone_iphone</mat-icon>
          <span>{{ compact() ? 'অ্যাপ' : 'হোম স্ক্রিনে যোগ করুন' }}</span>
        </button>
      }
    }

    @if (showIosGuide()) {
      <div class="fixed inset-0 z-[700] bg-black/80 backdrop-blur-sm p-4 flex items-center justify-center">
        <div class="se-card max-w-sm w-full p-5 space-y-3 border-[#d4af37]/40">
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-bold text-slate-100">iPhone / iPad-এ ইনস্টল করুন</h3>
            <button type="button" (click)="showIosGuide.set(false)" class="text-slate-400 hover:text-white" aria-label="Close">
              <mat-icon class="!text-lg">close</mat-icon>
            </button>
          </div>
          <p class="text-xs text-slate-300 leading-relaxed">
            ১. নিচে Safari-এর <strong>Share</strong> আইকনে ট্যাপ করুন।<br />
            ২. <strong>Add to Home Screen</strong> নির্বাচন করুন।
          </p>
          <button type="button" (click)="showIosGuide.set(false)" class="se-btn-primary w-full text-xs py-2">বুঝেছি</button>
        </div>
      </div>
    }
  `,
})
export class PwaInstallButtonComponent {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);

  readonly compact = input<boolean>(false);
  protected readonly isInstallable = signal(false);
  protected readonly isInstalled = signal(false);
  protected readonly isIOS = signal(false);
  protected readonly showIosGuide = signal(false);
  private deferredPrompt: BeforeInstallPromptEvent | null = null;

  constructor() {
    if (!isPlatformBrowser(this.platformId)) return;

    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    this.isInstalled.set(standalone);

    const ua = window.navigator.userAgent.toLowerCase();
    this.isIOS.set(/iphone|ipad|ipod/.test(ua));

    const onBeforeInstall = (ev: Event) => {
      ev.preventDefault();
      this.deferredPrompt = ev as BeforeInstallPromptEvent;
      this.isInstallable.set(true);
    };
    const onInstalled = () => {
      this.isInstalled.set(true);
      this.isInstallable.set(false);
      this.deferredPrompt = null;
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);

    this.destroyRef.onDestroy(() => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    });
  }

  async install() {
    if (!this.deferredPrompt) return;
    await this.deferredPrompt.prompt();
    const { outcome } = await this.deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      this.isInstalled.set(true);
      this.isInstallable.set(false);
      this.deferredPrompt = null;
    }
  }
}
