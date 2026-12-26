import { ChangeDetectionStrategy, Component, inject, signal, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { doc, getDoc } from 'firebase/firestore';
import { FirebaseService } from './firebase.service';
import { BrandLogoComponent } from './brand-logo';

interface PublicStatusResult {
  trackingNumber: string;
  requestType: string;
  serviceCategory: string;
  urgency: string;
  status: string;
  assignedTechnician?: string;
  updatedDate: string;
}

interface PublicDocResult {
  refNo: string;
  docType: string;
  company: string;
  issuedAt: string;
  status: string;
  checksum: string;
}

interface PortalSharedQuote {
  refNo?: string;
  title?: string;
  customerName?: string;
  projectName?: string;
  grandTotal?: number;
  advanceAmount?: number;
  validUntil?: string;
  status?: string;
  items?: { description: string; quantity: number; unit: string; unitRate: number }[];
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-customer-portal',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, BrandLogoComponent],
  template: `
    <div class="min-h-screen text-slate-100 p-4 sm:p-6">
      <div class="max-w-3xl mx-auto space-y-6">
        <header class="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#eab93f]/20">
          <app-brand-logo [size]="40" subtitle="Customer Self-Service Portal" />
          <div class="flex gap-2">
            <button type="button" (click)="goHome()" class="se-btn-secondary text-xs py-2 px-3">হোম পেজ</button>
            <button type="button" (click)="goVerify()" class="se-btn-secondary text-xs py-2 px-3">QR যাচাই</button>
          </div>
        </header>

        <section class="se-card p-5 space-y-4 border-[#eab93f]/30">
          <div class="space-y-1">
            <h1 class="text-lg sm:text-xl font-extrabold text-slate-100">গ্রাহক সেবা ও ডকুমেন্ট পোর্টাল</h1>
            <p class="text-xs text-slate-400">আপনার সার্ভিস ট্র্যাকিং নম্বর অথবা কোটেশন / ইনভয়েস রেফারেন্স নম্বর লিখে তাৎক্ষণিক অগ্রগতি দেখুন।</p>
          </div>
          <div class="flex flex-col sm:flex-row gap-2.5">
            <label for="portal-lookup" class="sr-only">Tracking or Document Reference Number</label>
            <input
              id="portal-lookup"
              type="text"
              [(ngModel)]="lookupCode"
              (keyup.enter)="lookup()"
              placeholder="উদাহরণ: SE-REQ-12345 বা SE-Q-123456"
              class="se-input font-mono flex-1" />
            <button type="button" (click)="lookup()" [disabled]="loading()" class="se-btn-primary text-xs py-2.5 px-5">
              <mat-icon class="!text-base">search</mat-icon>
              <span>{{ loading() ? 'খোঁজা হচ্ছে...' : 'অবস্থা দেখুন' }}</span>
            </button>
          </div>
          @if (errorMsg()) {
            <p class="text-xs text-rose-300 font-semibold">{{ errorMsg() }}</p>
          }
        </section>

        @if (statusResult(); as sr) {
          <section class="se-card p-5 space-y-3 border-emerald-400/30">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p class="text-[11px] uppercase tracking-wider text-emerald-300 font-bold">সার্ভিস ট্র্যাকিং আপডেট</p>
                <h2 class="text-lg font-mono font-extrabold text-[#fde588]">{{ sr.trackingNumber }}</h2>
              </div>
              <span class="px-3 py-1 rounded-full text-xs font-extrabold uppercase bg-emerald-500/15 border border-emerald-400/40 text-emerald-200">{{ sr.status }}</span>
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div class="rounded-xl bg-[#080e1a] border border-[#d4af37]/15 p-3">
                <p class="text-slate-400 text-[10px]">ধরন</p>
                <p class="font-bold text-slate-100 uppercase">{{ sr.requestType }}</p>
              </div>
              <div class="rounded-xl bg-[#080e1a] border border-[#d4af37]/15 p-3">
                <p class="text-slate-400 text-[10px]">ক্যাটাগরি</p>
                <p class="font-bold text-slate-100">{{ sr.serviceCategory }}</p>
              </div>
              <div class="rounded-xl bg-[#080e1a] border border-[#d4af37]/15 p-3">
                <p class="text-slate-400 text-[10px]">দায়িত্বপ্রাপ্ত</p>
                <p class="font-bold text-slate-100">{{ sr.assignedTechnician || 'বরাদ্দ প্রক্রিয়াধীন' }}</p>
              </div>
              <div class="rounded-xl bg-[#080e1a] border border-[#d4af37]/15 p-3">
                <p class="text-slate-400 text-[10px]">সর্বশেষ আপডেট</p>
                <p class="font-mono font-bold text-slate-100">{{ sr.updatedDate }}</p>
              </div>
            </div>
          </section>
        }

        @if (docResult(); as dr) {
          <section class="se-card p-5 space-y-3 border-[#eab93f]/40">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-2.5">
                <mat-icon class="!text-2xl text-emerald-300">verified</mat-icon>
                <div>
                  <p class="text-[11px] uppercase tracking-wider text-emerald-300 font-bold">অফিসিয়াল ভেরিফায়েড ডকুমেন্ট</p>
                  <h2 class="text-lg font-mono font-extrabold text-[#fde588]">{{ dr.refNo }}</h2>
                </div>
              </div>
              <span class="px-3 py-1 rounded-full text-xs font-extrabold uppercase bg-[#eab93f]/20 border border-[#eab93f]/45 text-[#fde588]">{{ dr.status }}</span>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div class="rounded-xl bg-[#080e1a] border border-[#d4af37]/15 p-3"><p class="text-slate-400 text-[10px]">ডকুমেন্ট ধরন</p><p class="font-bold text-slate-100">{{ dr.docType }}</p></div>
              <div class="rounded-xl bg-[#080e1a] border border-[#d4af37]/15 p-3"><p class="text-slate-400 text-[10px]">ইস্যু তারিখ</p><p class="font-mono font-bold text-slate-100">{{ dr.issuedAt }}</p></div>
              <div class="rounded-xl bg-[#080e1a] border border-[#d4af37]/15 p-3"><p class="text-slate-400 text-[10px]">নিরাপত্তা চেকসাম</p><p class="font-mono font-bold text-emerald-300 truncate">{{ dr.checksum }}</p></div>
            </div>
          </section>
        }

        @if (sharedQuote(); as sq) {
          <section class="se-card p-5 space-y-4 border-sky-400/35">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p class="text-[11px] uppercase tracking-wider text-sky-300 font-bold">শেয়ার করা কোটেশন / ইনভয়েস সারসংক্ষেপ</p>
                <h2 class="text-lg font-extrabold text-slate-100">{{ sq.title || sq.refNo }}</h2>
                <p class="text-xs text-slate-400">{{ sq.customerName }} {{ sq.projectName ? '· ' + sq.projectName : '' }}</p>
              </div>
              <span class="px-3 py-1 rounded-full text-xs font-extrabold bg-sky-500/15 border border-sky-400/40 text-sky-200">{{ sq.status || 'Shared' }}</span>
            </div>
            @if ((sq.items || []).length > 0) {
              <div class="overflow-x-auto rounded-xl bg-[#080e1a] border border-[#d4af37]/15">
                <table class="w-full text-left text-xs min-w-[420px]">
                  <thead>
                    <tr class="border-b border-[#d4af37]/15 text-[10px] uppercase text-slate-400">
                      <th class="py-2 px-3">আইটেম</th><th class="py-2 px-3 text-right">পরিমাণ</th><th class="py-2 px-3 text-right">দর</th><th class="py-2 px-3 text-right">মোট</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (it of sq.items; track $index) {
                      <tr class="border-b border-[#d4af37]/10">
                        <td class="py-2 px-3 text-slate-100">{{ it.description }}</td>
                        <td class="py-2 px-3 text-right font-mono">{{ it.quantity }} {{ it.unit }}</td>
                        <td class="py-2 px-3 text-right font-mono">৳{{ it.unitRate | number:'1.0-0' }}</td>
                        <td class="py-2 px-3 text-right font-mono font-bold">৳{{ (it.quantity * it.unitRate) | number:'1.0-0' }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div class="rounded-xl bg-[#080e1a] border border-[#d4af37]/15 p-3">
                <p class="text-slate-400 text-[10px]">মোট বিল</p>
                <p class="text-base font-mono font-extrabold text-[#fde588]">৳{{ (sq.grandTotal || 0) | number:'1.2-2' }}</p>
              </div>
              <div class="rounded-xl bg-[#080e1a] border border-emerald-400/20 p-3">
                <p class="text-slate-400 text-[10px]">অগ্রিম / পরিশোধিত</p>
                <p class="text-base font-mono font-extrabold text-emerald-300">৳{{ (sq.advanceAmount || 0) | number:'1.2-2' }}</p>
              </div>
              <div class="rounded-xl bg-[#080e1a] border border-amber-400/20 p-3 col-span-2 sm:col-span-1">
                <p class="text-slate-400 text-[10px]">বকেয়া (Due)</p>
                <p class="text-base font-mono font-extrabold text-amber-300">৳{{ Math.max(0, (sq.grandTotal || 0) - (sq.advanceAmount || 0)) | number:'1.2-2' }}</p>
              </div>
            </div>
          </section>
        }

        <footer class="text-center text-[11px] text-slate-500 pt-2">
          SOHEL ENTERPRISE (মেসার্স সোহেল এন্টারপ্রাইজ) · সহায়তায় কল করুন: +880 1721-645608
        </footer>
      </div>
    </div>
  `,
})
export class CustomerPortalComponent {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(FirebaseService);

