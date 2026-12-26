import { ChangeDetectionStrategy, Component, inject, input, output, signal, effect, computed, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import * as QRCode from 'qrcode';
import { OfficialDocStatus, OfficialDocType } from './erp-data.service';
import { NotificationService } from './notification.service';
import { SmsComposerComponent, SmsComposerPayload } from './sms-composer';
import { exportElementToA4Pdf } from './a4-pdf-exporter';
import {
  DEFAULT_AGREEMENT_CLAUSES_BN,
  DEFAULT_AGREEMENT_CLAUSES_EN,
  DEFAULT_PAYMENT_TERMS_BN,
  formatDateBn,
  formatNumberBn,
  formatRefNoBn,
  numberToWordsBengali,
  toBengaliDigits,
  translateCategoryBn,
  translateDocTypeBn,
  translateItemNameToBn,
  translateItemNameToEn,
  translateStatusBn,
  translateUnitBn,
} from './plumbing-catalog';

export interface A4DocumentRow {
  label: string;
  category?: string;
  qty?: number | string;
  unit?: string;
  rate?: number | string;
  total?: number | string;
  checkStatus?: 'Selected' | 'Pending' | 'Installed' | string;
  remarks?: string;
}

export interface ChecklistDeliverySignature {
  name: string;
  roleLabel: string;
  date: string;
  dataUrl: string;
}

export interface A4DocumentPayload {
  refNo: string;
  docType: OfficialDocType;
  title: string;
  issuedAt: string;
  status: OfficialDocStatus;
  checksum: string;
  language?: 'bn' | 'en';
  headerQrMode?: 'maps' | 'phone' | 'verify';
  companyMapQuery?: string;
  isAgreement?: boolean;
  isChecklist?: boolean;
  deliverySignatures?: {
    storeManager?: ChecklistDeliverySignature;
    receiver?: ChecklistDeliverySignature;
  };
  agreementTimeline?: string;
  agreementClauses?: string[];
  partyName?: string;
  partyPhone?: string;
  partyAddress?: string;
  projectName?: string;
  validUntil?: string;
  paymentTerms?: string;
  notes?: string;
  rows: A4DocumentRow[];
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
  ownerName?: string;
  ownerTitle?: string;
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
  imports: [CommonModule, MatIconModule, SmsComposerComponent],
  template: `
    <div class="fixed inset-0 z-[500] bg-black/90 backdrop-blur-sm overflow-y-auto p-3 sm:p-6 flex flex-col items-center">
      <!-- Action Toolbar (Hidden in Print) -->
      <div class="no-print w-full max-w-[210mm] mb-4 flex flex-wrap items-center justify-between gap-3 se-card px-4 py-3 border-[#d4af37]/30">
        <div class="flex items-center gap-2.5 min-w-0">
          <mat-icon class="text-[#f4dc82] shrink-0">description</mat-icon>
          <div class="min-w-0">
            <p class="text-sm font-bold text-slate-100 truncate">
              {{ isBn() ? docTypeLabel() + ' — প্রিন্ট ও পিডিএফ প্রিভিউ' : docTypeLabel() + ' — Executive A4 Preview' }}
            </p>
            <p class="text-[11px] font-mono text-slate-400 truncate">
              {{ isBn() ? 'স্মারক: ' + displayRefNo() + ' · এ-৪ মাপ' : 'Ref: ' + doc().refNo + ' · 210 × 297 mm' }}
            </p>
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <!-- Header QR Mode Switcher -->
          <div class="inline-flex rounded-lg border border-[#d4af37]/35 bg-[#080e1a] p-0.5 text-[11px] font-bold" role="group" aria-label="Header QR Action">
            <button
              type="button"
              (click)="headerQrMode.set('maps')"
              class="px-2 py-1.5 rounded-md transition flex items-center gap-1"
              [class]="headerQrMode() === 'maps' ? 'bg-[#d4af37] text-[#050811]' : 'text-slate-300 hover:text-white'">
              <mat-icon class="!text-xs">location_on</mat-icon>
              <span>{{ isBn() ? 'ম্যাপ' : 'Maps' }}</span>
            </button>
            <button
              type="button"
              (click)="headerQrMode.set('phone')"
              class="px-2 py-1.5 rounded-md transition flex items-center gap-1"
              [class]="headerQrMode() === 'phone' ? 'bg-[#d4af37] text-[#050811]' : 'text-slate-300 hover:text-white'">
              <mat-icon class="!text-xs">call</mat-icon>
              <span>{{ isBn() ? 'কল' : 'Call' }}</span>
            </button>
            <button
              type="button"
              (click)="headerQrMode.set('verify')"
              class="px-2 py-1.5 rounded-md transition flex items-center gap-1"
              [class]="headerQrMode() === 'verify' ? 'bg-[#d4af37] text-[#050811]' : 'text-slate-300 hover:text-white'">
              <mat-icon class="!text-xs">qr_code_2</mat-icon>
              <span>{{ isBn() ? 'যাচাই' : 'Verify' }}</span>
            </button>
          </div>
          <!-- Language Switcher -->
          <div class="inline-flex rounded-lg border border-[#d4af37]/35 bg-[#080e1a] p-0.5 text-[11px] font-bold" role="group" aria-label="Document Language">
            <button
              type="button"
              (click)="lang.set('bn')"
              class="px-2.5 py-1.5 rounded-md transition"
              [class]="isBn() ? 'bg-[#d4af37] text-[#050811]' : 'text-slate-300 hover:text-white'">
              শুদ্ধ বাংলা
            </button>
            <button
              type="button"
              (click)="lang.set('en')"
              class="px-2.5 py-1.5 rounded-md transition"
              [class]="!isBn() ? 'bg-[#d4af37] text-[#050811]' : 'text-slate-300 hover:text-white'">
              English
            </button>
          </div>
          <button type="button" (click)="exportPdf()" [disabled]="exporting()" class="se-btn-primary min-h-[40px] text-xs py-2 px-3.5">
            <mat-icon class="!text-base">{{ exporting() ? 'hourglass_top' : 'download' }}</mat-icon>
            <span>{{ exporting() ? (isBn() ? 'তৈরি হচ্ছে...' : 'Generating...') : (isBn() ? 'পিডিএফ ডাউনলোড' : 'Download PDF') }}</span>
          </button>
          <button type="button" (click)="openSms()" class="se-btn-secondary min-h-[40px] text-xs py-2 px-3.5 border-emerald-400/40 text-emerald-200">
            <mat-icon class="!text-base">sms</mat-icon>
            <span>{{ isBn() ? 'এসএমএস' : 'SMS' }}</span>
          </button>
          <button type="button" (click)="printDoc()" class="se-btn-secondary min-h-[40px] text-xs py-2 px-3.5">
            <mat-icon class="!text-base">print</mat-icon>
            <span>{{ isBn() ? 'প্রিন্ট' : 'Print' }}</span>
          </button>
          <button type="button" (click)="closed.emit()" class="se-btn-secondary min-h-[40px] text-xs py-2 px-3">{{ isBn() ? 'বন্ধ' : 'Close' }}</button>
        </div>
      </div>

      <!-- Exact A4 Paper Sheet (210 × 297 mm) -->
      <div class="print-only-sheet overflow-x-auto max-w-full shadow-2xl rounded-lg">
        <div id="se-a4-sheet" class="a4-sheet flex flex-col justify-between text-slate-900" [attr.lang]="isBn() ? 'bn' : 'en'">
          <!-- Executive Top Champagne-Gold Accent Ribbon -->
          <div class="absolute top-0 left-0 right-0 h-[5px] bg-gradient-to-r from-[#0f172a] via-[#b89728] to-[#0f172a]"></div>

          <!-- Tamper-Evident Security Watermark -->
          <div aria-hidden="true" class="pointer-events-none select-none absolute inset-0 flex flex-col items-center justify-around opacity-[0.055]">
            <div class="-rotate-35 text-center whitespace-nowrap">
              <div class="text-[46px] font-black tracking-[0.12em] text-slate-900">
                {{ isBn() ? 'মেসার্স সোহেল এন্টারপ্রাইজ' : 'SOHEL ENTERPRISE' }}
              </div>
              <div class="text-[16px] font-bold tracking-[0.22em] text-slate-800 mt-1">
                SECURITY SEAL · {{ displayRefNo() }} · {{ doc().checksum }}
              </div>
            </div>
            <div class="-rotate-35 text-center whitespace-nowrap">
              <div class="text-[36px] font-black tracking-[0.12em] text-slate-900">
                {{ isBn() ? 'প্রত্যয়িত দাপ্তরিক নথি' : 'AUTHENTICATED RECORD' }}
              </div>
              <div class="text-[13px] font-bold tracking-[0.18em] text-slate-800 mt-1">
                QR VERIFIED · {{ doc().refNo }}
              </div>
            </div>
          </div>

          <!-- Main Document Body -->
          <div class="relative z-10 space-y-4 pt-1">
            <!-- Letterhead -->
            <div class="flex items-start justify-between gap-4 border-b-2 border-[#0f172a] pb-4">
              <div class="space-y-1.5">
                @if (isBn()) {
                  <div class="flex items-center gap-3">
                    <div class="w-13 h-13 rounded-xl bg-[#041126] border border-[#b89728] p-1 overflow-hidden shrink-0 shadow-md flex items-center justify-center">
                      <img src="/sohel-logo.jpg" alt="মেসার্স সোহেল এন্টারপ্রাইজ লোগো" class="w-full h-full object-contain rounded-lg" />
                    </div>
                    <div>
                      <p class="text-[19px] font-black text-[#0f172a] leading-tight">মেসার্স সোহেল এন্টারপ্রাইজ</p>
                      <p class="text-[10.5px] font-semibold text-[#7c6111]">সকল প্রকার প্লাম্বিং ও স্যানিটারি ঠিকাদার প্রতিষ্ঠান</p>
                      <p class="text-[9.5px] text-slate-500 font-bold uppercase tracking-wider">SOHEL ENTERPRISE · PLUMBING CONTRACTOR</p>
                    </div>
                  </div>
                  <p class="text-[10.5px] text-slate-600 leading-snug max-w-[340px] pt-0.5">
                    ঠিকানা: {{ doc().companyAddress || 'ফরিদপুর সদর উপজেলা, ফরিদপুর, বাংলাদেশ' }}
                  </p>
                  <p class="text-[10.5px] text-slate-700 font-medium">
                    মুঠোফোন: {{ bnDigits(doc().companyPhone || '+880 1721-645608') }} · <strong>প্রোপাইটার: মোঃ সোহেল রানা</strong>
                  </p>
                } @else {
                  <div class="flex items-center gap-3">
                    <div class="w-13 h-13 rounded-xl bg-[#041126] border border-[#d4af37]/50 p-1 overflow-hidden shrink-0 shadow-md flex items-center justify-center">
                      <img src="/sohel-logo.jpg" alt="SOHEL ENTERPRISE Logo" class="w-full h-full object-contain rounded-lg" />
                    </div>
                    <div>
                      <p class="text-[18px] font-black text-[#0f172a] leading-tight tracking-tight">SOHEL ENTERPRISE</p>
                      <p class="text-[10px] font-bold text-[#9e7d19] tracking-wider uppercase">Plumbing, Sanitary &amp; Pipeline Contractor</p>
                    </div>
                  </div>
                  <p class="text-[10.5px] text-slate-600 leading-snug max-w-[320px] pt-0.5">{{ doc().companyAddress || 'Faridpur Sadar Upazila, Faridpur, Bangladesh' }}</p>
                  <p class="text-[10.5px] text-slate-700 font-medium">
                    Tel: <span class="font-mono">{{ doc().companyPhone || '+880 1721-645608' }}</span> · <strong>Proprietor: Md. Sohel Rana</strong>
                  </p>
                }
              </div>
              <div class="flex items-start gap-3 shrink-0">
                <div class="text-right space-y-1">
                  <p class="text-[9.5px] font-bold uppercase tracking-[0.14em] text-[#9e7d19]">
                    {{ isBn() ? 'দাপ্তরিক প্রত্যয়িত নথি' : 'Official Authenticated Record' }}
                  </p>
                  <h1 class="text-[20px] font-black text-[#0f172a] leading-tight" [class.uppercase]="!isBn()">{{ docTypeLabel() }}</h1>
                  <p class="text-[11px] font-bold text-[#0f172a] pt-0.5" [class.font-mono]="!isBn()">
                    {{ isBn() ? 'স্মারক নং: ' + displayRefNo() : 'REF: ' + doc().refNo }}
                  </p>
                  <p class="text-[10.5px] text-slate-600">
                    {{ isBn() ? 'তারিখ: ' + displayDate(doc().issuedAt) : 'Date: ' + doc().issuedAt }}
                  </p>
                  <span class="inline-block px-2.5 py-0.5 text-[9.5px] font-bold rounded border border-[#b89728] text-[#7c6111] bg-[#fdf9ec]" [class.uppercase]="!isBn()">
                    {{ displayStatus() }}
                  </span>
                </div>
                @if (headerQrDataUrl()) {
                  <div class="flex flex-col items-center border border-[#b89728]/55 rounded-md bg-white p-1.5 shrink-0 shadow-xs">
                    <img [src]="headerQrDataUrl()" [alt]="headerQrLabel()" class="w-[54px] h-[54px]" />
                    <span class="text-[7.5px] font-extrabold text-[#0f172a] tracking-tight mt-0.5 leading-none whitespace-nowrap">
                      {{ headerQrLabel() }}
                    </span>
                  </div>
                }
              </div>
            </div>

            <!-- Sanitary Finishing Checklist Special Header & Profile Banner -->
            @if (doc().isChecklist) {
              <div class="border border-[#b89728]/55 bg-gradient-to-br from-[#fdfbf3] via-white to-[#f4f8fc] rounded-lg p-3.5 space-y-3" style="break-inside: avoid;">
                <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#b89728]/25 pb-2">
                  <div class="flex items-center gap-2.5">
                    <span class="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#0f172a] text-[#f4dc82] text-xs font-black">✓</span>
                    <div>
                      <h2 class="text-[13.5px] font-extrabold text-[#0f172a] leading-tight">
                        {{ isBn() ? 'স্যানিটারি ও প্লাম্বিং ফিনিশিং চেকলিস্ট এবং সাইট প্রাক্কলন' : 'Sanitary Finishing & Plumbing Inspection Checklist' }}
                      </h2>
                      <p class="text-[10px] text-slate-500">
                        {{ isBn() ? 'সাইট ইন্সপেকশন, ফিটিংস যাচাই ও কাজের গুণগত মান প্রত্যয়ন' : 'Site inspection, fixture verification and quality assurance record' }}
                      </p>
                    </div>
                  </div>
                  <span class="px-2 py-0.5 text-[9.5px] font-bold rounded border border-emerald-500/50 bg-emerald-50 text-emerald-800">
                    {{ isBn() ? 'সাইট ইন্সপেকশন ও বাজেট রিপোর্ট' : 'Site Inspection & Budget Report' }}
                  </span>
                </div>

                <!-- Two-Column Profile & Site Details Grid -->
                <div class="grid grid-cols-12 gap-3 text-[11px] leading-relaxed">
                  <!-- Owner Profile Card -->
                  <div class="col-span-6 bg-white border border-slate-200 rounded-md p-2.5 space-y-1">
                    <p class="text-[9.5px] font-bold uppercase tracking-wider text-[#9e7d19]">
                      {{ isBn() ? 'ঠিকাদার ও প্রত্যয়নকারী প্রোফাইল' : 'Contractor & Certifier Profile' }}
                    </p>
                    <p class="font-bold text-[#0f172a] text-[12.5px]">{{ doc().ownerName || 'মোঃ সোহেল রানা' }}</p>
                    <p class="text-[10px] text-slate-600 font-medium">{{ doc().ownerTitle || 'প্রোপাইটার · Proprietor, মেসার্স সোহেল এন্টারপ্রাইজ' }}</p>
                    <p class="text-slate-700">
                      <strong>{{ isBn() ? 'মোবাইল:' : 'Phone:' }}</strong> <span [class.font-mono]="!isBn()">{{ bnDigits(doc().companyPhone || '+880 1721-645608') }}</span>
                    </p>
                    <p class="text-slate-600 text-[10px]">
                      {{ doc().companyAddress || 'ফরিদপুর সদর উপজেলা, ফরিদপুর, বাংলাদেশ' }}
                    </p>
                  </div>

                  <!-- Client / Site Information -->
                  <div class="col-span-6 bg-white border border-slate-200 rounded-md p-2.5 space-y-1">
                    <p class="text-[9.5px] font-bold uppercase tracking-wider text-slate-500">
                      {{ isBn() ? 'সাইট ও ক্লায়েন্ট তথ্য' : 'Site & Client Information' }}
                    </p>
                    <p class="font-bold text-[#0f172a] text-[12.5px]">{{ doc().partyName || (isBn() ? 'সম্মানিত সাইট মালিক ও সুপারভাইজার' : 'Valued Client / Supervisor') }}</p>
                    @if (doc().partyAddress) {
                      <p class="text-slate-600"><strong>{{ isBn() ? 'সাইট অবস্থান:' : 'Site Location:' }}</strong> {{ doc().partyAddress }}</p>
                    }
                    @if (doc().partyPhone) {
                      <p class="text-slate-700"><strong>{{ isBn() ? 'যোগাযোগ:' : 'Contact:' }}</strong> <span [class.font-mono]="!isBn()">{{ bnDigits(doc().partyPhone || '') }}</span></p>
                    }
                    @if (doc().projectName) {
                      <p class="text-slate-700"><strong>{{ isBn() ? 'প্রকল্প:' : 'Project:' }}</strong> {{ doc().projectName }}</p>
                    }
                  </div>
                </div>

                <!-- KPI Strip -->
                <div class="grid grid-cols-3 gap-2 text-center pt-0.5">
                  <div class="bg-white border border-slate-200 rounded p-1.5">
                    <span class="text-[9px] text-slate-500 block uppercase">{{ isBn() ? 'মোট মালামাল' : 'Total Items' }}</span>
                    <span class="font-bold text-xs text-[#0f172a]">{{ isBn() ? bnDigits(doc().rows.length) : doc().rows.length }} {{ isBn() ? 'টি' : 'items' }}</span>
                  </div>
                  <div class="bg-white border border-slate-200 rounded p-1.5">
                    <span class="text-[9px] text-slate-500 block uppercase">{{ isBn() ? 'নির্বাচিত / সম্পন্ন' : 'Selected' }}</span>
                    <span class="font-bold text-xs text-emerald-700">{{ isBn() ? bnDigits(checklistSelectedCount()) : checklistSelectedCount() }} {{ isBn() ? 'টি' : 'items' }}</span>
                  </div>
                  <div class="bg-white border border-[#b89728]/40 rounded p-1.5">
                    <span class="text-[9px] text-slate-500 block uppercase">{{ isBn() ? 'সর্বমোট প্রাক্কলন' : 'Estimated Cost' }}</span>
                    <span class="font-bold text-xs text-[#7c6111]">৳{{ fmtMoney(doc().grandTotal || 0) }}</span>
                  </div>
                </div>
              </div>
            } @else if (doc().isAgreement) {
              <!-- Agreement Formal Preamble (Only for Work Agreement) -->
              <div class="rounded-md border border-[#b89728]/50 bg-[#fdf9ec] p-3 text-[11px] leading-relaxed text-slate-800" style="break-inside: avoid;">
                @if (isBn()) {
                  <p class="font-bold text-[#0f172a] mb-1">চুক্তির প্রারম্ভিক ঘোষণা</p>
                  <p>
                    অদ্য <strong>{{ displayDate(doc().issuedAt) }}</strong> তারিখে নিম্নবর্ণিত দুই পক্ষের মধ্যে প্লাম্বিং ও স্যানিটারি কাজের জন্য এই আনুষ্ঠানিক <strong>কাজের চুক্তিনামা</strong> সম্পাদিত হলো:
                    <br />
                    <strong>প্রথম পক্ষ (গ্রাহক / মালিক):</strong> {{ doc().partyName || 'সম্মানিত গ্রাহক' }}@if (doc().partyAddress) { , ঠিকানা: {{ doc().partyAddress }} }@if (doc().partyPhone) { , মুঠোফোন: {{ bnDigits(doc().partyPhone || '') }} }।
                    <br />
                    <strong>দ্বিতীয় পক্ষ (ঠিকাদার প্রতিষ্ঠান):</strong> মেসার্স সোহেল এন্টারপ্রাইজ, প্রোপাইটার: মোঃ সোহেল রানা, ঠিকানা: {{ doc().companyAddress || 'ফরিদপুর সদর উপজেলা, ফরিদপুর, বাংলাদেশ' }}।
                  </p>
                } @else {
                  <p class="font-bold text-[#0f172a] uppercase tracking-wider text-[10px] mb-1">Agreement Preamble</p>
                  <p>
                    This formal <strong>Work Agreement</strong> is executed on <strong>{{ doc().issuedAt }}</strong> between:
                    <br />
                    <strong>First Party (Client / Owner):</strong> {{ doc().partyName || 'Valued Client' }}@if (doc().partyAddress) {, {{ doc().partyAddress }}}@if (doc().partyPhone) {, Tel: {{ doc().partyPhone }}}.
                    <br />
                    <strong>Second Party (Contractor):</strong> SOHEL ENTERPRISE, Proprietor: Md. Sohel Rana, {{ doc().companyAddress || 'Faridpur Sadar Upazila, Faridpur, Bangladesh' }}.
                  </p>
                }
              </div>
            } @else {
              <!-- Standard Metadata & Party Details Box -->
              <div class="grid grid-cols-12 gap-4 bg-[#f8fafc] border border-slate-200 rounded-md p-3.5 text-[11.5px] leading-relaxed" style="break-inside: avoid;">
                <div class="col-span-7 space-y-1">
                  <p class="text-[9.5px] font-bold tracking-wider text-slate-500" [class.uppercase]="!isBn()">
                    {{ isBn() ? 'বিষয় / শিরোনাম' : 'Subject / Document Title' }}
                  </p>
                  <p class="text-[13.5px] font-bold text-[#0f172a] leading-snug">{{ displayTitle() }}</p>
                  @if (doc().projectName) {
                    <p class="text-slate-700"><strong>{{ isBn() ? 'প্রকল্প:' : 'Project:' }}</strong> {{ doc().projectName }}</p>
                  }
                  @if (doc().validUntil) {
                    <p class="text-slate-700">
                      <strong>{{ isBn() ? 'মেয়াদকাল:' : 'Valid Until:' }}</strong>
                      <span [class.font-mono]="!isBn()"> {{ displayDate(doc().validUntil || '') }}</span>
                    </p>
                  }
                </div>
                <div class="col-span-5 space-y-1 border-l border-slate-300 pl-3.5">
                  <p class="text-[9.5px] font-bold tracking-wider text-slate-500" [class.uppercase]="!isBn()">
                    {{ isBn() ? 'গ্রাহক / প্রাপক' : 'Issued To / Party' }}
                  </p>
                  <p class="font-bold text-[#0f172a] text-[12.5px]">{{ doc().partyName || (isBn() ? 'সম্মানিত গ্রাহক' : 'Valued Client') }}</p>
                  @if (doc().partyPhone) {
                    <p class="text-slate-700" [class.font-mono]="!isBn()">{{ isBn() ? 'মুঠোফোন: ' + bnDigits(doc().partyPhone || '') : doc().partyPhone }}</p>
                  }
                  @if (doc().partyAddress) {
                    <p class="text-slate-600 leading-snug">{{ doc().partyAddress }}</p>
                  }
                </div>
              </div>
            }

            <!-- Itemized Table / Checklist Table -->
            <div class="space-y-1">
              @if (doc().isAgreement) {
                <p class="text-[11px] font-bold text-[#0f172a]">
                  {{ isBn() ? 'সংযুক্ত তালিকা: অনুমোদিত কাজের বিবরণ ও মালামালের হিসাব' : 'Attached Schedule: Approved Scope of Work & Materials' }}
                  @if (doc().agreementTimeline) {
                    <span class="font-normal text-slate-600">
                      — {{ isBn() ? 'কাজের মেয়াদ: ' + bnDigits(doc().agreementTimeline || '') : 'Timeline: ' + doc().agreementTimeline }}
                    </span>
                  }
                </p>
              } @else if (doc().isChecklist) {
                <div class="flex items-center justify-between text-[11px] font-bold text-[#0f172a] pb-0.5">
                  <p>{{ isBn() ? 'মালামাল ও ফিটিংস চেকলিস্ট বিবরণী' : 'Materials & Fixtures Checklist Schedule' }}</p>
                  <p class="text-[10px] text-slate-500 font-normal">
                    {{ isBn() ? 'চেকমার্ক: ✓ নির্বাচিত/ইনস্টল্ড | ☐ পেন্ডিং' : 'Checkmark: ✓ Selected/Installed | ☐ Pending' }}
                  </p>
                </div>
              }

              @if (doc().isChecklist) {
                <!-- High-Resolution Checklist Table -->
                <table class="w-full border-collapse text-[10.2px] leading-snug">
                  <thead>
                    <tr class="bg-[#0f172a] text-white text-left">
                      <th class="py-2 px-1.5 w-8 font-semibold text-center">{{ isBn() ? 'ক্রমিক' : '#' }}</th>
                      <th class="py-2 px-2 font-semibold">{{ isBn() ? 'মালামাল ও ফিটিংস স্পেসিফিকেশন' : 'Item Description' }}</th>
                      <th class="py-2 px-1.5 font-semibold">{{ isBn() ? 'বিভাগ' : 'Category' }}</th>
                      <th class="py-2 px-1.5 text-center font-semibold">{{ isBn() ? 'অবস্থা' : 'Status' }}</th>
                      <th class="py-2 px-1.5 text-right font-semibold">{{ isBn() ? 'পরিমাণ' : 'Qty' }}</th>
                      <th class="py-2 px-1 text-center font-semibold">{{ isBn() ? 'একক' : 'Unit' }}</th>
                      <th class="py-2 px-1.5 text-right font-semibold">{{ isBn() ? 'দর (৳)' : 'Rate (৳)' }}</th>
                      <th class="py-2 px-2 text-right font-semibold">{{ isBn() ? 'মোট (৳)' : 'Amount (৳)' }}</th>
                      <th class="py-2 px-2 font-semibold">{{ isBn() ? 'সাইট যাচাই / মন্তব্য' : 'Remarks' }}</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (row of doc().rows; track $index) {
                      <tr class="border-b border-slate-200" [class]="$index % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'" style="break-inside: avoid;">
                        <td class="py-1 px-1.5 text-center text-slate-500 font-medium" [class.font-mono]="!isBn()">{{ isBn() ? bnDigits($index + 1) : $index + 1 }}</td>
                        <td class="py-1 px-2 font-semibold text-slate-900">{{ displayRowLabel(row.label) }}</td>
                        <td class="py-1 px-1.5 text-slate-600">{{ displayCategory(row.category || '') }}</td>
                        <td class="py-1 px-1.5 text-center">
                          @if (row.checkStatus === 'Selected' || row.checkStatus === 'Installed') {
                            <span class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[8.5px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                              ✓ {{ isBn() ? 'নির্বাচিত' : 'Selected' }}
                            </span>
                          } @else {
                            <span class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[8.5px] font-medium bg-slate-100 text-slate-600 border border-slate-300">
                              ☐ {{ isBn() ? 'পেন্ডিং' : 'Pending' }}
                            </span>
                          }
                        </td>
                        <td class="py-1 px-1.5 text-right tabular-nums font-medium" [class.font-mono]="!isBn()">{{ displayCellNum(row.qty) }}</td>
                        <td class="py-1 px-1 text-center text-slate-600">{{ displayUnit(row.unit || '') }}</td>
                        <td class="py-1 px-1.5 text-right tabular-nums" [class.font-mono]="!isBn()">{{ displayCellNum(row.rate) }}</td>
                        <td class="py-1 px-2 text-right font-bold text-slate-900 tabular-nums" [class.font-mono]="!isBn()">{{ displayCellNum(row.total) }}</td>
                        <td class="py-1 px-2 text-[9px] text-slate-600 italic">{{ row.remarks || (row.checkStatus === 'Selected' ? (isBn() ? 'ফিটিংস প্রস্তুত' : 'Ready') : (isBn() ? 'যাচাই বাকি' : 'Pending')) }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              } @else {
                <!-- Standard Table for Quotation & Agreement -->
                <table class="w-full border-collapse text-[10.8px] leading-snug">
                  <thead>
                    <tr class="bg-[#0f172a] text-white text-left">
                      <th class="py-2 px-2 w-10 font-semibold">{{ isBn() ? 'ক্রমিক' : '#' }}</th>
                      <th class="py-2 px-2.5 font-semibold">{{ isBn() ? 'মালামাল ও কাজের বিবরণ' : 'Description' }}</th>
                      <th class="py-2 px-2 font-semibold">{{ isBn() ? 'বিভাগ' : 'Category' }}</th>
                      <th class="py-2 px-2 text-right font-semibold">{{ isBn() ? 'পরিমাণ' : 'Qty' }}</th>
                      <th class="py-2 px-2 font-semibold">{{ isBn() ? 'একক' : 'Unit' }}</th>
                      <th class="py-2 px-2 text-right font-semibold">{{ isBn() ? 'দর (৳)' : 'Rate (৳)' }}</th>
                      <th class="py-2 px-2.5 text-right font-semibold">{{ isBn() ? 'মোট (৳)' : 'Amount (৳)' }}</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (row of doc().rows; track $index) {
                      <tr class="border-b border-slate-200" [class]="$index % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'" style="break-inside: avoid;">
                        <td class="py-1.5 px-2 text-slate-500" [class.font-mono]="!isBn()">{{ isBn() ? bnDigits($index + 1) : $index + 1 }}</td>
                        <td class="py-1.5 px-2.5 font-medium text-slate-900">{{ displayRowLabel(row.label) }}</td>
                        <td class="py-1.5 px-2 text-slate-600">{{ displayCategory(row.category || '') }}</td>
                        <td class="py-1.5 px-2 text-right tabular-nums" [class.font-mono]="!isBn()">{{ displayCellNum(row.qty) }}</td>
                        <td class="py-1.5 px-2 text-slate-600">{{ displayUnit(row.unit || '') }}</td>
                        <td class="py-1.5 px-2 text-right tabular-nums" [class.font-mono]="!isBn()">{{ displayCellNum(row.rate) }}</td>
                        <td class="py-1.5 px-2.5 text-right font-bold text-slate-900 tabular-nums" [class.font-mono]="!isBn()">{{ displayCellNum(row.total) }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              }
            </div>

            <!-- Totals & Amount in Words -->
            @if (doc().grandTotal !== undefined) {
              <div class="grid grid-cols-12 gap-4 items-start pt-1" style="break-inside: avoid;">
                <div class="col-span-6 space-y-2">
                  <div class="border border-[#d4af37]/45 bg-[#fdf9ec] rounded-md p-3 text-[10.5px] leading-relaxed">
                    <p class="font-bold tracking-wider text-[#7c6111] text-[9.5px]" [class.uppercase]="!isBn()">
                      {{ isBn() ? 'কথায় মোট টাকা' : 'Amount In Words (BDT)' }}
                    </p>
                    <p class="font-semibold text-[#0f172a] mt-0.5">{{ amountInWords() }}</p>
                  </div>
                </div>
                <div class="col-span-6 border border-slate-300 rounded-md overflow-hidden text-[10.8px]">
                  @if (doc().subtotal !== undefined) {
                    <div class="flex justify-between px-3 py-1.5 border-b border-slate-200 bg-white">
                      <span class="text-slate-600">{{ isBn() ? 'মালামাল ও কাজের উপমোট' : 'Materials Subtotal' }}</span>
                      <span class="font-medium tabular-nums" [class.font-mono]="!isBn()">৳{{ fmtMoney(doc().subtotal || 0) }}</span>
                    </div>
                  }
                  @if ((doc().laborCharge || 0) > 0) {
                    <div class="flex justify-between px-3 py-1.5 border-b border-slate-200 bg-white">
                      <span class="text-slate-600">{{ isBn() ? 'অতিরিক্ত মজুরি ও ফিটিং খরচ' : 'Labor / Fitting Charge' }}</span>
                      <span class="font-medium tabular-nums" [class.font-mono]="!isBn()">৳{{ fmtMoney(doc().laborCharge || 0) }}</span>
                    </div>
                  }
                  @if ((doc().transportCharge || 0) > 0) {
                    <div class="flex justify-between px-3 py-1.5 border-b border-slate-200 bg-white">
                      <span class="text-slate-600">{{ isBn() ? 'পরিবহন খরচ' : 'Transport & Logistics' }}</span>
                      <span class="font-medium tabular-nums" [class.font-mono]="!isBn()">৳{{ fmtMoney(doc().transportCharge || 0) }}</span>
                    </div>
                  }
                  @if ((doc().additionalExpense || 0) > 0) {
                    <div class="flex justify-between px-3 py-1.5 border-b border-slate-200 bg-white">
                      <span class="text-slate-600">{{ isBn() ? 'অন্যান্য আনুষাঙ্গিক খরচ' : 'Additional Expense' }}</span>
                      <span class="font-medium tabular-nums" [class.font-mono]="!isBn()">৳{{ fmtMoney(doc().additionalExpense || 0) }}</span>
                    </div>
                  }
                  @if ((doc().discount || 0) > 0) {
                    <div class="flex justify-between px-3 py-1.5 border-b border-slate-200 bg-white text-rose-700">
                      <span>{{ isBn() ? 'বিশেষ ছাড়' : 'Discount' }}</span>
                      <span class="font-medium tabular-nums" [class.font-mono]="!isBn()">-৳{{ fmtMoney(doc().discount || 0) }}</span>
                    </div>
                  }
                  @if ((doc().vatPercent || 0) > 0) {
                    <div class="flex justify-between px-3 py-1.5 border-b border-slate-200 bg-white">
                      <span class="text-slate-600">{{ isBn() ? 'সরকারি কর (' + bnDigits(doc().vatPercent || 0) + '%)' : 'VAT (' + doc().vatPercent + '%)' }}</span>
                      <span class="font-medium tabular-nums" [class.font-mono]="!isBn()">৳{{ fmtMoney(doc().vatAmount || 0) }}</span>
                    </div>
                  }
                  <div class="flex justify-between px-3 py-2 bg-[#0f172a] text-white font-bold text-[12.5px]">
                    <span>{{ isBn() ? 'সর্বমোট প্রদেয়' : 'Grand Total' }}</span>
                    <span class="text-[#f4dc82] tabular-nums" [class.font-mono]="!isBn()">৳{{ fmtMoney(doc().grandTotal || 0) }}</span>
                  </div>
                  @if ((doc().advanceAmount || 0) > 0) {
                    <div class="flex justify-between px-3 py-1.5 bg-slate-50 border-t border-slate-200">
                      <span class="text-slate-700">{{ isBn() ? 'অগ্রিম গ্রহণ' : 'Advance Paid' }}</span>
                      <span class="font-semibold text-emerald-700 tabular-nums" [class.font-mono]="!isBn()">৳{{ fmtMoney(doc().advanceAmount || 0) }}</span>
                    </div>
                    <div class="flex justify-between px-3 py-1.5 bg-slate-100 border-t border-slate-300 font-bold text-[#0f172a]">
                      <span>{{ isBn() ? 'বাকি প্রদেয়' : 'Balance Due' }}</span>
                      <span class="tabular-nums" [class.font-mono]="!isBn()">৳{{ fmtMoney(doc().balanceDue || 0) }}</span>
                    </div>
                  }
                </div>
              </div>
            }

            <!-- Agreement Clauses (Work Agreement) -->
            @if (doc().isAgreement) {
              <div class="border border-slate-300 rounded-md p-3 bg-slate-50/70 space-y-1.5 text-[10px] leading-relaxed text-slate-800" style="break-inside: avoid;">
                <p class="font-bold text-[#0f172a] text-[11px] border-b border-slate-300 pb-1">
                  {{ isBn() ? 'চুক্তির শর্তাবলি ও অঙ্গীকারনামা' : 'Terms, Conditions & Mutual Covenants' }}
                </p>
                <ol class="list-decimal pl-4 space-y-1">
                  @for (clause of activeAgreementClauses(); track $index) {
                    <li>{{ clause }}</li>
                  }
                </ol>
              </div>
            } @else if (doc().paymentTerms || doc().notes) {
              <div class="space-y-2 text-[10.5px] text-slate-700 leading-relaxed" style="break-inside: avoid;">
                @if (doc().paymentTerms) {
                  <div class="border border-slate-200 rounded p-2.5 bg-slate-50">
                    <strong class="text-[#0f172a]">{{ isBn() ? 'পরিশোধের শর্তাবলি:' : 'Payment Terms:' }}</strong> {{ displayPaymentTerms() }}
                  </div>
                }
                @if (doc().notes) {
                  <div class="border border-slate-200 rounded p-2.5">
                    <strong class="text-[#0f172a]">{{ isBn() ? 'বিশেষ মন্তব্য:' : 'Notes:' }}</strong> {{ doc().notes }}
                  </div>
                }
              </div>
            }
          </div>

          <!-- Footer: Signatures + QR Verification Bar -->
          <div class="relative z-10 pt-5 mt-5 border-t border-slate-300 space-y-3.5" style="break-inside: avoid;">
            @if (doc().isChecklist) {
              <div class="grid grid-cols-2 gap-6 text-[10.5px] text-slate-800 pt-2">
                <!-- Store Manager Signature -->
                <div class="border border-slate-300 rounded-md p-3 bg-slate-50/70">
                  <p class="text-[9.5px] font-bold uppercase tracking-wider text-[#7c6111] mb-1">
                    {{ isBn() ? 'স্টোর ম্যানেজার (সরবরাহকারী)' : 'Store Manager (Dispatched By)' }}
                  </p>
                  <div class="h-14 border-b border-slate-700 flex items-end justify-center pb-1">
                    @if (doc().deliverySignatures?.storeManager?.dataUrl) {
                      <img [src]="doc().deliverySignatures?.storeManager?.dataUrl" alt="Store Manager Signature" class="max-h-12 max-w-full object-contain" />
                    }
                  </div>
                  <div class="flex items-center justify-between gap-2 mt-1.5 text-[10px]">
                    <span class="font-semibold truncate">
                      {{ isBn() ? 'নাম:' : 'Name:' }} {{ doc().deliverySignatures?.storeManager?.name || '____________________' }}
                    </span>
                    <span class="font-mono text-[9.5px] text-slate-600 shrink-0">
                      {{ isBn() ? 'তারিখ:' : 'Date:' }} {{ doc().deliverySignatures?.storeManager?.date || '____/____/____' }}
                    </span>
                  </div>
                </div>
                <!-- Customer / Technician Signature -->
                <div class="border border-slate-300 rounded-md p-3 bg-slate-50/70">
                  <p class="text-[9.5px] font-bold uppercase tracking-wider text-[#7c6111] mb-1">
                    {{ doc().deliverySignatures?.receiver?.roleLabel || (isBn() ? 'গ্রাহক / টেকনিশিয়ান (গ্রহণকারী)' : 'Customer / Technician (Received By)') }}
                  </p>
                  <div class="h-14 border-b border-slate-700 flex items-end justify-center pb-1">
                    @if (doc().deliverySignatures?.receiver?.dataUrl) {
                      <img [src]="doc().deliverySignatures?.receiver?.dataUrl" alt="Customer or Technician Signature" class="max-h-12 max-w-full object-contain" />
                    }
                  </div>
                  <div class="flex items-center justify-between gap-2 mt-1.5 text-[10px]">
                    <span class="font-semibold truncate">
                      {{ isBn() ? 'নাম:' : 'Name:' }} {{ doc().deliverySignatures?.receiver?.name || '____________________' }}
                    </span>
                    <span class="font-mono text-[9.5px] text-slate-600 shrink-0">
                      {{ isBn() ? 'তারিখ:' : 'Date:' }} {{ doc().deliverySignatures?.receiver?.date || '____/____/____' }}
                    </span>
                  </div>
                </div>
              </div>
            } @else {
              <div class="grid grid-cols-3 gap-6 text-center text-[10.5px] font-semibold text-slate-800 pt-8">
                <div class="border-t border-slate-800 pt-1.5">
                  @if (doc().isAgreement) {
                    <p>{{ isBn() ? 'প্রথম পক্ষের স্বাক্ষর' : 'First Party Signature' }}</p>
                    <p class="text-[9.2px] text-slate-500 font-normal">{{ isBn() ? '(মালিক / গ্রাহক)' : '(Client / Owner)' }}</p>
                  } @else {
                    <p>{{ isBn() ? 'মেকানিকের স্বাক্ষর' : "Mechanic's Signature" }}</p>
                  }
                </div>
                <div class="border-t border-slate-800 pt-1.5">
                  @if (doc().isAgreement) {
                    <p>{{ isBn() ? 'সাক্ষীর স্বাক্ষর' : 'Witness Signature' }}</p>
                    <p class="text-[9.2px] text-slate-500 font-normal">{{ isBn() ? '(নাম ও মুঠোফোন)' : '(Name & Phone)' }}</p>
                  } @else {
                    <p>{{ isBn() ? 'ব্যবস্থাপকের স্বাক্ষর' : "Manager's Signature" }}</p>
                  }
                </div>
                <div class="border-t border-slate-800 pt-1.5">
                  @if (doc().isAgreement) {
                    <p>{{ isBn() ? 'দ্বিতীয় পক্ষের স্বাক্ষর' : 'Second Party Signature' }}</p>
                    <p class="text-[9.2px] text-slate-500 font-normal">{{ isBn() ? '(মেসার্স সোহেল এন্টারপ্রাইজ)' : '(SOHEL ENTERPRISE)' }}</p>
                  } @else {
                    <p>{{ isBn() ? 'গ্রাহক / কর্তৃপক্ষের স্বাক্ষর' : 'Authorized Signature' }}</p>
                  }
                </div>
              </div>
            }

            <div class="flex items-center justify-between gap-4 bg-[#f8fafc] border border-slate-300 rounded-md p-2.5">
              <div class="text-[9.5px] text-slate-600 space-y-0.5 leading-snug">
                <p class="font-bold text-[#0f172a]" [class.uppercase]="!isBn()" [class.tracking-wider]="!isBn()">
                  {{ isBn() ? 'ডিজিটাল সত্যতা যাচাই · কোডটি স্ক্যান করুন' : 'Security Authenticity Verification · Scan QR' }}
                </p>
                <p>
                  {{ isBn() ? 'স্মারক নং:' : 'Ref:' }} <span class="font-bold text-slate-900" [class.font-mono]="!isBn()">{{ displayRefNo() }}</span>
                  · {{ isBn() ? 'নিরাপত্তা কোড:' : 'Checksum:' }} <span class="font-bold text-[#7c6111] font-mono">{{ doc().checksum }}</span>
                </p>
                <p class="text-slate-600">
                  {{ isBn() ? 'এই নথিটি মেসার্স সোহেল এন্টারপ্রাইজের ডিজিটাল ব্যবস্থাপনায় প্রস্তুতকৃত।' : verifyUrl() }}
                </p>
              </div>
              @if (qrDataUrl()) {
                <img [src]="qrDataUrl()" [alt]="isBn() ? 'সত্যতা যাচাই কোড' : 'Verification QR'" class="w-[64px] h-[64px] border border-slate-300 bg-white p-1 shrink-0 rounded-sm" />
              }
            </div>
          </div>
        </div>
      </div>

      @if (smsTarget(); as sms) {
        <app-sms-composer [data]="sms" (closed)="smsTarget.set(null)" />
      }
    </div>
  `,
})
export class DocumentEngineComponent {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly notify = inject(NotificationService);

