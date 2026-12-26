import { ChangeDetectionStrategy, Component, inject, input, output, signal, computed, effect, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { calculateQuotationTotals, ErpCustomer, ErpDataService, ErpFinanceEntry, ErpQuotation, QuotationLineItem } from './erp-data.service';
import { FirebaseService } from './firebase.service';
import { NotificationService } from './notification.service';
import { A4DocumentPayload } from './document-engine';
import { SmsComposerComponent, SmsComposerPayload } from './sms-composer';
import {
  CATALOG_CATEGORIES,
  CatalogItem,
  DEFAULT_PAYMENT_TERMS_BN,
  DEFAULT_PAYMENT_TERMS_EN,
  formatNumberBn,
  numberToWordsBengali,
  PLUMBING_MASTER_CATALOG,
  toBengaliDigits,
  translateCategoryBn,
  translateStatusBn,
} from './plumbing-catalog';

interface ExtractedScanItem {
  nameBn: string;
  nameEn: string;
  category: string;
  qty: number;
  unitBn: string;
  unitEn: string;
  unitRate: number;
  checked: boolean;
}

type BuilderTab = 'catalog' | 'scan' | 'summary';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-erp-quotations',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, SmsComposerComponent],
  template: `
    <div class="space-y-5">
      <!-- Header with Language Switch & Primary CTA -->
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-xl font-extrabold text-slate-100">
            {{ isBn() ? 'কোটেশন ও কাজের চুক্তিনামা' : 'Quotations & Work Agreements' }}
          </h2>
          <p class="text-xs text-slate-400">
            {{ isBn()
              ? 'টিক চিহ্ন দিয়ে শর্টকাটে মালামাল বাছাই, হাতের লেখা ছবি/ফাইল স্ক্যান ও শুদ্ধ বাংলা এ-৪ চুক্তিনামা'
              : 'Tick-mark plumbing catalog, handwritten photo/PDF capture & bilingual A4 quotations/agreements' }}
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <div class="inline-flex rounded-xl border border-[#d4af37]/35 bg-[#080e1a] p-0.5 text-xs font-bold" role="group" aria-label="Language">
            <button
              type="button"
              (click)="lang.set('bn')"
              class="px-3 py-1.5 rounded-lg transition"
              [class]="isBn() ? 'bg-[#d4af37] text-[#050811]' : 'text-slate-300 hover:text-white'">
              শুদ্ধ বাংলা
            </button>
            <button
              type="button"
              (click)="lang.set('en')"
              class="px-3 py-1.5 rounded-lg transition"
              [class]="!isBn() ? 'bg-[#d4af37] text-[#050811]' : 'text-slate-300 hover:text-white'">
              English
            </button>
          </div>

          @if (fb.canManageQuotations()) {
            <button type="button" (click)="openForm()" class="se-btn-primary text-xs py-2.5 px-4 min-h-[42px]">
              <mat-icon class="!text-base">add_task</mat-icon>
              <span>{{ isBn() ? 'নতুন কোটেশন / চুক্তিনামা' : 'New Quotation / Agreement' }}</span>
            </button>
          }
        </div>
      </div>

      <!-- Quick Start Cards when empty or for fast access -->
      @if (fb.canManageQuotations()) {
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            (click)="openForm(undefined, 'catalog')"
            class="se-card-hover p-4 text-left flex items-center gap-3 border-[#d4af37]/25">
            <span class="w-11 h-11 rounded-xl bg-[#d4af37]/15 border border-[#d4af37]/35 flex items-center justify-center shrink-0">
              <mat-icon class="text-[#f4dc82]">checklist</mat-icon>
            </span>
            <div class="min-w-0">
              <p class="text-sm font-bold text-slate-100">{{ isBn() ? 'টিক চিহ্ন দিয়ে তৈরি' : 'Tick-Mark Shortcut' }}</p>
              <p class="text-[11px] text-slate-400 truncate">{{ isBn() ? 'বেসিন, ট্যাপ, পাইপ ও টুলস তালিকা' : '70+ plumbing & sanitary items' }}</p>
            </div>
          </button>

          <button
            type="button"
            (click)="openForm(undefined, 'scan')"
            class="se-card-hover p-4 text-left flex items-center gap-3 border-emerald-400/20">
            <span class="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center shrink-0">
              <mat-icon class="text-emerald-300">photo_camera</mat-icon>
            </span>
            <div class="min-w-0">
              <p class="text-sm font-bold text-slate-100">{{ isBn() ? 'হাতের লেখা / ছবি স্ক্যান' : 'Scan Handwriting / Photo' }}</p>
              <p class="text-[11px] text-slate-400 truncate">{{ isBn() ? 'ক্যামেরা বা ফাইল থেকে স্বয়ংক্রিয় এন্ট্রি' : 'Capture from photo or PDF upload' }}</p>
            </div>
          </button>

          <button
            type="button"
            (click)="openForm(undefined, 'summary')"
            class="se-card-hover p-4 text-left flex items-center gap-3 border-sky-400/20">
            <span class="w-11 h-11 rounded-xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center shrink-0">
              <mat-icon class="text-sky-300">handshake</mat-icon>
            </span>
            <div class="min-w-0">
              <p class="text-sm font-bold text-slate-100">{{ isBn() ? 'কাজের চুক্তিনামা তৈরি' : 'Work Agreement Builder' }}</p>
              <p class="text-[11px] text-slate-400 truncate">{{ isBn() ? 'শুদ্ধ বাংলা শর্তাবলি ও স্বাক্ষরসহ' : 'Formal clauses & signature blocks' }}</p>
            </div>
          </button>
        </div>
      }

      <!-- Saved Quotations List -->
      @if (data.quotations().length === 0) {
        <div class="se-card p-10 text-center space-y-2">
          <mat-icon class="text-[#f4dc82] !text-4xl">request_quote</mat-icon>
          <p class="text-sm font-semibold text-slate-200">{{ isBn() ? 'এখনো কোনো কোটেশন তৈরি করা হয়নি।' : 'No quotations created yet.' }}</p>
          <p class="text-xs text-slate-400">{{ isBn() ? 'উপরের বাটনে চাপ দিয়ে টিক চিহ্ন বা ছবি তুলে প্রথম কোটেশন তৈরি করুন।' : 'Tap a shortcut above to build from the tick-mark catalog or scan a handwritten list.' }}</p>
        </div>
      } @else {
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
          @for (q of data.quotations(); track q.id) {
            <div class="se-card-hover p-4 space-y-3">
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0">
                  <p class="text-[10px] font-mono text-[#f4dc82]">
                    {{ isBn() ? bnDigits(q.refNo) + ' · সংস্করণ ' + bnDigits(q.revision) : q.refNo + ' · Rev ' + q.revision }}
                  </p>
                  <h3 class="text-base font-bold text-slate-100 truncate">{{ q.title }}</h3>
                  <p class="text-xs text-slate-400 truncate">
                    {{ q.customerName }} · {{ isBn() ? bnDigits(q.customerPhone || '—') : (q.customerPhone || '—') }}
                  </p>
                </div>
                <div class="flex flex-col items-end gap-1 shrink-0">
                  <span class="text-[10px] font-bold px-2.5 py-0.5 rounded border border-[#d4af37]/35 bg-[#d4af37]/10 text-[#f4dc82]">
                    {{ isBn() ? statusLabelBn(q.status) : q.status }}
                  </span>
                  @if (q.stockDeducted) {
                    <span class="text-[9px] font-bold px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/35 text-emerald-300">
                      {{ isBn() ? 'স্টক কর্তন সম্পন্ন' : 'Stock Deducted' }}
                    </span>
                  }
                </div>
              </div>

              <div class="grid grid-cols-3 gap-2 rounded-xl bg-[#080e1a] border border-[#d4af37]/12 p-2.5 text-xs">
                <div>
                  <p class="text-[10px] text-slate-500">{{ isBn() ? 'মোট টাকা' : 'Grand Total' }}</p>
                  <p class="font-bold text-slate-100 tabular-nums" [class.font-mono]="!isBn()">৳{{ fmtMoney(q.grandTotal) }}</p>
                </div>
                <div>
                  <p class="text-[10px] text-slate-500">{{ isBn() ? 'অগ্রিম' : 'Advance' }}</p>
                  <p class="text-emerald-300 tabular-nums" [class.font-mono]="!isBn()">৳{{ fmtMoney(q.advanceAmount) }}</p>
                </div>
                <div>
                  <p class="text-[10px] text-slate-500">{{ isBn() ? 'বাকি টাকা' : 'Balance Due' }}</p>
                  <p class="font-bold tabular-nums" [class]="q.grandTotal > q.advanceAmount ? 'text-amber-300' : 'text-emerald-300'" [class.font-mono]="!isBn()">
                    ৳{{ fmtMoney(Math.max(0, q.grandTotal - q.advanceAmount)) }}
                  </p>
                </div>
              </div>

              <div class="flex flex-wrap gap-2 pt-1">
                <button type="button" (click)="emitDoc(q, 'Quotation', false)" class="se-btn-primary text-xs py-1.5 px-3">
                  <mat-icon class="!text-sm">description</mat-icon>
                  <span>{{ isBn() ? 'কোটেশন' : 'A4 Quotation' }}</span>
                </button>
                <button type="button" (click)="emitDoc(q, 'Work Order', true)" class="se-btn-secondary text-xs py-1.5 px-3 border-[#d4af37]/40 text-[#f4dc82]">
                  <mat-icon class="!text-sm">handshake</mat-icon>
                  <span>{{ isBn() ? 'কাজের চুক্তিনামা' : 'Work Agreement' }}</span>
                </button>
                <button type="button" (click)="emitDoc(q, 'Invoice', false)" class="se-btn-secondary text-xs py-1.5 px-3">
                  {{ isBn() ? 'চালান / বিল' : 'Invoice' }}
                </button>
                @if (fb.canManageFinance() && q.grandTotal > q.advanceAmount) {
                  <button type="button" (click)="openPaymentModal(q)" class="se-btn-secondary text-xs py-1.5 px-3 border-sky-400/45 text-sky-200">
                    <mat-icon class="!text-sm">payments</mat-icon>
                    <span>{{ isBn() ? 'পেমেন্ট ও রসিদ' : 'Payment & Receipt' }}</span>
                  </button>
                }
                @if (fb.canManageQuotations() && q.status !== 'Approved') {
                  <button type="button" (click)="approveAndDeduct(q)" class="se-btn-secondary text-xs py-1.5 px-3 border-emerald-400/40 text-emerald-300">
                    <mat-icon class="!text-sm">check_circle</mat-icon>
                    <span>{{ isBn() ? 'অনুমোদন ও স্টক আপডেট' : 'Approve & Deduct Stock' }}</span>
                  </button>
                }
                <button type="button" (click)="openSmsForQuotation(q, false)" class="se-btn-secondary text-xs py-1.5 px-3 border-emerald-400/35 text-emerald-200">
                  <mat-icon class="!text-sm">sms</mat-icon>
                  <span>{{ isBn() ? 'এসএমএস' : 'SMS' }}</span>
                </button>
                <button type="button" (click)="shareQuotationWhatsApp(q)" class="se-btn-secondary text-xs py-1.5 px-3 border-emerald-500/40 text-emerald-300">
                  <mat-icon class="!text-sm">share</mat-icon>
                  <span>{{ isBn() ? 'শেয়ার / হোয়াটসঅ্যাপ' : 'Share Link' }}</span>
                </button>
                @if (fb.canManageQuotations()) {
                  <button type="button" (click)="openForm(q, 'summary')" class="se-btn-secondary text-xs py-1.5 px-3">
                    {{ isBn() ? 'সংশোধন' : 'Edit' }}
                  </button>
                }
                @if (fb.isAdmin()) {
                  <button type="button" (click)="confirmDelete.set(q)" class="se-btn-danger text-xs py-1.5 px-3 ml-auto">
                    {{ isBn() ? 'মুছুন' : 'Delete' }}
                  </button>
                }
              </div>
            </div>
          }
        </div>
      }

      @if (shareDialog(); as s) {
        <div class="fixed inset-0 z-[480] bg-slate-950/85 backdrop-blur-sm p-4 flex items-center justify-center">
          <div class="se-card max-w-md w-full p-5 space-y-4 border-[#d4af37]/35">
            <div class="flex items-center justify-between border-b border-[#d4af37]/15 pb-3">
              <h3 class="text-sm font-bold text-slate-100 flex items-center gap-2">
                <mat-icon class="text-emerald-300 !text-lg">share</mat-icon>
                <span>{{ isBn() ? '৩ দিন মেয়াদি শেয়ার লিংক' : '3-Day Shareable Link' }}</span>
              </h3>
              <button type="button" (click)="shareDialog.set(null)" class="text-slate-400 hover:text-white" aria-label="Close share dialog">
                <mat-icon>close</mat-icon>
              </button>
            </div>
            <p class="text-xs text-slate-300">{{ s.title }} <span class="text-[#f4dc82] font-mono">({{ s.refNo }})</span></p>
            <input type="text" readonly [value]="s.url" class="se-input font-mono text-[11px]" aria-label="Share URL" />
            <div class="flex flex-wrap gap-2 justify-end">
              <button type="button" (click)="copyShareUrl(s.url)" class="se-btn-secondary text-xs py-2 px-3">
                <mat-icon class="!text-sm">content_copy</mat-icon>
                <span>{{ isBn() ? 'লিংক কপি' : 'Copy Link' }}</span>
              </button>
              <a [href]="s.waUrl" target="_blank" rel="noopener noreferrer" class="se-btn-primary text-xs py-2 px-3">
                <mat-icon class="!text-sm">send</mat-icon>
                <span>{{ isBn() ? 'হোয়াটসঅ্যাপে পাঠান' : 'Send on WhatsApp' }}</span>
              </a>
            </div>
          </div>
        </div>
      }

      <!-- Full-Featured Mobile-First Builder Modal -->
      @if (showForm()) {
        <div class="fixed inset-0 z-[400] bg-slate-950/90 backdrop-blur-sm p-2 sm:p-5 overflow-y-auto flex items-start justify-center">
          <div class="se-card w-full max-w-4xl flex flex-col max-h-[95vh] overflow-hidden border-[#d4af37]/30">
            <!-- Modal Header -->
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#d4af37]/15 px-4 py-3 bg-[#080e1a] shrink-0">
              <div class="flex items-center gap-2 min-w-0">
                <mat-icon class="text-[#f4dc82]">request_quote</mat-icon>
                <h3 class="text-sm sm:text-base font-extrabold text-slate-100 truncate">
                  {{ editingId
                    ? (isBn() ? 'কোটেশন ও চুক্তিনামা সংশোধন' : 'Edit / Revise Quotation')
                    : (isBn() ? 'শর্টকাট কোটেশন ও চুক্তিনামা তৈরি' : 'Smart Quotation & Agreement Builder') }}
                </h3>
              </div>
              <div class="flex items-center gap-2">
                <div class="inline-flex rounded-lg border border-[#d4af37]/30 bg-[#050811] p-0.5 text-[11px] font-bold">
                  <button type="button" (click)="lang.set('bn')" class="px-2 py-1 rounded" [class]="isBn() ? 'bg-[#d4af37] text-[#050811]' : 'text-slate-300'">বাংলা</button>
                  <button type="button" (click)="lang.set('en')" class="px-2 py-1 rounded" [class]="!isBn() ? 'bg-[#d4af37] text-[#050811]' : 'text-slate-300'">EN</button>
                </div>
                <button type="button" (click)="showForm.set(false)" class="text-slate-400 hover:text-white p-1" aria-label="Close">
                  <mat-icon>close</mat-icon>
                </button>
              </div>
            </div>

            <!-- 3 Builder Tabs -->
            <div class="grid grid-cols-3 border-b border-[#d4af37]/12 bg-[#0b111d] text-xs font-bold shrink-0">
              <button
                type="button"
                (click)="activeTab.set('catalog')"
                class="py-3 px-2 flex items-center justify-center gap-1.5 border-b-2 transition"
                [class]="activeTab() === 'catalog' ? 'border-[#d4af37] text-[#f4dc82] bg-[#d4af37]/8' : 'border-transparent text-slate-400 hover:text-slate-200'">
                <mat-icon class="!text-base">checklist</mat-icon>
                <span class="truncate">{{ isBn() ? '১. টিক চিহ্ন তালিকা' : '1. Tick Catalog' }}</span>
              </button>
              <button
                type="button"
                (click)="activeTab.set('scan')"
                class="py-3 px-2 flex items-center justify-center gap-1.5 border-b-2 transition"
                [class]="activeTab() === 'scan' ? 'border-emerald-400 text-emerald-300 bg-emerald-500/8' : 'border-transparent text-slate-400 hover:text-slate-200'">
                <mat-icon class="!text-base">photo_camera</mat-icon>
                <span class="truncate">{{ isBn() ? '২. ছবি / ফাইল স্ক্যান' : '2. Photo / File OCR' }}</span>
              </button>
              <button
                type="button"
                (click)="activeTab.set('summary')"
                class="py-3 px-2 flex items-center justify-center gap-1.5 border-b-2 transition"
                [class]="activeTab() === 'summary' ? 'border-[#d4af37] text-[#f4dc82] bg-[#d4af37]/8' : 'border-transparent text-slate-400 hover:text-slate-200'">
                <mat-icon class="!text-base">receipt_long</mat-icon>
                <span class="truncate">
                  {{ isBn() ? '৩. হিসাব ও চুক্তি (' + bnDigits(selectedItemCount()) + ')' : '3. Review (' + selectedItemCount() + ')' }}
                </span>
              </button>
            </div>

            <!-- Scrollable Tab Body -->
            <div class="flex-1 overflow-y-auto p-3 sm:p-5 space-y-4">
              <!-- TAB 1: TICK-MARK MASTER CATALOG -->
              @if (activeTab() === 'catalog') {
                <div class="space-y-3">
                  <!-- Search & Clear -->
                  <div class="flex flex-wrap gap-2">
                    <div class="relative flex-1 min-w-[200px]">
                      <mat-icon class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 !text-lg">search</mat-icon>
                      <input
                        type="text"
                        [(ngModel)]="catalogSearch"
                        [placeholder]="isBn() ? 'খুঁজুন: বেসিন, ট্যাপ, কমোড, পাইপ, পাম্প, টুল...' : 'Search basin, tap, pipe, pump, tool...'"
                        class="se-input pl-9 text-xs"
                        aria-label="Search catalog" />
                    </div>
                    <button type="button" (click)="selectAllFiltered()" class="se-btn-secondary text-xs py-2 px-3">
                      {{ isBn() ? 'সব টিক দিন' : 'Check All' }}
                    </button>
                    <button type="button" (click)="clearAllSelected()" class="se-btn-secondary text-xs py-2 px-3">
                      {{ isBn() ? 'মুছে ফেলুন' : 'Clear' }}
                    </button>
                  </div>

                  <!-- Category Chips -->
                  <div class="flex gap-1.5 overflow-x-auto pb-1">
                    @for (cat of categories; track cat.id) {
                      <button
                        type="button"
                        (click)="selectedCategory.set(cat.id)"
                        class="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-semibold border transition"
                        [class]="selectedCategory() === cat.id
                          ? 'bg-[#d4af37] text-[#050811] border-[#d4af37]'
                          : 'bg-[#080e1a] text-slate-300 border-[#d4af37]/20 hover:border-[#d4af37]/50'">
                        <mat-icon class="!text-sm">{{ cat.icon }}</mat-icon>
                        <span>{{ isBn() ? cat.nameBn : cat.nameEn }}</span>
                      </button>
                    }
                  </div>

                  <!-- Tick-Mark Grid (Mobile-First Touch Checkboxes) -->
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    @for (item of filteredCatalog(); track item.id) {
                      <div
                        class="rounded-xl border p-3 transition flex flex-col gap-2"
                        [class]="isItemSelected(item)
                          ? 'bg-[#d4af37]/10 border-[#d4af37]/60'
                          : 'bg-[#080e1a] border-[#d4af37]/12 hover:border-[#d4af37]/30'">
                        <label class="flex items-start gap-3 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            [checked]="isItemSelected(item)"
                            (change)="toggleCatalogItem(item)"
                            class="accent-[#d4af37] w-5 h-5 mt-0.5 shrink-0 rounded" />
                          <div class="min-w-0 flex-1">
                            <p class="text-[13px] font-bold text-slate-100 leading-snug">
                              {{ isBn() ? item.nameBn : item.nameEn }}
                            </p>
                            <p class="text-[10.5px] text-slate-400">
                              {{ isBn() ? item.unitBn + ' · ৳' + fmtMoney(item.defaultRate) : item.unitEn + ' · ৳' + item.defaultRate }}
                            </p>
                          </div>
                        </label>

                        @if (isItemSelected(item)) {
                          <div class="flex items-center justify-between gap-2 pt-1.5 border-t border-[#d4af37]/20 text-xs">
                            <div class="inline-flex items-center gap-1 rounded-lg bg-[#050811] border border-[#d4af37]/25 px-1 py-0.5">
                              <button type="button" (click)="adjustCatalogQty(item, -1)" class="w-7 h-7 flex items-center justify-center text-slate-200 hover:text-[#f4dc82] font-bold">−</button>
                              <input
                                type="number"
                                min="1"
                                [ngModel]="getSelectedQty(item)"
                                (ngModelChange)="setSelectedQty(item, $event)"
                                class="w-12 bg-transparent text-center font-mono font-bold text-slate-100 outline-none"
                                [attr.aria-label]="'Quantity for ' + item.nameEn" />
                              <button type="button" (click)="adjustCatalogQty(item, 1)" class="w-7 h-7 flex items-center justify-center text-slate-200 hover:text-[#f4dc82] font-bold">+</button>
                            </div>
                            <div class="flex items-center gap-1">
                              <span class="text-[10px] text-slate-400">৳</span>
                              <input
                                type="number"
                                min="0"
                                [ngModel]="getSelectedRate(item)"
                                (ngModelChange)="setSelectedRate(item, $event)"
                                class="w-20 rounded bg-[#050811] border border-[#d4af37]/25 px-2 py-1 text-right font-mono text-slate-100 text-xs outline-none"
                                [attr.aria-label]="'Rate for ' + item.nameEn" />
                            </div>
                            <span class="font-bold text-[#f4dc82] tabular-nums shrink-0">
                              ৳{{ fmtMoney(getSelectedQty(item) * getSelectedRate(item)) }}
                            </span>
                          </div>
                        }
                      </div>
                    }
                  </div>
                </div>
              }

              <!-- TAB 2: FILE UPLOAD & HANDWRITTEN CAMERA OCR -->
              @if (activeTab() === 'scan') {
                <div class="space-y-4">
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <!-- Direct Camera Capture (Mobile Friendly) -->
                    <label class="se-card-hover p-5 border-2 border-dashed border-[#d4af37]/40 hover:border-[#d4af37] cursor-pointer flex flex-col items-center justify-center text-center gap-2 min-h-[140px]">
                      <mat-icon class="!text-4xl text-[#f4dc82]">photo_camera</mat-icon>
                      <span class="text-sm font-bold text-slate-100">
                        {{ isBn() ? 'ক্যামেরা দিয়ে ছবি তুলুন' : 'Take Photo with Camera' }}
                      </span>
                      <span class="text-[11px] text-slate-400">
                        {{ isBn() ? 'খাতায় হাতের লেখা লিস্ট বা স্লিপের সরাসরি ছবি' : 'Capture handwritten notes or paper slips directly' }}
                      </span>
                      <input type="file" accept="image/*" capture="environment" (change)="onScanFileSelected($event)" class="hidden" />
                    </label>

                    <!-- File / PDF Upload -->
                    <label class="se-card-hover p-5 border-2 border-dashed border-emerald-400/35 hover:border-emerald-400 cursor-pointer flex flex-col items-center justify-center text-center gap-2 min-h-[140px]">
                      <mat-icon class="!text-4xl text-emerald-300">upload_file</mat-icon>
                      <span class="text-sm font-bold text-slate-100">
                        {{ isBn() ? 'ফাইল / ছবি / পিডিএফ আপলোড' : 'Upload Image or PDF File' }}
                      </span>
                      <span class="text-[11px] text-slate-400">
                        {{ isBn() ? 'গ্যালারি, পুরোনো বিল বা পিডিএফ কোটেশন' : 'Pick from gallery, printed bill, or PDF document' }}
                      </span>
                      <input type="file" accept="image/*,application/pdf" (change)="onScanFileSelected($event)" class="hidden" />
                    </label>
                  </div>

                  @if (scanPreviewUrl()) {
                    <div class="rounded-xl bg-[#080e1a] border border-[#d4af37]/20 p-3 flex items-center gap-3">
                      @if (scanIsPdf()) {
                        <div class="w-16 h-16 rounded-lg bg-rose-500/15 border border-rose-400/30 flex items-center justify-center shrink-0">
                          <mat-icon class="text-rose-300 !text-3xl">picture_as_pdf</mat-icon>
                        </div>
                      } @else {
                        <img [src]="scanPreviewUrl()" alt="Uploaded note preview" class="w-20 h-20 object-cover rounded-lg border border-[#d4af37]/25 shrink-0" />
                      }
                      <div class="min-w-0 flex-1">
                        <p class="text-xs font-bold text-slate-200 truncate">{{ scanFileName() }}</p>
                        @if (scanning()) {
                          <p class="text-xs text-[#f4dc82] flex items-center gap-1.5 mt-1">
                            <mat-icon class="!text-base animate-spin">progress_activity</mat-icon>
                            <span>{{ isBn() ? 'হাতের লেখা ও মালামালের তালিকা পড়া হচ্ছে...' : 'Reading handwriting & extracting plumbing items...' }}</span>
                          </p>
                        } @else if (scanError()) {
                          <p class="text-xs text-rose-300 mt-1">{{ scanError() }}</p>
                        } @else {
                          <p class="text-xs text-emerald-300 mt-1">
                            {{ isBn()
                              ? bnDigits(extractedItems().length) + ' টি আইটেম শনাক্ত হয়েছে — টিক দিয়ে যাচাই করে নিন।'
                              : extractedItems().length + ' items extracted — review and check to import.' }}
                          </p>
                        }
                      </div>
                    </div>
                  }

                  @if (extractedItems().length > 0) {
                    <div class="space-y-2.5">
                      <div class="flex flex-wrap items-center justify-between gap-2">
                        <p class="text-xs font-bold text-[#f4dc82]">
                          {{ isBn() ? 'শনাক্তকৃত মালামাল (প্রয়োজনে টিক উঠিয়ে বা সংখ্যা ঠিক করে নিন)' : 'Detected Items (Review & Adjust)' }}
                        </p>
                        <button type="button" (click)="importExtractedItems()" class="se-btn-primary text-xs py-2 px-3.5">
                          <mat-icon class="!text-base">add_shopping_cart</mat-icon>
                          <span>{{ isBn() ? 'নির্বাচিত আইটেম কোটেশনে যোগ করুন' : 'Add Checked Items to Quotation' }}</span>
                        </button>
                      </div>

                      <div class="space-y-2">
                        @for (ex of extractedItems(); track $index) {
                          <div class="grid grid-cols-12 gap-2 items-center rounded-xl bg-[#080e1a] border border-[#d4af37]/20 p-2.5 text-xs">
                            <div class="col-span-1 flex justify-center">
                              <input type="checkbox" [(ngModel)]="ex.checked" class="accent-[#d4af37] w-4 h-4" [attr.aria-label]="'Import row ' + ($index + 1)" />
                            </div>
                            <div class="col-span-5 sm:col-span-5">
                              @if (isBn()) {
                                <input type="text" [(ngModel)]="ex.nameBn" class="se-input text-xs py-1" placeholder="পণ্যের নাম (বাংলা)" />
                              } @else {
                                <input type="text" [(ngModel)]="ex.nameEn" class="se-input text-xs py-1" placeholder="Item name" />
                              }
                            </div>
                            <div class="col-span-2">
                              <input type="number" min="1" [(ngModel)]="ex.qty" class="se-input text-xs py-1 font-mono text-center" />
                            </div>
                            <div class="col-span-2">
                              @if (isBn()) {
                                <input type="text" [(ngModel)]="ex.unitBn" class="se-input text-xs py-1 text-center" />
                              } @else {
                                <input type="text" [(ngModel)]="ex.unitEn" class="se-input text-xs py-1 text-center" />
                              }
                            </div>
                            <div class="col-span-2">
                              <input type="number" min="0" [(ngModel)]="ex.unitRate" class="se-input text-xs py-1 font-mono text-right" placeholder="দর" />
                            </div>
                          </div>
                        }
                      </div>
                    </div>
                  }
                </div>
              }

              <!-- TAB 3: SUMMARY, CUSTOMER, TOTALS & AGREEMENT -->
              @if (activeTab() === 'summary') {
                <div class="space-y-4">
                  <!-- CRM Customer Selector & Status Bar -->
                  <div class="rounded-xl bg-[#080e1a] border border-[#d4af37]/25 p-3.5 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <label for="quo-crm-pick" class="text-[#f4dc82] font-bold block mb-1">
                        {{ isBn() ? 'CRM থেকে গ্রাহক বাছাই করুন' : 'Select from Customer CRM' }}
                      </label>
                      <select
                        id="quo-crm-pick"
                        [(ngModel)]="selectedCrmId"
                        (ngModelChange)="applyCrmCustomer($event)"
                        class="se-input text-xs">
                        <option value="">{{ isBn() ? '-- নতুন / ম্যানুয়াল এন্ট্রি --' : '-- New / Manual Customer --' }}</option>
                        @for (c of data.customers(); track c.id) {
                          <option [value]="c.id">{{ c.name }} ({{ c.phone }})</option>
                        }
                      </select>
                    </div>
                    <div>
                      <label for="quo-proj" class="text-slate-300 font-semibold block mb-1">{{ isBn() ? 'সংযুক্ত প্রকল্প / সাইট' : 'Linked Project' }}</label>
                      <select id="quo-proj" [(ngModel)]="form.projectId" (ngModelChange)="syncProjectName($event)" class="se-input text-xs">
                        <option value="">{{ isBn() ? '-- ঐচ্ছিক --' : '-- Optional --' }}</option>
                        @for (p of data.projects(); track p.id) {
                          <option [value]="p.id">{{ p.name }}</option>
                        }
                      </select>
                    </div>
                    <div>
                      <label for="quo-status" class="text-slate-300 font-semibold block mb-1">{{ isBn() ? 'কোটেশন অবস্থা' : 'Status' }}</label>
                      <select id="quo-status" [(ngModel)]="form.status" class="se-input text-xs">
                        <option value="Draft">{{ isBn() ? 'খসড়া (Draft)' : 'Draft' }}</option>
                        <option value="Sent">{{ isBn() ? 'প্রেরিত (Sent)' : 'Sent' }}</option>
                        <option value="Approved">{{ isBn() ? 'অনুমোদিত (Approved)' : 'Approved' }}</option>
                        <option value="Revised">{{ isBn() ? 'সংশোধিত (Revised)' : 'Revised' }}</option>
                        <option value="Rejected">{{ isBn() ? 'বাতিল (Rejected)' : 'Rejected' }}</option>
                      </select>
                    </div>
                    @if (!form.customerId) {
                      <label class="sm:col-span-3 flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer pt-1">
                        <input type="checkbox" [(ngModel)]="saveNewCustomerToCrm" class="accent-[#d4af37] w-4 h-4" />
                        <span>{{ isBn() ? 'সংরক্ষণের সময় এই নতুন গ্রাহকের তথ্য স্বয়ংক্রিয়ভাবে Customer CRM-এ সেভ করুন' : 'Automatically save this new customer to Customer CRM on save' }}</span>
                      </label>
                    }
                    @if (form.status === 'Approved' && !form.stockDeducted) {
                      <div class="sm:col-span-3 rounded-lg bg-emerald-500/10 border border-emerald-400/30 px-3 py-2 text-[11px] text-emerald-200 flex items-center gap-2">
                        <mat-icon class="!text-base text-emerald-300 shrink-0">inventory</mat-icon>
                        <span>
                          {{ isBn()
                            ? 'অনুমোদিত হিসেবে সেভ করলে তালিকাভুক্ত মালামালের সাথে মিল থাকা ইনভেন্টরি স্টক স্বয়ংক্রিয়ভাবে কমে যাবে এবং লেজার তৈরি হবে।'
                            : 'Saving as Approved will automatically deduct matching items from warehouse inventory and create stock ledger entries.' }}
                        </span>
                      </div>
                    }
                  </div>

                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label for="quo-title" class="text-slate-300 font-semibold block mb-1">{{ isBn() ? 'কোটেশন / চুক্তির শিরোনাম *' : 'Title *' }}</label>
                      <input id="quo-title" type="text" [(ngModel)]="form.title" class="se-input" [placeholder]="isBn() ? 'যেমন: সম্পূর্ণ বাথরুম প্লাম্বিং কাজ' : 'e.g. Complete Bathroom Plumbing'" />
                    </div>
                    <div>
                      <label for="quo-ref" class="text-slate-300 font-semibold block mb-1">{{ isBn() ? 'স্মারক নং' : 'Reference No' }}</label>
                      <input id="quo-ref" type="text" [(ngModel)]="form.refNo" class="se-input font-mono" />
                    </div>
                    <div>
                      <label for="quo-cust" class="text-slate-300 font-semibold block mb-1">{{ isBn() ? 'গ্রাহক / মালিকের নাম *' : 'Customer Name *' }}</label>
                      <input id="quo-cust" type="text" [(ngModel)]="form.customerName" class="se-input" [placeholder]="isBn() ? 'গ্রাহকের পূর্ণ নাম লিখুন' : 'Full name'" />
                    </div>
                    <div>
                      <label for="quo-phone" class="text-slate-300 font-semibold block mb-1">{{ isBn() ? 'মুঠোফোন নম্বর' : 'Customer Phone' }}</label>
                      <input id="quo-phone" type="text" [(ngModel)]="form.customerPhone" class="se-input font-mono" placeholder="01XXXXXXXXX" />
                    </div>
                    <div class="sm:col-span-2">
                      <label for="quo-addr" class="text-slate-300 font-semibold block mb-1">{{ isBn() ? 'কাজের সাইট / গ্রাহকের ঠিকানা' : 'Customer / Site Address' }}</label>
                      <input id="quo-addr" type="text" [(ngModel)]="form.customerAddress" class="se-input" />
                    </div>
                    <div>
                      <label for="quo-timeline" class="text-slate-300 font-semibold block mb-1">{{ isBn() ? 'কাজের সময়সীমা (চুক্তিনামার জন্য)' : 'Work Timeline (Agreement)' }}</label>
                      <input id="quo-timeline" type="text" [(ngModel)]="agreementTimeline" class="se-input" [placeholder]="isBn() ? 'যেমন: ১৫ কর্মদিবস' : 'e.g. 15 working days'" />
                    </div>
                    <div>
                      <label for="quo-valid" class="text-slate-300 font-semibold block mb-1">{{ isBn() ? 'দরপত্রের মেয়াদ' : 'Valid Until' }}</label>
                      <input id="quo-valid" type="date" [(ngModel)]="form.validUntil" class="se-input" />
                    </div>
                  </div>

                  <!-- Selected Line Items -->
                  <div class="space-y-2">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                      <p class="text-xs font-bold text-[#f4dc82]">
                        {{ isBn() ? 'নির্বাচিত মালামাল ও কাজের তালিকা (' + bnDigits(form.items.length) + ' টি)' : 'Selected Line Items (' + form.items.length + ')' }}
                      </p>
                      <div class="flex gap-2">
                        <button type="button" (click)="activeTab.set('catalog')" class="se-btn-secondary text-xs py-1 px-2.5">
                          + {{ isBn() ? 'টিক চিহ্ন তালিকা থেকে যোগ' : 'Add from Catalog' }}
                        </button>
                        <button type="button" (click)="addLine()" class="se-btn-secondary text-xs py-1 px-2.5">
                          + {{ isBn() ? 'কাস্টম সারি' : 'Custom Row' }}
                        </button>
                      </div>
                    </div>

                    @if (form.items.length === 0) {
                      <div class="rounded-xl bg-[#080e1a] border border-dashed border-[#d4af37]/30 p-5 text-center text-xs text-slate-400">
                        {{ isBn() ? 'কোনো আইটেম বাছাই করা হয়নি। "১. টিক চিহ্ন তালিকা" অথবা "২. ছবি স্ক্যান" থেকে যোগ করুন।' : 'No items selected yet. Use Tab 1 (Tick Catalog) or Tab 2 (Photo OCR).' }}
                      </div>
                    } @else {
                      <div class="space-y-2">
                        @for (item of form.items; track $index) {
                          <div class="grid grid-cols-12 gap-2 items-center bg-[#080e1a] p-2.5 rounded-xl border border-[#d4af37]/15">
                            <input type="text" [(ngModel)]="item.description" [placeholder]="isBn() ? 'মালামাল বা কাজের নাম' : 'Material / Work'" class="se-input col-span-12 sm:col-span-5 text-xs py-1.5" [attr.aria-label]="'Description ' + ($index + 1)" />
                            <input type="number" min="0" [(ngModel)]="item.quantity" [placeholder]="isBn() ? 'পরিমাণ' : 'Qty'" class="se-input col-span-3 sm:col-span-2 text-xs py-1.5 font-mono" [attr.aria-label]="'Qty ' + ($index + 1)" />
                            <input type="text" [(ngModel)]="item.unit" [placeholder]="isBn() ? 'একক' : 'Unit'" class="se-input col-span-3 sm:col-span-2 text-xs py-1.5" [attr.aria-label]="'Unit ' + ($index + 1)" />
                            <input type="number" min="0" [(ngModel)]="item.unitRate" [placeholder]="isBn() ? 'দর' : 'Rate'" class="se-input col-span-4 sm:col-span-2 text-xs py-1.5 font-mono text-right" [attr.aria-label]="'Rate ' + ($index + 1)" />
                            <button type="button" (click)="removeLine($index)" class="col-span-2 sm:col-span-1 text-rose-400 hover:text-rose-300 flex justify-center" aria-label="Remove row">
                              <mat-icon class="!text-base">delete</mat-icon>
                            </button>
                          </div>
                        }
                      </div>
                    }
                  </div>

                  <!-- Charges & Taxes -->
                  <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                    <div><label for="quo-labor" class="text-slate-300 font-semibold block mb-1">{{ isBn() ? 'অতিরিক্ত মজুরি (৳)' : 'Extra Labor (৳)' }}</label><input id="quo-labor" type="number" min="0" [(ngModel)]="form.laborCharge" class="se-input font-mono" /></div>
                    <div><label for="quo-trans" class="text-slate-300 font-semibold block mb-1">{{ isBn() ? 'পরিবহন খরচ (৳)' : 'Transport (৳)' }}</label><input id="quo-trans" type="number" min="0" [(ngModel)]="form.transportCharge" class="se-input font-mono" /></div>
                    <div><label for="quo-extra" class="text-slate-300 font-semibold block mb-1">{{ isBn() ? 'অন্যান্য খরচ (৳)' : 'Extra Expense (৳)' }}</label><input id="quo-extra" type="number" min="0" [(ngModel)]="form.additionalExpense" class="se-input font-mono" /></div>
                    <div><label for="quo-disc" class="text-slate-300 font-semibold block mb-1">{{ isBn() ? 'বিশেষ ছাড় (৳)' : 'Discount (৳)' }}</label><input id="quo-disc" type="number" min="0" [(ngModel)]="form.discount" class="se-input font-mono" /></div>
                    <div><label for="quo-vat" class="text-slate-300 font-semibold block mb-1">{{ isBn() ? 'সরকারি কর (%)' : 'VAT (%)' }}</label><input id="quo-vat" type="number" min="0" [(ngModel)]="form.vatPercent" class="se-input font-mono" /></div>
                    <div><label for="quo-adv" class="text-slate-300 font-semibold block mb-1">{{ isBn() ? 'অগ্রিম গ্রহণ (৳)' : 'Advance (৳)' }}</label><input id="quo-adv" type="number" min="0" [(ngModel)]="form.advanceAmount" class="se-input font-mono" /></div>
                  </div>

                  <!-- Live Grand Total & Bengali Amount in Words -->
                  <div class="rounded-xl bg-[#080e1a] border border-[#d4af37]/30 p-3.5 space-y-2 text-xs">
                    <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div><span class="text-slate-400">{{ isBn() ? 'উপমোট:' : 'Subtotal:' }}</span> <strong class="text-slate-100 ml-1 tabular-nums">৳{{ fmtMoney(liveTotals().materialsSubtotal) }}</strong></div>
                      <div><span class="text-slate-400">{{ isBn() ? 'কর:' : 'VAT:' }}</span> <strong class="text-slate-100 ml-1 tabular-nums">৳{{ fmtMoney(liveTotals().vatAmount) }}</strong></div>
                      <div><span class="text-slate-400">{{ isBn() ? 'সর্বমোট:' : 'Grand Total:' }}</span> <strong class="text-[#f4dc82] ml-1 tabular-nums text-sm">৳{{ fmtMoney(liveTotals().grandTotal) }}</strong></div>
                      <div><span class="text-slate-400">{{ isBn() ? 'বাকি:' : 'Balance:' }}</span> <strong class="text-amber-300 ml-1 tabular-nums">৳{{ fmtMoney(liveTotals().balanceDue) }}</strong></div>
                    </div>
                    @if (isBn()) {
                      <p class="text-[11px] text-[#f4dc82] border-t border-[#d4af37]/15 pt-1.5">
                        <strong>কথায়:</strong> {{ bnWords(liveTotals().grandTotal) }}
                      </p>
                    }
                  </div>
                </div>
              }
            </div>

            <!-- Sticky Action Footer -->
            <div class="border-t border-[#d4af37]/20 bg-[#080e1a] px-4 py-3 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div class="text-xs">
                <span class="text-slate-400">{{ isBn() ? 'বাছাইকৃত:' : 'Selected:' }}</span>
                <strong class="text-[#f4dc82] mx-1">{{ isBn() ? bnDigits(selectedItemCount()) + ' টি' : selectedItemCount() }}</strong>
                <span class="text-slate-500">·</span>
                <strong class="text-emerald-300 ml-1 tabular-nums">৳{{ fmtMoney(liveTotals().grandTotal) }}</strong>
              </div>
              <div class="flex flex-wrap gap-2">
                @if (activeTab() !== 'summary') {
                  <button type="button" (click)="activeTab.set('summary')" class="se-btn-primary text-xs py-2 px-4">
                    <span>{{ isBn() ? 'পরবর্তী: হিসাব ও চুক্তি' : 'Next: Review & Generate' }}</span>
                    <mat-icon class="!text-base">arrow_forward</mat-icon>
                  </button>
                } @else {
                  <button type="button" (click)="previewDraft(false)" class="se-btn-secondary text-xs py-2 px-3">
                    <mat-icon class="!text-sm">visibility</mat-icon>
                    <span>{{ isBn() ? 'কোটেশন প্রিভিউ' : 'Preview Quotation' }}</span>
                  </button>
                  <button type="button" (click)="previewDraft(true)" class="se-btn-secondary text-xs py-2 px-3 border-[#d4af37]/45 text-[#f4dc82]">
                    <mat-icon class="!text-sm">handshake</mat-icon>
                    <span>{{ isBn() ? 'চুক্তিনামা প্রিভিউ' : 'Preview Agreement' }}</span>
                  </button>
                  <button type="button" (click)="openSmsForDraft(false)" class="se-btn-secondary text-xs py-2 px-3 border-emerald-400/35 text-emerald-200">
                    <mat-icon class="!text-sm">sms</mat-icon>
                    <span>{{ isBn() ? 'এসএমএস' : 'SMS' }}</span>
                  </button>
                  <button type="button" (click)="save()" class="se-btn-primary text-xs py-2 px-4">
                    <mat-icon class="!text-sm">save</mat-icon>
                    <span>{{ isBn() ? 'সংরক্ষণ করুন' : 'Save Quotation' }}</span>
                  </button>
                }
              </div>
            </div>
          </div>
        </div>
      }

      @if (confirmDelete(); as t) {
        <div class="fixed inset-0 z-[450] bg-slate-950/85 flex items-center justify-center p-4">
          <div class="se-card max-w-sm w-full p-5 space-y-4">
            <h3 class="text-base font-bold text-slate-100">{{ isBn() ? 'কোটেশন মুছে ফেলবেন?' : 'Delete Quotation?' }}</h3>
            <p class="text-xs text-slate-400">
              {{ isBn() ? t.refNo + ' স্থায়ীভাবে মুছে ফেলতে চান?' : 'Delete ' + t.refNo + ' permanently?' }}
            </p>
            <div class="flex justify-end gap-2">
              <button type="button" (click)="confirmDelete.set(null)" class="se-btn-secondary text-xs">{{ isBn() ? 'বাতিল' : 'Cancel' }}</button>
              <button type="button" (click)="doDelete(t.id)" class="se-btn-danger text-xs">{{ isBn() ? 'মুছুন' : 'Delete' }}</button>
            </div>
          </div>
        </div>
      }

      @if (paymentTarget(); as q) {
        <div class="fixed inset-0 z-[460] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div class="se-card max-w-md w-full p-5 space-y-4">
            <div class="flex items-center justify-between border-b border-[#d4af37]/15 pb-3">
              <div>
                <h3 class="text-base font-bold text-slate-100">{{ isBn() ? 'পেমেন্ট গ্রহণ ও রসিদ তৈরি' : 'Record Payment & Issue Receipt' }}</h3>
                <p class="text-[11px] text-[#f4dc82]">{{ q.refNo }} · {{ q.customerName }}</p>
              </div>
              <button type="button" (click)="paymentTarget.set(null)" class="text-slate-400"><mat-icon>close</mat-icon></button>
            </div>
            <div class="rounded-xl bg-[#080e1a] border border-[#d4af37]/15 p-3 text-xs space-y-1">
              <div class="flex justify-between"><span class="text-slate-400">{{ isBn() ? 'মোট বিল:' : 'Grand Total:' }}</span><span class="font-mono text-slate-100">৳{{ q.grandTotal | number:'1.0-0' }}</span></div>
              <div class="flex justify-between"><span class="text-slate-400">{{ isBn() ? 'পূর্বে জমা:' : 'Previously Paid:' }}</span><span class="font-mono text-emerald-300">৳{{ q.advanceAmount | number:'1.0-0' }}</span></div>
              <div class="flex justify-between border-t border-[#d4af37]/12 pt-1 font-bold"><span class="text-slate-200">{{ isBn() ? 'বাকি প্রদেয়:' : 'Balance Due:' }}</span><span class="font-mono text-amber-300">৳{{ Math.max(0, q.grandTotal - q.advanceAmount) | number:'1.0-0' }}</span></div>
            </div>
            <div class="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label for="qp-amt" class="text-slate-300 font-semibold block mb-1">{{ isBn() ? 'জমার পরিমাণ (টাকা)' : 'Amount (BDT)' }} *</label>
                <input id="qp-amt" type="number" min="1" [(ngModel)]="paymentForm.amount" class="se-input font-mono" />
              </div>
              <div>
                <label for="qp-method" class="text-slate-300 font-semibold block mb-1">{{ isBn() ? 'পেমেন্ট মাধ্যম' : 'Method' }}</label>
                <select id="qp-method" [(ngModel)]="paymentForm.paymentMethod" class="se-input">
                  <option value="Cash">Cash</option>
                  <option value="bKash">bKash</option>
                  <option value="Nagad">Nagad</option>
                  <option value="Bank">Bank</option>
                  <option value="Check">Check</option>
                </select>
              </div>
            </div>
            <div class="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label for="qp-date" class="text-slate-300 font-semibold block mb-1">{{ isBn() ? 'তারিখ' : 'Date' }}</label>
                <input id="qp-date" type="date" [(ngModel)]="paymentForm.date" class="se-input font-mono" />
              </div>
              <div>
                <label for="qp-note" class="text-slate-300 font-semibold block mb-1">{{ isBn() ? 'মন্তব্য' : 'Remarks' }}</label>
                <input id="qp-note" type="text" [(ngModel)]="paymentForm.note" class="se-input" />
              </div>
            </div>
            <div class="flex justify-end gap-2">
              <button type="button" (click)="paymentTarget.set(null)" class="se-btn-secondary text-xs">{{ isBn() ? 'বাতিল' : 'Cancel' }}</button>
              <button type="button" [disabled]="recordingPayment()" (click)="submitQuotationPayment()" class="se-btn-primary text-xs">
                {{ recordingPayment() ? '...' : (isBn() ? 'সেভ ও রসিদ প্রিন্ট' : 'Post & Open A4 Receipt') }}
              </button>
            </div>
          </div>
        </div>
      }

      @if (smsTarget(); as sms) {
        <app-sms-composer [data]="sms" (closed)="smsTarget.set(null)" />
      }
    </div>
  `,
})
export class ErpQuotationsComponent {
  private readonly platformId = inject(PLATFORM_ID);
  protected readonly data = inject(ErpDataService);
  protected readonly fb = inject(FirebaseService);
  private readonly notify = inject(NotificationService);
  preselectedCustomer = input<ErpCustomer | null>(null);
  clearPreselected = output<void>();
  openDoc = output<A4DocumentPayload>();

