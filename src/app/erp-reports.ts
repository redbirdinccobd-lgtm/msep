import { ChangeDetectionStrategy, Component, inject, output, signal, computed, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ErpDataService } from './erp-data.service';
import { FirebaseService } from './firebase.service';
import { NotificationService } from './notification.service';
import { A4DocumentPayload } from './document-engine';

interface SiteProfitRow {
  id: string;
  name: string;
  income: number;
  expense: number;
  profit: number;
  marginPct: number;
  budget: number;
  spent: number;
}

interface MonthlyBar {
  month: string;
  income: number;
  expense: number;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-erp-reports',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="space-y-5">
      <!-- Header -->
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-xl font-extrabold text-slate-100">
            {{ isBn() ? 'বিশ্লেষণ, লাভ-ক্ষতি চার্ট ও রিপোর্ট' : 'Profit Analytics, Charts & Reports' }}
          </h2>
          <p class="text-xs text-slate-400">
            {{ isBn()
              ? 'তারিখ অনুযায়ী সাইটভিত্তিক লাভ-ক্ষতি, মাসিক আয়-ব্যয় গ্রাফ, কোটেশন রূপান্তর ও A4 এক্সিকিউটিভ রিপোর্ট'
              : 'Date-filtered profit per site, monthly cashflow chart, quotation funnel & A4 executive PDF' }}
          </p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button type="button" (click)="exportExecutiveA4()" class="se-btn-primary text-xs py-2 px-3.5">
            <mat-icon class="!text-base">print</mat-icon>
            <span>{{ isBn() ? 'A4 এক্সিকিউটিভ রিপোর্ট' : 'A4 Executive Report' }}</span>
          </button>
          <button type="button" (click)="exportCsv('projects')" class="se-btn-secondary text-xs py-2 px-3">Projects CSV</button>
          <button type="button" (click)="exportCsv('materials')" class="se-btn-secondary text-xs py-2 px-3">Inventory CSV</button>
          @if (fb.canViewFinance()) {
            <button type="button" (click)="exportCsv('finance')" class="se-btn-secondary text-xs py-2 px-3">Finance CSV</button>
          }
        </div>
      </div>

      <!-- Date Range Filter Bar -->
      <div class="se-card p-4 flex flex-wrap items-end gap-3">
        <div>
          <label for="rep-from" class="text-[10px] font-semibold uppercase text-slate-400 block mb-1">
            {{ isBn() ? 'শুরুর তারিখ' : 'From Date' }}
          </label>
          <input id="rep-from" type="date" [ngModel]="fromDate()" (ngModelChange)="fromDate.set($event)" class="se-input w-auto py-1.5 text-xs font-mono" />
        </div>
        <div>
          <label for="rep-to" class="text-[10px] font-semibold uppercase text-slate-400 block mb-1">
            {{ isBn() ? 'শেষ তারিখ' : 'To Date' }}
          </label>
          <input id="rep-to" type="date" [ngModel]="toDate()" (ngModelChange)="toDate.set($event)" class="se-input w-auto py-1.5 text-xs font-mono" />
        </div>
        <div class="flex flex-wrap gap-1.5">
          <button type="button" (click)="setPreset('all')" class="se-btn-secondary text-[11px] py-1.5 px-2.5">{{ isBn() ? 'সব সময়' : 'All Time' }}</button>
          <button type="button" (click)="setPreset('month')" class="se-btn-secondary text-[11px] py-1.5 px-2.5">{{ isBn() ? 'চলতি মাস' : 'This Month' }}</button>
          <button type="button" (click)="setPreset('30d')" class="se-btn-secondary text-[11px] py-1.5 px-2.5">{{ isBn() ? 'গত ৩০ দিন' : 'Last 30 Days' }}</button>
          <button type="button" (click)="setPreset('year')" class="se-btn-secondary text-[11px] py-1.5 px-2.5">{{ isBn() ? 'চলতি বছর' : 'This Year' }}</button>
        </div>
      </div>

