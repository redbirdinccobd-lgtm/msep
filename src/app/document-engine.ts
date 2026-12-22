import { ChangeDetectionStrategy, Component, inject, input, output, signal, effect, computed, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import * as QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { BrandLogoComponent } from './brand-logo';
import { OfficialDocStatus, OfficialDocType } from './erp-data.service';
import { NotificationService } from './notification.service';

export interface A4DocumentPayload {
  refNo: string;
  docType: OfficialDocType;
  title: string;
  issuedAt: string;
  status: OfficialDocStatus;
  checksum: string;
  partyName?: string;
  partyPhone?: string;
  partyAddress?: string;
  projectName?: string;
  validUntil?: string;
  paymentTerms?: string;
  notes?: string;
  rows: { label: string; category?: string; qty?: number | string; unit?: string; rate?: number | string; total?: number | string }[];
  subtotal?: number;
  laborCharge?: number;
  transportCharge?: number;
  additionalExpense?: number;
  discount?: number;
  vatPercent?: number;
  vatAmount?: number;
  grandTotal?: number;
  advanceAmount?: number;
  balanceDue?: number;
  companyName?: string;
  companyAddress?: string;
  companyPhone?: string;
  companyEmail?: string;
}

function numberToWordsBdt(num: number): string {
  const n = Math.round(Math.max(0, Number(num) || 0));
  if (n === 0) return 'Zero Taka Only';
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const twoDigits = (x: number): string => {
    if (x < 20) return ones[x];
    const t = Math.floor(x / 10);
    const o = x % 10;
    return `${tens[t]}${o ? ' ' + ones[o] : ''}`;
  };

  const threeDigits = (x: number): string => {
    const h = Math.floor(x / 100);
    const rest = x % 100;
    return `${h ? ones[h] + ' Hundred' : ''}${h && rest ? ' ' : ''}${rest ? twoDigits(rest) : ''}`;
  };

  // South Asian numbering (Crore, Lakh, Thousand, Hundred)
  const parts: string[] = [];
  const crore = Math.floor(n / 10000000);
  const lakh = Math.floor((n % 10000000) / 100000);
  const thousand = Math.floor((n % 100000) / 1000);
  const remainder = n % 1000;

  if (crore) parts.push(`${twoDigits(crore)} Crore`);
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
  if (remainder) parts.push(threeDigits(remainder));

  return `${parts.join(' ').trim()} Taka Only`;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-document-engine',
  standalone: true,
  imports: [CommonModule, MatIconModule, BrandLogoComponent],
  template: `
    <div class="fixed inset-0 z-[500] bg-black/90 backdrop-blur-sm overflow-y-auto p-3 sm:p-6 flex flex-col items-center">
      <!-- Action Toolbar (Hidden in Print) -->
      <div class="no-print w-full max-w-[210mm] mb-4 flex flex-wrap items-center justify-between gap-3 se-card px-4 py-3 border-[#d4af37]/30">
        <div class="flex items-center gap-2.5 min-w-0">
          <mat-icon class="text-[#f4dc82] shrink-0">description</mat-icon>
          <div class="min-w-0">
            <p class="text-sm font-bold text-slate-100 truncate">{{ doc().docType }} — Executive A4 Preview</p>
            <p class="text-[11px] font-mono text-slate-400 truncate">Ref: {{ doc().refNo }} · 210 × 297 mm · High-DPI Ready</p>
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" (click)="exportPdf()" [disabled]="exporting()" class="se-btn-primary min-h-[40px] text-xs py-2 px-3.5">
            <mat-icon class="!text-base">{{ exporting() ? 'hourglass_top' : 'download' }}</mat-icon>
            <span>{{ exporting() ? 'Generating...' : 'Download A4 PDF' }}</span>
          </button>
          <button type="button" (click)="printDoc()" class="se-btn-secondary min-h-[40px] text-xs py-2 px-3.5">
            <mat-icon class="!text-base">print</mat-icon>
            <span>Print</span>
          </button>
          <button type="button" (click)="closed.emit()" class="se-btn-secondary min-h-[40px] text-xs py-2 px-3">Close</button>
        </div>
      </div>

      <!-- Exact A4 Paper Sheet (210 × 297 mm) -->
      <div class="print-only-sheet overflow-x-auto max-w-full shadow-2xl rounded-lg">
        <div id="se-a4-sheet" class="a4-sheet flex flex-col justify-between text-slate-900">
          <!-- Executive Top Champagne-Gold Accent Ribbon -->
          <div class="absolute top-0 left-0 right-0 h-[5px] bg-gradient-to-r from-[#0f172a] via-[#b89728] to-[#0f172a]"></div>

          <!-- Tamper-Evident Diagonal Watermark -->
          <div aria-hidden="true" class="pointer-events-none select-none absolute inset-0 flex items-center justify-center opacity-[0.04]">
            <div class="-rotate-35 text-center whitespace-nowrap">
              <div class="text-[52px] font-black tracking-[0.18em] text-slate-900">SOHEL ENTERPRISE</div>
              <div class="text-[17px] font-bold tracking-[0.3em] text-slate-800 mt-1">{{ doc().refNo }}</div>
            </div>
          </div>

          <!-- Main Document Body -->
          <div class="relative z-10 space-y-5 pt-1">
            <!-- Letterhead -->
            <div class="flex items-start justify-between gap-4 border-b-2 border-[#0f172a] pb-4">
              <div class="space-y-1.5">
                <app-brand-logo [size]="46" [darkText]="true" subtitle="মেসার্স সোহেল এন্টারপ্রাইজ · Plumbing &amp; Sanitary" />
                <p class="text-[10.5px] text-slate-600 leading-snug max-w-[300px]">{{ doc().companyAddress || 'Rampura Main Road, Hatirjheel, Dhaka-1219, Bangladesh' }}</p>
                <p class="text-[10.5px] text-slate-700 font-medium">
                  Tel: <span class="font-mono">{{ doc().companyPhone || '+880 1800-000000' }}</span> · {{ doc().companyEmail || 'redbird.inc.co.bd@gmail.com' }}
                </p>
              </div>
              <div class="text-right space-y-1 shrink-0">
                <p class="text-[9.5px] font-bold uppercase tracking-[0.22em] text-[#9e7d19]">Official Authenticated Record</p>
                <h1 class="text-[20px] font-black text-[#0f172a] uppercase leading-tight">{{ doc().docType }}</h1>
                <p class="text-[11.5px] font-mono font-bold text-[#0f172a] pt-0.5">REF: {{ doc().refNo }}</p>
                <p class="text-[10.5px] text-slate-600">Date: <span class="font-mono">{{ doc().issuedAt }}</span></p>
                <span class="inline-block px-2.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider rounded border border-[#b89728] text-[#7c6111] bg-[#fdf9ec]">
                  {{ doc().status }}
                </span>
              </div>
            </div>

            <!-- Metadata & Party Details Box -->
            <div class="grid grid-cols-12 gap-4 bg-[#f8fafc] border border-slate-200 rounded-md p-3.5 text-[11.5px] leading-relaxed" style="break-inside: avoid;">
              <div class="col-span-7 space-y-1">
                <p class="text-[9.5px] font-bold uppercase tracking-wider text-slate-500">Subject / Document Title</p>
                <p class="text-[13.5px] font-bold text-[#0f172a] leading-snug">{{ doc().title }}</p>
                @if (doc().projectName) {
                  <p class="text-slate-700"><strong>Project:</strong> {{ doc().projectName }}</p>
                }
                @if (doc().validUntil) {
                  <p class="text-slate-700"><strong>Valid Until:</strong> <span class="font-mono">{{ doc().validUntil }}</span></p>
                }
              </div>
              <div class="col-span-5 space-y-1 border-l border-slate-300 pl-3.5">
                <p class="text-[9.5px] font-bold uppercase tracking-wider text-slate-500">Issued To / Party</p>
                <p class="font-bold text-[#0f172a] text-[12.5px]">{{ doc().partyName || 'Valued Client' }}</p>
                @if (doc().partyPhone) {
                  <p class="font-mono text-slate-700">{{ doc().partyPhone }}</p>
                }
                @if (doc().partyAddress) {
                  <p class="text-slate-600 leading-snug">{{ doc().partyAddress }}</p>
                }
              </div>
            </div>

            <!-- Itemized Table -->
            <table class="w-full border-collapse text-[11px] leading-snug">
              <thead>
                <tr class="bg-[#0f172a] text-white text-left">
                  <th class="py-2.5 px-2 w-8 font-semibold">#</th>
                  <th class="py-2.5 px-2.5 font-semibold">Description / বিবরণ</th>
                  <th class="py-2.5 px-2 font-semibold">Category</th>
                  <th class="py-2.5 px-2 text-right font-semibold">Qty</th>
                  <th class="py-2.5 px-2 font-semibold">Unit</th>
                  <th class="py-2.5 px-2 text-right font-semibold">Rate (৳)</th>
                  <th class="py-2.5 px-2.5 text-right font-semibold">Amount (৳)</th>
                </tr>
              </thead>
              <tbody>
                @for (row of doc().rows; track $index) {
                  <tr class="border-b border-slate-200" [class]="$index % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'" style="break-inside: avoid;">
                    <td class="py-2 px-2 font-mono text-slate-500">{{ $index + 1 }}</td>
                    <td class="py-2 px-2.5 font-medium text-slate-900">{{ row.label }}</td>
                    <td class="py-2 px-2 text-slate-600">{{ row.category || '—' }}</td>
                    <td class="py-2 px-2 text-right font-mono tabular-nums">{{ row.qty ?? '—' }}</td>
                    <td class="py-2 px-2 text-slate-600">{{ row.unit || '—' }}</td>
                    <td class="py-2 px-2 text-right font-mono tabular-nums">{{ row.rate ?? '—' }}</td>
                    <td class="py-2 px-2.5 text-right font-mono font-bold text-slate-900 tabular-nums">{{ row.total ?? '—' }}</td>
                  </tr>
                }
              </tbody>
            </table>

            <!-- Totals & Amount in Words -->
            @if (doc().grandTotal !== undefined) {
              <div class="grid grid-cols-12 gap-4 items-start pt-1" style="break-inside: avoid;">
                <div class="col-span-6 space-y-2">
                  <div class="border border-[#d4af37]/45 bg-[#fdf9ec] rounded-md p-3 text-[10.5px] leading-relaxed">
                    <p class="font-bold uppercase tracking-wider text-[#7c6111] text-[9.5px]">Amount In Words (BDT)</p>
                    <p class="font-semibold text-[#0f172a] mt-0.5">{{ amountInWords() }}</p>
                  </div>
                </div>
                <div class="col-span-6 border border-slate-300 rounded-md overflow-hidden text-[11px]">
                  @if (doc().subtotal !== undefined) {
                    <div class="flex justify-between px-3 py-1.5 border-b border-slate-200 bg-white">
                      <span class="text-slate-600">Materials Subtotal</span>
                      <span class="font-mono font-medium tabular-nums">৳{{ doc().subtotal | number:'1.0-0' }}</span>
                    </div>
                  }
                  @if ((doc().laborCharge || 0) > 0) {
                    <div class="flex justify-between px-3 py-1.5 border-b border-slate-200 bg-white">
                      <span class="text-slate-600">Labor / Fitting Charge</span>
                      <span class="font-mono font-medium tabular-nums">৳{{ doc().laborCharge | number:'1.0-0' }}</span>
                    </div>
                  }
                  @if ((doc().transportCharge || 0) > 0) {
                    <div class="flex justify-between px-3 py-1.5 border-b border-slate-200 bg-white">
                      <span class="text-slate-600">Transport &amp; Logistics</span>
                      <span class="font-mono font-medium tabular-nums">৳{{ doc().transportCharge | number:'1.0-0' }}</span>
                    </div>
                  }
                  @if ((doc().additionalExpense || 0) > 0) {
                    <div class="flex justify-between px-3 py-1.5 border-b border-slate-200 bg-white">
                      <span class="text-slate-600">Additional Expense</span>
                      <span class="font-mono font-medium tabular-nums">৳{{ doc().additionalExpense | number:'1.0-0' }}</span>
                    </div>
                  }
                  @if ((doc().discount || 0) > 0) {
                    <div class="flex justify-between px-3 py-1.5 border-b border-slate-200 bg-white text-rose-700">
                      <span>Discount / ছাড়</span>
                      <span class="font-mono font-medium tabular-nums">-৳{{ doc().discount | number:'1.0-0' }}</span>
                    </div>
                  }
                  @if ((doc().vatPercent || 0) > 0) {
                    <div class="flex justify-between px-3 py-1.5 border-b border-slate-200 bg-white">
                      <span class="text-slate-600">VAT ({{ doc().vatPercent }}%)</span>
                      <span class="font-mono font-medium tabular-nums">৳{{ doc().vatAmount | number:'1.0-0' }}</span>
                    </div>
                  }
                  <div class="flex justify-between px-3 py-2 bg-[#0f172a] text-white font-bold text-[13px]">
                    <span>Grand Total</span>
                    <span class="font-mono text-[#f4dc82] tabular-nums">৳{{ doc().grandTotal | number:'1.0-0' }}</span>
                  </div>
                  @if ((doc().advanceAmount || 0) > 0) {
                    <div class="flex justify-between px-3 py-1.5 bg-slate-50 border-t border-slate-200">
                      <span class="text-slate-700">Advance Paid</span>
                      <span class="font-mono font-semibold text-emerald-700 tabular-nums">৳{{ doc().advanceAmount | number:'1.0-0' }}</span>
                    </div>
                    <div class="flex justify-between px-3 py-1.5 bg-slate-100 border-t border-slate-300 font-bold text-[#0f172a]">
                      <span>Balance Due</span>
                      <span class="font-mono tabular-nums">৳{{ doc().balanceDue | number:'1.0-0' }}</span>
                    </div>
                  }
                </div>
              </div>
            }

            <!-- Terms & Notes -->
            @if (doc().paymentTerms || doc().notes) {
              <div class="space-y-2 text-[10.5px] text-slate-700 leading-relaxed" style="break-inside: avoid;">
                @if (doc().paymentTerms) {
                  <div class="border border-slate-200 rounded p-2.5 bg-slate-50">
                    <strong class="text-[#0f172a]">Payment Terms:</strong> {{ doc().paymentTerms }}
                  </div>
                }
                @if (doc().notes) {
                  <div class="border border-slate-200 rounded p-2.5">
                    <strong class="text-[#0f172a]">Notes:</strong> {{ doc().notes }}
                  </div>
                }
              </div>
            }
          </div>

          <!-- Footer: 3 Signatures + QR Verification Bar -->
          <div class="relative z-10 pt-6 mt-6 border-t border-slate-300 space-y-4" style="break-inside: avoid;">
            <div class="grid grid-cols-3 gap-6 text-center text-[10.5px] font-semibold text-slate-800 pt-9">
              <div class="border-t border-slate-800 pt-1.5">
                <p>মেকানিকের স্বাক্ষর</p>
                <p class="text-[9.5px] text-slate-500 font-normal">Mechanic's Signature</p>
              </div>
              <div class="border-t border-slate-800 pt-1.5">
                <p>ম্যানেজারের স্বাক্ষর</p>
                <p class="text-[9.5px] text-slate-500 font-normal">Manager's Signature</p>
              </div>
              <div class="border-t border-slate-800 pt-1.5">
                <p>গ্রাহক / কর্তৃপক্ষ</p>
                <p class="text-[9.5px] text-slate-500 font-normal">Authorized Signature</p>
              </div>
            </div>

            <div class="flex items-center justify-between gap-4 bg-[#f8fafc] border border-slate-300 rounded-md p-3">
              <div class="text-[9.5px] text-slate-600 space-y-0.5 leading-snug">
                <p class="font-bold text-[#0f172a] uppercase tracking-wider">Security Authenticity Verification · Scan QR</p>
                <p>Ref: <span class="font-mono font-bold text-slate-900">{{ doc().refNo }}</span> · Checksum: <span class="font-mono font-bold text-[#7c6111]">{{ doc().checksum }}</span></p>
                <p class="font-mono text-slate-700 break-all">{{ verifyUrl() }}</p>
              </div>
              @if (qrDataUrl()) {
                <img [src]="qrDataUrl()" alt="Verification QR" class="w-[70px] h-[70px] border border-slate-300 bg-white p-1 shrink-0 rounded-sm" />
              }
            </div>
            <p class="text-[9px] text-center text-slate-400">Generated digitally by SOHEL ENTERPRISE Executive ERP · Valid without seal when QR checksum matches online registry.</p>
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

  protected readonly amountInWords = computed(() => numberToWordsBdt(this.doc().grandTotal || 0));

  constructor() {
    effect(() => {
      const current = this.doc();
      if (isPlatformBrowser(this.platformId)) {
        const url = `${window.location.origin}/verify?ref=${encodeURIComponent(current.refNo)}`;
        this.verifyUrl.set(url);
        QRCode.toDataURL(url, { width: 240, margin: 1, errorCorrectionLevel: 'M' })
          .then((d) => this.qrDataUrl.set(d))
          .catch(() => this.qrDataUrl.set(''));
      }
    });
  }

  printDoc() {
    if (isPlatformBrowser(this.platformId)) window.print();
  }

  async exportPdf() {
    if (!isPlatformBrowser(this.platformId)) return;
    const el = document.getElementById('se-a4-sheet');
    if (!el) return;
    this.exporting.set(true);
    try {
      if ('fonts' in document) {
        await document.fonts.ready;
      }
      const canvas = await html2canvas(el, {
        scale: 2.5,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
      });
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
      const imgData = canvas.toDataURL('image/png');
      const imgW = 210;
      const imgH = (canvas.height * imgW) / canvas.width;
      const pageH = 297;
      let left = imgH;
      let pos = 0;

      pdf.addImage(imgData, 'PNG', 0, pos, imgW, imgH, undefined, 'FAST');
      left -= pageH;
      while (left > 2) {
        pos = left - imgH;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, pos, imgW, imgH, undefined, 'FAST');
        left -= pageH;
      }

      pdf.save(`${this.doc().refNo}.pdf`);
      this.notify.success(`Exported high-resolution ${this.doc().refNo}.pdf`);
    } catch {
      this.notify.error('PDF export failed');
    } finally {
      this.exporting.set(false);
    }
  }
}
