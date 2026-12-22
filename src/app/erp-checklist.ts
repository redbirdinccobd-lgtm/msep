import { ChangeDetectionStrategy, Component, inject, output, signal, computed, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ErpDataService } from './erp-data.service';
import { FirebaseService } from './firebase.service';
import { NotificationService } from './notification.service';
import { A4DocumentPayload } from './document-engine';

export interface ChecklistItem {
  id: string;
  category: string;
  name: string;
  bengaliName: string;
  qty: number;
  unit: string;
  unitPrice: number;
  notes?: string;
  status: 'Selected' | 'Pending' | 'Installed';
}

const STORAGE_KEY = 'se_sanitary_checklist_v2';

const DEFAULT_CHECKLIST_ITEMS: ChecklistItem[] = [
  { id: 'CHK-101', category: 'Water Supply', name: 'uPVC Pipe 1/2 inch (Pressure Rated)', bengaliName: 'ইউপিভিসি পাইপ ১/২ ইঞ্চি', qty: 150, unit: 'ft', unitPrice: 65, status: 'Selected' },
  { id: 'CHK-102', category: 'Water Supply', name: 'CPVC Pipe 3/4 inch (Hot & Cold)', bengaliName: 'সিপিভিসি পাইপ ৩/৪ ইঞ্চি', qty: 120, unit: 'ft', unitPrice: 95, status: 'Selected' },
  { id: 'CHK-103', category: 'Water Supply', name: 'CPVC Pipe 1 inch', bengaliName: 'সিপিভিসি পাইপ ১ ইঞ্চি', qty: 80, unit: 'ft', unitPrice: 140, status: 'Selected' },
  { id: 'CHK-104', category: 'Water Supply', name: 'Brass Ball Valve 1 inch', bengaliName: 'ব্রাস বল ভালভ ১ ইঞ্চি', qty: 6, unit: 'pcs', unitPrice: 450, status: 'Selected' },
  { id: 'CHK-105', category: 'Water Supply', name: 'Fittings & Connectors (Elbow/Tee/Socket)', bengaliName: 'এলবো, টি ও সকেট ফিটিংস', qty: 45, unit: 'pcs', unitPrice: 55, status: 'Selected' },
  { id: 'CHK-201', category: 'Drainage & Sewerage', name: 'SWR Pipe 4 inch (Heavy Grade)', bengaliName: 'এসডব্লিউআর পাইপ ৪ ইঞ্চি', qty: 100, unit: 'ft', unitPrice: 210, status: 'Selected' },
  { id: 'CHK-202', category: 'Drainage & Sewerage', name: 'SWR Pipe 2 inch', bengaliName: 'এসডব্লিউআর পাইপ ২ ইঞ্চি', qty: 90, unit: 'ft', unitPrice: 110, status: 'Selected' },
  { id: 'CHK-203', category: 'Drainage & Sewerage', name: 'Floor Trap with Stainless Steel Grating', bengaliName: 'ফ্লোর ট্র্যাপ ও এসএস জালি', qty: 8, unit: 'pcs', unitPrice: 380, status: 'Selected' },
  { id: 'CHK-204', category: 'Drainage & Sewerage', name: 'Inspection Chamber Cover & Frame', bengaliName: 'ইন্সপেকশন চেম্বার কভার', qty: 3, unit: 'set', unitPrice: 1200, status: 'Selected' },
  { id: 'CHK-301', category: 'Sanitary Fixtures', name: 'One-Piece Ceramic Commode (Luxury Set)', bengaliName: 'ওয়ান পিস কম্বোড সেট', qty: 3, unit: 'set', unitPrice: 14500, status: 'Selected' },
  { id: 'CHK-302', category: 'Sanitary Fixtures', name: 'Wall-Hung Basin with Pillar Tap', bengaliName: 'বেসিন ও পিলার ট্যাপ', qty: 4, unit: 'set', unitPrice: 3800, status: 'Selected' },
  { id: 'CHK-303', category: 'Sanitary Fixtures', name: 'Concealed Shower Mixer with Rain Head', bengaliName: 'কনসিলড শাওয়ার মিক্সার', qty: 3, unit: 'set', unitPrice: 6500, status: 'Selected' },
  { id: 'CHK-304', category: 'Sanitary Fixtures', name: 'Angle Stop Cock & Flexible Hose', bengaliName: 'এঙ্গেল স্টপ কক ও হোসপাইপ', qty: 12, unit: 'set', unitPrice: 450, status: 'Selected' },
  { id: 'CHK-401', category: 'Pumps & Tanks', name: 'Multi-stage Booster Water Pump (1.5 HP)', bengaliName: 'বুস্টার ওয়াটার পাম্প ১.৫ এইচপি', qty: 1, unit: 'pcs', unitPrice: 18500, status: 'Selected' },
  { id: 'CHK-402', category: 'Pumps & Tanks', name: 'Overhead Poly Water Tank 1000L', bengaliName: 'ওভারহেড পানির ট্যাংক ১০০০ লিটার', qty: 2, unit: 'pcs', unitPrice: 9200, status: 'Selected' },
  { id: 'CHK-403', category: 'Pumps & Tanks', name: 'Automatic Water Level Controller', bengaliName: 'অটোমেটিক ওয়াটার লেভেল কন্ট্রোলার', qty: 1, unit: 'set', unitPrice: 2500, status: 'Selected' },
];

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-erp-checklist',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-lg sm:text-xl font-extrabold text-slate-100">স্যানিটারি ও প্লাম্বিং চেকলিস্ট</h2>
          <p class="text-xs text-slate-400">Unit Price × Qty ফর্মুলা, এক্সেল (=SUM) ও A4 PDF এক্সপোর্ট এবং এক ক্লিকে কোটেশনে রূপান্তর</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button type="button" (click)="convertToQuotation()" [disabled]="converting() || selectedCount() === 0" class="se-btn-secondary min-h-[42px] text-xs py-2 px-3">
            <mat-icon class="!text-base text-[#f4dc82]">request_quote</mat-icon>
            <span>{{ converting() ? 'তৈরি হচ্ছে...' : 'কোটেশন তৈরি' }}</span>
          </button>
          <button type="button" (click)="exportExcel()" class="se-btn-secondary min-h-[42px] text-xs py-2 px-3">
            <mat-icon class="!text-base text-emerald-400">table_chart</mat-icon>
            <span>Excel (.xlsx)</span>
          </button>
          <button type="button" (click)="emitChecklistDoc()" class="se-btn-primary min-h-[42px] text-xs py-2 px-3.5">
            <mat-icon class="!text-base">print</mat-icon>
            <span>A4 PDF</span>
          </button>
        </div>
      </div>

      <!-- Summary Cards -->
      <div class="grid grid-cols-3 gap-2.5 sm:gap-4">
        <div class="se-card p-3 sm:p-4 space-y-0.5">
          <p class="text-[10px] sm:text-[11px] uppercase text-slate-400">মোট আইটেম</p>
          <p class="text-lg sm:text-xl font-mono font-extrabold text-slate-100 tabular-nums">{{ items().length }}</p>
        </div>
        <div class="se-card p-3 sm:p-4 space-y-0.5">
          <p class="text-[10px] sm:text-[11px] uppercase text-slate-400">নির্বাচিত</p>
          <p class="text-lg sm:text-xl font-mono font-extrabold text-[#f4dc82] tabular-nums">{{ selectedCount() }}</p>
        </div>
        <div class="se-card p-3 sm:p-4 space-y-0.5 border-[#d4af37]/35 bg-[#12161e]">
          <p class="text-[10px] sm:text-[11px] uppercase text-slate-400">মোট আনুমানিক</p>
          <p class="text-lg sm:text-xl font-mono font-extrabold text-emerald-300 tabular-nums">৳{{ totalEstimatedCost() | number:'1.0-0' }}</p>
        </div>
      </div>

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
          <button type="button" (click)="resetDefaults()" class="se-btn-secondary text-xs py-2 px-3">রিসেট</button>
          @if (fb.canManageInventory()) {
            <button type="button" (click)="openAddModal()" class="se-btn-primary text-xs py-2 px-3">+ নতুন আইটেম</button>
          }
        </div>
      </div>

      <!-- Mobile Touch-Friendly Cards -->
      <div class="md:hidden space-y-2.5">
        @for (item of filteredItems(); track item.id) {
          <div class="se-card p-3.5 space-y-3" [class]="item.status === 'Selected' ? 'border-[#d4af37]/35' : 'opacity-70'">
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
                <p class="text-[10px] text-[#f4dc82] mt-0.5">{{ item.category }}</p>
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
                <input [id]="'mqty-' + item.id" type="number" min="0" [(ngModel)]="item.qty" (ngModelChange)="persistChanges()" class="se-input py-1.5 px-2 text-xs font-mono text-right" />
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
        <table class="w-full text-left text-xs min-w-[780px]">
          <thead>
            <tr class="border-b border-[#d4af37]/20 bg-[#080e1a] text-[11px] uppercase text-slate-400">
              <th class="py-3 px-3 w-12 text-center">✓</th>
              <th class="py-3 px-4">Item Name (English / বাংলা)</th>
              <th class="py-3 px-3">Category</th>
              <th class="py-3 px-3 text-right">Qty</th>
              <th class="py-3 px-3">Unit</th>
              <th class="py-3 px-3 text-right">Unit Price (৳)</th>
              <th class="py-3 px-3 text-right">Total Price (=Qty×Rate)</th>
              @if (fb.canManageInventory()) {
                <th class="py-3 px-3 text-right">Actions</th>
              }
            </tr>
          </thead>
          <tbody>
            @for (item of filteredItems(); track item.id) {
              <tr class="border-b border-[#d4af37]/10 hover:bg-[#131c30]/60 transition-colors">
                <td class="py-3 px-3 text-center">
                  <input type="checkbox" [checked]="item.status === 'Selected'" (change)="toggleSelect(item)" class="accent-[#d4af37] w-4 h-4 rounded" [attr.aria-label]="'Select ' + item.name" />
                </td>
                <td class="py-3 px-4">
                  <p class="font-semibold text-slate-100">{{ item.name }}</p>
                  <p class="text-[11px] text-[#f4dc82] font-medium">{{ item.bengaliName }}</p>
                </td>
                <td class="py-3 px-3 text-slate-300">{{ item.category }}</td>
                <td class="py-3 px-3 text-right font-mono">
                  <input type="number" min="0" [(ngModel)]="item.qty" (ngModelChange)="persistChanges()" class="se-input w-20 py-1 px-2 text-xs font-mono text-right" [attr.aria-label]="'Quantity for ' + item.name" />
                </td>
                <td class="py-3 px-3 text-slate-400">{{ item.unit }}</td>
                <td class="py-3 px-3 text-right font-mono">
                  <input type="number" min="0" [(ngModel)]="item.unitPrice" (ngModelChange)="persistChanges()" class="se-input w-24 py-1 px-2 text-xs font-mono text-right" [attr.aria-label]="'Unit price for ' + item.name" />
                </td>
                <td class="py-3 px-3 text-right font-mono font-bold text-slate-100 tabular-nums">
                  ৳{{ (item.qty * item.unitPrice) | number:'1.0-0' }}
                </td>
                @if (fb.canManageInventory()) {
                  <td class="py-3 px-3 text-right">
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
              <td colspan="6" class="py-3 px-4 text-right text-slate-200">Selected Grand Total (=SUM):</td>
              <td class="py-3 px-3 text-right font-mono text-[#f4dc82] tabular-nums">৳{{ totalEstimatedCost() | number:'1.0-0' }}</td>
              @if (fb.canManageInventory()) { <td></td> }
            </tr>
          </tfoot>
        </table>
      </div>

      @if (showAddModal()) {
        <div class="fixed inset-0 z-[400] bg-black/85 backdrop-blur-sm p-4 flex items-center justify-center">
          <div class="se-card w-full max-w-md p-5 space-y-4">
            <h3 class="text-base font-bold text-slate-100">নতুন আইটেম যোগ করুন</h3>
            <div class="space-y-3 text-xs">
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
  protected readonly showAddModal = signal(false);
  protected readonly converting = signal(false);

  protected newItem: Omit<ChecklistItem, 'id' | 'status'> = {
    category: 'Water Supply', name: '', bengaliName: '', qty: 1, unit: 'pcs', unitPrice: 500,
  };

  protected readonly selectedCount = computed(() => this.items().filter((i) => i.status === 'Selected').length);
  protected readonly totalEstimatedCost = computed(() => this.items().filter((i) => i.status === 'Selected').reduce((sum, i) => sum + (Number(i.qty) || 0) * (Number(i.unitPrice) || 0), 0));

  protected readonly filteredItems = computed(() => {
    const q = this.searchTerm.trim().toLowerCase();
    return this.items().filter((i) => {
      if (this.categoryFilter !== 'All' && i.category !== this.categoryFilter) return false;
      if (!q) return true;
      return `${i.name} ${i.bengaliName} ${i.category}`.toLowerCase().includes(q);
    });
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

  toggleSelect(item: ChecklistItem) {
    this.items.update((prev) => {
      const next = prev.map((i) => i.id === item.id ? { ...i, status: i.status === 'Selected' ? 'Pending' : 'Selected' } as ChecklistItem : i);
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
    this.notify.success('Default sanitary checklist restored.');
  }

  openAddModal() {
    this.newItem = { category: 'Water Supply', name: '', bengaliName: '', qty: 1, unit: 'pcs', unitPrice: 500 };
    this.showAddModal.set(true);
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
    this.notify.success('Checklist item added.');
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
      const dataRows = list.map((i, idx) => ({
        '#': idx + 1,
        'Category': i.category,
        'Item Name (English)': i.name,
        'Item Name (বাংলা)': i.bengaliName,
        'Quantity': i.qty,
        'Unit': i.unit,
        'Unit Price (BDT)': i.unitPrice,
        'Total Price (BDT)': { t: 'n', f: `E${idx + 2}*G${idx + 2}`, v: (Number(i.qty) || 0) * (Number(i.unitPrice) || 0) },
        'Status': i.status,
      }));

      const ws = XLSX.utils.json_to_sheet(dataRows);
      const lastDataRow = list.length + 1;
      const totalRowIndex = lastDataRow + 1;
      const grandSum = list.reduce((sum, i) => sum + (Number(i.qty) || 0) * (Number(i.unitPrice) || 0), 0);

      XLSX.utils.sheet_add_aoa(
        ws,
        [['', '', '', '', '', '', 'GRAND TOTAL (=SUM):', { t: 'n', f: `SUM(H2:H${lastDataRow})`, v: grandSum }, '']],
        { origin: `A${totalRowIndex}` },
      );

      ws['!cols'] = [
        { wch: 5 },
        { wch: 22 },
        { wch: 36 },
        { wch: 28 },
        { wch: 10 },
        { wch: 8 },
        { wch: 16 },
        { wch: 20 },
        { wch: 12 },
      ];

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Sanitary Checklist');
      XLSX.writeFile(wb, `sohel-enterprise-checklist-${new Date().toISOString().slice(0, 10)}.xlsx`);
      this.notify.success('Editable Excel with active =SUM formulas exported!');
    } catch {
      this.notify.error('Excel export failed.');
    }
  }

  async emitChecklistDoc() {
    const all = this.items();
    const selected = all.filter((i) => i.status === 'Selected');
    if (all.length === 0) {
      this.notify.warning('চেকলিস্টে কোনো মালামাল নেই।');
      return;
    }
    const total = selected.reduce((sum, i) => sum + (Number(i.qty) || 0) * (Number(i.unitPrice) || 0), 0);
    const refNo = `SE-CHK-${Date.now().toString().slice(-6)}`;
    try {
      const issued = await this.data.issueOfficialDocument({
        refNo,
        docType: 'Project Report',
        title: 'স্যানিটারি ও প্লাম্বিং ফিনিশিং চেকলিস্ট এবং প্রাক্কলন',
        partyName: 'সম্মানিত সাইট মালিক ও সুপারভাইজার',
        amount: total,
        status: 'Approved',
      });
      const s = this.data.settings();
      this.openDoc.emit({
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
        rows: all.map((i) => ({
          label: `${i.bengaliName} (${i.name})`,
          category: i.category,
          qty: i.qty,
          unit: i.unit,
          rate: i.unitPrice,
          total: (Number(i.qty) || 0) * (Number(i.unitPrice) || 0),
          checkStatus: i.status,
          remarks: i.status === 'Selected' ? 'অনুমোদিত / বাছাইকৃত' : 'যাচাই বাকি',
        })),
        subtotal: total,
        grandTotal: total,
        companyName: s.companyName || 'মেসার্স সোহেল এন্টারপ্রাইজ',
        companyAddress: s.address || 'ফরিদপুর সদর উপজেলা, ফরিদপুর, বাংলাদেশ',
        companyPhone: s.phone || '+880 1721-645608',
        companyEmail: s.email || 'connect.info@gmail.com',
      });
      this.notify.success('স্যানিটারি ফিনিশিং চেকলিস্ট এ-৪ প্রিভিউ প্রস্তুত।');
    } catch {
      this.notify.error('চেকলিস্ট এ-৪ প্রিভিউ তৈরি করা যায়নি।');
    }
  }
}
