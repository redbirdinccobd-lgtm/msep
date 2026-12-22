import { ChangeDetectionStrategy, Component, inject, input, output, signal, effect, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import * as QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { BrandLogoComponent } from './brand-logo';
import { OfficialDocStatus, OfficialDocType } from './erp-data.service';
import { NotificationService } from './notification.service';

export interface A4DocumentPayload {
  refNo: string; docType: OfficialDocType; title: string; issuedAt: string; status: OfficialDocStatus; checksum: string;
  partyName?: string; partyPhone?: string; partyAddress?: string; projectName?: string; validUntil?: string; paymentTerms?: string; notes?: string;
  rows: { label: string; category?: string; qty?: number | string; unit?: string; rate?: number | string; total?: number | string }[];
  subtotal?: number; laborCharge?: number; transportCharge?: number; additionalExpense?: number; discount?: number;
  vatPercent?: number; vatAmount?: number; grandTotal?: number; advanceAmount?: number; balanceDue?: number;
  companyName?: string; companyAddress?: string; companyPhone?: string; companyEmail?: string;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-document-engine',
  standalone: true,
  imports: [CommonModule, MatIconModule, BrandLogoComponent],
  template: `
    <div class="fixed inset-0 z-[500] bg-slate-950/90 backdrop-blur-sm overflow-y-auto p-3 sm:p-6 flex flex-col items-center">
      <div class="no-print w-full max-w-[210mm] mb-4 flex flex-wrap items-center justify-between gap-3 se-card px-4 py-3">
        <div class="flex items-center gap-2.5">
          <mat-icon class="text-sky-400">description</mat-icon>
          <div>
            <p class="text-sm font-bold text-slate-100">{{ doc().docType }} — A4 Official Preview</p>
            <p class="text-[11px] font-mono text-slate-400">Ref: {{ doc().refNo }} · 210 × 297 mm</p>
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" (click)="exportPdf()" [disabled]="exporting()" class="se-btn-primary text-xs py-2 px-3.5">{{ exporting() ? 'Generating...' : 'Download A4 PDF' }}</button>
          <button type="button" (click)="printDoc()" class="se-btn-secondary text-xs py-2 px-3.5">Print</button>
          <button type="button" (click)="closed.emit()" class="se-btn-secondary text-xs py-2 px-3">Close</button>
        </div>
      </div>

      <div class="print-only-sheet overflow-x-auto max-w-full shadow-2xl rounded-lg">
        <div id="se-a4-sheet" class="a4-sheet flex flex-col justify-between text-slate-900">
          <div aria-hidden="true" class="pointer-events-none select-none absolute inset-0 flex items-center justify-center opacity-[0.045]">
            <div class="-rotate-35 text-center whitespace-nowrap">
              <div class="text-[54px] font-black tracking-[0.18em] text-slate-900">SOHEL ENTERPRISE</div>
              <div class="text-[18px] font-bold tracking-[0.3em] text-slate-800 mt-1">{{ doc().refNo }}</div>
            </div>
          </div>

          <div class="relative z-10 space-y-5">
            <div class="flex items-start justify-between border-b-2 border-slate-900 pb-4">
              <div class="space-y-1">
                <app-brand-logo [size]="44" [darkText]="true" subtitle="Plumbing &amp; Sanitary Contractors" />
                <p class="text-[11px] text-slate-600 pt-1">{{ doc().companyAddress || 'Rampura Main Road, Hatirjheel, Dhaka-1219' }}</p>
                <p class="text-[11px] text-slate-600">Tel: {{ doc().companyPhone || '+880 1800-000000' }} · {{ doc().companyEmail || 'redbird.inc.co.bd@gmail.com' }}</p>
              </div>
              <div class="text-right space-y-1">
                <p class="text-[10px] font-bold uppercase tracking-[0.2em] text-sky-700">Official Document</p>
                <h1 class="text-xl font-black text-slate-900 uppercase leading-none">{{ doc().docType }}</h1>
                <p class="text-xs font-mono font-bold text-slate-800 pt-1">REF: {{ doc().refNo }}</p>
                <p class="text-[11px] text-slate-600">Date: {{ doc().issuedAt }}</p>
                <span class="inline-block px-2 py-0.5 text-[10px] font-bold uppercase rounded border border-sky-500 text-sky-800 bg-sky-50">{{ doc().status }}</span>
              </div>
            </div>

            <div class="grid grid-cols-12 gap-4 bg-slate-50 border border-slate-200 rounded-md p-3.5 text-xs">
              <div class="col-span-7 space-y-1">
                <p class="text-[10px] font-bold uppercase text-slate-500">Title</p>
                <p class="text-sm font-bold text-slate-900">{{ doc().title }}</p>
                @if (doc().projectName) { <p><strong>Project:</strong> {{ doc().projectName }}</p> }
                @if (doc().validUntil) { <p><strong>Valid Until:</strong> {{ doc().validUntil }}</p> }
              </div>
              <div class="col-span-5 space-y-1 border-l border-slate-200 pl-3.5">
                <p class="text-[10px] font-bold uppercase text-slate-500">Party</p>
                <p class="font-bold text-slate-900">{{ doc().partyName || 'Valued Client' }}</p>
                @if (doc().partyPhone) { <p class="font-mono">{{ doc().partyPhone }}</p> }
                @if (doc().partyAddress) { <p>{{ doc().partyAddress }}</p> }
              </div>
            </div>

            <table class="w-full border-collapse text-xs">
              <thead>
                <tr class="bg-slate-900 text-white text-left">
                  <th class="py-2 px-2 w-8">#</th><th class="py-2 px-2">Description</th><th class="py-2 px-2">Category</th>
                  <th class="py-2 px-2 text-right">Qty</th><th class="py-2 px-2">Unit</th><th class="py-2 px-2 text-right">Rate</th><th class="py-2 px-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                @for (row of doc().rows; track $index) {
                  <tr class="border-b border-slate-200">
                    <td class="py-2 px-2 font-mono text-slate-500">{{ $index + 1 }}</td>
                    <td class="py-2 px-2 font-medium">{{ row.label }}</td>
                    <td class="py-2 px-2 text-slate-600">{{ row.category || '—' }}</td>
                    <td class="py-2 px-2 text-right font-mono">{{ row.qty ?? '—' }}</td>
                    <td class="py-2 px-2 text-slate-600">{{ row.unit || '—' }}</td>
                    <td class="py-2 px-2 text-right font-mono">{{ row.rate ?? '—' }}</td>
                    <td class="py-2 px-2 text-right font-mono font-bold">{{ row.total ?? '—' }}</td>
                  </tr>
                }
              </tbody>
            </table>

            @if (doc().grandTotal !== undefined) {
              <div class="flex justify-end">
                <div class="w-72 border border-slate-200 rounded-md overflow-hidden text-xs">
                  @if (doc().subtotal !== undefined) { <div class="flex justify-between px-3 py-1.5 border-b border-slate-100"><span>Materials</span><span class="font-mono">৳{{ doc().subtotal | number:'1.0-0' }}</span></div> }
                  @if ((doc().laborCharge || 0) > 0) { <div class="flex justify-between px-3 py-1.5 border-b border-slate-100"><span>Labor</span><span class="font-mono">৳{{ doc().laborCharge | number:'1.0-0' }}</span></div> }
                  @if ((doc().discount || 0) > 0) { <div class="flex justify-between px-3 py-1.5 border-b border-slate-100 text-rose-700"><span>Discount</span><span class="font-mono">-৳{{ doc().discount | number:'1.0-0' }}</span></div> }
                  @if ((doc().vatPercent || 0) > 0) { <div class="flex justify-between px-3 py-1.5 border-b border-slate-100"><span>VAT ({{ doc().vatPercent }}%)</span><span class="font-mono">৳{{ doc().vatAmount | number:'1.0-0' }}</span></div> }
                  <div class="flex justify-between px-3 py-2 bg-slate-900 text-white font-bold text-sm"><span>Grand Total</span><span class="font-mono">৳{{ doc().grandTotal | number:'1.0-0' }}</span></div>
                  @if ((doc().advanceAmount || 0) > 0) {
                    <div class="flex justify-between px-3 py-1.5 bg-slate-50 border-t border-slate-200"><span>Advance</span><span class="font-mono text-emerald-700">৳{{ doc().advanceAmount | number:'1.0-0' }}</span></div>
                    <div class="flex justify-between px-3 py-1.5 bg-slate-50 border-t border-slate-200 font-bold"><span>Balance Due</span><span class="font-mono">৳{{ doc().balanceDue | number:'1.0-0' }}</span></div>
                  }
                </div>
              </div>
            }

            @if (doc().paymentTerms || doc().notes) {
              <div class="space-y-2 text-[11px] text-slate-700">
                @if (doc().paymentTerms) { <div class="border border-slate-200 rounded p-2.5 bg-slate-50"><strong>Payment Terms:</strong> {{ doc().paymentTerms }}</div> }
                @if (doc().notes) { <div class="border border-slate-200 rounded p-2.5"><strong>Notes:</strong> {{ doc().notes }}</div> }
              </div>
            }
          </div>

          <div class="relative z-10 pt-8 mt-8 border-t border-slate-300 space-y-5">
            <div class="grid grid-cols-3 gap-6 text-center text-[11px] font-semibold text-slate-700 pt-8">
              <div class="border-t border-slate-800 pt-1.5"><p>মেকানিকের স্বাক্ষর</p><p class="text-[10px] text-slate-500 font-normal">Mechanic's Signature</p></div>
              <div class="border-t border-slate-800 pt-1.5"><p>ম্যানেজারের স্বাক্ষর</p><p class="text-[10px] text-slate-500 font-normal">Manager's Signature</p></div>
              <div class="border-t border-slate-800 pt-1.5"><p>গ্রাহক / কর্তৃপক্ষ</p><p class="text-[10px] text-slate-500 font-normal">Authorized Signature</p></div>
            </div>
            <div class="flex items-center justify-between gap-4 bg-slate-50 border border-slate-200 rounded-md p-3">
              <div class="text-[10px] text-slate-600 space-y-0.5">
                <p class="font-bold text-slate-900 uppercase">Security Authenticity Verification</p>
                <p>Ref: <span class="font-mono">{{ doc().refNo }}</span> · Checksum: <span class="font-mono">{{ doc().checksum }}</span></p>
                <p class="font-mono text-sky-700 break-all">{{ verifyUrl() }}</p>
              </div>
              @if (qrDataUrl()) { <img [src]="qrDataUrl()" alt="Verification QR" class="w-[72px] h-[72px] border border-slate-300 bg-white p-1 shrink-0" /> }
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class DocumentEngineComponent {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly notify = inject(NotificationService);
  doc = input.required<A4DocumentPayload>();
  closed = output<void>();
  readonly qrDataUrl = signal('');
  readonly verifyUrl = signal('');
  readonly exporting = signal(false);

  constructor() {
    effect(() => {
      const current = this.doc();
      if (isPlatformBrowser(this.platformId)) {
        const url = `${window.location.origin}/verify?ref=${encodeURIComponent(current.refNo)}`;
        this.verifyUrl.set(url);
        QRCode.toDataURL(url, { width: 220, margin: 1, errorCorrectionLevel: 'M' }).then((d) => this.qrDataUrl.set(d)).catch(() => this.qrDataUrl.set(''));
      }
    });
  }

  printDoc() { if (isPlatformBrowser(this.platformId)) window.print(); }

  async exportPdf() {
    const el = document.getElementById('se-a4-sheet'); if (!el) return;
    this.exporting.set(true);
    try {
      const canvas = await html2canvas(el, { scale: 2, useCORS: true, backgroundColor: '#ffffff', logging: false });
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const imgH = (canvas.height * 210) / canvas.width;
      let left = imgH, pos = 0;
      pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, pos, 210, imgH);
      left -= 297;
      while (left > 1) { pos = left - imgH; pdf.addPage(); pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, pos, 210, imgH); left -= 297; }
      pdf.save(`${this.doc().refNo}.pdf`);
      this.notify.success(`Exported ${this.doc().refNo}.pdf`);
    } catch { this.notify.error('PDF export failed'); } finally { this.exporting.set(false); }
  }
}