  protected readonly categories = CATALOG_CATEGORIES;
  protected readonly lang = signal<'bn' | 'en'>('bn');
  protected readonly isBn = computed(() => this.lang() === 'bn');
  protected readonly activeTab = signal<BuilderTab>('catalog');
  protected readonly selectedCategory = signal('all');
  protected catalogSearch = '';
  protected agreementTimeline = '১৫ কর্মদিবস';
  protected selectedCrmId = '';
  protected saveNewCustomerToCrm = true;

  protected editingId = '';
  protected readonly Math = Math;
  protected readonly showForm = signal(false);
  protected readonly confirmDelete = signal<ErpQuotation | null>(null);
  protected readonly paymentTarget = signal<ErpQuotation | null>(null);
  protected readonly recordingPayment = signal(false);
  protected paymentForm: { amount: number; paymentMethod: ErpFinanceEntry['paymentMethod']; date: string; note: string } = {
    amount: 0, paymentMethod: 'Cash', date: new Date().toISOString().slice(0, 10), note: '',
  };
  protected readonly smsTarget = signal<SmsComposerPayload | null>(null);
  protected form: Omit<ErpQuotation, 'id' | 'createdBy'> = this.emptyForm();

  // Scanning state
  protected readonly scanning = signal(false);
  protected readonly scanPreviewUrl = signal('');
  protected readonly scanFileName = signal('');
  protected readonly scanIsPdf = signal(false);
  protected readonly scanError = signal('');
  protected readonly extractedItems = signal<ExtractedScanItem[]>([]);