  doc = input.required<A4DocumentPayload>();
  closed = output<void>();

  readonly lang = signal<'bn' | 'en'>('bn');
  readonly headerQrMode = signal<'maps' | 'phone' | 'verify'>('maps');
  readonly qrDataUrl = signal('');
  readonly headerQrDataUrl = signal('');
  readonly verifyUrl = signal('');
  readonly exporting = signal(false);
  readonly smsTarget = signal<SmsComposerPayload | null>(null);

  protected readonly isBn = computed(() => this.lang() === 'bn');
  protected readonly headerQrLabel = computed(() => {
    const mode = this.headerQrMode();
    if (mode === 'maps') return this.isBn() ? '📍 গুগল ম্যাপ' : 'Google Maps';
    if (mode === 'phone') return this.isBn() ? '📞 সরাসরি কল' : 'Tap to Call';
    return this.isBn() ? '✓ নথি যাচাই' : 'Verify Doc';
  });
  protected readonly docTypeLabel = computed(() => {
    if (this.doc().isChecklist) {
      return this.isBn() ? 'স্যানিটারি ফিনিশিং চেকলিস্ট' : 'Sanitary Finishing Checklist';
    }
    return this.isBn()
      ? translateDocTypeBn(this.doc().docType, this.doc().isAgreement)
      : this.doc().isAgreement
        ? 'Work Agreement'
        : this.doc().docType;
  });
  protected readonly checklistSelectedCount = computed(() =>
    this.doc().rows.filter((r) => r.checkStatus === 'Selected' || r.checkStatus === 'Installed').length,
  );
  protected readonly displayRefNo = computed(() =>
    this.isBn() ? formatRefNoBn(this.doc().refNo) : this.doc().refNo,
  );
  protected readonly amountInWords = computed(() =>
    this.isBn() ? numberToWordsBengali(this.doc().grandTotal || 0) : numberToWordsBdt(this.doc().grandTotal || 0),
  );
  protected readonly activeAgreementClauses = computed(() => {
    const custom = this.doc().agreementClauses;
    if (custom && custom.length > 0) return custom;
    return this.isBn() ? DEFAULT_AGREEMENT_CLAUSES_BN : DEFAULT_AGREEMENT_CLAUSES_EN;
  });

