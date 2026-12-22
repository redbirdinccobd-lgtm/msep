import { ChangeDetectionStrategy, Component, inject, output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { ErpDataService } from './erp-data.service';
import { FirebaseService } from './firebase.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-erp-overview',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  template: `
    <div class="space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 class="text-xl font-extrabold text-slate-100 tracking-tight">Executive Overview</h2>
          <p class="text-xs text-slate-400 mt-0.5">Live operational snapshot for SOHEL ENTERPRISE</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button type="button" (click)="navigate.emit('projects')" class="se-btn-primary text-xs py-2 px-3.5">
            <mat-icon class="!text-base">add_business</mat-icon>
            <span>Projects</span>
          </button>
          <button type="button" (click)="navigate.emit('quotations')" class="se-btn-secondary text-xs py-2 px-3.5">
            <mat-icon class="!text-base">request_quote</mat-icon>
            <span>New Quote</span>
          </button>
          <button type="button" (click)="navigate.emit('ai')" class="se-btn-secondary text-xs py-2 px-3.5">
            <mat-icon class="!text-base text-sky-400">mic</mat-icon>
            <span>AI Agent</span>
          </button>
        </div>
      </div>

      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div class="se-card p-4 space-y-1.5">
          <div class="flex items-center justify-between text-slate-400">
            <span class="text-[11px] font-semibold uppercase tracking-wider">Active Sites</span>
            <mat-icon class="!text-lg text-sky-400">engineering</mat-icon>
          </div>
          <p class="text-2xl font-extrabold text-slate-100 tabular-nums">{{ data.activeProjectsCount() }}</p>
          <p class="text-[11px] text-slate-400">{{ data.projects().length }} total sites</p>
        </div>

        <div class="se-card p-4 space-y-1.5">
          <div class="flex items-center justify-between text-slate-400">
            <span class="text-[11px] font-semibold uppercase tracking-wider">Workforce</span>
            <mat-icon class="!text-lg text-cyan-400">groups</mat-icon>
          </div>
          <p class="text-2xl font-extrabold text-slate-100 tabular-nums">{{ activeWorkers() }}</p>
          <p class="text-[11px] text-slate-400">{{ data.contractors().length }} contractors</p>
        </div>

        <div class="se-card p-4 space-y-1.5">
          <div class="flex items-center justify-between text-slate-400">
            <span class="text-[11px] font-semibold uppercase tracking-wider">Stock Alerts</span>
            <mat-icon class="!text-lg" [class]="data.lowStockMaterials().length > 0 ? 'text-amber-400' : 'text-emerald-400'">inventory_2</mat-icon>
          </div>
          <p class="text-2xl font-extrabold tabular-nums" [class]="data.lowStockMaterials().length > 0 ? 'text-amber-300' : 'text-slate-100'">{{ data.lowStockMaterials().length }}</p>
          <p class="text-[11px] text-slate-400">৳{{ data.totalStockValuation() | number:'1.0-0' }} valuation</p>
        </div>

        <div class="se-card p-4 space-y-1.5">
          <div class="flex items-center justify-between text-slate-400">
            <span class="text-[11px] font-semibold uppercase tracking-wider">Service Leads</span>
            <mat-icon class="!text-lg text-sky-300">support_agent</mat-icon>
          </div>
          <p class="text-2xl font-extrabold text-slate-100 tabular-nums">{{ data.pendingRequestsCount() }}</p>
          <p class="text-[11px] text-slate-400">Pending web inquiries</p>
        </div>
      </div>

      @if (fb.canViewFinance()) {
        <div class="se-card p-5 space-y-4">
          <div class="flex items-center justify-between gap-2">
            <div>
              <h3 class="text-sm font-bold text-slate-100">Cashflow Summary</h3>
              <p class="text-[11px] text-slate-400">Posted accounting entries</p>
            </div>
            <button type="button" (click)="navigate.emit('accounts')" class="text-xs font-semibold text-sky-400 hover:text-sky-300">Open Cashbook</button>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div class="rounded-xl bg-[#080f1c] border border-slate-400/10 p-3.5">
              <p class="text-[11px] text-slate-400">Total Income</p>
              <p class="text-lg font-bold text-emerald-300 font-mono tabular-nums mt-1">৳{{ data.totalIncome() | number:'1.0-0' }}</p>
              <div class="h-1.5 rounded-full bg-slate-800 mt-2.5 overflow-hidden">
                <div class="h-full bg-emerald-400 rounded-full transition-all" [style.width.%]="incomeBarPct()"></div>
              </div>
            </div>
            <div class="rounded-xl bg-[#080f1c] border border-slate-400/10 p-3.5">
              <p class="text-[11px] text-slate-400">Total Expenses</p>
              <p class="text-lg font-bold text-rose-300 font-mono tabular-nums mt-1">৳{{ data.totalExpenses() | number:'1.0-0' }}</p>
              <div class="h-1.5 rounded-full bg-slate-800 mt-2.5 overflow-hidden">
                <div class="h-full bg-rose-400 rounded-full transition-all" [style.width.%]="expenseBarPct()"></div>
              </div>
            </div>
            <div class="rounded-xl bg-[#080f1c] border border-sky-400/20 p-3.5">
              <p class="text-[11px] text-slate-400">Net Cashflow</p>
              <p class="text-lg font-bold font-mono tabular-nums mt-1" [class]="data.netCashflow() >= 0 ? 'text-sky-300' : 'text-rose-300'">৳{{ data.netCashflow() | number:'1.0-0' }}</p>
              <p class="text-[11px] text-slate-400 mt-2.5">Pending payroll: ৳{{ data.totalPendingPayroll() | number:'1.0-0' }}</p>
            </div>
          </div>
        </div>
      }

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div class="se-card p-5 space-y-3">
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-bold text-slate-100">Active Construction Sites</h3>
            <button type="button" (click)="navigate.emit('projects')" class="text-xs font-semibold text-sky-400 hover:text-sky-300">View All</button>
          </div>
          @if (topProjects().length === 0) {
            <p class="text-xs text-slate-400 py-6 text-center">No projects recorded yet. Create your first site profile.</p>
          } @else {
            <div class="space-y-2.5">
              @for (p of topProjects(); track p.id) {
                <div class="rounded-xl bg-[#080f1c] border border-slate-400/10 p-3 space-y-2">
                  <div class="flex items-center justify-between gap-2">
                    <div class="min-w-0">
                      <p class="text-sm font-semibold text-slate-100 truncate">{{ p.name }}</p>
                      <p class="text-[11px] text-slate-400 truncate">{{ p.location }} · {{ p.ownerName || 'Owner N/A' }}</p>
                    </div>
                    <span class="shrink-0 text-[10px] font-bold uppercase px-2 py-0.5 rounded border"
                      [class]="p.status === 'Active' ? 'border-sky-400/30 bg-sky-400/10 text-sky-300' : p.status === 'Completed' ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300' : 'border-slate-400/25 bg-slate-800 text-slate-300'">
                      {{ p.status }}
                    </span>
                  </div>
                  <div class="flex items-center gap-3">
                    <div class="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div class="h-full bg-sky-400 rounded-full" [style.width.%]="p.progressPercent"></div>
                    </div>
                    <span class="text-[11px] font-mono text-slate-300 tabular-nums">{{ p.progressPercent }}%</span>
                  </div>
                </div>
              }
            </div>
          }
        </div>

        <div class="se-card p-5 space-y-3">
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-bold text-slate-100">Low Stock Warnings</h3>
            <button type="button" (click)="navigate.emit('materials')" class="text-xs font-semibold text-sky-400 hover:text-sky-300">Manage Stock</button>
          </div>
          @if (data.lowStockMaterials().length === 0) {
            <p class="text-xs text-slate-400 py-6 text-center">All tracked materials are above minimum threshold.</p>
          } @else {
            <div class="space-y-2">
              @for (m of data.lowStockMaterials().slice(0, 5); track m.id) {
                <div class="flex items-center justify-between gap-2 rounded-xl bg-[#080f1c] border p-3"
                  [class]="m.stockQty <= 0 ? 'border-rose-500/30' : 'border-amber-500/25'">
                  <div class="min-w-0">
                    <p class="text-xs font-semibold text-slate-100 truncate">{{ m.name }}</p>
                    <p class="text-[11px] text-slate-400">{{ m.category }} {{ m.sizeSpec ? '· ' + m.sizeSpec : '' }}</p>
                  </div>
                  <div class="text-right shrink-0">
                    <p class="text-xs font-mono font-bold tabular-nums" [class]="m.stockQty <= 0 ? 'text-rose-300' : 'text-amber-300'">{{ m.stockQty }} {{ m.unit }}</p>
                    <p class="text-[10px] text-slate-500">Min: {{ m.minThreshold }}</p>
                  </div>
                </div>
              }
            </div>
          }
        </div>
      </div>

      <div class="se-card p-5 space-y-3">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-bold text-slate-100">Quick Module Access</h3>
          <span class="text-[11px] text-slate-400">Role: {{ fb.getRoleLabel(fb.currentRole()) }}</span>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5">
          @for (tile of quickTiles; track tile.tab) {
            <button type="button" (click)="navigate.emit(tile.tab)" class="rounded-xl bg-[#080f1c] hover:bg-[#132035] border border-slate-400/12 hover:border-sky-400/35 p-3 flex flex-col items-center gap-1.5 text-center transition-colors">
              <mat-icon class="text-sky-400 !text-xl">{{ tile.icon }}</mat-icon>
              <span class="text-[11px] font-semibold text-slate-200">{{ tile.label }}</span>
            </button>
          }
        </div>
      </div>
    </div>
  `,
})
export class ErpOverviewComponent {
  protected readonly data = inject(ErpDataService);
  protected readonly fb = inject(FirebaseService);
  navigate = output<string>();

  protected readonly activeWorkers = computed(() => this.data.workers().filter((w) => w.status === 'Active').length);
  protected readonly topProjects = computed(() => this.data.projects().slice(0, 5));
  protected readonly incomeBarPct = computed(() => {
    const total = this.data.totalIncome() + this.data.totalExpenses();
    return total > 0 ? Math.round((this.data.totalIncome() / total) * 100) : 0;
  });
  protected readonly expenseBarPct = computed(() => {
    const total = this.data.totalIncome() + this.data.totalExpenses();
    return total > 0 ? Math.round((this.data.totalExpenses() / total) * 100) : 0;
  });

  protected readonly quickTiles = [
    { tab: 'attendance', icon: 'fact_check', label: 'Attendance' },
    { tab: 'workers', icon: 'badge', label: 'Workers' },
    { tab: 'contractors', icon: 'handshake', label: 'Contractors' },
    { tab: 'materials', icon: 'inventory', label: 'Inventory' },
    { tab: 'documents', icon: 'description', label: 'A4 Docs' },
    { tab: 'reports', icon: 'assessment', label: 'Reports' },
  ];
}
