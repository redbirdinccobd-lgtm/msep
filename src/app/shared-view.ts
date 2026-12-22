import { ChangeDetectionStrategy, Component, inject, signal, OnInit, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import * as QRCode from 'qrcode';
import { BrandLogoComponent } from './brand-logo';

interface SharedData { refNo?: string; title?: string; customerName?: string; grandTotal?: number; issuedAt?: string; items?: { description?: string; name?: string; quantity?: number | string; qty?: number | string; unitRate?: number | string; rate?: number | string }[]; }

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-shared-view',
  standalone: true,
  imports: [CommonModule, RouterLink, BrandLogoComponent],
  template: `
    <div class="min-h-screen bg-[#060b14] text-slate-200 p-4 flex flex-col items-center">
      <div class="no-print w-full max-w-[210mm] mb-4 flex items-center justify-between se-card px-4 py-3">
        <app-brand-logo [size]="34" subtitle="Shared Document View" />
        <div class="flex gap-2">
          <button type="button" (click)="print()" class="se-btn-primary text-xs py-2 px-3">Print A4</button>
          <a routerLink="/" class="se-btn-secondary text-xs py-2 px-3">Home</a>
        </div>
      </div>
      @if (payload(); as p) {
        <div class="print-only-sheet shadow-2xl rounded-lg overflow-hidden">
          <div class="a4-sheet flex flex-col justify-between">
            <div class="space-y-4">
              <div class="flex justify-between items-start border-b-2 border-slate-900 pb-4">
                <app-brand-logo [size]="42" [darkText]="true" subtitle="Plumbing &amp; Sanitary Contractors" />
                <div class="text-right"><p class="text-xs font-mono font-bold">REF: {{ p.refNo || 'SHARED' }}</p><p class="text-[11px] text-slate-600">{{ p.issuedAt || today }}</p></div>
              </div>
              <h2 class="text-lg font-black">{{ p.title || 'Shared Quotation' }}</h2>
              @if (p.grandTotal !== undefined) { <p class="text-sm font-mono font-bold">Total: ৳{{ p.grandTotal | number:'1.0-0' }}</p> }
            </div>
            <div class="pt-4 border-t border-slate-300 flex items-center justify-between">
              <p class="text-[10px] text-slate-600">Scan QR code to verify document status online.</p>
              @if (qrDataUrl()) { <img [src]="qrDataUrl()" alt="QR" class="w-16 h-16 border p-0.5 bg-white" /> }
            </div>
          </div>
        </div>
      } @else { <div class="se-card p-8 text-xs text-slate-400 mt-10">No valid shared document found in this link.</div> }
    </div>
  `,
})
export class SharedViewComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly platformId = inject(PLATFORM_ID);
  readonly payload = signal<SharedData | null>(null);
  readonly qrDataUrl = signal('');
  readonly today = new Date().toISOString().slice(0, 10);

  ngOnInit() {
    if (!isPlatformBrowser(this.platformId)) return;
    const raw = this.route.snapshot.queryParamMap.get('data');
    if (!raw) return;
    try {
      const decoded = JSON.parse(decodeURIComponent(atob(raw))) as SharedData;
      this.payload.set(decoded);
      QRCode.toDataURL(`${window.location.origin}/verify?ref=${encodeURIComponent(decoded.refNo || 'SHARED')}`, { width: 180, margin: 1 }).then((u) => this.qrDataUrl.set(u));
    } catch { /* ignore */ }
  }
  print() { if (isPlatformBrowser(this.platformId)) window.print(); }
}
