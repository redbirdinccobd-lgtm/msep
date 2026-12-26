import { ChangeDetectionStrategy, Component, inject, input, output, signal, computed, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { NotificationService } from './notification.service';
import { FirebaseService } from './firebase.service';
import { formatNumberBn, formatRefNoBn, toBengaliDigits } from './plumbing-catalog';

export interface SmsComposerPayload {
  refNo: string;
  docType: string;
  isAgreement?: boolean;
  isChecklist?: boolean;
  language?: 'bn' | 'en';
  customerName: string;
  customerPhone: string;
  title?: string;
  grandTotal: number;
  advanceAmount?: number;
  validUntil?: string;
  agreementTimeline?: string;
  companyPhone?: string;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-sms-composer',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="fixed inset-0 z-[600] bg-black/85 backdrop-blur-sm p-4 flex items-center justify-center overflow-y-auto">
      <div class="se-card w-full max-w-lg p-5 sm:p-6 space-y-4 border-[#d4af37]/40 shadow-2xl animate-fade-in my-auto">
        <!-- Modal Header -->
        <div class="flex items-start justify-between gap-3 border-b border-[#d4af37]/20 pb-3">
          <div class="flex items-center gap-2.5">
            <div class="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
              <mat-icon class="!text-xl">sms</mat-icon>
            </div>
            <div>
              <h3 class="text-base font-extrabold text-slate-100">
                {{ isBn() ? 'গ্রাহকের মোবাইলে সরাসরি এসএমএস পাঠান' : 'Send SMS to Client Mobile' }}
              </h3>
              <p class="text-xs text-slate-400">
                {{ isBn() ? 'মেসার্স সোহেল এন্টারপ্রাইজ · স্বয়ংক্রিয় প্রফেশনাল বার্তা' : 'SOHEL ENTERPRISE · Instant Customer Dispatch' }}
              </p>
            </div>
          </div>
          <button type="button" (click)="closed.emit()" class="text-slate-400 hover:text-white p-1 rounded-lg" aria-label="Close modal">
            <mat-icon class="!text-xl">close</mat-icon>
          </button>
        </div>

        <!-- Phone Input & Language Switch -->
        <div class="space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <label for="sms-phone" class="text-xs font-bold text-slate-300">
              {{ isBn() ? 'গ্রাহকের মোবাইল নম্বর *' : 'Client Mobile Number *' }}
            </label>
            <div class="inline-flex rounded-lg border border-[#d4af37]/30 bg-[#080e1a] p-0.5 text-[11px] font-bold">
              <button
                type="button"
                (click)="lang.set('bn'); regenerateTemplate()"
                class="px-2 py-1 rounded transition"
                [class]="isBn() ? 'bg-[#d4af37] text-[#050811]' : 'text-slate-400 hover:text-white'">
                বাংলা এসএমএস
              </button>
              <button
                type="button"
                (click)="lang.set('en'); regenerateTemplate()"
                class="px-2 py-1 rounded transition"
                [class]="!isBn() ? 'bg-[#d4af37] text-[#050811]' : 'text-slate-400 hover:text-white'">
                English SMS
              </button>
            </div>
          </div>

          <div class="relative">
            <input
              id="sms-phone"
              type="tel"
              [(ngModel)]="phone"
              placeholder="017XXXXXXXX"
              class="se-input w-full font-mono text-sm pl-9" />
            <mat-icon class="absolute left-2.5 top-2.5 text-slate-500 !text-base">phone_iphone</mat-icon>
          </div>
          @if (phoneError()) {
            <p class="text-xs text-rose-400 flex items-center gap-1">
              <mat-icon class="!text-sm">error_outline</mat-icon>
              <span>{{ phoneError() }}</span>
            </p>
          }
        </div>

        <!-- Message Body -->
        <div class="space-y-1.5">
          <div class="flex items-center justify-between text-xs">
            <label for="sms-message" class="font-bold text-slate-300">
              {{ isBn() ? 'এসএমএস বার্তার বিষয়বস্তু' : 'SMS Message Body' }}
            </label>
            <span class="font-mono text-slate-400 text-[11px]">
              {{ messageText().length }} {{ isBn() ? 'অক্ষর' : 'chars' }} ({{ smsCount() }} SMS)
            </span>
          </div>

          <textarea
            id="sms-message"
            [(ngModel)]="messageText"
            rows="5"
            class="se-input w-full text-xs font-mono leading-relaxed resize-none p-3"
            placeholder="এসএমএস লিখুন..."></textarea>
        </div>

        <!-- Server Sending Result / Status Banner -->
        @if (serverStatus()) {
          <div
            class="p-3 rounded-xl border text-xs flex items-start gap-2.5 leading-relaxed"
            [class]="serverSuccess() ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200' : 'bg-amber-950/40 border-amber-500/40 text-amber-200'">
            <mat-icon class="!text-base shrink-0 mt-0.5">
              {{ serverSuccess() ? 'check_circle' : 'info' }}
            </mat-icon>
            <div class="space-y-1">
              <p class="font-bold">{{ serverStatus() }}</p>
              @if (!serverSuccess()) {
                <p class="text-[11px] opacity-90">
                  {{ isBn() ? 'পরামর্শ: নিচে "ফোন মেসেজ অ্যাপ" বাটনে চাপ দিলে আপনার মোবাইলের মেসেজ অ্যাপ খুলে যাবে এবং এক ক্লিকেই ফ্রি এসএমএস চলে যাবে।' : 'Tip: Click "Open Phone SMS" below to send via your mobile carrier directly at no cost.' }}
                </p>
              }
            </div>
          </div>
        }

        <!-- Action Dispatch Bar -->
        <div class="space-y-2 pt-1 border-t border-[#d4af37]/15">
          <div class="grid grid-cols-2 gap-2">
            <!-- Server-Side API Dispatch -->
            <button
              type="button"
              (click)="sendViaServer()"
              [disabled]="sending() || !phone.trim() || !messageText().trim()"
              class="se-btn-primary min-h-[44px] text-xs font-bold py-2.5 px-3 flex items-center justify-center gap-1.5">
              <mat-icon class="!text-base">{{ sending() ? 'hourglass_top' : 'send' }}</mat-icon>
              <span>{{ sending() ? (isBn() ? 'পাঠানো হচ্ছে...' : 'Sending...') : (isBn() ? 'সার্ভার থেকে পাঠান' : 'Send Gateway SMS') }}</span>
            </button>

            <!-- Native Phone SMS App (works on Android / iOS / Desktop mail) -->
            <button
              type="button"
              (click)="openDeviceSms()"
              [disabled]="!phone.trim()"
              class="se-btn-secondary min-h-[44px] text-xs font-bold py-2.5 px-3 flex items-center justify-center gap-1.5 border-emerald-400/40 text-emerald-200 hover:bg-emerald-500/10">
              <mat-icon class="!text-base">textsms</mat-icon>
              <span>{{ isBn() ? 'ফোন মেসেজ অ্যাপ' : 'Open Phone SMS' }}</span>
            </button>
          </div>

          <div class="grid grid-cols-2 gap-2">
            <!-- WhatsApp Dispatch -->
            <button
              type="button"
              (click)="openWhatsApp()"
              [disabled]="!phone.trim()"
              class="se-btn-secondary min-h-[38px] text-xs py-2 px-3 flex items-center justify-center gap-1.5 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/10">
              <mat-icon class="!text-base">chat</mat-icon>
              <span>{{ isBn() ? 'হোয়াটসঅ্যাপ' : 'WhatsApp' }}</span>
            </button>

            <!-- Copy to Clipboard -->
            <button
              type="button"
              (click)="copyMessage()"
              class="se-btn-secondary min-h-[38px] text-xs py-2 px-3 flex items-center justify-center gap-1.5">
              <mat-icon class="!text-base">content_copy</mat-icon>
              <span>{{ copied() ? (isBn() ? 'কপি হয়েছে' : 'Copied!') : (isBn() ? 'টেক্সট কপি করুন' : 'Copy Text') }}</span>
            </button>
          </div>
        </div>

        <!-- Verification Notice -->
        <p class="text-[10.5px] text-slate-500 text-center leading-snug">
          {{ isBn() ? 'মেসার্স সোহেল এন্টারপ্রাইজ · প্রোপাইটার: মোঃ সোহেল রানা · হেল্পলাইন: +৮৮০ ১৭২১-৬৪৫৬০৮' : 'SOHEL ENTERPRISE · Proprietor: Md. Sohel Rana · Helpline: +880 1721-645608' }}
        </p>
      </div>
    </div>
  `,
})
export class SmsComposerComponent {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly notify = inject(NotificationService);
  private readonly fb = inject(FirebaseService);

  data = input.required<SmsComposerPayload>();
  closed = output<void>();

  readonly lang = signal<'bn' | 'en'>('bn');
  protected phone = '';
  readonly messageText = signal('');
  readonly sending = signal(false);
  readonly copied = signal(false);
  readonly serverStatus = signal<string | null>(null);
  readonly serverSuccess = signal(false);
  readonly phoneError = signal<string | null>(null);

  protected readonly isBn = computed(() => this.lang() === 'bn');
  protected readonly smsCount = computed(() => {
    const len = this.messageText().length;
    if (len === 0) return 1;
    // Unicode (Bengali) standard SMS length is 70 chars per segment, ASCII is 160
    const limitPerPart = this.isBn() ? 70 : 160;
    return Math.ceil(len / limitPerPart);
  });

  constructor() {
    setTimeout(() => {
      const d = this.data();
      if (d.language) this.lang.set(d.language);
      this.phone = d.customerPhone || '';
      this.regenerateTemplate();
    }, 0);
  }

  regenerateTemplate() {
    const d = this.data();
    const isBn = this.isBn();
    const verifyLink = isPlatformBrowser(this.platformId)
      ? `${window.location.origin}/verify?ref=${encodeURIComponent(d.refNo)}`
      : `https://sohel-enterprise.web.app/verify?ref=${encodeURIComponent(d.refNo)}`;

    const ownerContact = isBn ? 'মুঠোফোন: ০১৭২১-৬৪৫৬০৮' : 'Tel: +880 1721-645608';
    const amountFmt = isBn ? `৳${formatNumberBn(d.grandTotal)}` : `BDT ${d.grandTotal}`;
    const advanceFmt = d.advanceAmount ? (isBn ? `অগ্রিম: ৳${formatNumberBn(d.advanceAmount)}` : `Advance: BDT ${d.advanceAmount}`) : '';

    if (d.isChecklist) {
      if (isBn) {
        this.messageText.set(
          `শ্রদ্ধেয় ${d.customerName || 'গ্রাহক'},\n` +
          `মেসার্স সোহেল এন্টারপ্রাইজ থেকে আপনার স্যানিটারি ও প্লাম্বিং ফিনিশিং চেকলিস্ট প্রস্তুত হয়েছে।\n` +
          `স্মারক নং: ${formatRefNoBn(d.refNo)}\n` +
          `মোট প্রাক্কলিত বাজেট: ${amountFmt}\n` +
          `অনলাইন যাচাই ও এ-৪ কপি: ${verifyLink}\n` +
          `প্রোপাইটার: মোঃ সোহেল রানা (${ownerContact})`
        );
      } else {
        this.messageText.set(
          `Dear ${d.customerName || 'Client'},\n` +
          `Your Sanitary & Plumbing Finishing Checklist is ready from SOHEL ENTERPRISE.\n` +
          `Ref: ${d.refNo}\n` +
          `Estimated Cost: ${amountFmt}\n` +
          `View & Verify: ${verifyLink}\n` +
          `Proprietor: Md. Sohel Rana (${ownerContact})`
        );
      }
    } else if (d.isAgreement) {
      if (isBn) {
        this.messageText.set(
          `শ্রদ্ধেয় ${d.customerName || 'গ্রাহক'},\n` +
          `মেসার্স সোহেল এন্টারপ্রাইজ থেকে আপনার প্লাম্বিং কাজের চুক্তিনামা সম্পাদিত হয়েছে।\n` +
          `স্মারক: ${formatRefNoBn(d.refNo)}\n` +
          `কাজের মোট মূল্য: ${amountFmt}${advanceFmt ? ' (' + advanceFmt + ')' : ''}\n` +
          `কাজের মেয়াদ: ${toBengaliDigits(d.agreementTimeline || '১৫ কর্মদিবস')}\n` +
          `চুক্তিনামা যাচাই লিংক: ${verifyLink}\n` +
          `প্রোপাইটার: মোঃ সোহেল রানা (${ownerContact})`
        );
      } else {
        this.messageText.set(
          `Dear ${d.customerName || 'Client'},\n` +
          `Your Plumbing Work Agreement is executed by SOHEL ENTERPRISE.\n` +
          `Agreement Ref: ${d.refNo}\n` +
          `Contract Value: ${amountFmt}${advanceFmt ? ' (' + advanceFmt + ')' : ''}\n` +
          `Timeline: ${d.agreementTimeline || '15 working days'}\n` +
          `Verify: ${verifyLink}\n` +
          `Proprietor: Md. Sohel Rana (${ownerContact})`
        );
      }
    } else {
      // Standard Quotation / Invoice
      if (isBn) {
        this.messageText.set(
          `শ্রদ্ধেয় ${d.customerName || 'গ্রাহক'},\n` +
          `মেসার্স সোহেল এন্টারপ্রাইজ থেকে আপনার প্লাম্বিং কাজের প্রাক্কলিত কোটেশন প্রস্তুত হয়েছে।\n` +
          `কোটেশন স্মারক: ${formatRefNoBn(d.refNo)}\n` +
          `মোট বাজেট: ${amountFmt}\n` +
          `ডিজিটাল কপি ও যাচাই: ${verifyLink}\n` +
          `প্রোপাইটার: মোঃ সোহেল রানা (${ownerContact})`
        );
      } else {
        this.messageText.set(
          `Dear ${d.customerName || 'Client'},\n` +
          `Your Plumbing Estimate Quotation has been generated by SOHEL ENTERPRISE.\n` +
          `Quote Ref: ${d.refNo}\n` +
          `Total: ${amountFmt}\n` +
          `View & Download: ${verifyLink}\n` +
          `Proprietor: Md. Sohel Rana (${ownerContact})`
        );
      }
    }
  }

  private cleanDigits(val: string): string {
    const bnToEn: Record<string, string> = {
      '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
      '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9',
    };
    return val.replace(/[০-৯]/g, (ch) => bnToEn[ch] || ch).replace(/[^\d+]/g, '');
  }

  async sendViaServer() {
    this.phoneError.set(null);
    this.serverStatus.set(null);
    this.serverSuccess.set(false);

    const raw = this.phone.trim();
    if (!raw) {
      this.phoneError.set(this.isBn() ? 'মোবাইল নম্বর প্রদান করুন।' : 'Please enter mobile number.');
      return;
    }
    const digits = this.cleanDigits(raw);
    if (!/^(?:\+?8801|01|1)[3-9]\d{8}$/.test(digits)) {
      this.phoneError.set(this.isBn() ? 'সঠিক বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।' : 'Invalid Bangladesh mobile number.');
      return;
    }

    this.sending.set(true);
    try {
      const headers = await this.fb.authHeaders({ 'Content-Type': 'application/json' });
      const resp = await fetch('/api/sms/send', {
        method: 'POST',
        headers,
        body: JSON.stringify({ phone: raw, message: this.messageText() }),
      });
      const data = await resp.json().catch(() => ({}));
      if (resp.ok && data.ok) {
        this.serverSuccess.set(true);
        this.serverStatus.set(this.isBn() ? 'সার্ভার থেকে এসএমএস সফলভাবে পাঠানো হয়েছে!' : 'SMS dispatched successfully via server gateway!');
        this.notify.success(this.isBn() ? 'এসএমএস সফলভাবে প্রেরিত।' : 'SMS sent.');
      } else {
        this.serverSuccess.set(false);
        this.serverStatus.set(data.error || (this.isBn() ? 'সার্ভার এসএমএস গেটওয়ে রেসপন্স করেনি।' : 'SMS gateway error.'));
        this.notify.warning(this.isBn() ? 'সার্ভার থেকে এসএমএস পাঠানো যায়নি, ফোন মেসেজ অ্যাপ ব্যবহার করুন।' : 'Gateway unavailable; please use phone SMS.');
      }
    } catch {
      this.serverSuccess.set(false);
      this.serverStatus.set(this.isBn() ? 'নেটওয়ার্ক বা সার্ভার ত্রুটি। নিচের "ফোন মেসেজ অ্যাপ" বাটনে পাঠান।' : 'Network error. Please use Phone SMS button.');
    } finally {
      this.sending.set(false);
    }
  }

  openDeviceSms() {
    if (!isPlatformBrowser(this.platformId)) return;
    const clean = this.cleanDigits(this.phone);
    const body = encodeURIComponent(this.messageText());
    // Cross-platform mobile SMS URI (Android & iOS)
    window.location.href = `sms:${clean}?body=${body}`;
  }

  openWhatsApp() {
    if (!isPlatformBrowser(this.platformId)) return;
    let clean = this.cleanDigits(this.phone);
    if (clean.startsWith('01')) clean = `880${clean.slice(1)}`;
    else if (clean.startsWith('+880')) clean = clean.slice(1);
    else if (!clean.startsWith('880') && clean.startsWith('1')) clean = `880${clean}`;

    const text = encodeURIComponent(this.messageText());
    window.open(`https://wa.me/${clean}?text=${text}`, '_blank', 'noopener,noreferrer');
  }

  async copyMessage() {
    if (!isPlatformBrowser(this.platformId) || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(this.messageText());
      this.copied.set(true);
      this.notify.success(this.isBn() ? 'বার্তার লেখা কপি হয়েছে।' : 'Message copied to clipboard.');
      setTimeout(() => this.copied.set(false), 2000);
    } catch {
      this.notify.error('Copy failed');
    }
  }
}
