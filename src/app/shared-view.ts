import { ChangeDetectionStrategy, Component, inject, signal, OnInit, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import * as QRCode from 'qrcode';
import { BrandLogoComponent } from './brand-logo';

interface SharedData {
  refNo?: string;
  title?: string;
  customerName?: string;
  customerPhone?: string;
  grandTotal?: number;
  advanceAmount?: number;
  balanceDue?: number;
  issuedAt?: string;
  expiresAt?: number;
  items?: { description?: string; name?: string; unit?: string; quantity?: number | string; qty?: number | string; unitRate?: number | string; rate?: number | string }[];
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-shared-view',
  standalone: true,
  imports: [CommonModule, RouterLink, BrandLogoComponent],
  template: `
    <div class="min-h-screen text-slate-200 p-4 flex flex-col items-center">
      <div class="no-print w-full max-w-[210mm] mb-4 flex items-center justify-between se-card px-4 py-3">
        <app-brand-logo [size]="34" subtitle="Shared Document View" />
        <div class="flex gap-2">
          @if (payload() && !expired()) {
            <button type="button" (click)="print()" class="se-btn-primary text-xs py-2 px-3">Print A4</button>
          }
          <a routerLink="/" class="se-btn-secondary text-xs py-2 px-3">Home</a>
        </div>
      </div>
      @if (expired()) {
        <div class="se-card max-w-md w-full p-8 text-center space-y-2 mt-10 border-amber-400/35">
          <p class="text-sm font-bold text-amber-300">এই শেয়ার লিংকের মেয়াদ শেষ হয়েছে (৩ দিন)</p>
          <p class="text-xs text-slate-400">This shared quotation link has expired after its 3-day validity window. Please request an updated link from SOHEL ENTERPRISE.</p>
        </div>
      } @else if (payload(); as p) {
        <div class="print-only-sheet shadow-2xl rounded-lg overflow-hidden">
          <div class="a4-sheet flex flex-col justify-between">
            <div class="space-y-5">
              <div class="flex justify-between items-start border-b-2 border-slate-900 pb-4">
                <app-brand-logo [size]="42" [darkText]="true" subtitle="Plumbing &amp; Sanitary Contractors" />
                <div class="text-right">
                  <p class="text-xs font-mono font-bold">REF: {{ p.refNo || 'SHARED' }}</p>
                  <p class="text-[11px] text-slate-600">{{ p.issuedAt || today }}</p>
                </div>
              </div>

              <div class="flex flex-wrap justify-between gap-4">
                <div>
                  <h2 class="text-lg font-black text-slate-900">{{ p.title || 'Shared Quotation' }}</h2>
                  @if (p.customerName) {
                    <p class="text-xs text-slate-700 mt-0.5">Client: <strong>{{ p.customerName }}</strong> {{ p.customerPhone ? '· ' + p.customerPhone : '' }}</p>
                  }
                </div>
                @if (expiryLabel()) {
                  <p class="text-[10px] text-slate-500 font-semibold">Valid until: {{ expiryLabel() }}</p>
                }
              </div>

              @if (p.items?.length) {
                <table class="w-full text-xs border-collapse border border-slate-300">
                  <thead>
                    <tr class="bg-slate-100 text-slate-800">
                      <th class="border border-slate-300 py-2 px-2 text-left">Description</th>
                      <th class="border border-slate-300 py-2 px-2 text-right">Qty</th>
                      <th class="border border-slate-300 py-2 px-2 text-right">Rate</th>
                      <th class="border border-slate-300 py-2 px-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (it of p.items; track $index) {
                      <tr>
                        <td class="border border-slate-300 py-1.5 px-2">{{ it.description || it.name || 'Item' }}</td>
                        <td class="border border-slate-300 py-1.5 px-2 text-right font-mono">{{ it.quantity ?? it.qty ?? 1 }} {{ it.unit || '' }}</td>
                        <td class="border border-slate-300 py-1.5 px-2 text-right font-mono">৳{{ Number(it.unitRate ?? it.rate ?? 0) | number:'1.0-0' }}</td>
                        <td class="border border-slate-300 py-1.5 px-2 text-right font-mono font-semibold">
                          ৳{{ (Number(it.quantity ?? it.qty ?? 1) * Number(it.unitRate ?? it.rate ?? 0)) | number:'1.0-0' }}
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              }

              <div class="flex justify-end">
                <div class="w-64 space-y-1 text-xs border border-slate-300 rounded p-3 bg-slate-50">
                  @if (p.grandTotal !== undefined) {
                    <div class="flex justify-between font-black text-sm text-slate-900">
                      <span>Grand Total</span>
                      <span class="font-mono">৳{{ p.grandTotal | number:'1.0-0' }}</span>
                    </div>
                  }
                  @if (p.advanceAmount !== undefined && p.advanceAmount > 0) {
                    <div class="flex justify-between text-emerald-700">
                      <span>Advance Paid</span>
                      <span class="font-mono">৳{{ p.advanceAmount | number:'1.0-0' }}</span>
                    </div>
                  }
                  @if (p.balanceDue !== undefined) {
                    <div class="flex justify-between font-bold text-slate-800 border-t border-slate-300 pt-1">
                      <span>Balance Due</span>
                      <span class="font-mono">৳{{ p.balanceDue | number:'1.0-0' }}</span>
                    </div>
                  }
                </div>
              </div>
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
  protected readonly Number = Number;
  readonly payload = signal<SharedData | null>(null);
  readonly expired = signal(false);
  readonly expiryLabel = signal('');
  readonly qrDataUrl = signal('');
  readonly today = new Date().toISOString().slice(0, 10);

  ngOnInit() {
    if (!isPlatformBrowser(this.platformId)) return;
    const raw = this.route.snapshot.queryParamMap.get('data');
    if (!raw) return;
    try {
      let decodedStr = '';
      try {
        const binary = atob(raw);
        const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
        decodedStr = new TextDecoder().decode(bytes);
      } catch {
        decodedStr = decodeURIComponent(atob(raw));
      }
      const decoded = JSON.parse(decodedStr) as SharedData;
      if (decoded.expiresAt && Date.now() > decoded.expiresAt) {
        this.expired.set(true);
        return;
      }
      if (decoded.expiresAt) {
        this.expiryLabel.set(new Date(decoded.expiresAt).toLocaleDateString('en-GB'));
      }
      this.payload.set(decoded);
      QRCode.toDataURL(`${window.location.origin}/verify?ref=${encodeURIComponent(decoded.refNo || 'SHARED')}`, { width: 180, margin: 1 }).then((u) => this.qrDataUrl.set(u));
    } catch { /* ignore */ }
  }
  print() { if (isPlatformBrowser(this.platformId)) window.print(); }
}