  protected readonly Math = Math;
  protected lookupCode = '';
  protected readonly loading = signal(false);
  protected readonly errorMsg = signal('');
  protected readonly statusResult = signal<PublicStatusResult | null>(null);
  protected readonly docResult = signal<PublicDocResult | null>(null);
  protected readonly sharedQuote = signal<PortalSharedQuote | null>(null);

  constructor() {
    if (!isPlatformBrowser(this.platformId)) return;
    const qp = this.route.snapshot.queryParamMap;
    const ref = qp.get('ref') || qp.get('code') || '';
    const token = qp.get('t') || '';
    if (token) this.decodeSharedPayload(token);
    if (ref) {
      this.lookupCode = ref.trim();
      setTimeout(() => this.lookup(), 300);
    }
  }

  private decodeSharedPayload(b64Url: string) {
    try {
      const pad = b64Url.length % 4 === 0 ? '' : '='.repeat(4 - (b64Url.length % 4));
      const b64 = b64Url.replace(/-/g, '+').replace(/_/g, '/') + pad;
      const bin = atob(b64);
      const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
      const jsonText = new TextDecoder().decode(bytes);
      const parsed = JSON.parse(jsonText) as PortalSharedQuote;
      this.sharedQuote.set(parsed);
      if (parsed.refNo && !this.lookupCode) this.lookupCode = parsed.refNo;
    } catch {
      this.errorMsg.set('শেয়ার করা লিংকটি সঠিক নয় বা মেয়াদ শেষ হয়েছে।');
    }
  }