  private readonly itemsRev = signal(0);

  constructor() {
    effect(() => {
      const cust = this.preselectedCustomer();
      if (cust) {
        this.openForm(undefined, 'catalog', cust);
        this.clearPreselected.emit();
      }
    });
  }

  protected readonly filteredCatalog = computed(() => {
    const cat = this.selectedCategory();
    const q = this.catalogSearch.trim().toLowerCase();
    return PLUMBING_MASTER_CATALOG.filter((item) => {
      const catOk = cat === 'all' || item.categoryId === cat;
      const qOk =
        !q ||
        item.nameBn.toLowerCase().includes(q) ||
        item.nameEn.toLowerCase().includes(q) ||
        item.unitBn.includes(q);
      return catOk && qOk;
    });
  });

  protected readonly selectedItemCount = computed(() => {
    this.itemsRev();
    return this.form.items.filter((i) => i.description.trim()).length;
  });

  protected readonly liveTotals = computed(() => {
    this.itemsRev();
    return calculateQuotationTotals(this.form);
  });

  private emptyForm(): Omit<ErpQuotation, 'id' | 'createdBy'> {
    const s = this.data.settings();
    const valid = new Date(Date.now() + s.quotationValidityDays * 86400000).toISOString().slice(0, 10);
    return {
      refNo: `SE-Q-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`,
      revision: 1,
      title: this.isBn() ? 'প্লাম্বিং ও স্যানিটারি কাজের দরপত্র' : 'Plumbing & Sanitary Quotation',
      customerId: '',
      customerName: '',
      customerPhone: '',
      customerAddress: '',
      projectId: '',
      projectName: '',
      items: [],
      laborCharge: 0,
      transportCharge: 0,
      additionalExpense: 0,
      discount: 0,
      vatPercent: 0,
      grandTotal: 0,
      advanceAmount: 0,
      paymentTerms: this.isBn() ? DEFAULT_PAYMENT_TERMS_BN : DEFAULT_PAYMENT_TERMS_EN,
      validUntil: valid,
      status: 'Draft',
      stockDeducted: false,
      notes: '',
    };
  }

