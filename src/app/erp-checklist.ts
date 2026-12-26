import { ChangeDetectionStrategy, Component, inject, output, signal, computed, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ErpDataService, ErpMaterial } from './erp-data.service';
import { FirebaseService } from './firebase.service';
import { NotificationService } from './notification.service';
import { A4DocumentPayload } from './document-engine';
import { exportChecklistSheetToA4Pdf } from './a4-pdf-exporter';

export interface ChecklistItem {
  id: string;
  sku?: string;
  materialId?: string;
  category: string;
  name: string;
  bengaliName: string;
  qty: number;
  unit: string;
  unitPrice: number;
  defaultStock?: number;
  defaultMinThreshold?: number;
  notes?: string;
  status: 'Selected' | 'Pending' | 'Installed';
}

export type StockAlertLevel = 'ok' | 'low' | 'shortage' | 'unlinked';

export interface StockCheckResult {
  material: ErpMaterial | null;
  level: StockAlertLevel;
  currentStock: number;
  minThreshold: number;
  remainingAfter: number;
  shortageBy: number;
}

const STORAGE_KEY = 'se_sanitary_checklist_v2';

const DEFAULT_CHECKLIST_ITEMS: ChecklistItem[] = [
  { id: 'CHK-101', sku: 'SE-CHK-101', category: 'Water Supply', name: 'uPVC Pipe 1/2 inch (Pressure Rated)', bengaliName: 'ইউপিভিসি পাইপ ১/২ ইঞ্চি', qty: 150, unit: 'ft', unitPrice: 65, defaultStock: 300, defaultMinThreshold: 60, status: 'Selected' },
  { id: 'CHK-102', sku: 'SE-CHK-102', category: 'Water Supply', name: 'CPVC Pipe 3/4 inch (Hot & Cold)', bengaliName: 'সিপিভিসি পাইপ ৩/৪ ইঞ্চি', qty: 120, unit: 'ft', unitPrice: 95, defaultStock: 140, defaultMinThreshold: 40, status: 'Selected' },
  { id: 'CHK-103', sku: 'SE-CHK-103', category: 'Water Supply', name: 'CPVC Pipe 1 inch', bengaliName: 'সিপিভিসি পাইপ ১ ইঞ্চি', qty: 80, unit: 'ft', unitPrice: 140, defaultStock: 120, defaultMinThreshold: 30, status: 'Selected' },
  { id: 'CHK-104', sku: 'SE-CHK-104', category: 'Water Supply', name: 'Brass Ball Valve 1 inch', bengaliName: 'ব্রাস বল ভালভ ১ ইঞ্চি', qty: 6, unit: 'pcs', unitPrice: 450, defaultStock: 12, defaultMinThreshold: 5, status: 'Selected' },
  { id: 'CHK-105', sku: 'SE-CHK-105', category: 'Water Supply', name: 'Fittings & Connectors (Elbow/Tee/Socket)', bengaliName: 'এলবো, টি ও সকেট ফিটিংস', qty: 45, unit: 'pcs', unitPrice: 55, defaultStock: 80, defaultMinThreshold: 25, status: 'Selected' },
  { id: 'CHK-201', sku: 'SE-CHK-201', category: 'Drainage & Sewerage', name: 'SWR Pipe 4 inch (Heavy Grade)', bengaliName: 'এসডব্লিউআর পাইপ ৪ ইঞ্চি', qty: 100, unit: 'ft', unitPrice: 210, defaultStock: 150, defaultMinThreshold: 40, status: 'Selected' },
  { id: 'CHK-202', sku: 'SE-CHK-202', category: 'Drainage & Sewerage', name: 'SWR Pipe 2 inch', bengaliName: 'এসডব্লিউআর পাইপ ২ ইঞ্চি', qty: 90, unit: 'ft', unitPrice: 110, defaultStock: 140, defaultMinThreshold: 30, status: 'Selected' },
  { id: 'CHK-203', sku: 'SE-CHK-203', category: 'Drainage & Sewerage', name: 'Floor Trap with Stainless Steel Grating', bengaliName: 'ফ্লোর ট্র্যাপ ও এসএস জালি', qty: 8, unit: 'pcs', unitPrice: 380, defaultStock: 14, defaultMinThreshold: 5, status: 'Selected' },
  { id: 'CHK-204', sku: 'SE-CHK-204', category: 'Drainage & Sewerage', name: 'Inspection Chamber Cover & Frame', bengaliName: 'ইন্সপেকশন চেম্বার কভার', qty: 3, unit: 'set', unitPrice: 1200, defaultStock: 6, defaultMinThreshold: 2, status: 'Selected' },
  { id: 'CHK-301', sku: 'SE-CHK-301', category: 'Sanitary Fixtures', name: 'One-Piece Ceramic Commode (Luxury Set)', bengaliName: 'ওয়ান পিস কম্বোড সেট', qty: 3, unit: 'set', unitPrice: 14500, defaultStock: 5, defaultMinThreshold: 2, status: 'Selected' },
  { id: 'CHK-302', sku: 'SE-CHK-302', category: 'Sanitary Fixtures', name: 'Wall-Hung Basin with Pillar Tap', bengaliName: 'বেসিন ও পিলার ট্যাপ', qty: 4, unit: 'set', unitPrice: 3800, defaultStock: 6, defaultMinThreshold: 2, status: 'Selected' },
  { id: 'CHK-303', sku: 'SE-CHK-303', category: 'Sanitary Fixtures', name: 'Concealed Shower Mixer with Rain Head', bengaliName: 'কনসিলড শাওয়ার মিক্সার', qty: 3, unit: 'set', unitPrice: 6500, defaultStock: 5, defaultMinThreshold: 2, status: 'Selected' },
  { id: 'CHK-304', sku: 'SE-CHK-304', category: 'Sanitary Fixtures', name: 'Angle Stop Cock & Flexible Hose', bengaliName: 'এঙ্গেল স্টপ কক ও হোসপাইপ', qty: 12, unit: 'set', unitPrice: 450, defaultStock: 20, defaultMinThreshold: 6, status: 'Selected' },
  { id: 'CHK-401', sku: 'SE-CHK-401', category: 'Pumps & Tanks', name: 'Multi-stage Booster Water Pump (1.5 HP)', bengaliName: 'বুস্টার ওয়াটার পাম্প ১.৫ এইচপি', qty: 1, unit: 'pcs', unitPrice: 18500, defaultStock: 3, defaultMinThreshold: 1, status: 'Selected' },
  { id: 'CHK-402', sku: 'SE-CHK-402', category: 'Pumps & Tanks', name: 'Overhead Poly Water Tank 1000L', bengaliName: 'ওভারহেড পানির ট্যাংক ১০০০ লিটার', qty: 2, unit: 'pcs', unitPrice: 9200, defaultStock: 4, defaultMinThreshold: 2, status: 'Selected' },
  { id: 'CHK-403', sku: 'SE-CHK-403', category: 'Pumps & Tanks', name: 'Automatic Water Level Controller', bengaliName: 'অটোমেটিক ওয়াটার লেভেল কন্ট্রোলার', qty: 1, unit: 'set', unitPrice: 2500, defaultStock: 4, defaultMinThreshold: 2, status: 'Selected' },
];

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-erp-checklist',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="space-y-4">
      <!-- Page Header -->
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-lg sm:text-xl font-extrabold text-slate-100">স্যানিটারি ও প্লাম্বিং ফিনিশিং চেকলিস্ট</h2>
          <p class="text-xs text-slate-400">
            লাইভ ইনভেন্টরি স্টক যাচাই (অটো লো-স্টক অ্যালার্ট), Excel (=SUM) ও ওয়াটারমার্ক + QR কোড যুক্ত High-Res A4 PDF এক্সপোর্ট
          </p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button type="button" (click)="convertToQuotation()" [disabled]="converting() || selectedCount() === 0" class="se-btn-secondary min-h-[40px] text-xs py-2 px-3 whitespace-nowrap">
            <mat-icon class="!text-base text-[#f4dc82]">request_quote</mat-icon>
            <span>{{ converting() ? 'তৈরি হচ্ছে...' : 'কোটেশন তৈরি' }}</span>
          </button>
          <button type="button" (click)="exportExcel()" class="se-btn-secondary min-h-[40px] text-xs py-2 px-3 whitespace-nowrap">
            <mat-icon class="!text-base text-emerald-400">table_chart</mat-icon>
            <span>Excel (.xlsx)</span>
          </button>
          <button type="button" (click)="emitChecklistDoc()" class="se-btn-secondary min-h-[40px] text-xs py-2 px-3 whitespace-nowrap">
            <mat-icon class="!text-base">visibility</mat-icon>
            <span>A4 প্রিভিউ</span>
          </button>
          <button type="button" (click)="exportAutoPdf()" [disabled]="exportingPdf()" class="se-btn-primary min-h-[40px] text-xs py-2 px-3.5 whitespace-nowrap">
            <mat-icon class="!text-base">{{ exportingPdf() ? 'hourglass_top' : 'picture_as_pdf' }}</mat-icon>
            <span>{{ exportingPdf() ? 'PDF তৈরি হচ্ছে...' : 'Export A4 PDF' }}</span>
          </button>
        </div>
      </div>

      <!-- Summary KPI Strip (4 Columns) -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        <div class="se-card p-3 sm:p-4 space-y-0.5">
          <p class="text-[10px] sm:text-[11px] uppercase text-slate-400">মোট আইটেম</p>
          <p class="text-lg sm:text-xl font-mono font-extrabold text-slate-100 tabular-nums">{{ items().length }}</p>
        </div>
        <div class="se-card p-3 sm:p-4 space-y-0.5">
          <p class="text-[10px] sm:text-[11px] uppercase text-slate-400">নির্বাচিত আইটেম</p>
          <p class="text-lg sm:text-xl font-mono font-extrabold text-[#f4dc82] tabular-nums">{{ selectedCount() }}</p>
        </div>
        <div class="se-card p-3 sm:p-4 space-y-0.5" [class]="lowStockAlerts().length > 0 ? 'border-amber-400/50 bg-amber-950/20' : ''">
          <p class="text-[10px] sm:text-[11px] uppercase text-slate-400">স্টক সতর্কতা (Alerts)</p>
          <p class="text-lg sm:text-xl font-mono font-extrabold tabular-nums" [class]="lowStockAlerts().length > 0 ? 'text-amber-300' : 'text-emerald-300'">
            {{ lowStockAlerts().length }}
          </p>
        </div>
        <div class="se-card p-3 sm:p-4 space-y-0.5 border-[#d4af37]/35 bg-[#12161e]">
          <p class="text-[10px] sm:text-[11px] uppercase text-slate-400">মোট আনুমানিক</p>
          <p class="text-lg sm:text-xl font-mono font-extrabold text-emerald-300 tabular-nums">৳{{ totalEstimatedCost() | number:'1.0-0' }}</p>
        </div>
      </div>

      <!-- Inventory Sync Prompt when checklist items are unlinked -->
      @if (unlinkedItems().length > 0 && fb.canManageInventory()) {
        <div class="se-card p-3.5 border-[#d4af37]/30 bg-[#0b1322] flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-2.5 text-xs">
            <mat-icon class="text-[#f4dc82] shrink-0">inventory_2</mat-icon>
            <div>
              <p class="font-bold text-slate-100">{{ unlinkedItems().length }} টি ফিনিশিং আইটেম এখনো স্টোর ইনভেন্টরির সাথে যুক্ত নেই</p>
              <p class="text-[11px] text-slate-400">রিয়েল-টাইম স্টক ট্র্যাকিং ও লো-স্টক অ্যালার্ট চালু করতে ইনভেন্টরি ক্যাটালগে সিঙ্ক করুন।</p>
            </div>
          </div>
          <button type="button" (click)="syncUnlinkedToInventory()" [disabled]="syncing()" class="se-btn-secondary text-xs py-2 px-3 whitespace-nowrap">
            <mat-icon class="!text-base text-[#f4dc82]">sync</mat-icon>
            <span>{{ syncing() ? 'সিঙ্ক হচ্ছে...' : 'ইনভেন্টরি সিঙ্ক করুন' }}</span>
          </button>
        </div>
      }

      <!-- Live Low-Stock & Shortage Alert Panel -->
      @if (lowStockAlerts().length > 0) {
        <div class="se-card p-4 border-amber-500/40 bg-amber-950/20 space-y-3" role="alert" aria-live="polite">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-amber-400/20 pb-2.5">
            <div class="flex items-center gap-2 text-amber-200">
              <mat-icon class="text-amber-400 shrink-0">warning</mat-icon>
              <div>
                <p class="text-xs sm:text-sm font-bold">ইনভেন্টরি স্টক সতর্কতা — {{ lowStockAlerts().length }} টি আইটেমের মজুদ কম বা ঘাটতি রয়েছে</p>
                <p class="text-[11px] text-amber-200/80">পরিমাণ পরিবর্তনের সাথে সাথে বর্তমান স্টক যাচাই করা হয়েছে। প্রয়োজনে Low-Stock PO তৈরি করুন।</p>
              </div>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              @if (fb.canManageInventory()) {
                <label for="issue-project-sel" class="sr-only">Target Project</label>
                <select id="issue-project-sel" [(ngModel)]="issueProjectId" class="se-input w-auto py-1.5 px-2.5 text-xs">
                  <option value="">General Store Issue</option>
                  @for (p of data.projects(); track p.id) {
                    <option [value]="p.id">{{ p.name }}</option>
                  }
                </select>
                <button type="button" (click)="issueSelectedFromInventory()" [disabled]="issuingStock()" class="se-btn-secondary text-xs py-1.5 px-3 whitespace-nowrap">
                  <mat-icon class="!text-base text-emerald-300">outbox</mat-icon>
                  <span>{{ issuingStock() ? 'ইস্যু হচ্ছে...' : 'স্টক থেকে ইস্যু' }}</span>
                </button>
              }
              <button type="button" (click)="generateLowStockPo()" class="se-btn-primary text-xs py-1.5 px-3 whitespace-nowrap">
                <mat-icon class="!text-base">receipt_long</mat-icon>
                <span>Low-Stock PO</span>
              </button>
            </div>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
            @for (alert of lowStockAlerts(); track alert.item.id) {
              <div class="rounded-lg border px-3 py-2 flex items-center justify-between gap-2"
                [class]="alert.check.level === 'shortage' ? 'border-rose-500/40 bg-rose-950/35 text-rose-100' : 'border-amber-400/35 bg-[#16130b] text-amber-100'">
                <div class="min-w-0">
                  <p class="font-bold truncate">{{ alert.item.bengaliName }}</p>
                  <p class="text-[11px] opacity-80 truncate">
                    প্রয়োজন {{ alert.item.qty }} {{ alert.item.unit }} · স্টক {{ alert.check.currentStock }} {{ alert.item.unit }}
                  </p>
                </div>
                <span class="font-mono font-bold text-[11px] whitespace-nowrap shrink-0 flex items-center gap-1"
                  [class]="alert.check.level === 'shortage' ? 'text-rose-300' : 'text-amber-300'">
                  <mat-icon class="!text-sm">{{ alert.check.level === 'shortage' ? 'error' : 'warning' }}</mat-icon>
                  {{ alert.check.level === 'shortage' ? 'ঘাটতি ' + alert.check.shortageBy : 'বাকি ' + alert.check.remainingAfter }}
                </span>
              </div>
            }
          </div>
        </div>
      } @else if (linkedCount() > 0 && fb.canManageInventory()) {
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs px-1">
          <p class="text-emerald-300 flex items-center gap-1.5">
            <mat-icon class="!text-base">verified</mat-icon>
            <span>লিংককৃত সব আইটেমে পর্যাপ্ত স্টক রয়েছে ({{ linkedCount() }}/{{ items().length }} ট্র্যাককৃত)</span>
          </p>
          <div class="flex items-center gap-2">
            <label for="issue-project-ok" class="sr-only">Target Project</label>
            <select id="issue-project-ok" [(ngModel)]="issueProjectId" class="se-input w-auto py-1.5 px-2.5 text-xs">
              <option value="">General Store Issue</option>
              @for (p of data.projects(); track p.id) {
                <option [value]="p.id">{{ p.name }}</option>
              }
            </select>
            <button type="button" (click)="issueSelectedFromInventory()" [disabled]="issuingStock() || selectedCount() === 0" class="se-btn-secondary text-xs py-1.5 px-3 whitespace-nowrap">
              <mat-icon class="!text-base text-emerald-300">outbox</mat-icon>
              <span>{{ issuingStock() ? 'ইস্যু হচ্ছে...' : 'নির্বাচিত স্টক ইস্যু' }}</span>
            </button>
          </div>
        </div>
      }

      <!-- Search & Filters -->
      <div class="flex flex-wrap items-center justify-between gap-2.5">
        <div class="flex flex-wrap gap-2 flex-1 min-w-[240px]">
          <label for="chk-search" class="sr-only">Search checklist</label>
          <input id="chk-search" type="text" [(ngModel)]="searchTerm" placeholder="মালামাল বা ক্যাটাগরি খুঁজুন..." class="se-input flex-1 min-w-[180px]" />
          <label for="chk-cat-filter" class="sr-only">Filter category</label>
          <select id="chk-cat-filter" [(ngModel)]="categoryFilter" class="se-input w-auto">
            <option value="All">সব ক্যাটাগরি</option>
            <option value="Water Supply">Water Supply</option>
            <option value="Drainage & Sewerage">Drainage &amp; Sewerage</option>
            <option value="Sanitary Fixtures">Sanitary Fixtures</option>
            <option value="Pumps & Tanks">Pumps &amp; Tanks</option>
          </select>
        </div>
        <div class="flex gap-2">
          <button type="button" (click)="resetDefaults()" class="se-btn-secondary text-xs py-2 px-3 whitespace-nowrap">রিসেট</button>
          @if (fb.canManageInventory()) {
            <button type="button" (click)="openAddModal()" class="se-btn-primary text-xs py-2 px-3 whitespace-nowrap">+ নতুন আইটেম</button>
          }
        </div>
      </div>

      <!-- Mobile Touch-Friendly Cards -->
      <div class="md:hidden space-y-2.5">
        @for (item of filteredItems(); track item.id) {
          @let stk = getStockCheck(item);
          <div class="se-card p-3.5 space-y-3"
            [class]="stk.level === 'shortage' ? 'border-rose-500/45' : stk.level === 'low' ? 'border-amber-400/45' : item.status === 'Selected' ? 'border-[#d4af37]/35' : 'opacity-75'">
            <div class="flex items-start gap-3">
              <input
                type="checkbox"
                [checked]="item.status === 'Selected'"
                (change)="toggleSelect(item)"
                class="accent-[#d4af37] w-5 h-5 mt-0.5 shrink-0"
                [attr.aria-label]="'Select ' + item.name" />
              <div class="min-w-0 flex-1">
                <p class="text-sm font-bold text-slate-100 leading-snug">{{ item.bengaliName }}</p>
                <p class="text-[11px] text-slate-400">{{ item.name }}</p>
                <p class="text-[11px] mt-1 font-mono tabular-nums flex items-center gap-1"
                  [class]="stk.level === 'shortage' ? 'text-rose-300' : stk.level === 'low' ? 'text-amber-300' : stk.level === 'ok' ? 'text-emerald-300' : 'text-slate-400'">
                  <mat-icon class="!text-sm">
                    {{ stk.level === 'shortage' ? 'error' : stk.level === 'low' ? 'warning' : stk.level === 'ok' ? 'check_circle' : 'link_off' }}
                  </mat-icon>
                  @if (stk.material) {
                    <span>স্টক: {{ stk.currentStock }} {{ item.unit }} · সীমা {{ stk.minThreshold }}</span>
                  } @else {
                    <span>স্টোরের সাথে লিংক নেই</span>
                  }
                </p>
              </div>
              @if (fb.canManageInventory()) {
                <button type="button" (click)="removeItem(item.id)" class="text-rose-400 p-1.5" aria-label="Remove item">
                  <mat-icon class="!text-lg">delete</mat-icon>
                </button>
              }
            </div>
            <div class="grid grid-cols-3 gap-2 text-xs pt-2 border-t border-[#d4af37]/12">
              <div>
                <label [for]="'mqty-' + item.id" class="text-[10px] text-slate-400 block mb-1">পরিমাণ ({{ item.unit }})</label>
                <input [id]="'mqty-' + item.id" type="number" min="0" [(ngModel)]="item.qty" (ngModelChange)="onQuantityInput(item)" class="se-input py-1.5 px-2 text-xs font-mono text-right" />
              </div>
              <div>
                <label [for]="'mprc-' + item.id" class="text-[10px] text-slate-400 block mb-1">দর (৳)</label>
                <input [id]="'mprc-' + item.id" type="number" min="0" [(ngModel)]="item.unitPrice" (ngModelChange)="persistChanges()" class="se-input py-1.5 px-2 text-xs font-mono text-right" />
              </div>
              <div class="text-right flex flex-col justify-end pb-1">
                <span class="text-[10px] text-slate-400">মোট</span>
                <span class="font-mono font-extrabold text-emerald-300 tabular-nums">৳{{ (item.qty * item.unitPrice) | number:'1.0-0' }}</span>
              </div>
            </div>
          </div>
        }
      </div>

      <!-- Desktop Spreadsheet Table -->
      <div class="hidden md:block se-card overflow-x-auto">
        <table class="w-full text-left text-xs min-w-[880px]">
          <thead>
            <tr class="border-b border-[#d4af37]/20 bg-[#080e1a] text-[11px] uppercase text-slate-400">
              <th class="py-3 px-3 w-12 text-center">✓</th>
              <th class="py-3 px-4">Item Name (English / বাংলা)</th>
              <th class="py-3 px-3">Category</th>
              <th class="py-3 px-3 text-right">Stock Level</th>
              <th class="py-3 px-3 text-right">Qty</th>
              <th class="py-3 px-3">Unit</th>
              <th class="py-3 px-3 text-right">Unit Price (৳)</th>
              <th class="py-3 px-3 text-right">Total (=Qty×Rate)</th>
              @if (fb.canManageInventory()) {
                <th class="py-3 px-3 text-right">Actions</th>
              }
            </tr>
          </thead>
          <tbody>
            @for (item of filteredItems(); track item.id) {
              @let stk = getStockCheck(item);
              <tr class="border-b border-[#d4af37]/10 hover:bg-[#131c30]/60 transition-colors"
                [class]="stk.level === 'shortage' ? 'bg-rose-950/15' : stk.level === 'low' ? 'bg-amber-950/10' : ''">
                <td class="py-3 px-3 text-center">
                  <input type="checkbox" [checked]="item.status === 'Selected'" (change)="toggleSelect(item)" class="accent-[#d4af37] w-4 h-4 rounded" [attr.aria-label]="'Select ' + item.name" />
                </td>
                <td class="py-3 px-4">
                  <p class="font-semibold text-slate-100">{{ item.name }}</p>
                  <p class="text-[11px] text-[#f4dc82] font-medium">{{ item.bengaliName }}</p>
                </td>
                <td class="py-3 px-3 text-slate-300">{{ item.category }}</td>
                <td class="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                  @if (stk.material) {
                    <div class="inline-flex items-center justify-end gap-1.5"
                      [class]="stk.level === 'shortage' ? 'text-rose-300' : stk.level === 'low' ? 'text-amber-300' : 'text-emerald-300'">
                      <mat-icon class="!text-sm shrink-0">
                        {{ stk.level === 'shortage' ? 'error' : stk.level === 'low' ? 'warning' : 'check_circle' }}
                      </mat-icon>
                      <span class="font-bold">{{ stk.currentStock }}</span>
                      <span class="text-[10px] opacity-75">/ min {{ stk.minThreshold }}</span>
                    </div>
                    <p class="text-[10px]" [class]="stk.level === 'shortage' ? 'text-rose-300' : stk.level === 'low' ? 'text-amber-300' : 'text-slate-400'">
                      @if (stk.level === 'shortage') {
                        ঘাটতি {{ stk.shortageBy }} {{ item.unit }}
                      } @else if (stk.level === 'low') {
                        বাকি থাকবে {{ stk.remainingAfter }} {{ item.unit }} (লো-স্টক)
                      } @else {
                        পর্যাপ্ত (বাকি {{ stk.remainingAfter }})
                      }
                    </p>
                  } @else {
                    <button type="button" (click)="openLinkModal(item)" class="text-[11px] text-slate-400 hover:text-[#f4dc82] underline underline-offset-2 whitespace-nowrap">
                      Link Stock
                    </button>
                  }
                </td>
                <td class="py-3 px-3 text-right font-mono">
                  <input type="number" min="0" [(ngModel)]="item.qty" (ngModelChange)="onQuantityInput(item)" class="se-input w-20 py-1 px-2 text-xs font-mono text-right tabular-nums" [attr.aria-label]="'Quantity for ' + item.name" />
                </td>
                <td class="py-3 px-3 text-slate-400">{{ item.unit }}</td>
                <td class="py-3 px-3 text-right font-mono">
                  <input type="number" min="0" [(ngModel)]="item.unitPrice" (ngModelChange)="persistChanges()" class="se-input w-24 py-1 px-2 text-xs font-mono text-right tabular-nums" [attr.aria-label]="'Unit price for ' + item.name" />
                </td>
                <td class="py-3 px-3 text-right font-mono font-bold text-slate-100 tabular-nums">
                  ৳{{ (item.qty * item.unitPrice) | number:'1.0-0' }}
                </td>
                @if (fb.canManageInventory()) {
                  <td class="py-3 px-3 text-right whitespace-nowrap">
                    <button type="button" (click)="openLinkModal(item)" class="text-slate-400 hover:text-[#f4dc82] p-1" aria-label="Link inventory material">
                      <mat-icon class="!text-base">link</mat-icon>
                    </button>
                    <button type="button" (click)="removeItem(item.id)" class="text-rose-400 hover:text-rose-300 p-1" aria-label="Remove item">
                      <mat-icon class="!text-base">delete</mat-icon>
                    </button>
                  </td>
                }
              </tr>
            }
          </tbody>
          <tfoot>
            <tr class="bg-[#080e1a] border-t-2 border-[#d4af37]/30 font-bold text-sm">
              <td colspan="7" class="py-3 px-4 text-right text-slate-200">Selected Grand Total (=SUM):</td>
              <td class="py-3 px-3 text-right font-mono text-[#f4dc82] tabular-nums">৳{{ totalEstimatedCost() | number:'1.0-0' }}</td>
              @if (fb.canManageInventory()) { <td></td> }
            </tr>
          </tfoot>
        </table>
      </div>

      <!-- Digital Delivery Signature Area -->
      <section class="se-card p-4 sm:p-5 space-y-4 border-[#d4af37]/25" aria-label="Delivery digital signatures">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#d4af37]/15 pb-3">
          <div class="flex items-center gap-2">
            <mat-icon class="text-[#f4dc82]">draw</mat-icon>
            <div>
              <h3 class="text-sm sm:text-base font-bold text-slate-100">
                ডেলিভারি ডিজিটাল স্বাক্ষর (Delivery Signatures Upon Handover)
              </h3>
              <p class="text-[11px] text-slate-400">
                মালামাল হস্তান্তরের সময় স্টোর ম্যানেজার এবং গ্রাহক বা টেকনিশিয়ানের স্বাক্ষর ও তারিখ যুক্ত করুন (স্বয়ংক্রিয়ভাবে A4 PDF-এ যুক্ত হবে)
              </p>
            </div>
          </div>
          <button
            type="button"
            (click)="resetDeliverySignatures()"
            class="se-btn-secondary text-[11px] py-1.5 px-3">
            <mat-icon class="!text-sm">restart_alt</mat-icon>
            <span>Clear All</span>
          </button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <!-- Store Manager Signature Card -->
          <div class="rounded-xl bg-[#080e1a] border border-[#d4af37]/20 p-3.5 space-y-3">
            <div class="flex items-center justify-between gap-2">
              <div>
                <p class="text-xs font-bold text-[#f4dc82]">স্টোর ম্যানেজার (Store Manager)</p>
                <p class="text-[10px] text-slate-400">মালামাল সরবরাহকারী / Dispatched By</p>
              </div>
              @if (managerSig().dataUrl) {
                <span class="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/35 text-emerald-300">Signed</span>
              }
            </div>

            <div class="relative rounded-lg overflow-hidden border border-slate-600/70 bg-white">
              <canvas
                #managerCanvas
                width="420"
                height="130"
                class="w-full h-[120px] touch-none cursor-crosshair block"
                (pointerdown)="startDraw('manager', $event, managerCanvas)"
                (pointermove)="drawStroke('manager', $event, managerCanvas)"
                (pointerup)="endDraw('manager', managerCanvas)"
                (pointerleave)="endDraw('manager', managerCanvas)"></canvas>
              @if (managerSig().dataUrl && !drawingActive().manager) {
                <img [src]="managerSig().dataUrl" alt="Saved Store Manager signature" class="pointer-events-none absolute inset-0 w-full h-full object-contain bg-white" />
              }
              @if (!managerSig().dataUrl) {
                <span class="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-slate-400 select-none">
                  এখানে আঙুল বা মাউস দিয়ে স্বাক্ষর করুন (Sign here)
                </span>
              }
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div>
                <label for="sig-mgr-name" class="text-[10px] font-semibold text-slate-400 block mb-1">নাম (Manager Name)</label>
                <input
                  id="sig-mgr-name"
                  type="text"
                  [ngModel]="managerSig().name"
                  (ngModelChange)="updateSigMeta('manager', 'name', $event)"
                  placeholder="স্টোর ম্যানেজারের নাম"
                  class="se-input py-1.5 text-xs" />
              </div>
              <div>
                <label for="sig-mgr-date" class="text-[10px] font-semibold text-slate-400 block mb-1">তারিখ (Delivery Date)</label>
                <input
                  id="sig-mgr-date"
                  type="date"
                  [ngModel]="managerSig().date"
                  (ngModelChange)="updateSigMeta('manager', 'date', $event)"
                  class="se-input py-1.5 text-xs font-mono" />
              </div>
            </div>
            <div class="flex justify-end">
              <button
                type="button"
                (click)="clearSignature('manager', managerCanvas)"
                class="text-[11px] font-semibold text-rose-300 hover:text-rose-200 inline-flex items-center gap-1">
                <mat-icon class="!text-sm">ink_eraser</mat-icon>
                <span>Clear Signature</span>
              </button>
            </div>
          </div>

          <!-- Customer / Technician Signature Card -->
          <div class="rounded-xl bg-[#080e1a] border border-[#d4af37]/20 p-3.5 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p class="text-xs font-bold text-[#f4dc82]">গ্রাহক / টেকনিশিয়ান (Received By)</p>
                <p class="text-[10px] text-slate-400">মালামাল গ্রহণকারী / Sign &amp; Date Upon Delivery</p>
              </div>
              <div class="flex items-center gap-1.5">
                <select
                  aria-label="Receiver role"
                  [ngModel]="receiverRole()"
                  (ngModelChange)="setReceiverRole($event)"
                  class="bg-[#0f172a] border border-[#d4af37]/30 rounded-lg px-2 py-1 text-[10px] font-bold text-slate-200">
                  <option value="customer">গ্রাহক (Customer)</option>
                  <option value="technician">টেকনিশিয়ান (Technician)</option>
                </select>
                @if (receiverSig().dataUrl) {
                  <span class="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/35 text-emerald-300">Signed</span>
                }
              </div>
            </div>

            <div class="relative rounded-lg overflow-hidden border border-slate-600/70 bg-white">
              <canvas
                #receiverCanvas
                width="420"
                height="130"
                class="w-full h-[120px] touch-none cursor-crosshair block"
                (pointerdown)="startDraw('receiver', $event, receiverCanvas)"
                (pointermove)="drawStroke('receiver', $event, receiverCanvas)"
                (pointerup)="endDraw('receiver', receiverCanvas)"
                (pointerleave)="endDraw('receiver', receiverCanvas)"></canvas>
              @if (receiverSig().dataUrl && !drawingActive().receiver) {
                <img [src]="receiverSig().dataUrl" alt="Saved receiver signature" class="pointer-events-none absolute inset-0 w-full h-full object-contain bg-white" />
              }
              @if (!receiverSig().dataUrl) {
                <span class="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-slate-400 select-none">
                  এখানে আঙুল বা মাউস দিয়ে স্বাক্ষর করুন (Sign here)
                </span>
              }
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div>
                <label for="sig-rcv-name" class="text-[10px] font-semibold text-slate-400 block mb-1">
                  নাম ({{ receiverRole() === 'customer' ? 'Customer Name' : 'Technician Name' }})
                </label>
                <input
                  id="sig-rcv-name"
                  type="text"
                  [ngModel]="receiverSig().name"
                  (ngModelChange)="updateSigMeta('receiver', 'name', $event)"
                  [placeholder]="receiverRole() === 'customer' ? 'গ্রাহকের নাম' : 'টেকনিশিয়ানের নাম'"
                  class="se-input py-1.5 text-xs" />
              </div>
              <div>
                <label for="sig-rcv-date" class="text-[10px] font-semibold text-slate-400 block mb-1">তারিখ (Delivery Date)</label>
                <input
                  id="sig-rcv-date"
                  type="date"
                  [ngModel]="receiverSig().date"
                  (ngModelChange)="updateSigMeta('receiver', 'date', $event)"
                  class="se-input py-1.5 text-xs font-mono" />
              </div>
            </div>
            <div class="flex justify-end">
              <button
                type="button"
                (click)="clearSignature('receiver', receiverCanvas)"
                class="text-[11px] font-semibold text-rose-300 hover:text-rose-200 inline-flex items-center gap-1">
                <mat-icon class="!text-sm">ink_eraser</mat-icon>
                <span>Clear Signature</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <!-- Add New Finishing Item Modal -->
      @if (showAddModal()) {
        <div class="fixed inset-0 z-[400] bg-black/85 backdrop-blur-sm p-4 flex items-center justify-center">
          <div class="se-card w-full max-w-md p-5 space-y-4">
            <h3 class="text-base font-bold text-slate-100">নতুন ফিনিশিং আইটেম যোগ করুন</h3>
            <div class="space-y-3 text-xs">
              @if (data.materials().length > 0) {
                <div>
                  <label for="chk-link-mat" class="text-slate-300 font-semibold block mb-1">Link to Store Inventory (Optional)</label>
                  <select id="chk-link-mat" [(ngModel)]="newItem.materialId" (ngModelChange)="onPickInventoryForNew($event)" class="se-input">
                    <option value="">-- Custom / Unlinked Item --</option>
                    @for (m of data.materials(); track m.id) {
                      <option [value]="m.id">{{ m.name }} (Stock: {{ m.stockQty }} {{ m.unit }})</option>
                    }
                  </select>
                </div>
              }
              <div><label for="chk-cat" class="text-slate-300 font-semibold block mb-1">Category</label>
                <select id="chk-cat" [(ngModel)]="newItem.category" class="se-input">
                  <option value="Water Supply">Water Supply</option>
                  <option value="Drainage & Sewerage">Drainage &amp; Sewerage</option>
                  <option value="Sanitary Fixtures">Sanitary Fixtures</option>
                  <option value="Pumps & Tanks">Pumps &amp; Tanks</option>
                </select>
              </div>
              <div><label for="chk-name" class="text-slate-300 font-semibold block mb-1">Item Name (English) *</label><input id="chk-name" type="text" [(ngModel)]="newItem.name" class="se-input" /></div>
              <div><label for="chk-bname" class="text-slate-300 font-semibold block mb-1">Item Name (বাংলা) *</label><input id="chk-bname" type="text" [(ngModel)]="newItem.bengaliName" class="se-input" /></div>
              <div class="grid grid-cols-3 gap-2">
                <div><label for="chk-qty" class="text-slate-300 font-semibold block mb-1">Qty</label><input id="chk-qty" type="number" [(ngModel)]="newItem.qty" class="se-input font-mono" /></div>
                <div><label for="chk-unit" class="text-slate-300 font-semibold block mb-1">Unit</label><input id="chk-unit" type="text" [(ngModel)]="newItem.unit" class="se-input" /></div>
                <div><label for="chk-price" class="text-slate-300 font-semibold block mb-1">Unit Price (৳)</label><input id="chk-price" type="number" [(ngModel)]="newItem.unitPrice" class="se-input font-mono" /></div>
              </div>
            </div>
            <div class="flex justify-end gap-2">
              <button type="button" (click)="showAddModal.set(false)" class="se-btn-secondary text-xs">Cancel</button>
              <button type="button" (click)="saveNewItem()" class="se-btn-primary text-xs">Add to Checklist</button>
            </div>
          </div>
        </div>
      }

      <!-- Link Existing Row to Store Inventory Modal -->
      @if (linkTarget(); as target) {
        <div class="fixed inset-0 z-[400] bg-black/85 backdrop-blur-sm p-4 flex items-center justify-center">
          <div class="se-card w-full max-w-md p-5 space-y-4">
            <div class="flex items-center justify-between border-b border-[#d4af37]/15 pb-2">
              <div>
                <h3 class="text-sm font-bold text-slate-100">Link Inventory Item</h3>
                <p class="text-[11px] text-slate-400">{{ target.bengaliName }} ({{ target.name }})</p>
              </div>
              <button type="button" (click)="linkTarget.set(null)" class="text-slate-400" aria-label="Close link dialog"><mat-icon>close</mat-icon></button>
            </div>
            <div class="space-y-3 text-xs">
              <div>
                <label for="link-mat-select" class="text-slate-300 font-semibold block mb-1">Select Store Material</label>
                <select id="link-mat-select" [(ngModel)]="selectedLinkMaterialId" class="se-input">
                  <option value="">-- Unlink --</option>
                  @for (m of data.materials(); track m.id) {
                    <option [value]="m.id">{{ m.name }} · Stock: {{ m.stockQty }} {{ m.unit }} (Min: {{ m.minThreshold }})</option>
                  }
                </select>
              </div>
              @if (fb.canManageInventory()) {
                <div class="pt-2 border-t border-[#d4af37]/12 flex items-center justify-between gap-2">
                  <span class="text-slate-400">স্টোরে আইটেমটি না থাকলে সরাসরি যোগ করুন:</span>
                  <button type="button" (click)="createAndLinkStoreMaterial(target)" class="se-btn-secondary text-[11px] py-1.5 px-2.5 whitespace-nowrap">
                    + Add to Store
                  </button>
                </div>
              }
            </div>
            <div class="flex justify-end gap-2">
              <button type="button" (click)="linkTarget.set(null)" class="se-btn-secondary text-xs">Cancel</button>
              <button type="button" (click)="applyLink(target)" class="se-btn-primary text-xs">Save Link</button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class ErpChecklistComponent {
  private readonly platformId = inject(PLATFORM_ID);
  protected readonly data = inject(ErpDataService);
  protected readonly fb = inject(FirebaseService);
  private readonly notify = inject(NotificationService);

  openDoc = output<A4DocumentPayload>();
  navigate = output<string>();

  readonly items = signal<ChecklistItem[]>(this.loadInitialItems());
  protected searchTerm = '';
  protected categoryFilter = 'All';
  protected issueProjectId = '';
  protected readonly showAddModal = signal(false);
  protected readonly converting = signal(false);
  protected readonly exportingPdf = signal(false);
  protected readonly syncing = signal(false);
  protected readonly issuingStock = signal(false);
  protected readonly linkTarget = signal<ChecklistItem | null>(null);
  protected selectedLinkMaterialId = '';

  private readonly alertTimers = new Map<string, ReturnType<typeof setTimeout>>();
  private readonly lastAlertSignature = new Map<string, string>();
  private readonly sigStorageKey = 'se_checklist_signatures_v1';
  private readonly drawingState: Record<'manager' | 'receiver', boolean> = { manager: false, receiver: false };
  readonly drawingActive = signal<{ manager: boolean; receiver: boolean }>({ manager: false, receiver: false });

  readonly receiverRole = signal<'customer' | 'technician'>(this.loadSavedSignatures().receiverRole);
  readonly managerSig = signal<{ name: string; date: string; dataUrl: string }>(this.loadSavedSignatures().manager);
  readonly receiverSig = signal<{ name: string; date: string; dataUrl: string }>(this.loadSavedSignatures().receiver);

  protected newItem: Omit<ChecklistItem, 'id' | 'status'> = {
    category: 'Water Supply', name: '', bengaliName: '', qty: 1, unit: 'pcs', unitPrice: 500, materialId: '',
  };

  protected readonly selectedCount = computed(() => this.items().filter((i) => i.status === 'Selected').length);
  protected readonly totalEstimatedCost = computed(() =>
    this.items()
      .filter((i) => i.status === 'Selected')
      .reduce((sum, i) => sum + (Number(i.qty) || 0) * (Number(i.unitPrice) || 0), 0),
  );

  protected readonly filteredItems = computed(() => {
    const q = this.searchTerm.trim().toLowerCase();
    return this.items().filter((i) => {
      if (this.categoryFilter !== 'All' && i.category !== this.categoryFilter) return false;
      if (!q) return true;
      return `${i.name} ${i.bengaliName} ${i.category}`.toLowerCase().includes(q);
    });
  });

  protected readonly linkedCount = computed(() =>
    this.items().filter((i) => !!this.resolveLinkedMaterial(i)).length,
  );

  protected readonly unlinkedItems = computed(() =>
    this.items().filter((i) => !this.resolveLinkedMaterial(i)),
  );

  protected readonly lowStockAlerts = computed(() => {
    const list: { item: ChecklistItem; check: StockCheckResult }[] = [];
    for (const item of this.items()) {
      if (item.status !== 'Selected' && (Number(item.qty) || 0) <= 0) continue;
      const check = this.getStockCheck(item);
      if (check.level === 'low' || check.level === 'shortage') {
        list.push({ item, check });
      }
    }
    return list;
  });

  private loadInitialItems(): ChecklistItem[] {
    if (isPlatformBrowser(this.platformId)) {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as ChecklistItem[];
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch { /* ignore corrupted draft */ }
    }
    return DEFAULT_CHECKLIST_ITEMS.map((i) => ({ ...i }));
  }

  private saveDraft(list: ChecklistItem[]) {
    if (isPlatformBrowser(this.platformId)) {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); } catch { /* ignore quota */ }
    }
  }

  resolveLinkedMaterial(item: ChecklistItem): ErpMaterial | null {
    const mats = this.data.materials();
    if (mats.length === 0) return null;
    if (item.materialId) {
      const byId = mats.find((m) => m.id === item.materialId);
      if (byId) return byId;
    }
    if (item.sku) {
      const bySku = mats.find((m) => m.sku.toLowerCase() === item.sku!.toLowerCase());
      if (bySku) return bySku;
    }
    const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const targetName = norm(item.name);
    const exact = mats.find((m) => norm(m.name) === targetName);
    if (exact) return exact;

    const words = targetName.split(' ').filter((w) => w.length >= 2);
    if (words.length >= 2) {
      const partial = mats.find((m) => {
        const mn = norm(`${m.name} ${m.sizeSpec}`);
        const matches = words.filter((w) => mn.includes(w));
        return matches.length >= Math.min(3, words.length);
      });
      if (partial) return partial;
    }
    return null;
  }

  getStockCheck(item: ChecklistItem): StockCheckResult {
    const mat = this.resolveLinkedMaterial(item);
    if (!mat) {
      return {
        material: null,
        level: 'unlinked',
        currentStock: 0,
        minThreshold: 0,
        remainingAfter: 0,
        shortageBy: 0,
      };
    }
    const qty = Math.max(0, Number(item.qty) || 0);
    const stock = Math.max(0, Number(mat.stockQty) || 0);
    const min = Math.max(0, Number(mat.minThreshold) || 0);
    const remainingAfter = Math.max(0, stock - qty);
    const shortageBy = Math.max(0, qty - stock);

    let level: StockAlertLevel = 'ok';
    if (stock <= 0 || qty > stock) {
      level = 'shortage';
    } else if (stock <= min || remainingAfter <= min) {
      level = 'low';
    }

    return {
      material: mat,
      level,
      currentStock: stock,
      minThreshold: min,
      remainingAfter,
      shortageBy,
    };
  }

  onQuantityInput(item: ChecklistItem) {
    this.persistChanges();
    const existing = this.alertTimers.get(item.id);
    if (existing) clearTimeout(existing);

    const timer = setTimeout(() => {
      this.alertTimers.delete(item.id);
      this.checkAndNotifyLowStock(item);
    }, 350);
    this.alertTimers.set(item.id, timer);
  }

  private checkAndNotifyLowStock(item: ChecklistItem) {
    const check = this.getStockCheck(item);
    if (!check.material) return;
    const sig = `${check.level}:${item.qty}:${check.currentStock}`;
    if (this.lastAlertSignature.get(item.id) === sig) return;
    this.lastAlertSignature.set(item.id, sig);

    if (check.level === 'shortage') {
      this.notify.error(
        `স্টক ঘাটতি (${item.bengaliName}): চাহিদা ${item.qty} ${item.unit}, বর্তমান স্টক ${check.currentStock} ${item.unit} (ঘাটতি ${check.shortageBy} ${item.unit})।`,
      );
    } else if (check.level === 'low') {
      this.notify.warning(
        `লো-স্টক সতর্কতা (${item.bengaliName}): ব্যবহারের পর বাকি থাকবে ${check.remainingAfter} ${item.unit} (নূন্যতম সীমা: ${check.minThreshold} ${item.unit})।`,
      );
    }
  }

  toggleSelect(item: ChecklistItem) {
    this.items.update((prev) => {
      const next = prev.map((i) =>
        i.id === item.id
          ? ({ ...i, status: i.status === 'Selected' ? 'Pending' : 'Selected' } as ChecklistItem)
          : i,
      );
      this.saveDraft(next);
      return next;
    });
  }

  persistChanges() {
    const next = [...this.items()];
    this.items.set(next);
    this.saveDraft(next);
  }

  resetDefaults() {
    const next = DEFAULT_CHECKLIST_ITEMS.map((i) => ({ ...i }));
    this.items.set(next);
    this.saveDraft(next);
    this.lastAlertSignature.clear();
    this.notify.success('Default sanitary checklist restored.');
  }

  openAddModal() {
    this.newItem = { category: 'Water Supply', name: '', bengaliName: '', qty: 1, unit: 'pcs', unitPrice: 500, materialId: '' };
    this.showAddModal.set(true);
  }

  onPickInventoryForNew(materialId: string) {
    const mat = this.data.materials().find((m) => m.id === materialId);
    if (!mat) return;
    this.newItem.name = mat.name;
    this.newItem.bengaliName = this.newItem.bengaliName || mat.name;
    this.newItem.unit = mat.unit;
    this.newItem.unitPrice = mat.unitRate;
    this.newItem.sku = mat.sku;
  }

  saveNewItem() {
    if (!this.newItem.name.trim() || !this.newItem.bengaliName.trim()) {
      this.notify.warning('Please enter English and Bengali item names.');
      return;
    }
    const created: ChecklistItem = {
      id: `CHK-${Date.now().toString(36).toUpperCase()}`,
      ...this.newItem,
      status: 'Selected',
    };
    this.items.update((prev) => {
      const next = [created, ...prev];
      this.saveDraft(next);
      return next;
    });
    this.showAddModal.set(false);
    this.checkAndNotifyLowStock(created);
    this.notify.success('Checklist item added.');
  }

  openLinkModal(item: ChecklistItem) {
    const resolved = this.resolveLinkedMaterial(item);
    this.selectedLinkMaterialId = resolved?.id || item.materialId || '';
    this.linkTarget.set(item);
  }

  applyLink(target: ChecklistItem) {
    const mat = this.data.materials().find((m) => m.id === this.selectedLinkMaterialId);
    this.items.update((prev) => {
      const next = prev.map((i) =>
        i.id === target.id ? { ...i, materialId: mat?.id || '', sku: mat?.sku || i.sku } : i,
      );
      this.saveDraft(next);
      return next;
    });
    this.linkTarget.set(null);
    if (mat) {
      const updated = this.items().find((i) => i.id === target.id);
      if (updated) this.checkAndNotifyLowStock(updated);
      this.notify.success(`Linked to "${mat.name}" (Stock: ${mat.stockQty} ${mat.unit}).`);
    }
  }

  async createAndLinkStoreMaterial(target: ChecklistItem) {
    try {
      const id = await this.data.saveMaterial({
        sku: target.sku || `SE-${target.id}`,
        name: target.name,
        category: target.category,
        sizeSpec: '',
        unit: target.unit,
        stockQty: target.defaultStock ?? Math.max(target.qty * 2, 20),
        minThreshold: target.defaultMinThreshold ?? Math.max(Math.ceil(target.qty * 0.4), 5),
        unitRate: target.unitPrice,
        supplierId: '',
        supplierName: '',
      });
      this.selectedLinkMaterialId = id;
      this.applyLink(target);
    } catch {
      this.notify.error('Could not create material in inventory.');
    }
  }

  async syncUnlinkedToInventory() {
    const unlinked = this.unlinkedItems();
    if (unlinked.length === 0) return;
    this.syncing.set(true);
    try {
      const count = await this.data.batchSeedMaterials(
        unlinked.map((i) => ({
          sku: i.sku || `SE-${i.id}`,
          name: i.name,
          category: i.category,
          sizeSpec: '',
          unit: i.unit,
          stockQty: i.defaultStock ?? Math.max(i.qty * 2, 20),
          minThreshold: i.defaultMinThreshold ?? Math.max(Math.ceil(i.qty * 0.4), 5),
          unitRate: i.unitPrice,
        })),
      );
      this.notify.success(`${count} টি আইটেম স্টোর ইনভেন্টরিতে যুক্ত ও সিঙ্ক হয়েছে!`);
    } catch {
      this.notify.error('ইনভেন্টরি সিঙ্ক করা যায়নি।');
    } finally {
      this.syncing.set(false);
    }
  }

  async issueSelectedFromInventory() {
    const entries: { material: ErpMaterial; quantity: number; projectId?: string; projectName?: string; note?: string }[] = [];
    const proj = this.data.projects().find((p) => p.id === this.issueProjectId);

    for (const item of this.items()) {
      if (item.status !== 'Selected' || (Number(item.qty) || 0) <= 0) continue;
      const mat = this.resolveLinkedMaterial(item);
      if (mat) {
        entries.push({
          material: mat,
          quantity: Number(item.qty) || 0,
          projectId: proj?.id || '',
          projectName: proj?.name || 'General Store',
          note: `Finishing checklist issue (${item.bengaliName})`,
        });
      }
    }

    if (entries.length === 0) {
      this.notify.warning('ইস্যু করার মতো কোনো লিংককৃত নির্বাচিত আইটেম নেই।');
      return;
    }

    this.issuingStock.set(true);
    try {
      await this.data.batchIssueMaterials(entries);
      this.notify.success(`${entries.length} টি ফিনিশিং আইটেম স্টোর থেকে ইস্যু ও স্টক আপডেট হয়েছে।`);
    } catch {
      this.notify.error('স্টক ইস্যু করা যায়নি।');
    } finally {
      this.issuingStock.set(false);
    }
  }

  async generateLowStockPo() {
    const alerts = this.lowStockAlerts();
    if (alerts.length === 0) return;
    const rows = alerts.map(({ item, check }) => {
      const reorderQty = Math.max(check.shortageBy + check.minThreshold, check.minThreshold * 2 - check.currentStock, item.qty);
      const rate = check.material?.unitRate ?? item.unitPrice;
      return {
        label: `${item.bengaliName} (${item.name})`,
        category: item.category,
        qty: reorderQty,
        unit: item.unit,
        rate,
        total: Math.round(reorderQty * rate),
      };
    });
    const total = rows.reduce((s, r) => s + r.total, 0);
    const refNo = `SE-PO-${Date.now().toString().slice(-6)}`;
    try {
      const issued = await this.data.issueOfficialDocument({
        refNo,
        docType: 'Material Purchase Order',
        title: 'Finishing Materials Replenishment PO',
        partyName: 'Approved Sanitary & Pipe Suppliers',
        amount: total,
        status: 'Issued',
      });
      const s = this.data.settings();
      this.openDoc.emit({
        refNo: issued.refNo,
        docType: 'Material Purchase Order',
        title: issued.title,
        issuedAt: issued.issuedAt,
        status: issued.status,
        checksum: issued.checksum,
        rows,
        grandTotal: total,
        companyName: s.companyName,
        companyAddress: s.address,
        companyPhone: s.phone,
        companyEmail: s.email,
      });
    } catch {
      this.notify.error('Could not generate Purchase Order.');
    }
  }

  removeItem(id: string) {
    this.items.update((prev) => {
      const next = prev.filter((i) => i.id !== id);
      this.saveDraft(next);
      return next;
    });
    this.notify.success('Item removed.');
  }

  async convertToQuotation() {
    const selected = this.items().filter((i) => i.status === 'Selected');
    if (selected.length === 0) {
      this.notify.warning('Please select at least one item.');
      return;
    }
    this.converting.set(true);
    try {
      const s = this.data.settings();
      const validDate = new Date();
      validDate.setDate(validDate.getDate() + (s.quotationValidityDays || 15));
      const lineItems = selected.map((i) => ({
        description: `${i.name} (${i.bengaliName})`,
        category: i.category,
        unit: i.unit,
        quantity: Number(i.qty) || 0,
        unitRate: Number(i.unitPrice) || 0,
      }));
      const subtotal = lineItems.reduce((sum, l) => sum + l.quantity * l.unitRate, 0);
      await this.data.saveQuotation({
        refNo: `SE-Q-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`,
        revision: 1,
        title: `Sanitary & Plumbing Estimate (${selected.length} items)`,
        customerName: 'Valued Client (Update Name)',
        customerPhone: '',
        customerAddress: '',
        projectId: '',
        projectName: '',
        items: lineItems,
        laborCharge: 0,
        transportCharge: 0,
        additionalExpense: 0,
        discount: 0,
        vatPercent: s.defaultVatPercent || 0,
        grandTotal: subtotal,
        advanceAmount: 0,
        paymentTerms: '50% advance with work order, 50% upon handover & pressure test certification.',
        validUntil: validDate.toISOString().slice(0, 10),
        status: 'Draft',
        notes: 'Converted directly from Sanitary Checklist Estimator.',
      });
      this.notify.success('Draft quotation created from checklist! Opening Quotations...');
      this.navigate.emit('quotations');
    } catch {
      this.notify.error('Could not create quotation draft.');
    } finally {
      this.converting.set(false);
    }
  }

  async exportExcel() {
    try {
      const XLSX = await import('xlsx');
      const list = this.items();
      const dataRows = list.map((i, idx) => {
        const stk = this.getStockCheck(i);
        return {
          '#': idx + 1,
          'Category': i.category,
          'Item Name (English)': i.name,
          'Item Name (বাংলা)': i.bengaliName,
          'Current Stock': stk.material ? stk.currentStock : 'Unlinked',
          'Quantity': i.qty,
          'Unit': i.unit,
          'Unit Price (BDT)': i.unitPrice,
          'Total Price (BDT)': { t: 'n', f: `F${idx + 2}*H${idx + 2}`, v: (Number(i.qty) || 0) * (Number(i.unitPrice) || 0) },
          'Stock Status': stk.level === 'shortage' ? 'Shortage' : stk.level === 'low' ? 'Low Stock' : stk.level === 'ok' ? 'In Stock' : 'Unlinked',
          'Status': i.status,
        };
      });

      const ws = XLSX.utils.json_to_sheet(dataRows);
      const lastDataRow = list.length + 1;
      const totalRowIndex = lastDataRow + 1;
      const grandSum = list.reduce((sum, i) => sum + (Number(i.qty) || 0) * (Number(i.unitPrice) || 0), 0);

      XLSX.utils.sheet_add_aoa(
        ws,
        [['', '', '', '', '', '', '', 'GRAND TOTAL (=SUM):', { t: 'n', f: `SUM(I2:I${lastDataRow})`, v: grandSum }, '', '']],
        { origin: `A${totalRowIndex}` },
      );

      ws['!cols'] = [
        { wch: 5 },
        { wch: 22 },
        { wch: 36 },
        { wch: 28 },
        { wch: 14 },
        { wch: 10 },
        { wch: 8 },
        { wch: 16 },
        { wch: 20 },
        { wch: 14 },
        { wch: 12 },
      ];

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Sanitary Checklist');
      XLSX.writeFile(wb, `sohel-enterprise-checklist-${new Date().toISOString().slice(0, 10)}.xlsx`);
      this.notify.success('Editable Excel with stock status & active =SUM formulas exported!');
    } catch {
      this.notify.error('Excel export failed.');
    }
  }

  private async buildChecklistPayload(): Promise<A4DocumentPayload> {
    const all = this.items();
    const selected = all.filter((i) => i.status === 'Selected');
    const total = selected.reduce((sum, i) => sum + (Number(i.qty) || 0) * (Number(i.unitPrice) || 0), 0);
    const refNo = `SE-CHK-${Date.now().toString().slice(-6)}`;
    const issued = await this.data.issueOfficialDocument({
      refNo,
      docType: 'Project Report',
      title: 'স্যানিটারি ও প্লাম্বিং ফিনিশিং চেকলিস্ট এবং প্রাক্কলন',
      partyName: 'সম্মানিত সাইট মালিক ও সুপারভাইজার',
      amount: total,
      status: 'Approved',
    });
    const s = this.data.settings();
    return {
      refNo: issued.refNo,
      docType: 'Project Report',
      title: 'স্যানিটারি ও প্লাম্বিং ফিনিশিং চেকলিস্ট এবং প্রাক্কলন',
      issuedAt: issued.issuedAt,
      status: issued.status,
      checksum: issued.checksum,
      language: 'bn',
      isChecklist: true,
      partyName: 'সম্মানিত সাইট মালিক ও সুপারভাইজার',
      partyAddress: 'সাইট লোকেশন · ফরিদপুর সদর',
      ownerName: 'মোঃ সোহেল রানা',
      ownerTitle: 'প্রোপাইটার · Proprietor',
      notes: 'এই চেকলিস্ট অনুযায়ী সাইটে সমস্ত স্যানিটারি ফিটিংস ও পাইপলাইন প্রেশার টেস্টের মাধ্যমে সম্পন্ন করা হবে।',
      rows: all.map((i) => {
        const stk = this.getStockCheck(i);
        let stockRemark = i.status === 'Selected' ? 'অনুমোদিত / বাছাইকৃত' : 'যাচাই বাকি';
        if (stk.level === 'shortage') stockRemark = `স্টক ঘাটতি (${stk.shortageBy} ${i.unit})`;
        else if (stk.level === 'low') stockRemark = `লো-স্টক (বাকি ${stk.remainingAfter})`;
        else if (stk.level === 'ok') stockRemark = `পর্যাপ্ত স্টক (${stk.currentStock})`;
        return {
          label: `${i.bengaliName} (${i.name})`,
          category: i.category,
          qty: i.qty,
          unit: i.unit,
          rate: i.unitPrice,
          total: (Number(i.qty) || 0) * (Number(i.unitPrice) || 0),
          checkStatus: i.status,
          remarks: stockRemark,
        };
      }),
      subtotal: total,
      grandTotal: total,
      deliverySignatures: {
        storeManager: {
          name: this.managerSig().name.trim(),
          roleLabel: 'স্টোর ম্যানেজার (Store Manager)',
          date: this.managerSig().date,
          dataUrl: this.managerSig().dataUrl,
        },
        receiver: {
          name: this.receiverSig().name.trim(),
          roleLabel:
            this.receiverRole() === 'customer'
              ? 'গ্রাহক / গ্রহণকারী (Customer)'
              : 'টেকনিশিয়ান / গ্রহণকারী (Technician)',
          date: this.receiverSig().date,
          dataUrl: this.receiverSig().dataUrl,
        },
      },
      companyName: s.companyName || 'মেসার্স সোহেল এন্টারপ্রাইজ',
      companyAddress: s.address || 'ফরিদপুর সদর উপজেলা, ফরিদপুর, বাংলাদেশ',
      companyPhone: s.phone || '+880 1721-645608',
      companyEmail: s.email || 'connect.info@gmail.com',
    };
  }

  private loadSavedSignatures(): {
    receiverRole: 'customer' | 'technician';
    manager: { name: string; date: string; dataUrl: string };
    receiver: { name: string; date: string; dataUrl: string };
  } {
    const today = new Date().toISOString().slice(0, 10);
    const fallback: {
      receiverRole: 'customer' | 'technician';
      manager: { name: string; date: string; dataUrl: string };
      receiver: { name: string; date: string; dataUrl: string };
    } = {
      receiverRole: 'customer',
      manager: { name: '', date: today, dataUrl: '' },
      receiver: { name: '', date: today, dataUrl: '' },
    };
    if (!isPlatformBrowser(this.platformId)) return fallback;
    try {
      const raw = localStorage.getItem(this.sigStorageKey);
      if (!raw) return fallback;
      const p = JSON.parse(raw) as Partial<typeof fallback>;
      return {
        receiverRole: p.receiverRole === 'technician' ? 'technician' : 'customer',
        manager: {
          name: String(p.manager?.name || ''),
          date: String(p.manager?.date || today),
          dataUrl: String(p.manager?.dataUrl || ''),
        },
        receiver: {
          name: String(p.receiver?.name || ''),
          date: String(p.receiver?.date || today),
          dataUrl: String(p.receiver?.dataUrl || ''),
        },
      };
    } catch {
      return fallback;
    }
  }

  private persistSignatures() {
    if (!isPlatformBrowser(this.platformId)) return;
    try {
      localStorage.setItem(
        this.sigStorageKey,
        JSON.stringify({
          receiverRole: this.receiverRole(),
          manager: this.managerSig(),
          receiver: this.receiverSig(),
        }),
      );
    } catch {
      /* ignore quota */
    }
  }

  setReceiverRole(role: 'customer' | 'technician') {
    this.receiverRole.set(role);
    this.persistSignatures();
  }

  updateSigMeta(which: 'manager' | 'receiver', field: 'name' | 'date', value: string) {
    if (which === 'manager') {
      this.managerSig.update((s) => ({ ...s, [field]: value }));
    } else {
      this.receiverSig.update((s) => ({ ...s, [field]: value }));
    }
    this.persistSignatures();
  }

  private getCanvasPoint(ev: PointerEvent, canvas: HTMLCanvasElement): { x: number; y: number } {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / Math.max(1, rect.width)) * canvas.width,
      y: ((ev.clientY - rect.top) / Math.max(1, rect.height)) * canvas.height,
    };
  }

  startDraw(which: 'manager' | 'receiver', ev: PointerEvent, canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.setPointerCapture?.(ev.pointerId);
    const saved = which === 'manager' ? this.managerSig().dataUrl : this.receiverSig().dataUrl;
    if (saved && !this.drawingState[which]) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    this.drawingState[which] = true;
    this.drawingActive.update((s) => ({ ...s, [which]: true }));
    const pt = this.getCanvasPoint(ev, canvas);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
  }

  drawStroke(which: 'manager' | 'receiver', ev: PointerEvent, canvas: HTMLCanvasElement) {
    if (!this.drawingState[which]) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const pt = this.getCanvasPoint(ev, canvas);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  }

  endDraw(which: 'manager' | 'receiver', canvas: HTMLCanvasElement) {
    if (!this.drawingState[which]) return;
    this.drawingState[which] = false;
    this.drawingActive.update((s) => ({ ...s, [which]: false }));
    const dataUrl = canvas.toDataURL('image/png');
    if (which === 'manager') {
      this.managerSig.update((s) => ({ ...s, dataUrl }));
    } else {
      this.receiverSig.update((s) => ({ ...s, dataUrl }));
    }
    this.persistSignatures();
  }

  clearSignature(which: 'manager' | 'receiver', canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
    if (which === 'manager') {
      this.managerSig.update((s) => ({ ...s, dataUrl: '' }));
    } else {
      this.receiverSig.update((s) => ({ ...s, dataUrl: '' }));
    }
    this.persistSignatures();
  }

  resetDeliverySignatures() {
    const today = new Date().toISOString().slice(0, 10);
    this.managerSig.set({ name: '', date: today, dataUrl: '' });
    this.receiverSig.set({ name: '', date: today, dataUrl: '' });
    if (isPlatformBrowser(this.platformId)) {
      document.querySelectorAll<HTMLCanvasElement>('section[aria-label="Delivery digital signatures"] canvas').forEach((c) => {
        c.getContext('2d')?.clearRect(0, 0, c.width, c.height);
      });
    }
    this.persistSignatures();
    this.notify.success('Delivery signatures cleared.');
  }

  async exportAutoPdf() {
    if (this.items().length === 0) {
      this.notify.warning('চেকলিস্টে কোনো মালামাল নেই।');
      return;
    }
    this.exportingPdf.set(true);
    try {
      const payload = await this.buildChecklistPayload();
      await exportChecklistSheetToA4Pdf(payload, { language: 'bn' });
      this.notify.success(`উচ্চ-রেজল্যুশন A4 PDF (${payload.refNo}) ওয়াটারমার্ক ও QR কোডসহ ডাউনলোড হয়েছে।`);
    } catch {
      this.notify.error('স্বয়ংক্রিয় A4 PDF তৈরি করা যায়নি।');
    } finally {
      this.exportingPdf.set(false);
    }
  }

  async emitChecklistDoc() {
    if (this.items().length === 0) {
      this.notify.warning('চেকলিস্টে কোনো মালামাল নেই।');
      return;
    }
    try {
      const payload = await this.buildChecklistPayload();
      this.openDoc.emit(payload);
      this.notify.success('স্যানিটারি ফিনিশিং চেকলিস্ট এ-৪ প্রিভিউ প্রস্তুত।');
    } catch {
      this.notify.error('চেকলিস্ট এ-৪ প্রিভিউ তৈরি করা যায়নি।');
    }
  }
}