      <!-- KPI Summary Strip -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div class="se-card p-4 space-y-1">
          <p class="text-[11px] uppercase text-slate-400">{{ isBn() ? 'মোট আয় (ফিল্টার)' : 'Period Income' }}</p>
          <p class="text-xl font-mono font-extrabold text-emerald-300 tabular-nums">৳{{ filteredIncome() | number:'1.0-0' }}</p>
        </div>
        <div class="se-card p-4 space-y-1">
          <p class="text-[11px] uppercase text-slate-400">{{ isBn() ? 'মোট ব্যয় ও বেতন' : 'Period Expenses' }}</p>
          <p class="text-xl font-mono font-extrabold text-rose-300 tabular-nums">৳{{ filteredExpense() | number:'1.0-0' }}</p>
        </div>
        <div class="se-card p-4 space-y-1">
          <p class="text-[11px] uppercase text-slate-400">{{ isBn() ? 'নিট লাভ / ক্যাশফ্লো' : 'Net Profit' }}</p>
          <p class="text-xl font-mono font-extrabold tabular-nums" [class]="filteredNet() >= 0 ? 'text-[#f4dc82]' : 'text-rose-400'">
            ৳{{ filteredNet() | number:'1.0-0' }}
          </p>
        </div>
        <div class="se-card p-4 space-y-1">
          <p class="text-[11px] uppercase text-slate-400">{{ isBn() ? 'ইনভেন্টরি স্টক মূল্য' : 'Inventory Value' }}</p>
          <p class="text-xl font-mono font-extrabold text-sky-300 tabular-nums">৳{{ data.totalStockValuation() | number:'1.0-0' }}</p>
        </div>
      </div>

      <div class="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <!-- Monthly Income vs Expense Chart -->
        <div class="se-card p-5 space-y-4">
          <div class="flex items-center justify-between gap-2">
            <div>
              <h3 class="text-sm font-bold text-slate-100">{{ isBn() ? 'মাসিক আয় বনাম ব্যয়' : 'Monthly Income vs. Expense' }}</h3>
              <p class="text-[11px] text-slate-400">{{ isBn() ? 'ক্যাশবুক ও পেরোল থেকে লাইভ ডাটা' : 'Live cashbook & payroll flow' }}</p>
            </div>
            <div class="flex items-center gap-3 text-[10px] font-semibold">
              <span class="inline-flex items-center gap-1 text-emerald-300"><span class="w-2.5 h-2.5 rounded-sm bg-emerald-400"></span>{{ isBn() ? 'আয়' : 'Income' }}</span>
              <span class="inline-flex items-center gap-1 text-rose-300"><span class="w-2.5 h-2.5 rounded-sm bg-rose-400"></span>{{ isBn() ? 'ব্যয়' : 'Expense' }}</span>
            </div>
          </div>

          @if (monthlyBars().length === 0) {
            <p class="text-xs text-slate-400 py-8 text-center">{{ isBn() ? 'নির্বাচিত তারিখে কোনো লেনদেন নেই।' : 'No finance entries in the selected range.' }}</p>
          } @else {
            <div class="space-y-3 pt-1">
              @for (m of monthlyBars(); track m.month) {
                <div class="space-y-1 text-xs">
                  <div class="flex justify-between gap-2 text-[11px]">
                    <span class="font-mono font-bold text-slate-200">{{ m.month }}</span>
                    <span class="font-mono tabular-nums text-slate-400">
                      <span class="text-emerald-300">+৳{{ m.income | number:'1.0-0' }}</span> ·
                      <span class="text-rose-300">-৳{{ m.expense | number:'1.0-0' }}</span>
                    </span>
                  </div>
                  <div class="space-y-1">
                    <div class="h-2.5 rounded-full bg-slate-800/90 overflow-hidden">
                      <div class="h-full rounded-full bg-emerald-400 transition-all" [style.width.%]="maxMonthlyValue() > 0 ? (m.income / maxMonthlyValue()) * 100 : 0"></div>
                    </div>
                    <div class="h-2.5 rounded-full bg-slate-800/90 overflow-hidden">
                      <div class="h-full rounded-full bg-rose-400 transition-all" [style.width.%]="maxMonthlyValue() > 0 ? (m.expense / maxMonthlyValue()) * 100 : 0"></div>
                    </div>
                  </div>
                </div>
              }
            </div>
          }
        </div>

