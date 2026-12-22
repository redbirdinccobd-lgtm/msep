import { ChangeDetectionStrategy, Component, inject, signal, OnInit, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import * as QRCode from 'qrcode';

interface NdefWriter {
  write(message: { records: { recordType: string; mediaType?: string; data: Uint8Array }[] }): Promise<void>;
}

const CONTACT = {
  org: 'মেসার্স সোহেল এন্টারপ্রাইজ',
  orgEn: 'SOHEL ENTERPRISE',
  name: 'মোঃ সোহেল রানা',
  nameParts: 'রানা;মোঃ সোহেল;;;',
  title: 'Proprietor',
  titleBn: 'প্রোপাইটার · Proprietor',
  phone: '+8801721645608',
  phoneDisplay: '+880 1721-645608',
  email: 'connect.info@gmail.com',
  addressLine1: 'ফরিদপুর সদর উপজেলা,',
  addressLine2: 'ফরিদপুর, বাংলাদেশ',
  addressFull: 'ফরিদপুর সদর উপজেলা, ফরিদপুর, বাংলাদেশ',
};

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-business-card',
  standalone: true,
  imports: [CommonModule, RouterLink, MatIconModule],
  template: `
    <div
      class="biz-card-page min-h-screen flex flex-col justify-between p-4 sm:p-8 transition-colors duration-300"
      [class]="cardTheme() === 'navy' ? 'bg-[radial-gradient(circle_at_12%_10%,#123e70_0,transparent_32%),linear-gradient(135deg,#041126,#0a2850_58%,#06152f)] text-white' : 'text-[#f1f5f9]'">
      <div class="w-full max-w-[1060px] mx-auto space-y-5">
        <!-- Top Action Bar (Hidden in Print) -->
        <div class="no-print flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-3">
            <a routerLink="/" class="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 transition-colors">
              <mat-icon class="!text-base">arrow_back</mat-icon>
              <span>হোম পেজ</span>
            </a>
            <span class="hidden sm:inline text-xs font-bold tracking-[0.14em] uppercase" [class]="cardTheme() === 'navy' ? 'text-[#8deeff]' : 'text-[#f4dc82]'">
              SOHEL ENTERPRISE · DIGITAL CARD
            </span>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              (click)="toggleTheme()"
              class="min-h-[40px] px-3 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              [class]="cardTheme() === 'navy' ? 'bg-[#102b50] border-[#32c9ee]/50 text-[#8deeff]' : 'se-btn-secondary'">
              <mat-icon class="!text-base">palette</mat-icon>
              <span>{{ cardTheme() === 'navy' ? 'Gold Theme' : 'Original Navy' }}</span>
            </button>
            <button
              type="button"
              (click)="copyCardLink()"
              class="min-h-[40px] px-3 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              [class]="cardTheme() === 'navy' ? 'bg-[#102b50] border-[#355578] text-white' : 'se-btn-secondary'">
              <mat-icon class="!text-base">share</mat-icon>
              <span>{{ copied() ? 'কপি হয়েছে' : 'লিংক কপি' }}</span>
            </button>
            <button
              type="button"
              (click)="downloadVCard()"
              class="min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              [class]="cardTheme() === 'navy' ? 'bg-[#102b50] border-[#355578] text-white' : 'se-btn-secondary'">
              <mat-icon class="!text-base">contact_page</mat-icon>
              <span>.vcf</span>
            </button>
            <button
              type="button"
              (click)="printCard()"
              class="min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              [class]="cardTheme() === 'navy' ? 'border border-[#32c9ee] bg-gradient-to-br from-[#0877d8] to-[#08b7d2] text-white' : 'se-btn-primary'">
              <mat-icon class="!text-base">print</mat-icon>
              <span>Print / PDF</span>
            </button>
          </div>
        </div>

        <!-- Split Dual-Panel Digital Business Card -->
        <main
          class="biz-card-sheet grid grid-cols-1 md:grid-cols-[1.06fr_0.94fr] rounded-[24px] overflow-hidden shadow-2xl border"
          [class]="cardTheme() === 'navy' ? 'border-[#2e719c] bg-gradient-to-br from-[#071a37] to-[#0b2d57]' : 'border-[#d4af37]/35 bg-[#0c1220]'">
          <!-- Left Brand Panel -->
          <section
            class="biz-card-left relative p-7 sm:p-10 flex flex-col justify-between overflow-hidden"
            [class]="cardTheme() === 'navy' ? 'bg-gradient-to-br from-[#0b3d70] to-[#06152f]' : 'bg-gradient-to-br from-[#121a2d] via-[#0c1220] to-[#070b14]'">
            <div
              aria-hidden="true"
              class="pointer-events-none absolute -right-44 -bottom-44 w-80 h-80 rounded-full border"
              [class]="cardTheme() === 'navy' ? 'border-[#1ac7ed]/35 shadow-[0_0_0_28px_rgba(19,215,245,0.08),0_0_0_60px_rgba(19,215,245,0.04)]' : 'border-[#d4af37]/25 shadow-[0_0_0_28px_rgba(212,175,55,0.06),0_0_0_60px_rgba(212,175,55,0.03)]'"></div>

            <div class="relative z-10 space-y-8">
              <div class="flex items-center gap-3.5">
                <div
                  class="biz-mark w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 shadow-lg"
                  [class]="cardTheme() === 'navy' ? 'bg-gradient-to-br from-[#16d9f4] to-[#0874d3]' : 'bg-gradient-to-br from-[#e5c158] to-[#b89728]'">
                  <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" class="w-9 h-9">
                    <path d="M5 27h10V14h8v13h7V8h8v19h5" [attr.stroke]="cardTheme() === 'navy' ? '#ffffff' : '#050811'" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
                    <path d="M4 34c7-5 13 5 21 0s13 5 20 0" [attr.stroke]="cardTheme() === 'navy' ? '#06224a' : '#2a2208'" stroke-width="3" stroke-linecap="round" />
                    <path d="M34 29c0 5-4 8-8 8s-7-3-7-7" [attr.stroke]="cardTheme() === 'navy' ? '#ffffff' : '#050811'" stroke-width="2.5" stroke-linecap="round" />
                  </svg>
                </div>
                <div>
                  <p class="biz-org text-base sm:text-lg font-extrabold leading-snug text-white">{{ contact.org }}</p>
                  <p class="biz-org-en text-[10px] font-bold tracking-[0.16em] uppercase" [class]="cardTheme() === 'navy' ? 'text-[#8deeff]' : 'text-[#f4dc82]'">{{ contact.orgEn }}</p>
                </div>
              </div>

              <div class="space-y-3">
                <p class="biz-eyebrow text-xs font-extrabold tracking-[0.18em] uppercase" [class]="cardTheme() === 'navy' ? 'text-[#67e7fa]' : 'text-[#f4dc82]'">
                  Plumbing Contractor
                </p>
                <h1 class="biz-headline text-3xl sm:text-5xl font-extrabold leading-[1.15] text-white tracking-tight">
                  Reliable Plumbing.<br />
                  <span [class]="cardTheme() === 'navy' ? 'text-[#24d8f2]' : 'text-[#f4dc82]'">Built to Last.</span>
                </h1>
                <p class="biz-desc text-sm text-slate-300 leading-relaxed max-w-md">
                  বড় ভবনের পানির লাইন, পাইপলাইন, প্লাম্বিং ও স্যানিটারি কাজের নির্ভরযোগ্য ঠিকাদারি সেবা।
                </p>
              </div>
            </div>

            <div class="biz-chips relative z-10 flex flex-wrap gap-2 mt-7">
              @for (svc of services; track svc) {
                <span
                  class="biz-chip text-xs font-medium px-3 py-1.5 rounded-full border"
                  [class]="cardTheme() === 'navy' ? 'border-[#2d7198] bg-[#0b2b50] text-[#d9f8ff]' : 'border-[#d4af37]/30 bg-[#d4af37]/10 text-[#f4dc82]'">
                  {{ svc }}
                </span>
              }
            </div>
          </section>

          <!-- Right Contact & QR Panel -->
          <section class="biz-card-right p-7 sm:p-10 bg-[#f7fbff] text-[#10223c] flex flex-col justify-between">
            <div>
              <h2 class="biz-name text-2xl sm:text-[29px] font-extrabold text-[#10223c] leading-tight">{{ contact.name }}</h2>
              <p class="biz-role text-sm font-bold mt-1" [class]="cardTheme() === 'navy' ? 'text-[#0789b9]' : 'text-[#9e7d19]'">
                {{ contact.titleBn }}
              </p>
              <div
                class="biz-rule h-[3px] w-16 rounded-full mt-3.5 mb-6"
                [class]="cardTheme() === 'navy' ? 'bg-gradient-to-r from-[#0877d8] to-[#13d7f5]' : 'bg-gradient-to-r from-[#b89728] to-[#e5c158]'"></div>

              <div class="biz-contacts space-y-4">
                <div class="flex items-start gap-3.5">
                  <div
                    class="biz-ico w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    [class]="cardTheme() === 'navy' ? 'bg-[#e2f7fc] text-[#0879b4]' : 'bg-[#fdf6df] text-[#9e7d19]'">
                    <mat-icon class="!text-lg">call</mat-icon>
                  </div>
                  <div class="min-w-0">
                    <p class="text-[10.5px] font-semibold uppercase tracking-wider text-[#60748e]">মোবাইল / MOBILE</p>
                    <a [href]="'tel:' + contact.phone" class="font-mono font-bold text-[#142d4d] hover:underline break-all">{{ contact.phoneDisplay }}</a>
                  </div>
                </div>

                <div class="flex items-start gap-3.5">
                  <div
                    class="biz-ico w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    [class]="cardTheme() === 'navy' ? 'bg-[#e2f7fc] text-[#0879b4]' : 'bg-[#fdf6df] text-[#9e7d19]'">
                    <mat-icon class="!text-lg">mail</mat-icon>
                  </div>
                  <div class="min-w-0">
                    <p class="text-[10.5px] font-semibold uppercase tracking-wider text-[#60748e]">ইমেইল / EMAIL</p>
                    <a [href]="'mailto:' + contact.email" class="font-semibold text-[#142d4d] hover:underline break-all">{{ contact.email }}</a>
                  </div>
                </div>

                <div class="flex items-start gap-3.5">
                  <div
                    class="biz-ico w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    [class]="cardTheme() === 'navy' ? 'bg-[#e2f7fc] text-[#0879b4]' : 'bg-[#fdf6df] text-[#9e7d19]'">
                    <mat-icon class="!text-lg">location_on</mat-icon>
                  </div>
                  <div class="min-w-0">
                    <p class="text-[10.5px] font-semibold uppercase tracking-wider text-[#60748e]">ঠিকানা / ADDRESS</p>
                    <p class="font-semibold text-[#142d4d] leading-snug">{{ contact.addressLine1 }}<br />{{ contact.addressLine2 }}</p>
                  </div>
                </div>
              </div>

              <!-- Offline-Ready Local QR Code -->
              <div class="biz-qrbox flex items-center gap-4 mt-6 p-3.5 border border-[#d5e4ef] rounded-2xl bg-white shadow-sm">
                <div class="biz-qr w-28 h-28 shrink-0 flex items-center justify-center bg-white border border-[#dce6ee] rounded-lg p-1.5">
                  @if (qrDataUrl()) {
                    <img [src]="qrDataUrl()" alt="Scan to save contact QR code" class="w-full h-full object-contain" />
                  } @else {
                    <span class="text-xs text-slate-400">QR</span>
                  }
                </div>
                <div class="space-y-1">
                  <p class="text-sm font-bold text-[#10223c]">Scan to Save Contact</p>
                  <p class="text-xs text-[#60748e] leading-snug">স্ক্যান করে সরাসরি ফোনে যোগাযোগের তথ্য সংরক্ষণ করুন।</p>
                </div>
              </div>
            </div>

            <!-- Interactive NFC & Contact Tools (Hidden in Print) -->
            <div class="no-print mt-5 space-y-2.5">
              <div class="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  (click)="writeNfc()"
                  class="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                  [class]="cardTheme() === 'navy' ? 'bg-gradient-to-br from-[#0877d8] to-[#08b7d2] text-white border border-[#32c9ee]' : 'se-btn-primary'">
                  <mat-icon class="!text-base">nfc</mat-icon>
                  <span>Write NFC Tag</span>
                </button>
                <button
                  type="button"
                  (click)="downloadVCard()"
                  class="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 border transition-colors"
                  [class]="cardTheme() === 'navy' ? 'bg-[#102b50] border-[#355578] text-white' : 'bg-[#0f172a] border-[#d4af37]/40 text-[#f4dc82]'">
                  <mat-icon class="!text-base">download</mat-icon>
                  <span>Save Contact</span>
                </button>
              </div>
              <p class="text-[11px] leading-relaxed text-[#425a75]">{{ nfcStatus() }}</p>
            </div>
          </section>
        </main>

        <footer class="no-print text-center text-xs text-slate-300/80 py-2">
          {{ contact.org }} · Plumbing Contractor · ফরিদপুর, বাংলাদেশ
        </footer>
      </div>
    </div>
  `,
})
export class BusinessCardComponent implements OnInit {
  private readonly platformId = inject(PLATFORM_ID);