  private bump() {
    this.itemsRev.update((v) => v + 1);
  }

  bnDigits(v: string | number): string {
    return toBengaliDigits(v);
  }

  fmtMoney(v: number): string {
    return this.isBn() ? formatNumberBn(v) : new Intl.NumberFormat('en-IN').format(Math.round(Number(v) || 0));
  }

  bnWords(v: number): string {
    return numberToWordsBengali(v);
  }

  statusLabelBn(status: string): string {
    return translateStatusBn(status);
  }

  openForm(q?: ErpQuotation, tab: BuilderTab = 'catalog', preCustomer?: ErpCustomer) {
    this.editingId = q?.id || '';
    this.extractedItems.set([]);
    this.scanPreviewUrl.set('');
    this.scanError.set('');
    this.scanFileName.set('');
    this.activeTab.set(tab);
    this.agreementTimeline = this.isBn() ? '১৫ কর্মদিবস' : '15 working days';
    this.saveNewCustomerToCrm = !q && !preCustomer;

    if (q) {
      this.selectedCrmId = q.customerId || '';
      this.form = {
        refNo: q.refNo,
        revision: q.revision + 1,
        title: q.title,
        customerId: q.customerId || '',
        customerName: q.customerName,
        customerPhone: q.customerPhone,
        customerAddress: q.customerAddress,
        projectId: q.projectId,
        projectName: q.projectName,
        items: q.items.map((i) => ({ ...i })),
        laborCharge: q.laborCharge,
        transportCharge: q.transportCharge,
        additionalExpense: q.additionalExpense,
        discount: q.discount,
        vatPercent: q.vatPercent,
        grandTotal: q.grandTotal,
        advanceAmount: q.advanceAmount,
        paymentTerms: q.paymentTerms,
        validUntil: q.validUntil,
        status: q.status,
        stockDeducted: Boolean(q.stockDeducted),
        notes: q.notes,
      };
    } else {
      this.form = this.emptyForm();
      if (preCustomer) {
        this.selectedCrmId = preCustomer.id;
        this.form.customerId = preCustomer.id;
        this.form.customerName = preCustomer.name;
        this.form.customerPhone = preCustomer.phone;
        this.form.customerAddress = preCustomer.address;
      } else {
        this.selectedCrmId = '';
      }
    }
    this.bump();
    this.showForm.set(true);
  }