  async lookup() {
    const code = this.lookupCode.trim();
    if (!code || !/^[a-zA-Z0-9._-]+$/.test(code)) {
      this.errorMsg.set('সঠিক ট্র্যাকিং বা রেফারেন্স নম্বর দিন (শুধু ইংরেজি অক্ষর, সংখ্যা, - ও _)।');
      return;
    }
    const db = this.fb.db;
    if (!db) {
      this.errorMsg.set('ডাটাবেজ সংযোগ পাওয়া যায়নি। একটু পরে আবার চেষ্টা করুন।');
      return;
    }
    this.loading.set(true);
    this.errorMsg.set('');
    this.statusResult.set(null);
    this.docResult.set(null);
    try {
      const [statusSnap, docSnap] = await Promise.all([
        getDoc(doc(db, 'publicRequestStatus', code)).catch(() => null),
        getDoc(doc(db, 'publicDocVerify', code)).catch(() => null),
      ]);
      if (statusSnap?.exists()) {
        this.statusResult.set(statusSnap.data() as PublicStatusResult);
      }
      if (docSnap?.exists()) {
        this.docResult.set(docSnap.data() as PublicDocResult);
      }
      if (!statusSnap?.exists() && !docSnap?.exists() && !this.sharedQuote()) {
        this.errorMsg.set('এই নম্বরে কোনো তথ্য পাওয়া যায়নি। নম্বরটি যাচাই করে আবার চেষ্টা করুন।');
      }
    } catch {
      this.errorMsg.set('তথ্য যাচাই করা যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করুন।');
    } finally {
      this.loading.set(false);
    }
  }

  goHome() { this.router.navigateByUrl('/'); }
  goVerify() { this.router.navigateByUrl('/verify'); }
}