  protected readonly contact = CONTACT;
  protected readonly services = ['PPR & CPVC', 'Water Supply', 'Drainage', 'Sanitary Fittings', 'Pump Station'];

  readonly cardTheme = signal<'gold' | 'navy'>('navy');
  readonly qrDataUrl = signal('');
  readonly copied = signal(false);
  readonly nfcStatus = signal('NFC: সমর্থিত Android ফোনে HTTPS ওয়েবসাইট থেকে NFC ট্যাগে কন্টাক্ট তথ্য লেখা যাবে।');

  ngOnInit() {
    if (!isPlatformBrowser(this.platformId)) return;
    QRCode.toDataURL(this.buildVCard(), { width: 260, margin: 1, errorCorrectionLevel: 'M' })
      .then((url) => this.qrDataUrl.set(url))
      .catch(() => this.qrDataUrl.set(''));
  }

  toggleTheme() {
    this.cardTheme.update((t) => (t === 'navy' ? 'gold' : 'navy'));
  }

  private buildVCard(): string {
    return [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `N:${CONTACT.nameParts}`,
      `FN:${CONTACT.name}`,
      `ORG:${CONTACT.org}`,
      `TITLE:${CONTACT.title}`,
      `TEL;TYPE=CELL,VOICE:${CONTACT.phone}`,
      `EMAIL;TYPE=INTERNET:${CONTACT.email}`,
      `ADR;TYPE=WORK:;;${CONTACT.addressFull.replaceAll(',', '\\,')};;;;`,
      'END:VCARD',
    ].join('\r\n');
  }