  applyCrmCustomer(custId: string) {
    this.selectedCrmId = custId;
    if (!custId) {
      this.form.customerId = '';
      return;
    }
    const found = this.data.customers().find((c) => c.id === custId);
    if (found) {
      this.form.customerId = found.id;
      this.form.customerName = found.name;
      this.form.customerPhone = found.phone;
      this.form.customerAddress = found.address;
    }
  }

  syncProjectName(projectId: string) {
    const found = this.data.projects().find((p) => p.id === projectId);
    this.form.projectName = found ? found.name : '';
  }

  private matchesCatalog(line: QuotationLineItem, item: CatalogItem): boolean {
    return line.description === item.nameBn || line.description === item.nameEn;
  }

  isItemSelected(item: CatalogItem): boolean {
    this.itemsRev();
    return this.form.items.some((line) => this.matchesCatalog(line, item));
  }

  getSelectedQty(item: CatalogItem): number {
    const found = this.form.items.find((line) => this.matchesCatalog(line, item));
    return found?.quantity ?? 1;
  }

  getSelectedRate(item: CatalogItem): number {
    const found = this.form.items.find((line) => this.matchesCatalog(line, item));
    return found?.unitRate ?? item.defaultRate;
  }

  toggleCatalogItem(item: CatalogItem) {
    const exists = this.form.items.some((line) => this.matchesCatalog(line, item));
    if (exists) {
      this.form.items = this.form.items.filter((line) => !this.matchesCatalog(line, item));
    } else {
      this.form.items = [
        ...this.form.items,
        {
          description: this.isBn() ? item.nameBn : item.nameEn,
          category: this.isBn() ? translateCategoryBn(item.categoryId) : item.categoryId,
          unit: this.isBn() ? item.unitBn : item.unitEn,
          quantity: 1,
          unitRate: item.defaultRate,
        },
      ];
    }
    this.bump();
  }