        <!-- Quotation Conversion Funnel -->
        <div class="se-card p-5 space-y-4">
          <div>
            <h3 class="text-sm font-bold text-slate-100">{{ isBn() ? 'কোটেশন স্ট্যাটাস ও রূপান্তর' : 'Quotation Status Breakdown' }}</h3>
            <p class="text-[11px] text-slate-400">{{ isBn() ? 'মোট কোটেশন:' : 'Total quotations:' }} {{ data.quotations().length }}</p>
          </div>
          <div class="space-y-3">
            @for (seg of quotationBreakdown(); track seg.status) {
              <div class="space-y-1 text-xs">
                <div class="flex justify-between gap-2">
                  <span class="font-semibold text-slate-200">{{ seg.status }} ({{ seg.count }})</span>
                  <span class="font-mono text-[#f4dc82] tabular-nums">৳{{ seg.total | number:'1.0-0' }}</span>
                </div>
                <div class="h-2.5 rounded-full bg-slate-800 overflow-hidden">
                  <div class="h-full rounded-full transition-all" [class]="seg.barClass" [style.width.%]="seg.pct"></div>
                </div>
              </div>
            }
          </div>
          <div class="grid grid-cols-2 gap-3 pt-2 border-t border-[#d4af37]/12 text-xs">
            <div class="rounded-xl bg-[#080e1a] border border-[#d4af37]/12 p-3">
              <p class="text-[10px] text-slate-400 uppercase">{{ isBn() ? 'মোট সাইট বাজেট' : 'Total Site Budgets' }}</p>
              <p class="font-mono font-bold text-slate-100 text-sm tabular-nums">৳{{ totalBudget() | number:'1.0-0' }}</p>
            </div>
            <div class="rounded-xl bg-[#080e1a] border border-[#d4af37]/12 p-3">
              <p class="text-[10px] text-slate-400 uppercase">{{ isBn() ? 'ঠিকাদার বকেয়া' : 'Contractor Due' }}</p>
              <p class="font-mono font-bold text-rose-300 text-sm tabular-nums">৳{{ contractorDue() | number:'1.0-0' }}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Profit & Margin per Site Chart / Table -->
      <div class="se-card p-5 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 class="text-sm font-bold text-slate-100">{{ isBn() ? 'সাইটভিত্তিক লাভ-ক্ষতি ও বাজেট ব্যবহার' : 'Profit & Margin per Site' }}</h3>
            <p class="text-[11px] text-slate-400">
              {{ isBn() ? 'প্রতিটি প্রোজেক্টের আয় (পেমেন্ট) বাদ ব্যয় (খরচ ও বেতন)' : 'Project-linked customer payments minus recorded expenses & payroll' }}
            </p>
          </div>
        </div>