  constructor() {
    effect(() => {
      const current = this.doc();
      if (current.language) {
        this.lang.set(current.language);
      }
      if (current.headerQrMode) {
        this.headerQrMode.set(current.headerQrMode);
      }
      if (isPlatformBrowser(this.platformId)) {
        const url = `${window.location.origin}/verify?ref=${encodeURIComponent(current.refNo)}`;
        this.verifyUrl.set(url);
        QRCode.toDataURL(url, { width: 240, margin: 1, errorCorrectionLevel: 'M' })
          .then((d) => this.qrDataUrl.set(d))
          .catch(() => this.qrDataUrl.set(''));
      }
    });

    effect(() => {
      const current = this.doc();
      const mode = this.headerQrMode();
      if (!isPlatformBrowser(this.platformId)) return;
      let targetUrl = '';
      if (mode === 'maps') {
        const query = encodeURIComponent(
          current.companyMapQuery || current.companyAddress || 'SOHEL ENTERPRISE, Faridpur Sadar Upazila, Faridpur, Bangladesh',
        );
        targetUrl = `https://www.google.com/maps/search/?api=1&query=${query}`;
      } else if (mode === 'phone') {
        const tel = (current.companyPhone || '+8801721645608').replace(/[^+\d]/g, '') || '+8801721645608';
        targetUrl = `tel:${tel}`;
      } else {
        targetUrl = `${window.location.origin}/verify?ref=${encodeURIComponent(current.refNo)}`;
      }
      QRCode.toDataURL(targetUrl, { width: 220, margin: 1, errorCorrectionLevel: 'M' })
        .then((d) => this.headerQrDataUrl.set(d))
        .catch(() => this.headerQrDataUrl.set(''));
    });
  }