  adjustCatalogQty(item: CatalogItem, delta: number) {
    const found = this.form.items.find((line) => this.matchesCatalog(line, item));
    if (!found) return;
    found.quantity = Math.max(1, (Number(found.quantity) || 1) + delta);
    this.form.items = [...this.form.items];
    this.bump();
  }

  setSelectedQty(item: CatalogItem, val: number) {
    const found = this.form.items.find((line) => this.matchesCatalog(line, item));
    if (!found) return;
    found.quantity = Math.max(1, Number(val) || 1);
    this.form.items = [...this.form.items];
    this.bump();
  }

  setSelectedRate(item: CatalogItem, val: number) {
    const found = this.form.items.find((line) => this.matchesCatalog(line, item));
    if (!found) return;
    found.unitRate = Math.max(0, Number(val) || 0);
    this.form.items = [...this.form.items];
    this.bump();
  }

  selectAllFiltered() {
    const existing = new Set(this.form.items.map((l) => l.description));
    const additions: QuotationLineItem[] = [];
    for (const item of this.filteredCatalog()) {
      if (!existing.has(item.nameBn) && !existing.has(item.nameEn)) {
        additions.push({
          description: this.isBn() ? item.nameBn : item.nameEn,
          category: this.isBn() ? translateCategoryBn(item.categoryId) : item.categoryId,
          unit: this.isBn() ? item.unitBn : item.unitEn,
          quantity: 1,
          unitRate: item.defaultRate,
        });
      }
    }
    if (additions.length > 0) {
      this.form.items = [...this.form.items, ...additions];
      this.bump();
    }
  }

  clearAllSelected() {
    this.form.items = [];
    this.bump();
  }