        @if (siteProfitRows().length === 0) {
          <p class="text-xs text-slate-400">{{ isBn() ? 'কোনো প্রোজেক্ট তথ্য পাওয়া যায়নি।' : 'No project data available.' }}</p>
        } @else {
          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs min-w-[660px]">
              <thead>
                <tr class="border-b border-[#d4af37]/15 text-[10px] uppercase text-slate-400 bg-[#080e1a]">
                  <th class="py-2.5 px-3">{{ isBn() ? 'সাইট / প্রোজেক্ট' : 'Site / Project' }}</th>
                  <th class="py-2.5 px-3 text-right">{{ isBn() ? 'আয়' : 'Income' }}</th>
                  <th class="py-2.5 px-3 text-right">{{ isBn() ? 'ব্যয়' : 'Expense' }}</th>
                  <th class="py-2.5 px-3 text-right">{{ isBn() ? 'নিট লাভ' : 'Net Profit' }}</th>
                  <th class="py-2.5 px-3 text-right">{{ isBn() ? 'মার্জিন %' : 'Margin' }}</th>
                  <th class="py-2.5 px-3 w-44">{{ isBn() ? 'বাজেট ব্যবহার' : 'Budget Used' }}</th>
                </tr>
              </thead>
              <tbody>
                @for (r of siteProfitRows(); track r.id) {
                  <tr class="border-b border-[#d4af37]/12 hover:bg-[#132035]/40">
                    <td class="py-3 px-3 font-semibold text-slate-100">{{ r.name }}</td>
                    <td class="py-3 px-3 text-right font-mono text-emerald-300 tabular-nums">৳{{ r.income | number:'1.0-0' }}</td>
                    <td class="py-3 px-3 text-right font-mono text-rose-300 tabular-nums">৳{{ r.expense | number:'1.0-0' }}</td>
                    <td class="py-3 px-3 text-right font-mono font-bold tabular-nums" [class]="r.profit >= 0 ? 'text-[#f4dc82]' : 'text-rose-400'">
                      ৳{{ r.profit | number:'1.0-0' }}
                    </td>
                    <td class="py-3 px-3 text-right font-mono tabular-nums" [class]="r.marginPct >= 0 ? 'text-emerald-300' : 'text-rose-300'">
                      {{ r.marginPct | number:'1.0-1' }}%
                    </td>
                    <td class="py-3 px-3">
                      <div class="flex items-center gap-2">
                        <div class="flex-1 h-2 rounded-full bg-slate-800 overflow-hidden">
                          <div class="h-full rounded-full" [class]="r.spent > r.budget && r.budget > 0 ? 'bg-rose-400' : 'bg-sky-400'" [style.width.%]="r.budget > 0 ? Math.min(100, (r.spent / r.budget) * 100) : 0"></div>
                        </div>
                        <span class="text-[10px] font-mono text-slate-400 w-9 text-right tabular-nums">
                          {{ r.budget > 0 ? Math.round((r.spent / r.budget) * 100) : 0 }}%
                        </span>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>
    </div>
  `,
})
export class ErpReportsComponent {
  private readonly platformId = inject(PLATFORM_ID);
  protected readonly data = inject(ErpDataService);
  protected readonly fb = inject(FirebaseService);
  private readonly notify = inject(NotificationService);
  protected readonly Math = Math;
  openDoc = output<A4DocumentPayload>();

  readonly isBn = this.data.isBn;
  readonly fromDate = signal<string>('');
  readonly toDate = signal<string>('');

  protected readonly filteredFinance = computed(() => {
    const from = this.fromDate();
    const to = this.toDate();
    return this.data.financeEntries().filter((e) => {
      if (from && e.date < from) return false;
      if (to && e.date > to) return false;
      return true;
    });
  });

  protected readonly filteredIncome = computed(() =>
    this.filteredFinance()
      .filter((e) => e.entryType === 'income' || e.entryType === 'customer_payment')
      .reduce((s, e) => s + e.amount, 0),
  );
  protected readonly filteredExpense = computed(() =>
    this.filteredFinance()
      .filter((e) => e.entryType !== 'income' && e.entryType !== 'customer_payment')
      .reduce((s, e) => s + e.amount, 0),
  );
  protected readonly filteredNet = computed(() => this.filteredIncome() - this.filteredExpense());

  protected readonly totalBudget = computed(() => this.data.projects().reduce((s, p) => s + p.budget, 0));
  protected readonly contractorDue = computed(() => this.data.contractors().reduce((s, c) => s + Math.max(0, c.contractAmount - c.paidAmount), 0));

  protected readonly monthlyBars = computed<MonthlyBar[]>(() => {
    const map = new Map<string, { income: number; expense: number }>();
    for (const e of this.filteredFinance()) {
      const m = (e.date || '').slice(0, 7) || 'Unknown';
      const cur = map.get(m) || { income: 0, expense: 0 };
      if (e.entryType === 'income' || e.entryType === 'customer_payment') cur.income += e.amount;
      else cur.expense += e.amount;
      map.set(m, cur);
    }
    return Array.from(map.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-8)
      .map(([month, v]) => ({ month, ...v }));
  });

  protected readonly maxMonthlyValue = computed(() =>
    this.monthlyBars().reduce((m, b) => Math.max(m, b.income, b.expense), 0),
  );

  protected readonly siteProfitRows = computed<SiteProfitRow[]>(() => {
    const entries = this.filteredFinance();
    return this.data.projects().map((p) => {
      const related = entries.filter((e) => e.projectId === p.id || (e.projectName && e.projectName === p.name));
      const income = related
        .filter((e) => e.entryType === 'income' || e.entryType === 'customer_payment')
        .reduce((s, e) => s + e.amount, 0);
      const expense = related
        .filter((e) => e.entryType !== 'income' && e.entryType !== 'customer_payment')
        .reduce((s, e) => s + e.amount, 0);
      const profit = income - expense;
      const marginPct = income > 0 ? (profit / income) * 100 : 0;
      return { id: p.id, name: p.name, income, expense, profit, marginPct, budget: p.budget, spent: p.spentAmount };
    });
  });

  protected readonly quotationBreakdown = computed(() => {
    const list = this.data.quotations();
    const totalCount = Math.max(1, list.length);
    const defs: { status: string; barClass: string }[] = [
      { status: 'Approved', barClass: 'bg-emerald-400' },
      { status: 'Sent', barClass: 'bg-sky-400' },
      { status: 'Draft', barClass: 'bg-[#d4af37]' },
      { status: 'Rejected', barClass: 'bg-rose-400' },
    ];
    return defs.map((d) => {
      const matches = list.filter((q) => q.status === d.status);
      return {
        status: d.status,
        barClass: d.barClass,
        count: matches.length,
        total: matches.reduce((s, q) => s + q.grandTotal, 0),
        pct: Math.round((matches.length / totalCount) * 100),
      };
    });
  });

  setPreset(preset: 'all' | 'month' | '30d' | 'year') {
    const now = new Date();
    const today = now.toISOString().slice(0, 10);
    if (preset === 'all') {
      this.fromDate.set('');
      this.toDate.set('');
    } else if (preset === 'month') {
      this.fromDate.set(`${today.slice(0, 7)}-01`);
      this.toDate.set(today);
    } else if (preset === '30d') {
      this.fromDate.set(new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10));
      this.toDate.set(today);
    } else {
      this.fromDate.set(`${now.getFullYear()}-01-01`);
      this.toDate.set(today);
    }
  }

  private csvCell(v: unknown): string { return `"${String(v ?? '').replace(/"/g, '""')}"`; }

