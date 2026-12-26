import { ChangeDetectionStrategy, Component, inject, output, signal, computed, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ErpAiApproval, ErpDataService, ErpLeaveRequest } from './erp-data.service';
import { FirebaseService } from './firebase.service';
import { NotificationService } from './notification.service';
import { subMoney, sumMoney } from './finance-math';

type DateRangeKey = 'all' | 'today' | 'week' | 'month' | 'year' | 'custom';

interface DashboardWidgets {
  kpis: boolean;
  cashflow: boolean;
  chart: boolean;
  sites: boolean;
  lowStock: boolean;
  recentTx: boolean;
  modules: boolean;
}

const DEFAULT_WIDGETS: DashboardWidgets = {
  kpis: true,
  cashflow: true,
  chart: true,
  sites: true,
  lowStock: true,
  recentTx: true,
  modules: true,
};

const WIDGET_KEY = 'se_overview_widgets_v1';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-erp-overview',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="space-y-5">
      <!-- Executive Command Header -->
      <div class="se-card p-4 sm:p-5 bg-gradient-to-br from-[#0c1630] via-[#0a1428] to-[#1e1a0f] border-[#eab93f]/30 flex flex-wrap items-center justify-between gap-4">
        <div class="space-y-1 min-w-0">
          <p class="text-[11px] font-semibold uppercase tracking-wider text-[#fde588]">SOHEL ENTERPRISE ERP 2.0 · মেসার্স সোহেল এন্টারপ্রাইজ</p>
          <h2 class="text-lg sm:text-2xl font-extrabold text-slate-100 tracking-tight">
            {{ isWorkerOnly() ? 'ফিল্ড ওয়ার্কার পোর্টাল (Worker Portal)' : 'Executive Command Center' }}
          </h2>
          <p class="text-xs text-slate-400">
            স্বাগতম, {{ fb.profile()?.displayName || 'Admin' }} · {{ fb.getRoleLabel(fb.currentRole()) }}
            @if (data.lastSyncAt(); as t) { <span class="font-mono opacity-80"> · Synced {{ t }}</span> }
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          @if (!isWorkerOnly()) {
            <button type="button" (click)="showWidgetConfig.set(!showWidgetConfig())" class="se-btn-secondary min-h-[40px] text-xs px-3">
              <mat-icon class="!text-base text-[#fde588]">tune</mat-icon>
              <span class="hidden sm:inline">উইজেট</span>
            </button>
          }
          <button type="button" (click)="navigate.emit('ai')" class="se-btn-primary min-h-[42px] text-xs px-4 shadow-lg">
            <mat-icon class="!text-lg">mic</mat-icon>
            <span>আশা ভয়েস AI</span>
          </button>
        </div>
      </div>

      <!-- Configurable Dashboard Widgets Drawer -->
      @if (showWidgetConfig() && !isWorkerOnly()) {
        <div class="se-card p-4 border-[#eab93f]/35 space-y-2.5">
          <div class="flex items-center justify-between">
            <p class="text-xs font-bold text-[#fde588]">ড্যাশবোর্ড উইজেট কাস্টমাইজ করুন</p>
            <button type="button" (click)="resetWidgets()" class="text-[11px] text-slate-400 hover:text-slate-200 underline">রিসেট</button>
          </div>
          <div class="flex flex-wrap gap-2 text-xs">
            @for (w of widgetOptions; track w.key) {
              <button
                type="button"
                (click)="toggleWidget(w.key)"
                class="px-3 py-1.5 rounded-lg border font-semibold transition-colors flex items-center gap-1.5"
                [class]="widgets()[w.key] ? 'bg-[#eab93f]/20 border-[#eab93f]/55 text-[#fde588]' : 'bg-[#080e1a] border-slate-700 text-slate-400'">
                <mat-icon class="!text-sm">{{ widgets()[w.key] ? 'check_box' : 'check_box_outline_blank' }}</mat-icon>
                <span>{{ w.label }}</span>
              </button>
            }
          </div>
        </div>
      }

      <!-- Field Worker Dedicated Portal View -->
      @if (isWorkerOnly()) {
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div class="se-card p-4 space-y-1">
            <p class="text-[11px] text-slate-400 uppercase font-semibold">চলমান সাইট</p>
            <p class="text-2xl font-extrabold text-[#fde588] tabular-nums">{{ data.activeProjectsCount() }}</p>
          </div>
          <div class="se-card p-4 space-y-1">
            <p class="text-[11px] text-slate-400 uppercase font-semibold">স্টক মালামাল</p>
            <p class="text-2xl font-extrabold text-slate-100 tabular-nums">{{ data.materials().length }}</p>
          </div>
          <div class="se-card p-4 space-y-1">
            <p class="text-[11px] text-slate-400 uppercase font-semibold">কম স্টক সতর্কতা</p>
            <p class="text-2xl font-extrabold text-amber-300 tabular-nums">{{ data.lowStockMaterials().length }}</p>
          </div>
        </div>
        <div class="se-card p-4 space-y-3">
          <h3 class="text-sm font-bold text-slate-100">ছুটির আবেদন করুন (Leave Request)</h3>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <div><label for="w-lv-from" class="text-slate-400 block mb-1">শুরু</label><input id="w-lv-from" type="date" [(ngModel)]="leaveFrom" class="se-input py-1.5 text-xs" /></div>
            <div><label for="w-lv-to" class="text-slate-400 block mb-1">শেষ</label><input id="w-lv-to" type="date" [(ngModel)]="leaveTo" class="se-input py-1.5 text-xs" /></div>
            <div><label for="w-lv-reason" class="text-slate-400 block mb-1">কারণ</label><input id="w-lv-reason" type="text" [(ngModel)]="leaveReason" placeholder="পারিবারিক / অসুস্থতা" class="se-input py-1.5 text-xs" /></div>
          </div>
          <div class="flex justify-end">
            <button type="button" (click)="submitLeave()" class="se-btn-primary text-xs py-2 px-4">আবেদন পাঠান</button>
          </div>
          @if (data.leaveRequests().length > 0) {
            <div class="space-y-1.5 pt-2 border-t border-[#d4af37]/15">
              @for (lv of data.leaveRequests(); track lv.id) {
                <div class="rounded-lg bg-[#080e1a] border border-[#d4af37]/12 px-3 py-2 flex items-center justify-between gap-2 text-xs">
                  <div><p class="font-semibold text-slate-100">{{ lv.dateFrom }} → {{ lv.dateTo }} ({{ lv.days }} দিন)</p><p class="text-[11px] text-slate-400">{{ lv.reason }}</p></div>
                  <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase"
                    [class]="lv.status === 'Approved' ? 'bg-emerald-500/20 text-emerald-300' : lv.status === 'Rejected' ? 'bg-rose-500/20 text-rose-300' : 'bg-amber-500/20 text-amber-300'">
                    {{ lv.status }}
                  </span>
                </div>
              }
            </div>
          }
        </div>
        <div class="se-card p-4 space-y-3">
          <h3 class="text-sm font-bold text-slate-100">আপনার নির্ধারিত সাইটসমূহ</h3>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            @for (p of topProjects(); track p.id) {
              <button type="button" (click)="navigate.emit('projects')" class="rounded-xl bg-[#080e1a] border border-[#d4af37]/15 p-3.5 text-left space-y-2 hover:border-[#d4af37]/45">
                <div class="flex items-center justify-between gap-2">
                  <p class="text-sm font-bold text-slate-100 truncate">{{ p.name }}</p>
                  <span class="text-[10px] font-bold px-2 py-0.5 rounded bg-[#d4af37]/15 text-[#fde588]">{{ p.status }}</span>
                </div>
                <p class="text-xs text-slate-400 truncate">{{ p.location }}</p>
                <div class="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <div class="h-full bg-[#eab93f]" [style.width.%]="p.progressPercent"></div>
                </div>
              </button>
            } @empty {
              <p class="text-xs text-slate-400 py-4">কোনো সক্রিয় সাইট তালিকাভুক্ত নেই।</p>
            }
          </div>
        </div>
      } @else {
        <!-- Date Filter Bar -->
        <div class="flex flex-wrap items-center justify-between gap-2.5">
          <div class="flex flex-wrap gap-1.5" role="group" aria-label="Date range filter">
            @for (r of dateRangeOptions; track r.key) {
              <button
                type="button"
                (click)="dateRange.set(r.key)"
                class="px-3 py-1.5 rounded-lg text-[11px] font-bold border transition-colors"
                [class]="dateRange() === r.key ? 'bg-[#eab93f] text-[#040814] border-[#fde588]' : 'bg-[#080e1a] text-slate-300 border-[#d4af37]/20 hover:border-[#d4af37]/50'">
                {{ r.label }}
              </button>
            }
          </div>
          @if (dateRange() === 'custom') {
            <div class="flex flex-wrap items-center gap-2 text-xs">
              <input type="date" [(ngModel)]="customStart" (ngModelChange)="bumpCustomRange()" class="se-input py-1.5 px-2.5 w-auto text-xs" aria-label="Start date" />
              <span class="text-slate-400">থেকে</span>
              <input type="date" [(ngModel)]="customEnd" (ngModelChange)="bumpCustomRange()" class="se-input py-1.5 px-2.5 w-auto text-xs" aria-label="End date" />
            </div>
          }
        </div>

        <!-- One-Tap Mobile Quick Actions -->
        <div class="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
          @for (act of oneTapActions; track act.tab) {
            <button
              type="button"
              (click)="navigate.emit(act.tab)"
              class="se-card-hover min-h-[78px] p-3 flex flex-col items-center justify-center gap-1.5 text-center active:scale-[0.98]">
              <div class="w-9 h-9 rounded-xl bg-[#eab93f]/14 border border-[#eab93f]/30 flex items-center justify-center">
                <mat-icon class="!text-xl text-[#fde588]">{{ act.icon }}</mat-icon>
              </div>
              <span class="text-[11px] font-bold text-slate-100 leading-tight">{{ act.bnLabel }}</span>
              <span class="text-[9px] text-slate-400 leading-none hidden sm:inline">{{ act.enLabel }}</span>
            </button>
          }
        </div>

        <!-- 8 Real-Data KPI Strip -->
        @if (widgets().kpis) {
          <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <button type="button" (click)="navigate.emit('projects')" class="se-card-hover p-4 space-y-1 text-left">
              <div class="flex items-center justify-between text-slate-400">
                <span class="text-[11px] font-semibold uppercase tracking-wider">চলমান / সম্পন্ন সাইট</span>
                <mat-icon class="!text-lg text-[#fde588]">engineering</mat-icon>
              </div>
              <p class="text-2xl font-extrabold text-slate-100 tabular-nums">{{ data.activeProjectsCount() }} <span class="text-sm font-semibold text-emerald-300">/ {{ data.completedProjectsCount() }}</span></p>
              <p class="text-[11px] text-slate-400">মোট {{ data.projects().length }} প্রজেক্ট</p>
            </button>

            <button type="button" (click)="navigate.emit('customers')" class="se-card-hover p-4 space-y-1 text-left">
              <div class="flex items-center justify-between text-slate-400">
                <span class="text-[11px] font-semibold uppercase tracking-wider">গ্রাহক ও কর্মী</span>
                <mat-icon class="!text-lg text-sky-300">groups</mat-icon>
              </div>
              <p class="text-2xl font-extrabold text-slate-100 tabular-nums">{{ data.customers().length }} <span class="text-sm font-semibold text-[#fde588]">/ {{ activeWorkers() }}</span></p>
              <p class="text-[11px] text-slate-400">{{ data.contractors().length }} জন ঠিকাদার</p>
            </button>

            <button type="button" (click)="navigate.emit('materials')" class="se-card-hover p-4 space-y-1 text-left">
              <div class="flex items-center justify-between text-slate-400">
                <span class="text-[11px] font-semibold uppercase tracking-wider">স্টক মূল্য ও সতর্কতা</span>
                <mat-icon class="!text-lg" [class]="data.lowStockMaterials().length > 0 ? 'text-amber-400' : 'text-emerald-400'">inventory_2</mat-icon>
              </div>
              <p class="text-xl font-extrabold font-mono text-slate-100 tabular-nums">৳{{ data.totalStockValuation() | number:'1.0-0' }}</p>
              <p class="text-[11px]" [class]="data.lowStockMaterials().length > 0 ? 'text-amber-300 font-semibold' : 'text-emerald-300'">{{ data.lowStockMaterials().length }} টি কম স্টক আইটেম</p>
            </button>

            <button type="button" (click)="navigate.emit('settings')" class="se-card-hover p-4 space-y-1 text-left">
              <div class="flex items-center justify-between text-slate-400">
                <span class="text-[11px] font-semibold uppercase tracking-wider">পেন্ডিং অ্যাপ্রুভাল</span>
                <mat-icon class="!text-lg text-rose-300">pending_actions</mat-icon>
              </div>
              <p class="text-2xl font-extrabold tabular-nums" [class]="totalApprovalsCount() > 0 ? 'text-rose-300' : 'text-slate-100'">{{ totalApprovalsCount() }}</p>
              <p class="text-[11px] text-slate-400">{{ data.pendingAiApprovalsCount() }} AI · {{ data.pendingLeavesCount() }} ছুটি · {{ data.openPoCount() }} PO</p>
            </button>
          </div>
        }

        <!-- Admin AI Approvals & Worker Leave Approvals Queue -->
        @if ((fb.isAdmin() || fb.currentRole() === 'manager') && (pendingAiItems().length > 0 || pendingLeaveItems().length > 0)) {
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
            @if (pendingAiItems().length > 0) {
              <div class="se-card p-4 space-y-3 border-amber-400/35">
                <h3 class="text-sm font-bold text-[#fde588] flex items-center gap-2">
                  <mat-icon class="!text-base">verified_user</mat-icon>
                  <span>AI অ্যাকশন অনুমোদন কিউ ({{ pendingAiItems().length }})</span>
                </h3>
                <div class="space-y-2">
                  @for (ai of pendingAiItems(); track ai.id) {
                    <div class="rounded-xl bg-[#080e1a] border border-[#d4af37]/15 p-3 space-y-2 text-xs">
                      <div class="flex items-start justify-between gap-2">
                        <div>
                          <p class="font-bold text-slate-100">{{ ai.title }}</p>
                          <p class="text-slate-400">{{ ai.summary }}</p>
                          <p class="text-[10px] text-slate-500">By {{ ai.requestedByName }} · {{ ai.kind }}</p>
                        </div>
                      </div>
                      @if (fb.isAdmin()) {
                        <div class="flex justify-end gap-2">
                          <button type="button" (click)="decideAi(ai, 'Rejected')" class="se-btn-danger text-[11px] py-1 px-2.5">প্রত্যাখ্যান</button>
                          <button type="button" (click)="decideAi(ai, 'Approved')" class="se-btn-primary text-[11px] py-1 px-3">অনুমোদন</button>
                        </div>
                      }
                    </div>
                  }
                </div>
              </div>
            }

            @if (pendingLeaveItems().length > 0) {
              <div class="se-card p-4 space-y-3 border-sky-400/35">
                <h3 class="text-sm font-bold text-sky-300 flex items-center gap-2">
                  <mat-icon class="!text-base">event_busy</mat-icon>
                  <span>কর্মীদের ছুটির আবেদন ({{ pendingLeaveItems().length }})</span>
                </h3>
                <div class="space-y-2">
                  @for (lv of pendingLeaveItems(); track lv.id) {
                    <div class="rounded-xl bg-[#080e1a] border border-sky-400/20 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div>
                        <p class="font-bold text-slate-100">{{ lv.workerName }} ({{ lv.days }} দিন)</p>
                        <p class="text-slate-400">{{ lv.dateFrom }} → {{ lv.dateTo }} · {{ lv.reason }}</p>
                      </div>
                      <div class="flex gap-1.5">
                        <button type="button" (click)="decideLeave(lv, 'Rejected')" class="se-btn-danger text-[11px] py-1 px-2">বাতিল</button>
                        <button type="button" (click)="decideLeave(lv, 'Approved')" class="se-btn-primary text-[11px] py-1 px-2.5">মঞ্জুর</button>
                      </div>
                    </div>
                  }
                </div>
              </div>
            }
          </div>
        }

        <!-- Filtered Cashflow & Profit Summary -->
        @if (fb.canViewFinance() && widgets().cashflow) {
          <div class="se-card p-4 sm:p-5 space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 class="text-sm font-bold text-slate-100">আর্থিক সারসংক্ষেপ ({{ activeDateLabel() }})</h3>
                <p class="text-[11px] text-slate-400">{{ filteredFinance().length }} টি লেনদেন · Poisha-exact calculation</p>
              </div>
              <button type="button" (click)="navigate.emit('accounts')" class="min-h-[34px] px-3 rounded-lg bg-[#eab93f]/15 text-xs font-semibold text-[#fde588] hover:bg-[#eab93f]/25">ক্যাশবুক খুলুন</button>
            </div>

            <div class="grid grid-cols-2 lg:grid-cols-5 gap-3">
              <div class="rounded-xl bg-[#080e1a] border border-emerald-400/20 p-3.5">
                <p class="text-[10px] text-slate-400 uppercase">আয় (Revenue)</p>
                <p class="text-base sm:text-lg font-bold text-emerald-300 font-mono tabular-nums mt-1">৳{{ filteredIncome() | number:'1.2-2' }}</p>
              </div>
              <div class="rounded-xl bg-[#080e1a] border border-rose-400/20 p-3.5">
                <p class="text-[10px] text-slate-400 uppercase">ব্যয় (Expenses)</p>
                <p class="text-base sm:text-lg font-bold text-rose-300 font-mono tabular-nums mt-1">৳{{ filteredExpenses() | number:'1.2-2' }}</p>
              </div>
              <div class="rounded-xl bg-[#080e1a] border border-[#eab93f]/35 p-3.5">
                <p class="text-[10px] text-slate-400 uppercase">নিট মুনাফা (Net Profit)</p>
                <p class="text-base sm:text-lg font-bold font-mono tabular-nums mt-1" [class]="filteredNet() >= 0 ? 'text-[#fde588]' : 'text-rose-300'">৳{{ filteredNet() | number:'1.2-2' }}</p>
              </div>
              <div class="rounded-xl bg-[#080e1a] border border-sky-400/20 p-3.5">
                <p class="text-[10px] text-slate-400 uppercase">পাওনা (Receivables)</p>
                <p class="text-base sm:text-lg font-bold text-sky-300 font-mono tabular-nums mt-1">৳{{ data.totalReceivables() | number:'1.0-0' }}</p>
              </div>
              <div class="rounded-xl bg-[#080e1a] border border-amber-400/20 p-3.5 col-span-2 lg:col-span-1">
                <p class="text-[10px] text-slate-400 uppercase">সাপ্লায়ার দেনা (Payables)</p>
                <p class="text-base sm:text-lg font-bold text-amber-300 font-mono tabular-nums mt-1">৳{{ data.totalSupplierPayables() | number:'1.0-0' }}</p>
              </div>
            </div>
          </div>
        }

        <!-- 6-Month Live Business Performance Bar Chart -->
        @if (fb.canViewFinance() && widgets().chart) {
          <div class="se-card p-4 sm:p-5 space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 class="text-sm font-bold text-slate-100">৬ মাসের আয় বনাম ব্যয় চার্ট (Performance Trend)</h3>
                <p class="text-[11px] text-slate-400">সরাসরি Firestore ক্যাশবুক থেকে হিসাবকৃত</p>
              </div>
              <div class="flex items-center gap-3 text-[11px] text-slate-300">
                <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-sm bg-emerald-400"></span>আয়</span>
                <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-sm bg-rose-400"></span>ব্যয়</span>
              </div>
            </div>
            <div class="grid grid-cols-6 gap-2 sm:gap-4 items-end h-40 pt-4 border-b border-[#d4af37]/15">
              @for (m of monthlySeries(); track m.monthKey) {
                <div class="flex flex-col items-center gap-1.5 h-full justify-end">
                  <div class="w-full flex items-end justify-center gap-1 h-28">
                    <div
                      class="w-3 sm:w-5 rounded-t-md bg-emerald-400/90 transition-all"
                      [style.height.%]="m.incomePct"
                      [title]="'আয়: ৳' + m.income.toFixed(0)"></div>
                    <div
                      class="w-3 sm:w-5 rounded-t-md bg-rose-400/85 transition-all"
                      [style.height.%]="m.expensePct"
                      [title]="'ব্যয়: ৳' + m.expense.toFixed(0)"></div>
                  </div>
                  <span class="text-[10px] font-mono text-slate-400">{{ m.label }}</span>
                </div>
              }
            </div>
          </div>
        }

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
          @if (widgets().sites) {
            <div class="se-card p-4 sm:p-5 space-y-3">
              <div class="flex items-center justify-between">
                <h3 class="text-sm font-bold text-slate-100">চলমান সাইটসমূহ (Active Sites)</h3>
                <button type="button" (click)="navigate.emit('projects')" class="text-xs font-semibold text-[#fde588] hover:underline">সব দেখুন</button>
              </div>
              @if (topProjects().length === 0) {
                <p class="text-xs text-slate-400 py-6 text-center">এখনও কোনো প্রজেক্ট যোগ করা হয়নি।</p>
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
                          [class]="p.status === 'Active' ? 'border-[#d4af37]/40 bg-[#d4af37]/12 text-[#fde588]' : p.status === 'Completed' ? 'border-emerald-400/35 bg-emerald-400/10 text-emerald-300' : 'border-slate-500/30 bg-slate-800 text-slate-300'">
                          {{ p.status }}
                        </span>
                      </div>
                      <div class="flex items-center gap-3">
                        <div class="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                          <div class="h-full bg-[#eab93f] rounded-full" [style.width.%]="p.progressPercent"></div>
                        </div>
                        <span class="text-[11px] font-mono text-[#fde588] tabular-nums">{{ p.progressPercent }}%</span>
                      </div>
                    </div>
                  }
                </div>
              }
            </div>
          }

          @if (widgets().lowStock) {
            <div class="se-card p-4 sm:p-5 space-y-3">
              <div class="flex items-center justify-between">
                <h3 class="text-sm font-bold text-slate-100">কম স্টক সতর্কতা (Low Stock)</h3>
                <button type="button" (click)="navigate.emit('materials')" class="text-xs font-semibold text-[#fde588] hover:underline">স্টক আপডেট</button>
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
          }
        </div>

        <!-- Recent Transactions Table -->
        @if (fb.canViewFinance() && widgets().recentTx) {
          <div class="se-card p-4 sm:p-5 space-y-3">
            <div class="flex items-center justify-between">
              <h3 class="text-sm font-bold text-slate-100">সাম্প্রতিক লেনদেন (Recent Transactions)</h3>
              <button type="button" (click)="navigate.emit('accounts')" class="text-xs font-semibold text-[#fde588] hover:underline">সব লেনদেন</button>
            </div>
            <div class="overflow-x-auto">
              <table class="w-full text-left text-xs min-w-[540px]">
                <thead>
                  <tr class="border-b border-[#d4af37]/15 text-[10px] uppercase text-slate-400">
                    <th class="py-2 pr-3">তারিখ / রেফ</th>
                    <th class="py-2 pr-3">খাত ও বিবরণ</th>
                    <th class="py-2 pr-3">পদ্ধতি</th>
                    <th class="py-2 text-right">পরিমাণ</th>
                  </tr>
                </thead>
                <tbody>
                  @for (e of recentTransactions(); track e.id) {
                    <tr class="border-b border-[#d4af37]/10">
                      <td class="py-2.5 pr-3 font-mono text-[11px] text-slate-300">{{ e.date }} · <span class="text-[#fde588]">{{ e.refNo }}</span></td>
                      <td class="py-2.5 pr-3"><span class="font-semibold text-slate-100">{{ e.category }}</span> <span class="text-slate-400">{{ e.partyName ? '— ' + e.partyName : '' }}</span></td>
                      <td class="py-2.5 pr-3 text-slate-300">{{ e.paymentMethod }}</td>
                      <td class="py-2.5 text-right font-mono font-bold tabular-nums" [class]="e.entryType === 'income' || e.entryType === 'customer_payment' ? 'text-emerald-300' : 'text-rose-300'">
                        {{ e.entryType === 'income' || e.entryType === 'customer_payment' ? '+' : '-' }}৳{{ e.amount | number:'1.2-2' }}
                      </td>
                    </tr>
                  } @empty {
                    <tr><td colspan="4" class="py-6 text-center text-slate-400">এই সময়সীমায় কোনো লেনদেন নেই।</td></tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        }

        @if (widgets().modules) {
          <div class="se-card p-4 sm:p-5 space-y-3">
            <div class="flex items-center justify-between">
              <h3 class="text-sm font-bold text-slate-100">সকল মডিউল (Quick Module Access)</h3>
              <span class="text-[11px] text-[#fde588]">{{ fb.getRoleLabel(fb.currentRole()) }}</span>
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              @for (tile of quickTiles; track tile.tab) {
                <button type="button" (click)="navigate.emit(tile.tab)" class="min-h-[68px] rounded-xl bg-[#080e1a] hover:bg-[#131c30] border border-[#d4af37]/15 hover:border-[#d4af37]/40 p-3 flex flex-col items-center justify-center gap-1.5 text-center transition-colors">
                  <mat-icon class="text-[#fde588] !text-xl">{{ tile.icon }}</mat-icon>
                  <span class="text-[11px] font-semibold text-slate-200">{{ tile.label }}</span>
                </button>
              }
            </div>
          </div>
        }
      }
    </div>
  `,
})
export class ErpOverviewComponent {
  private readonly platformId = inject(PLATFORM_ID);
  protected readonly data = inject(ErpDataService);
  protected readonly fb = inject(FirebaseService);
  private readonly notify = inject(NotificationService);
  navigate = output<string>();

  protected leaveFrom = new Date().toISOString().slice(0, 10);
  protected leaveTo = new Date().toISOString().slice(0, 10);
  protected leaveReason = '';

  protected readonly pendingAiItems = computed(() => this.data.aiApprovals().filter((a) => a.status === 'Pending'));
  protected readonly pendingLeaveItems = computed(() => this.data.leaveRequests().filter((l) => l.status === 'Pending'));
  protected readonly totalApprovalsCount = computed(() => this.data.pendingRequestsCount() + this.data.pendingAiApprovalsCount() + this.data.pendingLeavesCount());

  protected readonly dateRange = signal<DateRangeKey>('all');
  protected readonly customVersion = signal(0);
  protected customStart = new Date(Date.now() - 30 * 86400_000).toISOString().slice(0, 10);
  protected customEnd = new Date().toISOString().slice(0, 10);
  protected readonly showWidgetConfig = signal(false);
  protected readonly widgets = signal<DashboardWidgets>(this.loadWidgets());

  protected readonly isWorkerOnly = computed(() => !this.fb.isAdmin() && this.fb.currentRole() === 'worker');

  protected readonly dateRangeOptions: { key: DateRangeKey; label: string }[] = [
    { key: 'all', label: 'সব সময়' },
    { key: 'today', label: 'আজ' },
    { key: 'week', label: 'এই সপ্তাহ' },
    { key: 'month', label: 'এই মাস' },
    { key: 'year', label: 'এই বছর' },
    { key: 'custom', label: 'কাস্টম' },
  ];

  protected readonly widgetOptions: { key: keyof DashboardWidgets; label: string }[] = [
    { key: 'kpis', label: 'KPI কার্ড' },
    { key: 'cashflow', label: 'আর্থিক সারসংক্ষেপ' },
    { key: 'chart', label: '৬ মাসের চার্ট' },
    { key: 'sites', label: 'চলমান সাইট' },
    { key: 'lowStock', label: 'কম স্টক' },
    { key: 'recentTx', label: 'সাম্প্রতিক লেনদেন' },
    { key: 'modules', label: 'দ্রুত মডিউল' },
  ];

  protected readonly activeDateLabel = computed(() => {
    const key = this.dateRange();
    if (key === 'custom') return `${this.customStart} → ${this.customEnd}`;
    return this.dateRangeOptions.find((o) => o.key === key)?.label || 'সব সময়';
  });

  protected readonly filteredFinance = computed(() => {
    this.customVersion();
    const key = this.dateRange();
    const entries = this.data.financeEntries();
    if (key === 'all') return entries;

    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    let start = '0000-01-01';
    let end = '9999-12-31';

    if (key === 'today') { start = todayStr; end = todayStr; }
    else if (key === 'week') {
      const d = new Date(now);
      d.setDate(now.getDate() - 6);
      start = d.toISOString().slice(0, 10);
      end = todayStr;
    } else if (key === 'month') {
      start = `${todayStr.slice(0, 7)}-01`;
      end = todayStr;
    } else if (key === 'year') {
      start = `${todayStr.slice(0, 4)}-01-01`;
      end = todayStr;
    } else if (key === 'custom') {
      start = this.customStart || '0000-01-01';
      end = this.customEnd || '9999-12-31';
    }
    return entries.filter((e) => e.date >= start && e.date <= end);
  });

  protected readonly filteredIncome = computed(() =>
    sumMoney(this.filteredFinance().filter((e) => e.entryType === 'income' || e.entryType === 'customer_payment').map((e) => e.amount)),
  );
  protected readonly filteredExpenses = computed(() =>
    sumMoney(this.filteredFinance().filter((e) => e.entryType !== 'income' && e.entryType !== 'customer_payment').map((e) => e.amount)),
  );
  protected readonly filteredNet = computed(() => subMoney(this.filteredIncome(), this.filteredExpenses()));
  protected readonly recentTransactions = computed(() =>
    [...this.filteredFinance()].sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 6),
  );

  protected readonly monthlySeries = computed(() => {
    const now = new Date();
    const months: { monthKey: string; label: string; income: number; expense: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-US', { month: 'short' });
      const rows = this.data.financeEntries().filter((e) => (e.date || '').startsWith(monthKey));
      const income = sumMoney(rows.filter((e) => e.entryType === 'income' || e.entryType === 'customer_payment').map((e) => e.amount));
      const expense = sumMoney(rows.filter((e) => e.entryType !== 'income' && e.entryType !== 'customer_payment').map((e) => e.amount));
      months.push({ monthKey, label, income, expense });
    }
    const maxVal = Math.max(1, ...months.flatMap((m) => [m.income, m.expense]));
    return months.map((m) => ({
      ...m,
      incomePct: m.income > 0 ? Math.max(8, Math.round((m.income / maxVal) * 100)) : 2,
      expensePct: m.expense > 0 ? Math.max(8, Math.round((m.expense / maxVal) * 100)) : 2,
    }));
  });

  protected readonly activeWorkers = computed(() => this.data.workers().filter((w) => w.status === 'Active').length);
  protected readonly topProjects = computed(() => this.data.projects().slice(0, 5));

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

  private loadWidgets(): DashboardWidgets {
    if (!isPlatformBrowser(this.platformId)) return { ...DEFAULT_WIDGETS };
    try {
      const raw = localStorage.getItem(WIDGET_KEY);
      if (!raw) return { ...DEFAULT_WIDGETS };
      return { ...DEFAULT_WIDGETS, ...(JSON.parse(raw) as Partial<DashboardWidgets>) };
    } catch {
      return { ...DEFAULT_WIDGETS };
    }
  }

  bumpCustomRange() {
    this.customVersion.update((v) => v + 1);
  }

  toggleWidget(key: keyof DashboardWidgets) {
    const next = { ...this.widgets(), [key]: !this.widgets()[key] };
    this.widgets.set(next);
    if (isPlatformBrowser(this.platformId)) {
      try { localStorage.setItem(WIDGET_KEY, JSON.stringify(next)); } catch { /* ignore */ }
    }
  }

  async submitLeave() {
    if (!this.leaveReason.trim()) {
      this.notify.warning('ছুটির কারণ লিখুন।');
      return;
    }
    try {
      await this.data.submitLeaveRequest({ dateFrom: this.leaveFrom, dateTo: this.leaveTo, reason: this.leaveReason });
      this.leaveReason = '';
      this.notify.success('ছুটির আবেদন পাঠানো হয়েছে!');
    } catch {
      this.notify.error('ছুটির আবেদন পাঠানো যায়নি।');
    }
  }

  async decideLeave(req: ErpLeaveRequest, status: 'Approved' | 'Rejected') {
    try {
      await this.data.reviewLeaveRequest(req, status);
      this.notify.success(`Leave ${status}.`);
    } catch {
      this.notify.error('Leave review failed.');
    }
  }

  async decideAi(item: ErpAiApproval, status: 'Approved' | 'Rejected') {
    try {
      await this.data.reviewAiApproval(item, status);
      this.notify.success(`AI proposal ${status}.`);
    } catch {
      this.notify.error('AI review failed.');
    }
  }

  resetWidgets() {
    this.widgets.set({ ...DEFAULT_WIDGETS });
    if (isPlatformBrowser(this.platformId)) {
      try { localStorage.removeItem(WIDGET_KEY); } catch { /* ignore */ }
    }
  }
}