  downloadVCard() {
    if (!isPlatformBrowser(this.platformId)) return;
    const blob = new Blob([this.buildVCard()], { type: 'text/vcard;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Sohel-Enterprise-Mohammad-Sohel-Rana.vcf';
    a.click();
    URL.revokeObjectURL(url);
  }

  async writeNfc() {
    if (!isPlatformBrowser(this.platformId)) return;
    const win = window as unknown as { NDEFReader?: new () => NdefWriter };
    if (!win.NDEFReader) {
      this.nfcStatus.set('এই ব্রাউজারে Web NFC পাওয়া যায়নি। NFC লেখার জন্য NFC-সমর্থিত Android ফোনে Chrome এবং HTTPS ওয়েবসাইট ব্যবহার করুন।');
      return;
    }
    try {
      const ndef = new win.NDEFReader();
      await ndef.write({
        records: [{ recordType: 'mime', mediaType: 'text/vcard', data: new TextEncoder().encode(this.buildVCard()) }],
      });
      this.nfcStatus.set('NFC ট্যাগে কন্টাক্ট তথ্য সফলভাবে লেখা হয়েছে।');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'অনুমতি বা ট্যাগ পরীক্ষা করুন।';
      this.nfcStatus.set(`NFC লেখা যায়নি: ${msg}`);
    }
  }

  async copyCardLink() {
    if (!isPlatformBrowser(this.platformId) || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    } catch { /* ignore */ }
  }

  printCard() {
    if (isPlatformBrowser(this.platformId)) window.print();
  }
}