  exportCsv(kind: 'projects' | 'materials' | 'finance') {
    if (!isPlatformBrowser(this.platformId)) return;
    let lines: string[] = [];
    if (kind === 'projects') {
      lines = ['Code,Name,Owner,Location,Status,Progress,Budget,Spent', ...this.data.projects().map((p) => [p.code, p.name, p.ownerName, p.location, p.status, p.progressPercent, p.budget, p.spentAmount].map((c) => this.csvCell(c)).join(','))];
    } else if (kind === 'materials') {
      lines = ['SKU,Name,Category,Size,Stock,Unit,MinThreshold,Rate', ...this.data.materials().map((m) => [m.sku, m.name, m.category, m.sizeSpec, m.stockQty, m.unit, m.minThreshold, m.unitRate].map((c) => this.csvCell(c)).join(','))];
    } else {
      lines = ['Ref,Date,Type,Category,Party,Project,Method,Amount', ...this.filteredFinance().map((e) => [e.refNo, e.date, e.entryType, e.category, e.partyName, e.projectName, e.paymentMethod, e.amount].map((c) => this.csvCell(c)).join(','))];
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `sohel-enterprise-${kind}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click(); URL.revokeObjectURL(url);
    this.notify.success(`Exported ${kind} CSV.`);
  }

  async exportExecutiveA4() {
    const rangeLabel = this.fromDate() || this.toDate()
      ? `${this.fromDate() || 'Start'} to ${this.toDate() || 'Today'}`
      : 'All Time';
    const refNo = `SE-RPT-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}`;
    try {
      const issued = await this.data.issueOfficialDocument({
        refNo,
        docType: 'Project Report',
        title: this.isBn() ? `এক্সিকিউটিভ লাভ-ক্ষতি রিপোর্ট (${rangeLabel})` : `Executive Profit Report (${rangeLabel})`,
        partyName: 'SOHEL ENTERPRISE Management',
        amount: this.filteredNet(),
        status: 'Issued',
      });
      const s = this.data.settings();
      this.openDoc.emit({
        refNo: issued.refNo,
        docType: 'Project Report',
        title: issued.title,
        issuedAt: issued.issuedAt,
        status: issued.status,
        checksum: issued.checksum,
        language: this.data.adminLang(),
        notes: `Income: ৳${this.filteredIncome()} | Expense: ৳${this.filteredExpense()} | Net Profit: ৳${this.filteredNet()} | Inventory Value: ৳${this.data.totalStockValuation()}`,
        rows: this.siteProfitRows().map((r) => ({
          label: r.name,
          category: `Income ৳${r.income} / Exp ৳${r.expense}`,
          qty: Math.round(r.marginPct),
          unit: '% margin',
          rate: r.budget,
          total: `৳${r.profit}`,
        })),
        subtotal: this.filteredIncome(),
        grandTotal: this.filteredNet(),
        companyName: s.companyName,
        companyAddress: s.address,
        companyPhone: s.phone,
        companyEmail: s.email,
      });
    } catch {
      this.notify.error('Could not generate executive A4 report.');
    }
  }
}