  bnDigits(v: string | number): string {
    return toBengaliDigits(v);
  }

  fmtMoney(v: number): string {
    return this.isBn() ? formatNumberBn(v) : new Intl.NumberFormat('en-IN').format(Math.round(Number(v) || 0));
  }

  displayDate(d: string): string {
    return this.isBn() ? formatDateBn(d) : d;
  }

  displayStatus(): string {
    return this.isBn() ? translateStatusBn(this.doc().status) : this.doc().status;
  }

  displayTitle(): string {
    const t = this.doc().title;
    if (this.doc().isChecklist) {
      return this.isBn()
        ? 'স্যানিটারি ও প্লাম্বিং ফিনিশিং কাজের চেকলিস্ট এবং প্রাক্কলন'
        : 'Sanitary Finishing & Plumbing Materials Checklist';
    }
    if (!this.isBn()) return t;
    if (!t || /^Quotation/i.test(t)) return this.doc().isAgreement ? 'প্লাম্বিং ও স্যানিটারি কাজের চুক্তিনামা' : 'প্লাম্বিং ও স্যানিটারি কাজের দরপত্র';
    return t;
  }

  displayCategory(cat: string): string {
    if (!cat) return '—';
    return this.isBn() ? translateCategoryBn(cat) : cat;
  }