  addLine() {
    this.form.items = [
      ...this.form.items,
      {
        description: '',
        category: this.isBn() ? 'প্লাম্বিং ও স্যানিটারি' : 'Plumbing',
        unit: this.isBn() ? 'টি' : 'pcs',
        quantity: 1,
        unitRate: 0,
      },
    ];
    this.bump();
  }

  removeLine(idx: number) {
    this.form.items = this.form.items.filter((_, i) => i !== idx);
    this.bump();
  }

  async onScanFileSelected(event: Event) {
    if (!isPlatformBrowser(this.platformId)) return;
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    this.scanError.set('');
    this.extractedItems.set([]);
    this.scanFileName.set(file.name);
    const isPdf = file.type === 'application/pdf';
    this.scanIsPdf.set(isPdf);

    if (file.size > 7 * 1024 * 1024) {
      this.scanError.set(this.isBn() ? 'ফাইলের আকার ৭ মেগাবাইটের কম হতে হবে।' : 'File must be under 7 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || '');
      this.scanPreviewUrl.set(dataUrl);
      await this.runExtraction(dataUrl, file.type || (isPdf ? 'application/pdf' : 'image/jpeg'));
    };
    reader.readAsDataURL(file);
  }

  private async runExtraction(dataUrl: string, mimeType: string) {
    this.scanning.set(true);
    try {
      const headers = await this.fb.authHeaders({ 'Content-Type': 'application/json' });
      const resp = await fetch('/api/ai/extract-items', {
        method: 'POST',
        headers,
        body: JSON.stringify({ fileBase64: dataUrl, mimeType }),
      });
      const json = (await resp.json()) as {
        title?: string;
        customerName?: string;
        customerPhone?: string;
        items?: Omit<ExtractedScanItem, 'checked'>[];
        error?: string;
      };
      if (!resp.ok) {
        throw new Error(json.error || (this.isBn() ? 'স্ক্যান করা যায়নি।' : 'Extraction failed.'));
      }
      if (json.customerName && !this.form.customerName) this.form.customerName = json.customerName;
      if (json.customerPhone && !this.form.customerPhone) this.form.customerPhone = json.customerPhone;
      if (json.title && (!this.form.title || this.form.title.includes('দরপত্র'))) this.form.title = json.title;

      const list = (json.items || []).map((it) => ({ ...it, checked: true }));
      this.extractedItems.set(list);
      if (list.length === 0) {
        this.scanError.set(this.isBn() ? 'ছবিতে কোনো প্লাম্বিং আইটেম পাওয়া যায়নি। পরিষ্কার ছবি দিয়ে আবার চেষ্টা করুন।' : 'No plumbing items detected. Try a clearer photo.');
      } else {
        this.notify.success(this.isBn() ? `${toBengaliDigits(list.length)} টি আইটেম সফলভাবে পড়া হয়েছে!` : `Detected ${list.length} items!`);
      }
    } catch (err) {
      this.scanError.set(err instanceof Error ? err.message : (this.isBn() ? 'স্ক্যান ব্যর্থ হয়েছে।' : 'Scan failed.'));
    } finally {
      this.scanning.set(false);
    }
  }

  importExtractedItems() {
    const selected = this.extractedItems().filter((i) => i.checked);
    if (selected.length === 0) {
      this.notify.warning(this.isBn() ? 'অন্তত একটি আইটেমে টিক দিন।' : 'Check at least one item to import.');
      return;
    }
    const newLines: QuotationLineItem[] = selected.map((ex) => ({
      description: this.isBn() ? ex.nameBn : ex.nameEn,
      category: this.isBn() ? translateCategoryBn(ex.category) : ex.category,
      unit: this.isBn() ? ex.unitBn : ex.unitEn,
      quantity: Math.max(1, Number(ex.qty) || 1),
      unitRate: Math.max(0, Number(ex.unitRate) || 0),
    }));
    this.form.items = [...this.form.items, ...newLines];
    this.bump();
    this.notify.success(
      this.isBn()
        ? `${toBengaliDigits(newLines.length)} টি আইটেম কোটেশনে যুক্ত হয়েছে।`
        : `Added ${newLines.length} items to quotation.`,
    );
    this.activeTab.set('summary');
  }

  private notifyStockOutcome(res: { deductedItems: string[]; lowStockAlerts: string[]; skippedReason?: string }) {
    if (res.deductedItems.length > 0) {
      this.notify.success(
        this.isBn()
          ? `স্টক থেকে ${toBengaliDigits(res.deductedItems.length)} টি মালামাল স্বয়ংক্রিয়ভাবে কর্তন করা হয়েছে।`
          : `Auto-deducted ${res.deductedItems.length} item(s) from warehouse stock.`,
      );
    }
    if (res.lowStockAlerts.length > 0) {
      this.notify.warning(
        this.isBn()
          ? `স্টক সতর্কতা: ${res.lowStockAlerts.slice(0, 3).join(', ')} ন্যূনতম সীমার নিচে!`
          : `Low Stock Alert: ${res.lowStockAlerts.slice(0, 3).join(', ')}`,
      );
    }
    if (res.skippedReason === 'role') {
      this.notify.warning(
        this.isBn()
          ? 'কোটেশন অনুমোদিত হয়েছে; তবে স্টক কর্তনের জন্য ম্যানেজার বা সুপারভাইজার অনুমতি প্রয়োজন।'
          : 'Quotation Approved. Warehouse stock deduction requires Manager/Supervisor permission.',
      );
    }
  }

  async approveAndDeduct(q: ErpQuotation) {
    try {
      const res = await this.data.saveQuotation({ ...q, status: 'Approved' });
      this.notify.success(this.isBn() ? `${q.refNo} অনুমোদিত হয়েছে।` : `${q.refNo} approved.`);
      this.notifyStockOutcome(res);
    } catch {
      this.notify.error(this.isBn() ? 'অনুমোদন করা যায়নি।' : 'Could not approve quotation.');
    }
  }

  async save() {
    const cleanItems = this.form.items.filter((i) => i.description.trim());
    if (!this.form.title.trim() || !this.form.customerName.trim()) {
      this.notify.warning(this.isBn() ? 'শিরোনাম ও গ্রাহকের নাম দেওয়া আবশ্যক।' : 'Title and customer name are required.');
      return;
    }
    if (cleanItems.length === 0) {
      this.notify.warning(this.isBn() ? 'অন্তত একটি মালামাল বা কাজের আইটেম বাছাই করুন।' : 'Select at least one item.');
      return;
    }
    try {
      if (this.saveNewCustomerToCrm && !this.form.customerId && this.form.customerPhone.trim()) {
        const alreadyExists = this.data.customers().find(
          (c) => c.phone.trim() === this.form.customerPhone.trim() || c.name.trim().toLowerCase() === this.form.customerName.trim().toLowerCase(),
        );
        if (alreadyExists) {
          this.form.customerId = alreadyExists.id;
        } else {
          this.form.customerId = await this.data.saveCustomer({
            name: this.form.customerName,
            phone: this.form.customerPhone,
            email: '',
            address: this.form.customerAddress || 'ফরিদপুর, বাংলাদেশ',
            company: '',
            notes: `Added from Quotation ${this.form.refNo}`,
          });
        }
      }

      this.form.items = cleanItems;
      const savedTotals = calculateQuotationTotals(this.form);
      const snapshot = { ...this.form };
      const res = await this.data.saveQuotation(this.editingId ? { ...this.form, id: this.editingId } : this.form);
      this.notify.success(this.isBn() ? 'কোটেশন সফলভাবে সংরক্ষিত হয়েছে।' : 'Quotation saved.');
      this.notifyStockOutcome(res);
      this.showForm.set(false);
      if (snapshot.customerPhone.trim()) {
        this.smsTarget.set({
          refNo: snapshot.refNo,
          docType: 'Quotation',
          isAgreement: false,
          language: this.lang(),
          customerName: snapshot.customerName,
          customerPhone: snapshot.customerPhone,
          title: snapshot.title,
          grandTotal: savedTotals.grandTotal,
          advanceAmount: savedTotals.advance,
          validUntil: snapshot.validUntil,
          agreementTimeline: this.agreementTimeline,
          companyPhone: this.data.settings().phone,
        });
      }
    } catch {
      this.notify.error(this.isBn() ? 'সংরক্ষণ করা যায়নি।' : 'Failed to save quotation.');
    }
  }

  openSmsForQuotation(q: ErpQuotation, isAgreement: boolean) {
    const totals = calculateQuotationTotals(q);
    this.smsTarget.set({
      refNo: isAgreement ? q.refNo.replace('SE-Q-', 'SE-WA-') : q.refNo,
      docType: isAgreement ? 'Work Order' : 'Quotation',
      isAgreement,
      language: this.lang(),
      customerName: q.customerName,
      customerPhone: q.customerPhone,
      title: q.title,
      grandTotal: totals.grandTotal,
      advanceAmount: totals.advance,
      validUntil: q.validUntil,
      agreementTimeline: this.isBn() ? '১৫ কর্মদিবস' : '15 working days',
      companyPhone: this.data.settings().phone,
    });
  }

  openSmsForDraft(isAgreement: boolean) {
    const cleanItems = this.form.items.filter((i) => i.description.trim());
    const totals = calculateQuotationTotals({ ...this.form, items: cleanItems });
    this.smsTarget.set({
      refNo: isAgreement ? this.form.refNo.replace('SE-Q-', 'SE-WA-') : this.form.refNo,
      docType: isAgreement ? 'Work Order' : 'Quotation',
      isAgreement,
      language: this.lang(),
      customerName: this.form.customerName,
      customerPhone: this.form.customerPhone,
      title: this.form.title,
      grandTotal: totals.grandTotal,
      advanceAmount: totals.advance,
      validUntil: this.form.validUntil,
      agreementTimeline: this.agreementTimeline,
      companyPhone: this.data.settings().phone,
    });
  }

  previewDraft(isAgreement: boolean) {
    const cleanItems = this.form.items.filter((i) => i.description.trim());
    if (cleanItems.length === 0) {
      this.notify.warning(this.isBn() ? 'প্রিভিউ দেখতে অন্তত একটি আইটেম টিক দিন।' : 'Select at least one item first.');
      return;
    }
    const totals = calculateQuotationTotals({ ...this.form, items: cleanItems });
    const s = this.data.settings();
    const refNo = isAgreement ? this.form.refNo.replace('SE-Q-', 'SE-WA-') : this.form.refNo;
    this.openDoc.emit({
      refNo,
      docType: isAgreement ? 'Work Order' : 'Quotation',
      isAgreement,
      language: this.lang(),
      agreementTimeline: this.agreementTimeline,
      title: this.form.title || (this.isBn() ? 'প্লাম্বিং ও স্যানিটারি কাজের দরপত্র' : 'Plumbing Quotation'),
      issuedAt: new Date().toISOString().slice(0, 10),
      status: this.form.status === 'Approved' ? 'Approved' : 'Draft',
      checksum: 'DRAFT-PREVIEW',
      partyName: this.form.customerName || (this.isBn() ? 'সম্মানিত গ্রাহক' : 'Valued Client'),
      partyPhone: this.form.customerPhone,
      partyAddress: this.form.customerAddress,
      projectName: this.form.projectName,
      validUntil: this.form.validUntil,
      paymentTerms: this.form.paymentTerms,
      notes: this.form.notes,
      rows: cleanItems.map((it) => ({
        label: it.description,
        category: it.category,
        qty: it.quantity,
        unit: it.unit,
        rate: it.unitRate,
        total: Math.round(it.quantity * it.unitRate),
      })),
      subtotal: totals.materialsSubtotal,
      laborCharge: this.form.laborCharge,
      transportCharge: this.form.transportCharge,
      additionalExpense: this.form.additionalExpense,
      discount: totals.discount,
      vatPercent: this.form.vatPercent,
      vatAmount: totals.vatAmount,
      grandTotal: totals.grandTotal,
      advanceAmount: totals.advance,
      balanceDue: totals.balanceDue,
      companyName: s.companyName,
      companyAddress: s.address,
      companyPhone: s.phone,
      companyEmail: s.email,
    });
  }

  async doDelete(id: string) {
    try {
      await this.data.deleteQuotation(id);
      this.notify.success(this.isBn() ? 'কোটেশন মুছে ফেলা হয়েছে।' : 'Quotation deleted.');
    } catch {
      this.notify.error(this.isBn() ? 'মুছে ফেলা যায়নি।' : 'Delete failed.');
    } finally {
      this.confirmDelete.set(null);
    }
  }

  async emitDoc(q: ErpQuotation, docType: 'Quotation' | 'Invoice' | 'Work Order', isAgreement: boolean) {
    const totals = calculateQuotationTotals(q);
    const refNo =
      docType === 'Invoice'
        ? q.refNo.replace('SE-Q-', 'SE-INV-')
        : isAgreement
          ? q.refNo.replace('SE-Q-', 'SE-WA-')
          : q.refNo;
    try {
      const issued = await this.data.issueOfficialDocument({
        refNo,
        docType,
        title: q.title,
        partyName: q.customerName,
        projectName: q.projectName,
        amount: totals.grandTotal,
        status: q.status === 'Approved' ? 'Approved' : 'Issued',
      });
      const s = this.data.settings();
      this.openDoc.emit({
        refNo: issued.refNo,
        docType,
        isAgreement,
        language: this.lang(),
        agreementTimeline: this.isBn() ? '১৫ কর্মদিবস' : '15 working days',
        title: q.title,
        issuedAt: issued.issuedAt,
        status: issued.status,
        checksum: issued.checksum,
        partyName: q.customerName,
        partyPhone: q.customerPhone,
        partyAddress: q.customerAddress,
        projectName: q.projectName,
        validUntil: q.validUntil,
        paymentTerms: q.paymentTerms,
        notes: q.notes,
        rows: q.items.map((it) => ({
          label: it.description,
          category: it.category,
          qty: it.quantity,
          unit: it.unit,
          rate: it.unitRate,
          total: Math.round(it.quantity * it.unitRate),
        })),
        subtotal: totals.materialsSubtotal,
        laborCharge: q.laborCharge,
        transportCharge: q.transportCharge,
        additionalExpense: q.additionalExpense,
        discount: totals.discount,
        vatPercent: q.vatPercent,
        vatAmount: totals.vatAmount,
        grandTotal: totals.grandTotal,
        advanceAmount: totals.advance,
        balanceDue: totals.balanceDue,
        companyName: s.companyName,
        companyAddress: s.address,
        companyPhone: s.phone,
        companyEmail: s.email,
      });
    } catch {
      this.notify.error(this.isBn() ? 'নথি তৈরি করা যায়নি।' : 'Failed to issue document.');
    }
  }

  openPaymentModal(q: ErpQuotation) {
    const due = Math.max(0, q.grandTotal - q.advanceAmount);
    this.paymentForm = {
      amount: due,
      paymentMethod: 'Cash',
      date: new Date().toISOString().slice(0, 10),
      note: '',
    };
    this.paymentTarget.set(q);
  }

  async submitQuotationPayment() {
    const q = this.paymentTarget();
    const amount = Number(this.paymentForm.amount) || 0;
    if (!q || amount <= 0) {
      this.notify.warning(this.isBn() ? 'সঠিক টাকার পরিমাণ দিন।' : 'Enter a valid payment amount.');
      return;
    }
    this.recordingPayment.set(true);
    try {
      const res = await this.data.recordQuotationPaymentAndReceipt({
        quotation: q,
        amount,
        paymentMethod: this.paymentForm.paymentMethod,
        date: this.paymentForm.date,
        note: this.paymentForm.note,
      });
      const s = this.data.settings();
      this.paymentTarget.set(null);
      this.notify.success(
        this.isBn()
          ? `পেমেন্ট ৳${amount} গ্রহণ সম্পন্ন ও রসিদ (${res.receipt.refNo}) তৈরি হয়েছে।`
          : `Payment ৳${amount} posted! Opening receipt ${res.receipt.refNo}.`,
      );
      this.openDoc.emit({
        refNo: res.receipt.refNo,
        docType: 'Payment Receipt',
        language: this.lang(),
        title: res.receipt.title,
        issuedAt: res.receipt.issuedAt,
        status: res.receipt.status,
        checksum: res.receipt.checksum,
        partyName: q.customerName,
        partyPhone: q.customerPhone,
        partyAddress: q.customerAddress,
        projectName: q.projectName,
        notes: this.paymentForm.note || `Payment via ${this.paymentForm.paymentMethod} against ${q.refNo}`,
        rows: [
          {
            label: this.isBn() ? `পেমেন্ট গ্রহণ (${this.paymentForm.paymentMethod}) — ${q.refNo}` : `Payment Received (${this.paymentForm.paymentMethod}) — ${q.refNo}`,
            category: 'Customer Payment',
            qty: 1,
            unit: 'tx',
            rate: amount,
            total: amount,
          },
        ],
        subtotal: q.grandTotal,
        grandTotal: q.grandTotal,
        advanceAmount: res.newAdvance,
        balanceDue: res.newBalance,
        companyName: s.companyName,
        companyAddress: s.address,
        companyPhone: s.phone,
        companyEmail: s.email,
      });
    } catch {
      this.notify.error(this.isBn() ? 'পেমেন্ট সেভ করা যায়নি।' : 'Failed to record payment.');
    } finally {
      this.recordingPayment.set(false);
    }
  }

  protected readonly shareDialog = signal<{ refNo: string; title: string; url: string; waUrl: string } | null>(null);

  private utf8ToBase64(text: string): string {
    const bytes = new TextEncoder().encode(text);
    let binary = '';
    bytes.forEach((b) => { binary += String.fromCharCode(b); });
    return btoa(binary);
  }

  async copyShareUrl(url: string) {
    if (!isPlatformBrowser(this.platformId)) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        this.notify.success(this.isBn() ? 'লিংক কপি হয়েছে।' : 'Share link copied.');
      }
    } catch {
      this.notify.warning(this.isBn() ? 'বক্স থেকে লিংকটি কপি করুন।' : 'Please copy the URL manually.');
    }
  }

  async shareQuotationWhatsApp(q: ErpQuotation) {
    if (!isPlatformBrowser(this.platformId)) return;
    const totals = calculateQuotationTotals(q);
    const expiresAt = Date.now() + 3 * 24 * 60 * 60 * 1000;
    const payload = {
      refNo: q.refNo,
      title: q.title,
      customerName: q.customerName,
      customerPhone: q.customerPhone,
      issuedAt: new Date().toISOString().slice(0, 10),
      expiresAt,
      grandTotal: totals.grandTotal,
      advanceAmount: totals.advance,
      balanceDue: totals.balanceDue,
      items: q.items.map((it) => ({
        description: it.description,
        quantity: it.quantity,
        unit: it.unit,
        unitRate: it.unitRate,
      })),
    };
    const encoded = this.utf8ToBase64(JSON.stringify(payload));
    const url = `${window.location.origin}/share?data=${encodeURIComponent(encoded)}`;
    const phone = (q.customerPhone || '').replace(/[^\d]/g, '');
    const waPhone = phone.startsWith('88') ? phone : phone.startsWith('01') ? `88${phone}` : phone;
    const msg = this.isBn()
      ? `মেসার্স সোহেল এন্টারপ্রাইজ — কোটেশন (${q.refNo})\nমোট: ৳${totals.grandTotal.toLocaleString('en-US')}\nলিংক (৩ দিন সক্রিয়): ${url}`
      : `SOHEL ENTERPRISE — Quotation (${q.refNo})\nTotal: BDT ${totals.grandTotal.toLocaleString('en-US')}\nLink (valid 3 days): ${url}`;
    const waUrl = waPhone ? `https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}` : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    this.shareDialog.set({ refNo: q.refNo, title: q.title, url, waUrl });
    await this.copyShareUrl(url);
  }
}
