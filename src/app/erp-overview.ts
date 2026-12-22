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
    <div class="space-y-5">
      <!-- Executive Greeting & Status -->
      <div class="se-card p-4 sm:p-5 bg-gradient-to-br from-[#0c1220] via-[#0c1220] to-[#1a1810] border-[#d4af37]/25 flex flex-wrap items-center justify-between gap-4">
        <div class="space-y-1">
          <p class="text-[11px] font-semibold uppercase tracking-wider text-[#f4dc82]">SOHEL ENTERPRISE · মেসার্স সোহেল এন্টারপ্রাইজ</p>
          <h2 class="text-lg sm:text-2xl font-extrabold text-slate-100 tracking-tight">Executive Mobile Command Hub</h2>
          <p class="text-xs text-slate-400">স্বাগতম, {{ fb.profile()?.displayName || 'Admin' }} · এক ট্যাপেই সব কার্যক্রম পরিচালনা করুন</p>
        </div>
        <button type="button" (click)="navigate.emit('ai')" class="se-btn-primary min-h-[44px] text-xs px-4 shadow-lg">
          <mat-icon class="!text-lg">mic</mat-icon>
          <span>লাইভ ভয়েস AI</span>
        </button>
      </div>

      <!-- One-Tap Mobile Quick Actions (≥44px touch targets) -->
      <div class="space-y-2.5">
        <div class="flex items-center justify-between px-0.5">
          <h3 class="text-xs font-bold uppercase tracking-wider text-slate-300">দ্রুত কাজ (One-Tap Actions)</h3>
          <span class="text-[11px] text-[#f4dc82]/80">Mobile Optimized</span>
        </div>
        <div class="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
          @for (act of oneTapActions; track act.tab) {
            <button
              type="button"
              (click)="navigate.emit(act.tab)"
              class="se-card-hover min-h-[82px] p-3 flex flex-col items-center justify-center gap-1.5 text-center active:scale-[0.98]">
              <div class="w-9 h-9 rounded-xl bg-[#d4af37]/12 border border-[#d4af37]/25 flex items-center justify-center">
                <mat-icon class="!text-xl text-[#f4dc82]">{{ act.icon }}</mat-icon>
              </div>
              <span class="text-[11px] font-bold text-slate-100 leading-tight">{{ act.bnLabel }}</span>
              <span class="text-[9px] text-slate-400 leading-none hidden sm:inline">{{ act.enLabel }}</span>
            </button>
          }
        </div>
      </div>

      <!-- 2x2 KPI Strip -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <button type="button" (click)="navigate.emit('projects')" class="se-card-hover p-4 space-y-1.5 text-left">
          <div class="flex items-center justify-between text-slate-400">
            <span class="text-[11px] font-semibold uppercase tracking-wider">চলমান সাইট</span>
            <mat-icon class="!text-lg text-[#f4dc82]">engineering</mat-icon>
          </div>
          <p class="text-2xl font-extrabold text-slate-100 tabular-nums">{{ data.activeProjectsCount() }}</p>
          <p class="text-[11px] text-slate-400">{{ data.projects().length }} মোট প্রজেক্ট</p>
        </button>

        <button type="button" (click)="navigate.emit('workers')" class="se-card-hover p-4 space-y-1.5 text-left">
          <div class="flex items-center justify-between text-slate-400">
            <span class="text-[11px] font-semibold uppercase tracking-wider">কর্মচারী</span>
            <mat-icon class="!text-lg text-[#d4af37]">groups</mat-icon>
          </div>
          <p class="text-2xl font-extrabold text-slate-100 tabular-nums">{{ activeWorkers() }}</p>
          <p class="text-[11px] text-slate-400">{{ data.contractors().length }} জন ঠিকাদার</p>
        </button>

        <button type="button" (click)="navigate.emit('materials')" class="se-card-hover p-4 space-y-1.5 text-left">
          <div class="flex items-center justify-between text-slate-400">
            <span class="text-[11px] font-semibold uppercase tracking-wider">স্টক সতর্কতা</span>
            <mat-icon class="!text-lg" [class]="data.lowStockMaterials().length > 0 ? 'text-amber-400' : 'text-emerald-400'">inventory_2</mat-icon>
          </div>
          <p class="text-2xl font-extrabold tabular-nums" [class]="data.lowStockMaterials().length > 0 ? 'text-amber-300' : 'text-slate-100'">{{ data.lowStockMaterials().length }}</p>
          <p class="text-[11px] text-slate-400 tabular-nums">৳{{ data.totalStockValuation() | number:'1.0-0' }} স্টক মূল্য</p>
        </button>

        <button type="button" (click)="navigate.emit('projects')" class="se-card-hover p-4 space-y-1.5 text-left">
          <div class="flex items-center justify-between text-slate-400">
            <span class="text-[11px] font-semibold uppercase tracking-wider">নতুন অনুসন্ধান</span>
            <mat-icon class="!text-lg text-[#f4dc82]">support_agent</mat-icon>
          </div>
          <p class="text-2xl font-extrabold text-slate-100 tabular-nums">{{ data.pendingRequestsCount() }}</p>
          <p class="text-[11px] text-slate-400">ওয়েব সার্ভিস রিকোয়েস্ট</p>
        </button>
      </div>

      @if (fb.canViewFinance()) {
        <div class="se-card p-4 sm:p-5 space-y-4">
          <div class="flex items-center justify-between gap-2">
            <div>
              <h3 class="text-sm font-bold text-slate-100">ক্যাশফ্লো সারসংক্ষেপ (Cashflow Summary)</h3>
              <p class="text-[11px] text-slate-400">পোস্ট করা হিসাব এন্ট্রি</p>
            </div>
            <button type="button" (click)="navigate.emit('accounts')" class="min-h-[36px] px-3 rounded-lg bg-[#d4af37]/12 text-xs font-semibold text-[#f4dc82] hover:bg-[#d4af37]/20">ক্যাশবুক খুলুন</button>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            <div class="rounded-xl bg-[#080e1a] border border-[#d4af37]/12 p-3.5">
              <p class="text-[11px] text-slate-400">মোট আয় (Income)</p>
              <p class="text-lg font-bold text-emerald-300 font-mono tabular-nums mt-1">৳{{ data.totalIncome() | number:'1.0-0' }}</p>
              <div class="h-1.5 rounded-full bg-slate-800 mt-2.5 overflow-hidden">
                <div class="h-full bg-emerald-400 rounded-full transition-all" [style.width.%]="incomeBarPct()"></div>
              </div>
            </div>
            <div class="rounded-xl bg-[#080e1a] border border-[#d4af37]/12 p-3.5">
              <p class="text-[11px] text-slate-400">মোট ব্যয় (Expenses)</p>
              <p class="text-lg font-bold text-rose-300 font-mono tabular-nums mt-1">৳{{ data.totalExpenses() | number:'1.0-0' }}</p>
              <div class="h-1.5 rounded-full bg-slate-800 mt-2.5 overflow-hidden">
                <div class="h-full bg-rose-400 rounded-full transition-all" [style.width.%]="expenseBarPct()"></div>
              </div>
            </div>
            <div class="rounded-xl bg-[#080e1a] border border-[#d4af37]/30 p-3.5">
              <p class="text-[11px] text-slate-400">নিট ক্যাশফ্লো (Net)</p>
              <p class="text-lg font-bold font-mono tabular-nums mt-1" [class]="data.netCashflow() >= 0 ? 'text-[#f4dc82]' : 'text-rose-300'">৳{{ data.netCashflow() | number:'1.0-0' }}</p>
              <p class="text-[11px] text-slate-400 mt-2.5 tabular-nums">বকেয়া বেতন: ৳{{ data.totalPendingPayroll() | number:'1.0-0' }}</p>
            </div>
          </div>
        </div>
      }

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div class="se-card p-4 sm:p-5 space-y-3">
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-bold text-slate-100">চলমান সাইটসমূহ (Active Sites)</h3>
            <button type="button" (click)="navigate.emit('projects')" class="text-xs font-semibold text-[#f4dc82] hover:underline">সব দেখুন</button>
          </div>
          @if (topProjects().length === 0) {
            <p class="text-xs text-slate-400 py-6 text-center">এখনও কোনো প্রজেক্ট যোগ করা হয়নি। প্রথম সাইট তৈরি করুন।</p>
          } @else {
            <div class="space-y-2.5">
              @for (p of topProjects(); track p.id) {
                <div class="rounded-xl bg-[#080e1a] border border-[#d4af37]/12 p-3 space-y-2">
                  <div class="flex items-center justify-between gap-2">
                    <div class="min-w-0">
                      <p class="text-sm font-semibold text-slate-100 truncate">{{ p.name }}</p>
                      <p class="text-[11px] text-slate-400 truncate">{{ p.location }} · {{ p.ownerName || 'Owner N/A' }}</p>
                    </div>
                    <span class="shrink-0 text-[10px] font-bold uppercase px-2 py-0.5 rounded border"
                      [class]="p.status === 'Active' ? 'border-[#d4af37]/40 bg-[#d4af37]/12 text-[#f4dc82]' : p.status === 'Completed' ? 'border-emerald-400/35 bg-emerald-400/10 text-emerald-300' : 'border-slate-500/30 bg-slate-800 text-slate-300'">
                      {{ p.status }}
                    </span>
                  </div>
                  <div class="flex items-center gap-3">
                    <div class="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div class="h-full bg-[#d4af37] rounded-full" [style.width.%]="p.progressPercent"></div>
                    </div>
                    <span class="text-[11px] font-mono text-[#f4dc82] tabular-nums">{{ p.progressPercent }}%</span>
                  </div>
                </div>
              }
            </div>
          }
        </div>

        <div class="se-card p-4 sm:p-5 space-y-3">
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-bold text-slate-100">কম স্টক সতর্কতা (Low Stock)</h3>
            <button type="button" (click)="navigate.emit('materials')" class="text-xs font-semibold text-[#f4dc82] hover:underline">স্টক আপডেট</button>
          </div>
          @if (data.lowStockMaterials().length === 0) {
            <p class="text-xs text-slate-400 py-6 text-center">সব মালামাল নিরাপদ স্টক সীমার ওপরে আছে।</p>
          } @else {
            <div class="space-y-2">
              @for (m of data.lowStockMaterials().slice(0, 5); track m.id) {
                <div class="flex items-center justify-between gap-2 rounded-xl bg-[#080e1a] border p-3"
                  [class]="m.stockQty <= 0 ? 'border-rose-500/35' : 'border-amber-500/30'">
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

      <div class="se-card p-4 sm:p-5 space-y-3">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-bold text-slate-100">সকল মডিউল (Quick Module Access)</h3>
          <span class="text-[11px] text-[#f4dc82]">{{ fb.getRoleLabel(fb.currentRole()) }}</span>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          @for (tile of quickTiles; track tile.tab) {
            <button type="button" (click)="navigate.emit(tile.tab)" class="min-h-[68px] rounded-xl bg-[#080e1a] hover:bg-[#131c30] border border-[#d4af37]/15 hover:border-[#d4af37]/40 p-3 flex flex-col items-center justify-center gap-1.5 text-center transition-colors">
              <mat-icon class="text-[#f4dc82] !text-xl">{{ tile.icon }}</mat-icon>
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

  protected readonly oneTapActions = [
    { tab: 'quotations', icon: 'request_quote', bnLabel: 'কোটেশন', enLabel: 'New Quote' },
    { tab: 'attendance', icon: 'fact_check', bnLabel: 'হাজিরা', enLabel: 'Attendance' },
    { tab: 'checklist', icon: 'checklist', bnLabel: 'চেকলিস্ট', enLabel: 'Checklist' },
    { tab: 'accounts', icon: 'account_balance_wallet', bnLabel: 'আয়/ব্যয়', enLabel: 'Cashbook' },
    { tab: 'documents', icon: 'description', bnLabel: 'A4 বিল', enLabel: 'A4 Docs' },
    { tab: 'projects', icon: 'add_business', bnLabel: 'সাইট', enLabel: 'Sites' },
  ];

  protected readonly quickTiles = [
    { tab: 'attendance', icon: 'fact_check', label: 'Attendance · হাজিরা' },
    { tab: 'workers', icon: 'badge', label: 'Workers · কর্মচারী' },
    { tab: 'contractors', icon: 'handshake', label: 'Contractors · ঠিকাদার' },
    { tab: 'materials', icon: 'inventory', label: 'Inventory · স্টক' },
    { tab: 'documents', icon: 'description', label: 'A4 Docs · ডকুমেন্ট' },
    { tab: 'reports', icon: 'assessment', label: 'Reports · রিপোর্ট' },
  ];
}