  displayUnit(unit: string): string {
    if (!unit) return '—';
    return this.isBn() ? translateUnitBn(unit) : unit;
  }

  displayRowLabel(label: string): string {
    return this.isBn() ? translateItemNameToBn(label) : translateItemNameToEn(label);
  }

  displayCellNum(val?: number | string): string {
    if (val === undefined || val === null || val === '') return '—';
    if (typeof val === 'number') return this.fmtMoney(val);
    return this.isBn() ? toBengaliDigits(val) : val;
  }

  displayPaymentTerms(): string {
    const terms = this.doc().paymentTerms || '';
    if (!this.isBn()) return terms;
    if (/advance|work order|completion/i.test(terms)) return DEFAULT_PAYMENT_TERMS_BN;
    return toBengaliDigits(terms);
  }

  printDoc() {
    if (isPlatformBrowser(this.platformId)) window.print();
  }

  openSms() {
    const d = this.doc();
    this.smsTarget.set({
      refNo: d.refNo,
      docType: d.docType,
      isAgreement: d.isAgreement,
      isChecklist: d.isChecklist,
      language: this.lang(),
      customerName: d.partyName || '',
      customerPhone: d.partyPhone || '',
      title: d.title,
      grandTotal: d.grandTotal || 0,
      advanceAmount: d.advanceAmount || 0,
      validUntil: d.validUntil,
      agreementTimeline: d.agreementTimeline,
      companyPhone: d.companyPhone,
    });
  }

  async exportPdf() {
    if (!isPlatformBrowser(this.platformId)) return;
    const el = document.getElementById('se-a4-sheet');
    if (!el) return;
    this.exporting.set(true);
    try {
      const suffix = this.isBn() ? (this.doc().isAgreement ? '-চুক্তিনামা' : '-বাংলা') : '';
      const filename = `${this.doc().refNo}${suffix}.pdf`;
      await exportElementToA4Pdf(el, {
        filename,
        refNo: this.doc().refNo,
        checksum: this.doc().checksum,
        title: this.doc().title,
        language: this.lang(),
        verifyUrl: this.verifyUrl(),
        scale: 3,
      });
      this.notify.success(this.isBn() ? `${filename} (High-Res A4 PDF) সফলভাবে ডাউনলোড হয়েছে।` : `Exported ${filename} (High-Res A4 PDF)`);
    } catch {
      this.notify.error(this.isBn() ? 'পিডিএফ তৈরি করা যায়নি।' : 'PDF export failed');
    } finally {
      this.exporting.set(false);
    }
  }
}
