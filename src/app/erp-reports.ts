import { ChangeDetectionStrategy, Component, inject, computed, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { ErpDataService } from './erp-data.service';
import { FirebaseService } from './firebase.service';
import { NotificationService } from './notification.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-erp-reports',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  template: `
    <div class="space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-xl font-extrabold text-slate-100">Analytics &amp; CSV Reports</h2>
          <p class="text-xs text-slate-400">Live operational summaries and downloadable spreadsheet exports</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button type="button" (click)="exportCsv('projects')" class="se-btn-secondary text-xs py-2 px-3">Projects CSV</button>
          <button type="button" (click)="exportCsv('materials')" class="se-btn-secondary text-xs py-2 px-3">Inventory CSV</button>
          @if (fb.canViewFinance()) {
            <button type="button" (click)="exportCsv('finance')" class="se-btn-primary text-xs py-2 px-3">Finance CSV</button>
          }
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="se-card p-4 space-y-1"><p class="text-[11px] uppercase text-slate-400">Total Site Budgets</p><p class="text-xl font-mono font-extrabold text-slate-100 tabular-nums">৳{{ totalBudget() | number:'1.0-0' }}</p></div>
        <div class="se-card p-4 space-y-1"><p class="text-[11px] uppercase text-slate-400">Total Site Spent</p><p class="text-xl font-mono font-extrabold text-amber-300 tabular-nums">৳{{ totalSpent() | number:'1.0-0' }}</p></div>
        <div class="se-card p-4 space-y-1"><p class="text-[11px] uppercase text-slate-400">Inventory Valuation</p><p class="text-xl font-mono font-extrabold text-sky-300 tabular-nums">৳{{ data.totalStockValuation() | number:'1.0-0' }}</p></div>
        <div class="se-card p-4 space-y-1"><p class="text-[11px] uppercase text-slate-400">Contractor Payable</p><p class="text-xl font-mono font-extrabold text-rose-300 tabular-nums">৳{{ contractorDue() | number:'1.0-0' }}</p></div>
      </div>

      <div class="se-card p-5 space-y-3">
        <h3 class="text-sm font-bold text-slate-100">Project Budget Utilization</h3>
        <div class="space-y-3">
          @for (p of data.projects(); track p.id) {
            <div class="space-y-1 text-xs">
              <div class="flex justify-between gap-2">
                <span class="font-semibold text-slate-200 truncate">{{ p.name }}</span>
                <span class="font-mono text-slate-400 tabular-nums">৳{{ p.spentAmount | number:'1.0-0' }} / ৳{{ p.budget | number:'1.0-0' }}</span>
              </div>
              <div class="h-2 rounded-full bg-slate-800 overflow-hidden">
                <div class="h-full rounded-full" [class]="p.spentAmount > p.budget && p.budget > 0 ? 'bg-rose-400' : 'bg-sky-400'" [style.width.%]="p.budget > 0 ? Math.min(100, (p.spentAmount / p.budget) * 100) : 0"></div>
              </div>
            </div>
          } @empty {
            <p class="text-xs text-slate-400">No project data available.</p>
          }
        </div>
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

  protected readonly totalBudget = computed(() => this.data.projects().reduce((s, p) => s + p.budget, 0));
  protected readonly totalSpent = computed(() => this.data.projects().reduce((s, p) => s + p.spentAmount, 0));
  protected readonly contractorDue = computed(() => this.data.contractors().reduce((s, c) => s + Math.max(0, c.contractAmount - c.paidAmount), 0));

  private csvCell(v: unknown): string { return `"${String(v ?? '').replace(/"/g, '""')}"`; }

  exportCsv(kind: 'projects' | 'materials' | 'finance') {
    if (!isPlatformBrowser(this.platformId)) return;
    let lines: string[] = [];
    if (kind === 'projects') {
      lines = ['Code,Name,Owner,Location,Status,Progress,Budget,Spent', ...this.data.projects().map((p) => [p.code, p.name, p.ownerName, p.location, p.status, p.progressPercent, p.budget, p.spentAmount].map((c) => this.csvCell(c)).join(','))];
    } else if (kind === 'materials') {
      lines = ['SKU,Name,Category,Size,Stock,Unit,MinThreshold,Rate', ...this.data.materials().map((m) => [m.sku, m.name, m.category, m.sizeSpec, m.stockQty, m.unit, m.minThreshold, m.unitRate].map((c) => this.csvCell(c)).join(','))];
    } else {
      lines = ['Ref,Date,Type,Category,Party,Project,Method,Amount', ...this.data.financeEntries().map((e) => [e.refNo, e.date, e.entryType, e.category, e.partyName, e.projectName, e.paymentMethod, e.amount].map((c) => this.csvCell(c)).join(','))];
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `sohel-enterprise-${kind}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click(); URL.revokeObjectURL(url);
    this.notify.success(`Exported ${kind} CSV.`);
  }
}
