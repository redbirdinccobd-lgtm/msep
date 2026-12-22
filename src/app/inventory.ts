import {ChangeDetectionStrategy, Component, signal, computed, inject} from '@angular/core';
import {CommonModule} from '@angular/common';
import {MatIconModule} from '@angular/material/icon';
import {
  DataService,
  InventoryItem,
  StockStatus,
  StockTransactionType,
  parseNumericValue
} from './data.service';
import {NotificationService} from './notification.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-inventory',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  template: `
    <div class="space-y-6 font-sans text-slate-900 pb-10">
      <!-- Top Bar -->
      <header class="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p class="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            ফিনিশিং মালামাল / ইনভেন্টরি কন্ট্রোল
          </p>
          <h1 class="text-2xl lg:text-3xl font-black text-indigo-950 tracking-tight mt-1">
            স্টক ও ইনভেন্টরি ব্যবস্থাপনা
          </h1>
          <p class="text-xs font-medium text-slate-500 mt-1">
            ফিনিশিং চেকলিস্ট ও সাইট প্রোফাইলের সাথে সরাসরি সংযুক্ত রিয়েল-টাইম স্টক হিসাব
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            (click)="syncWithChecklist()"
            class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <mat-icon class="!text-base !w-4 !h-4 text-indigo-600">sync</mat-icon>
            চেকলিস্ট সিঙ্ক
          </button>
          <button
            type="button"
            (click)="exportCSV()"
            class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <mat-icon class="!text-base !w-4 !h-4 text-emerald-600">download</mat-icon>
            CSV রিপোর্ট
          </button>
          <button
            type="button"
            (click)="openItemModal()"
            class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 transition-colors text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <mat-icon class="!text-base !w-4 !h-4">add</mat-icon>
            নতুন আইটেম
          </button>
        </div>
      </header>

      <!-- KPI Strip -->
      <section class="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Inventory summary">
        <div class="bg-white border border-slate-200 rounded-2xl p-5">
          <p class="text-[11px] font-bold text-slate-500 uppercase tracking-wider">মোট আইটেম (SKU)</p>
          <p class="text-3xl font-black text-slate-900 mt-2 tabular-nums">
            {{ toBengaliNumber(inventory().length) }}
          </p>
          <p class="text-xs font-medium text-slate-500 mt-1 tabular-nums">
            মোট একক: {{ toBengaliNumber(totalUnitsCount()) }}
          </p>
        </div>

        <div class="bg-white border border-slate-200 rounded-2xl p-5">
          <p class="text-[11px] font-bold text-slate-500 uppercase tracking-wider">মোট স্টক মূল্য</p>
          <p class="text-3xl font-black text-indigo-950 mt-2 tabular-nums">
            ৳{{ toBengaliNumber(totalStockValue().toLocaleString('en-US')) }}
          </p>
          <p class="text-xs font-medium text-slate-500 mt-1">বর্তমান দর অনুযায়ী</p>
        </div>

        <button
          type="button"
          (click)="applyAlertFilter('Low')"
          class="bg-white border border-amber-200 hover:bg-amber-50/40 rounded-2xl p-5 text-left transition-colors cursor-pointer"
        >
          <div class="flex items-center justify-between">
            <p class="text-[11px] font-bold text-amber-700 uppercase tracking-wider">অল্প স্টক (Low)</p>
            <mat-icon class="!text-base !w-4 !h-4 text-amber-600">warning</mat-icon>
          </div>
          <p class="text-3xl font-black text-amber-800 mt-2 tabular-nums">
            {{ toBengaliNumber(lowStockItems().length) }}
          </p>
          <p class="text-xs font-medium text-amber-700 mt-1">সর্বনিম্ন সীমার নিচে</p>
        </button>

        <button
          type="button"
          (click)="applyAlertFilter('Out of Stock')"
          class="bg-white border border-rose-200 hover:bg-rose-50/40 rounded-2xl p-5 text-left transition-colors cursor-pointer"
        >
          <div class="flex items-center justify-between">
            <p class="text-[11px] font-bold text-rose-700 uppercase tracking-wider">স্টক শেষ (Out)</p>
            <mat-icon class="!text-base !w-4 !h-4 text-rose-600">error</mat-icon>
          </div>
          <p class="text-3xl font-black text-rose-800 mt-2 tabular-nums">
            {{ toBengaliNumber(outOfStockItems().length) }}
          </p>
          <p class="text-xs font-medium text-rose-700 mt-1">অবিলম্বে ক্রয় প্রয়োজন</p>
        </button>
      </section>

      <!-- Actionable Low-Inventory Alert Strip -->
      @if (alertItems().length > 0) {
        <section class="bg-amber-50 border border-amber-200 rounded-2xl p-5" aria-label="Low stock alerts">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div class="flex items-center gap-2">
              <mat-icon class="!text-lg !w-5 !h-5 text-amber-700">notification_important</mat-icon>
              <h2 class="text-sm font-black text-amber-950">
                রিস্টক সতর্কতা ({{ toBengaliNumber(alertItems().length) }}টি আইটেম)
              </h2>
            </div>
            <button
              type="button"
              (click)="applyAlertFilter('Alerts')"
              class="text-xs font-bold text-amber-800 hover:underline self-start sm:self-auto cursor-pointer"
            >
              শুধু সতর্ক আইটেম দেখুন
            </button>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            @for (item of alertItems().slice(0, 8); track item.id) {
              <div class="bg-white border border-amber-200/80 rounded-xl px-4 py-3 flex items-center justify-between gap-3">
                <div class="min-w-0">
                  <p class="text-xs font-black text-slate-900 truncate">{{ item.name }}</p>
                  <p
                    [class]="'text-[11px] font-bold mt-0.5 tabular-nums flex items-center gap-1 ' + (item.status === 'Out of Stock' ? 'text-rose-700' : 'text-amber-700')"
                  >
                    <mat-icon class="!text-[12px] !w-3 !h-3">{{ item.status === 'Out of Stock' ? 'error' : 'warning' }}</mat-icon>
                    {{ toBengaliNumber(item.currentStock) }} / {{ toBengaliNumber(item.minStockThreshold) }} {{ item.unit }}
                  </p>
                </div>
                <button
                  type="button"
                  (click)="openAdjustModal(item, 'restock')"
                  class="px-2.5 py-1.5 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  + রিস্টক
                </button>
              </div>
            }
          </div>
        </section>
      }

      <!-- View Switcher & Filters -->
      <section class="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div class="p-4 lg:p-5 border-b border-slate-200 flex flex-col gap-4">
          <div class="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div class="inline-flex bg-slate-100 p-1 rounded-xl w-fit">
              <button
                type="button"
                (click)="activeTab.set('stock')"
                [class]="'px-4 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ' + (activeTab() === 'stock' ? 'bg-white text-indigo-950 border border-slate-200' : 'text-slate-600 hover:text-slate-900')"
              >
                মজুদ তালিকা ({{ toBengaliNumber(inventory().length) }})
              </button>
              <button
                type="button"
                (click)="activeTab.set('history')"
                [class]="'px-4 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ' + (activeTab() === 'history' ? 'bg-white text-indigo-950 border border-slate-200' : 'text-slate-600 hover:text-slate-900')"
              >
                স্টক ইতিহাস ({{ toBengaliNumber(transactions().length) }})
              </button>
            </div>

            <div class="flex flex-wrap items-center gap-2.5">
              <div class="relative flex-1 min-w-[220px]">
                <label for="inventorySearch" class="sr-only">Search inventory</label>
                <mat-icon class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 !text-base !w-4 !h-4">search</mat-icon>
                <input
                  #invSearch
                  id="inventorySearch"
                  type="text"
                  [value]="searchQuery()"
                  (input)="searchQuery.set(invSearch.value)"
                  placeholder="আইটেম, ব্র্যান্ড বা SKU খুঁজুন..."
                  class="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:border-indigo-500 outline-none text-xs font-medium text-slate-800"
                >
              </div>

              @if (activeTab() === 'stock') {
                <div>
                  <label for="categoryFilter" class="sr-only">Filter by category</label>
                  <select
                    #catSelect
                    id="categoryFilter"
                    [value]="categoryFilter()"
                    (change)="categoryFilter.set(catSelect.value)"
                    class="px-3 py-2 border border-slate-200 rounded-xl bg-white text-xs font-bold text-slate-700 outline-none focus:border-indigo-500"
                  >
                    <option value="All">সব ক্যাটাগরি</option>
                    @for (cat of categories(); track cat) {
                      <option [value]="cat">{{ cat }}</option>
                    }
                  </select>
                </div>

                <div>
                  <label for="sortInventory" class="sr-only">Sort inventory</label>
                  <select
                    #sortSelect
                    id="sortInventory"
                    [value]="sortBy()"
                    (change)="setSort(sortSelect.value)"
                    class="px-3 py-2 border border-slate-200 rounded-xl bg-white text-xs font-bold text-slate-700 outline-none focus:border-indigo-500"
                  >
                    <option value="alert">অগ্রাধিকার (Alert First)</option>
                    <option value="stockAsc">স্টক কম থেকে বেশি</option>
                    <option value="stockDesc">স্টক বেশি থেকে কম</option>
                    <option value="valueDesc">মোট মূল্য বেশি থেকে কম</option>
                    <option value="name">নাম অনুযায়ী (A-Z)</option>
                  </select>
                </div>
              }
            </div>
          </div>

          @if (activeTab() === 'stock') {
            <div class="flex flex-wrap items-center gap-2">
              @for (tab of statusTabs; track tab.key) {
                <button
                  type="button"
                  (click)="statusFilter.set(tab.key)"
                  [class]="'px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors whitespace-nowrap cursor-pointer ' +
                    (statusFilter() === tab.key
                      ? 'bg-indigo-950 text-white border-indigo-950'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50')"
                >
                  {{ tab.label }}
                </button>
              }
            </div>
          } @else {
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex flex-wrap items-center gap-2">
                @for (txTab of transactionTypeFilters; track txTab.key) {
                  <button
                    type="button"
                    (click)="historyFilter.set(txTab.key)"
                    [class]="'px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors whitespace-nowrap cursor-pointer ' +
                      (historyFilter() === txTab.key
                        ? 'bg-indigo-950 text-white border-indigo-950'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50')"
                  >
                    {{ txTab.label }}
                  </button>
                }
              </div>
              @if (historyItemFilterId() !== null) {
                <button
                  type="button"
                  (click)="historyItemFilterId.set(null)"
                  class="text-xs font-bold text-indigo-600 hover:underline cursor-pointer"
                >
                  সব আইটেমের ইতিহাস দেখান
                </button>
              }
            </div>
          }
        </div>

        <!-- Stock List Table -->
        @if (activeTab() === 'stock') {
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th class="py-3 px-4">মালামাল ও SKU</th>
                  <th class="py-3 px-4">ব্র্যান্ড / ক্যাটাগরি</th>
                  <th class="py-3 px-4 text-center">বর্তমান মজুদ</th>
                  <th class="py-3 px-4 text-right">সর্বনিম্ন সীমা</th>
                  <th class="py-3 px-4 text-right">একক দর</th>
                  <th class="py-3 px-4 text-right">মোট মূল্য</th>
                  <th class="py-3 px-4 text-center">অবস্থা</th>
                  <th class="py-3 px-4 text-right">অ্যাকশন</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200 text-xs">
                @for (item of filteredInventory(); track item.id) {
                  <tr class="hover:bg-slate-50/80 transition-colors">
                    <td class="py-3 px-4">
                      <div class="font-black text-slate-900 text-sm leading-tight">{{ item.name }}</div>
                      <div class="flex items-center gap-2 mt-0.5 text-[11px] text-slate-500 font-medium">
                        @if (item.englishName) {
                          <span>{{ item.englishName }}</span>
                          <span>•</span>
                        }
                        <span class="font-mono text-[10px]">{{ item.sku }}</span>
                      </div>
                    </td>

                    <td class="py-3 px-4">
                      <div class="font-bold text-slate-800">{{ item.brand || 'অনির্ধারিত' }}</div>
                      <div class="text-[11px] text-slate-500 mt-0.5">{{ item.category }}</div>
                    </td>

                    <td class="py-3 px-4">
                      <div class="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          (click)="quickAdjust(item, -1)"
                          [disabled]="item.currentStock <= 0"
                          class="w-7 h-7 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 flex items-center justify-center font-black text-slate-700 cursor-pointer"
                          [attr.aria-label]="'Decrease stock for ' + item.name"
                        >-</button>
                        <div class="min-w-[4.5rem] text-center">
                          <span class="font-black text-sm text-slate-900 tabular-nums">
                            {{ toBengaliNumber(item.currentStock) }}
                          </span>
                          <span class="text-[11px] text-slate-500 ml-1">{{ item.unit }}</span>
                        </div>
                        <button
                          type="button"
                          (click)="quickAdjust(item, 1)"
                          class="w-7 h-7 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 flex items-center justify-center font-black text-slate-700 cursor-pointer"
                          [attr.aria-label]="'Increase stock for ' + item.name"
                        >+</button>
                      </div>
                    </td>

                    <td class="py-3 px-4 text-right font-bold text-slate-600 tabular-nums">
                      {{ toBengaliNumber(item.minStockThreshold) }} {{ item.unit }}
                    </td>

                    <td class="py-3 px-4 text-right font-bold text-slate-700 tabular-nums">
                      ৳{{ toBengaliNumber(item.unitRate.toLocaleString('en-US')) }}
                    </td>

                    <td class="py-3 px-4 text-right font-black text-slate-900 tabular-nums">
                      ৳{{ toBengaliNumber((item.currentStock * item.unitRate).toLocaleString('en-US')) }}
                    </td>

                    <td class="py-3 px-4 text-center">
                      <span
                        [class]="'inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold whitespace-nowrap ' + getStatusClasses(item.status)"
                      >
                        <mat-icon class="!text-xs !w-3.5 !h-3.5">{{ getStatusIcon(item.status) }}</mat-icon>
                        {{ getStatusLabel(item.status) }}
                      </span>
                    </td>

                    <td class="py-3 px-4">
                      <div class="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          (click)="openAdjustModal(item, 'restock')"
                          class="px-2.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-bold text-[11px] whitespace-nowrap cursor-pointer"
                        >
                          সমন্বয়
                        </button>
                        <button
                          type="button"
                          (click)="openItemModal(item)"
                          class="w-8 h-8 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                          [attr.aria-label]="'Edit ' + item.name"
                          title="এডিট করুন"
                        >
                          <mat-icon class="!text-base !w-4 !h-4">edit</mat-icon>
                        </button>
                        <button
                          type="button"
                          (click)="viewItemHistory(item)"
                          class="w-8 h-8 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                          [attr.aria-label]="'History for ' + item.name"
                          title="ইতিহাস দেখুন"
                        >
                          <mat-icon class="!text-base !w-4 !h-4">history</mat-icon>
                        </button>
                        <button
                          type="button"
                          (click)="deleteItem(item)"
                          class="w-8 h-8 rounded-lg border border-slate-200 text-slate-400 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 flex items-center justify-center cursor-pointer"
                          [attr.aria-label]="'Delete ' + item.name"
                          title="মুছে ফেলুন"
                        >
                          <mat-icon class="!text-base !w-4 !h-4">delete</mat-icon>
                        </button>
                      </div>
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="8" class="py-16 px-4 text-center">
                      <mat-icon class="!text-5xl !w-12 !h-12 text-slate-300 mx-auto mb-3">inventory_2</mat-icon>
                      <p class="text-sm font-bold text-slate-700">কোনো আইটেম পাওয়া যায়নি</p>
                      <p class="text-xs text-slate-500 mt-1">ফিল্টার পরিবর্তন করুন অথবা নতুন আইটেম যোগ করুন।</p>
                      <button
                        type="button"
                        (click)="openItemModal()"
                        class="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 cursor-pointer"
                      >
                        <mat-icon class="!text-sm !w-4 !h-4">add</mat-icon>
                        নতুন আইটেম যোগ করুন
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        } @else {
          <!-- Stock Movement History Table -->
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th class="py-3 px-4">সময়</th>
                  <th class="py-3 px-4">আইটেম</th>
                  <th class="py-3 px-4">ধরন</th>
                  <th class="py-3 px-4 text-right">পরিবর্তন</th>
                  <th class="py-3 px-4 text-center">পূর্বের → বর্তমান</th>
                  <th class="py-3 px-4">উৎস ও বিবরণ</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200 text-xs">
                @for (tx of filteredTransactions(); track tx.id) {
                  <tr class="hover:bg-slate-50/80 transition-colors">
                    <td class="py-3 px-4 text-slate-500 font-medium tabular-nums whitespace-nowrap">
                      {{ tx.timestamp | date:'dd/MM/yyyy hh:mm a' }}
                    </td>
                    <td class="py-3 px-4 font-black text-slate-900">{{ tx.itemName }}</td>
                    <td class="py-3 px-4">
                      <span [class]="'inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold whitespace-nowrap ' + getTxBadgeClass(tx.type)">
                        {{ getTxTypeLabel(tx.type) }}
                      </span>
                    </td>
                    <td class="py-3 px-4 text-right font-black tabular-nums whitespace-nowrap"
                        [class.text-emerald-700]="tx.quantityChange > 0"
                        [class.text-rose-700]="tx.quantityChange < 0"
                        [class.text-slate-600]="tx.quantityChange === 0">
                      {{ tx.quantityChange > 0 ? '+' : '' }}{{ toBengaliNumber(tx.quantityChange) }}
                    </td>
                    <td class="py-3 px-4 text-center font-bold text-slate-700 tabular-nums whitespace-nowrap">
                      {{ toBengaliNumber(tx.previousStock) }} → {{ toBengaliNumber(tx.newStock) }}
                    </td>
                    <td class="py-3 px-4">
                      <div class="font-bold text-slate-800">{{ tx.source }}</div>
                      @if (tx.note) {
                        <div class="text-[11px] text-slate-500">{{ tx.note }}</div>
                      }
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="6" class="py-16 px-4 text-center">
                      <mat-icon class="!text-5xl !w-12 !h-12 text-slate-300 mx-auto mb-3">receipt_long</mat-icon>
                      <p class="text-sm font-bold text-slate-700">এখনো কোনো স্টক লেনদেন রেকর্ড হয়নি</p>
                      <p class="text-xs text-slate-500 mt-1">চেকলিস্ট, সাইট বা ইনভেন্টরি থেকে স্টক পরিবর্তন করলে তা এখানে স্বয়ংক্রিয়ভাবে জমা হবে।</p>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>

      <!-- Restock / Adjust Stock Modal -->
      @if (adjustingItem(); as target) {
        <div class="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div class="bg-white rounded-2xl border border-slate-200 w-full max-w-md overflow-hidden">
            <div class="bg-indigo-950 text-white px-6 py-4 flex items-center justify-between">
              <div>
                <h3 class="text-lg font-black leading-tight">স্টক সমন্বয় করুন</h3>
                <p class="text-xs text-white/70 mt-0.5">{{ target.name }} (বর্তমান: {{ toBengaliNumber(target.currentStock) }} {{ target.unit }})</p>
              </div>
              <button
                type="button"
                (click)="closeAdjustModal()"
                class="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
                aria-label="Close modal"
              >
                <mat-icon>close</mat-icon>
              </button>
            </div>

            <div class="p-6 space-y-4">
              <div>
                <span class="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">কাজের ধরন</span>
                <div class="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    (click)="adjustMode.set('restock')"
                    [class]="'py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ' + (adjustMode() === 'restock' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-700 border-slate-200')"
                  >+ রিস্টক</button>
                  <button
                    type="button"
                    (click)="adjustMode.set('usage')"
                    [class]="'py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ' + (adjustMode() === 'usage' ? 'bg-rose-600 text-white border-rose-600' : 'bg-white text-slate-700 border-slate-200')"
                  >- ব্যবহার</button>
                  <button
                    type="button"
                    (click)="adjustMode.set('set')"
                    [class]="'py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ' + (adjustMode() === 'set' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-700 border-slate-200')"
                  >= সঠিক গণনা</button>
                </div>
              </div>

              <div>
                <label for="adjustQty" class="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  {{ adjustMode() === 'set' ? 'নতুন মোট মজুদ' : 'পরিমাণ' }} ({{ target.unit }})
                </label>
                <input
                  #adjQtyIn
                  id="adjustQty"
                  type="number"
                  min="0"
                  [value]="adjustQty()"
                  (input)="adjustQty.set(adjQtyIn.value)"
                  class="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-black text-slate-900 tabular-nums outline-none focus:border-indigo-500"
                  placeholder="0"
                >
              </div>

              <div>
                <label for="adjustNote" class="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  মন্তব্য / কারণ (ঐচ্ছিক)
                </label>
                <input
                  #adjNoteIn
                  id="adjustNote"
                  type="text"
                  [value]="adjustNote()"
                  (input)="adjustNote.set(adjNoteIn.value)"
                  class="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800 outline-none focus:border-indigo-500"
                  placeholder="যেমন: নতুন চালান এসেছে / সাইটে পাঠানো হয়েছে"
                >
              </div>

              <div class="flex gap-2.5 pt-2">
                <button
                  type="button"
                  (click)="closeAdjustModal()"
                  class="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 cursor-pointer"
                >বাতিল</button>
                <button
                  type="button"
                  (click)="confirmAdjustment()"
                  class="flex-1 py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-xs hover:bg-indigo-700 cursor-pointer"
                >আপডেট করুন</button>
              </div>
            </div>
          </div>
        </div>
      }

      <!-- Add / Edit Item Modal -->
      @if (showItemModal()) {
        <div class="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div class="bg-white rounded-2xl border border-slate-200 w-full max-w-lg overflow-hidden">
            <div class="bg-indigo-950 text-white px-6 py-4 flex items-center justify-between">
              <div>
                <h3 class="text-lg font-black leading-tight">
                  {{ itemForm().id ? 'আইটেম তথ্য এডিট করুন' : 'নতুন স্টক আইটেম যোগ করুন' }}
                </h3>
                <p class="text-xs text-white/70 mt-0.5">সঠিক সীমা দিলে কম স্টক স্বয়ংক্রিয়ভাবে সতর্ক করবে</p>
              </div>
              <button
                type="button"
                (click)="showItemModal.set(false)"
                class="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
                aria-label="Close modal"
              >
                <mat-icon>close</mat-icon>
              </button>
            </div>

            <div class="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div class="sm:col-span-2">
                <label for="invName" class="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">মালামালের নাম (বাংলা) *</label>
                <input
                  #fName
                  id="invName"
                  type="text"
                  [value]="itemForm().name"
                  (input)="updateFormField('name', fName.value)"
                  class="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-bold outline-none focus:border-indigo-500"
                  placeholder="যেমন: বেসিন মিক্সার"
                >
              </div>

              <div>
                <label for="invEngName" class="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">English Name</label>
                <input
                  #fEng
                  id="invEngName"
                  type="text"
                  [value]="itemForm().englishName"
                  (input)="updateFormField('englishName', fEng.value)"
                  class="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-medium outline-none focus:border-indigo-500"
                  placeholder="e.g. Basin Mixer"
                >
              </div>

              <div>
                <label for="invBrand" class="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">ব্র্যান্ড</label>
                <input
                  #fBrand
                  id="invBrand"
                  type="text"
                  [value]="itemForm().brand"
                  (input)="updateFormField('brand', fBrand.value)"
                  class="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-medium outline-none focus:border-indigo-500"
                  placeholder="RAK / RFL / Sharif"
                >
              </div>

              <div>
                <label for="invCategory" class="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">ক্যাটাগরি</label>
                <select
                  #fCat
                  id="invCategory"
                  [value]="itemForm().category"
                  (change)="updateFormField('category', fCat.value)"
                  class="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-bold bg-white outline-none focus:border-indigo-500"
                >
                  <option value="বেসিন ও ফিটিংস">বেসিন ও ফিটিংস</option>
                  <option value="কল ও মিক্সার">কল ও মিক্সার</option>
                  <option value="কমোড ও প্যান">কমোড ও প্যান</option>
                  <option value="পাইপ ও কানেক্টর">পাইপ ও কানেক্টর</option>
                  <option value="বাথরুম এক্সেসরিজ">বাথরুম এক্সেসরিজ</option>
                  <option value="সিমেন্ট ও কেমিক্যাল">সিমেন্ট ও কেমিক্যাল</option>
                </select>
              </div>

              <div>
                <label for="invUnit" class="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">একক (Unit)</label>
                <select
                  #fUnit
                  id="invUnit"
                  [value]="itemForm().unit"
                  (change)="updateFormField('unit', fUnit.value)"
                  class="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-bold bg-white outline-none focus:border-indigo-500"
                >
                  <option value="পিস">পিস</option>
                  <option value="সেট">সেট</option>
                  <option value="ব্যাগ">ব্যাগ</option>
                  <option value="কেজি">কেজি</option>
                  <option value="ফুট">ফুট</option>
                  <option value="বক্স">বক্স</option>
                </select>
              </div>

              <div>
                <label for="invStock" class="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">বর্তমান মজুদ</label>
                <input
                  #fStock
                  id="invStock"
                  type="number"
                  min="0"
                  [value]="itemForm().currentStock"
                  (input)="updateFormField('currentStock', fStock.value)"
                  class="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-black tabular-nums outline-none focus:border-indigo-500"
                >
              </div>

              <div>
                <label for="invThreshold" class="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">সর্বনিম্ন সতর্ক সীমা</label>
                <input
                  #fThresh
                  id="invThreshold"
                  type="number"
                  min="0"
                  [value]="itemForm().minStockThreshold"
                  (input)="updateFormField('minStockThreshold', fThresh.value)"
                  class="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-black tabular-nums outline-none focus:border-indigo-500"
                >
              </div>

              <div class="sm:col-span-2">
                <label for="invRate" class="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">একক দর (৳)</label>
                <input
                  #fRate
                  id="invRate"
                  type="number"
                  min="0"
                  [value]="itemForm().unitRate"
                  (input)="updateFormField('unitRate', fRate.value)"
                  class="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-black tabular-nums outline-none focus:border-indigo-500"
                >
              </div>

              <div class="sm:col-span-2 flex gap-2.5 pt-2">
                <button
                  type="button"
                  (click)="showItemModal.set(false)"
                  class="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 cursor-pointer"
                >বাতিল</button>
                <button
                  type="button"
                  (click)="saveItemForm()"
                  class="flex-1 py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-xs hover:bg-indigo-700 cursor-pointer"
                >সংরক্ষণ করুন</button>
              </div>
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class InventoryComponent {
  private dataService = inject(DataService);
  private notificationService = inject(NotificationService);

  inventory = this.dataService.inventory;
  transactions = this.dataService.stockTransactions;
  lowStockItems = this.dataService.lowStockItems;
  outOfStockItems = this.dataService.outOfStockItems;
  totalStockValue = this.dataService.totalStockValue;

  activeTab = signal<'stock' | 'history'>('stock');
  searchQuery = signal('');
  statusFilter = signal<'All' | 'Alerts' | StockStatus>('All');
  categoryFilter = signal('All');
  sortBy = signal<'alert' | 'stockAsc' | 'stockDesc' | 'valueDesc' | 'name'>('alert');
  historyFilter = signal<'All' | StockTransactionType>('All');
  historyItemFilterId = signal<number | null>(null);

  adjustingItem = signal<InventoryItem | null>(null);
  adjustMode = signal<'restock' | 'usage' | 'set'>('restock');
  adjustQty = signal('5');
  adjustNote = signal('');

  showItemModal = signal(false);
  itemForm = signal<{
    id?: number;
    name: string;
    englishName: string;
    brand: string;
    category: string;
    unit: string;
    currentStock: string;
    minStockThreshold: string;
    unitRate: string;
  }>({
    name: '',
    englishName: '',
    brand: '',
    category: 'বাথরুম এক্সেসরিজ',
    unit: 'পিস',
    currentStock: '0',
    minStockThreshold: '5',
    unitRate: '0'
  });

  readonly statusTabs: { key: 'All' | 'Alerts' | StockStatus; label: string }[] = [
    { key: 'All', label: 'সব (All)' },
    { key: 'Alerts', label: 'সতর্কতা (Alerts)' },
    { key: 'Out of Stock', label: 'স্টক শেষ' },
    { key: 'Low', label: 'অল্প স্টক' },
    { key: 'Normal', label: 'স্বাভাবিক' },
    { key: 'High', label: 'বেশি স্টক' }
  ];

  readonly transactionTypeFilters: { key: 'All' | StockTransactionType; label: string }[] = [
    { key: 'All', label: 'সব' },
    { key: 'restock', label: 'রিস্টক' },
    { key: 'usage', label: 'ব্যবহার' },
    { key: 'site_deduction', label: 'সাইটে খরচ' },
    { key: 'site_return', label: 'ফেরত' },
    { key: 'checklist_sync', label: 'চেকলিস্ট সিঙ্ক' },
    { key: 'adjustment', label: 'সমন্বয়' }
  ];

  totalUnitsCount = computed(() =>
    this.inventory().reduce((sum, item) => sum + item.currentStock, 0)
  );

  alertItems = computed(() =>
    [...this.outOfStockItems(), ...this.lowStockItems()].sort((a, b) => a.currentStock - b.currentStock)
  );

  categories = computed(() => {
    const set = new Set<string>();
    this.inventory().forEach(i => {
      if (i.category) set.add(i.category);
    });
    return Array.from(set);
  });

  filteredInventory = computed(() => {
    let list = [...this.inventory()];
    const query = this.searchQuery().trim().toLowerCase();
    if (query) {
      list = list.filter(item =>
        item.name.toLowerCase().includes(query) ||
        item.englishName.toLowerCase().includes(query) ||
        item.brand.toLowerCase().includes(query) ||
        item.sku.toLowerCase().includes(query)
      );
    }

    const status = this.statusFilter();
    if (status === 'Alerts') {
      list = list.filter(i => i.status === 'Low' || i.status === 'Out of Stock');
    } else if (status !== 'All') {
      list = list.filter(i => i.status === status);
    }

    const cat = this.categoryFilter();
    if (cat !== 'All') {
      list = list.filter(i => i.category === cat);
    }

    const sort = this.sortBy();
    const rank: Record<StockStatus, number> = {
      'Out of Stock': 0,
      'Low': 1,
      'Normal': 2,
      'High': 3
    };
    list.sort((a, b) => {
      if (sort === 'alert') {
        if (rank[a.status] !== rank[b.status]) return rank[a.status] - rank[b.status];
        return a.currentStock - b.currentStock;
      }
      if (sort === 'stockAsc') return a.currentStock - b.currentStock;
      if (sort === 'stockDesc') return b.currentStock - a.currentStock;
      if (sort === 'valueDesc') return (b.currentStock * b.unitRate) - (a.currentStock * a.unitRate);
      return a.name.localeCompare(b.name);
    });

    return list;
  });

  filteredTransactions = computed(() => {
    let list = [...this.transactions()];
    const itemId = this.historyItemFilterId();
    if (itemId !== null) {
      list = list.filter(tx => tx.itemId === itemId);
    }

    const txType = this.historyFilter();
    if (txType !== 'All') {
      list = list.filter(tx => tx.type === txType);
    }

    const query = this.searchQuery().trim().toLowerCase();
    if (query) {
      list = list.filter(tx =>
        tx.itemName.toLowerCase().includes(query) ||
        tx.source.toLowerCase().includes(query) ||
        tx.note.toLowerCase().includes(query)
      );
    }

    return list;
  });

  toBengaliNumber(val: number | string): string {
    const bengaliDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
    return val.toString().replace(/\d/g, d => bengaliDigits[parseInt(d, 10)]);
  }

  setSort(value: string) {
    if (value === 'alert' || value === 'stockAsc' || value === 'stockDesc' || value === 'valueDesc' || value === 'name') {
      this.sortBy.set(value);
    }
  }

  applyAlertFilter(filter: 'Alerts' | 'Low' | 'Out of Stock') {
    this.activeTab.set('stock');
    this.statusFilter.set(filter);
  }

  getStatusLabel(status: StockStatus): string {
    switch (status) {
      case 'Out of Stock': return 'স্টক শেষ';
      case 'Low': return 'অল্প স্টক';
      case 'High': return 'বেশি স্টক';
      default: return 'স্বাভাবিক';
    }
  }

  getStatusIcon(status: StockStatus): string {
    switch (status) {
      case 'Out of Stock': return 'error';
      case 'Low': return 'warning';
      case 'High': return 'trending_up';
      default: return 'check_circle';
    }
  }

  getStatusClasses(status: StockStatus): string {
    switch (status) {
      case 'Out of Stock': return 'bg-rose-100 text-rose-800';
      case 'Low': return 'bg-amber-100 text-amber-800';
      case 'High': return 'bg-emerald-100 text-emerald-800';
      default: return 'bg-slate-100 text-slate-700';
    }
  }

  getTxTypeLabel(type: StockTransactionType): string {
    switch (type) {
      case 'restock': return 'রিস্টক';
      case 'usage': return 'ব্যবহার';
      case 'site_deduction': return 'সাইটে খরচ';
      case 'site_return': return 'সাইট ফেরত';
      case 'checklist_sync': return 'চেকলিস্ট সিঙ্ক';
      default: return 'সমন্বয়';
    }
  }

  getTxBadgeClass(type: StockTransactionType): string {
    switch (type) {
      case 'restock':
      case 'site_return': return 'bg-emerald-50 text-emerald-800';
      case 'usage':
      case 'site_deduction': return 'bg-rose-50 text-rose-800';
      case 'checklist_sync': return 'bg-indigo-50 text-indigo-800';
      default: return 'bg-slate-100 text-slate-700';
    }
  }

  quickAdjust(item: InventoryItem, delta: number) {
    const result = this.dataService.adjustStock(
      item.id,
      delta,
      delta > 0 ? 'restock' : 'usage',
      'ইনভেন্টরি ড্যাশবোর্ড',
      delta > 0 ? 'দ্রুত স্টক যোগ' : 'দ্রুত স্টক কর্তন'
    );
    if (!result) return;
    if (result.outOfStock) {
      this.notificationService.error(`${result.item.name}-এর স্টক শেষ হয়ে গেছে!`);
    } else if (result.crossedLow) {
      this.notificationService.warning(`${result.item.name}-এর স্টক কম (${this.toBengaliNumber(result.item.currentStock)} ${result.item.unit})।`);
    }
  }

  openAdjustModal(item: InventoryItem, mode: 'restock' | 'usage' | 'set' = 'restock') {
    this.adjustingItem.set(item);
    this.adjustMode.set(mode);
    this.adjustQty.set(mode === 'set' ? String(item.currentStock) : '5');
    this.adjustNote.set('');
  }

  closeAdjustModal() {
    this.adjustingItem.set(null);
  }

  confirmAdjustment() {
    const target = this.adjustingItem();
    if (!target) return;
    const qty = parseNumericValue(this.adjustQty());
    if (qty < 0 || (this.adjustMode() !== 'set' && qty <= 0)) {
      this.notificationService.error('সঠিক সংখ্যা লিখুন।');
      return;
    }

    const mode = this.adjustMode();
    const note = this.adjustNote().trim() || (
      mode === 'restock' ? 'ম্যানুয়াল রিস্টক' :
      mode === 'usage' ? 'ম্যানুয়াল ব্যবহার/বিক্রি' : 'ফিজিক্যাল গণনা সমন্বয়'
    );

    const result = mode === 'set'
      ? this.dataService.setStockLevel(target.id, qty, 'ইনভেন্টরি সমন্বয়', note)
      : this.dataService.adjustStock(
          target.id,
          mode === 'restock' ? qty : -qty,
          mode === 'restock' ? 'restock' : 'usage',
          'ইনভেন্টরি সমন্বয়',
          note
        );

    if (result) {
      if (result.outOfStock) {
        this.notificationService.error(`${result.item.name}-এর স্টক শেষ হয়ে গেছে!`);
      } else if (result.crossedLow) {
        this.notificationService.warning(`${result.item.name}-এর স্টক সর্বনিম্ন সীমার নিচে নেমে এসেছে।`);
      } else {
        this.notificationService.success(`${result.item.name}-এর স্টক আপডেট হয়েছে (${this.toBengaliNumber(result.item.currentStock)} ${result.item.unit})।`);
      }
    }

    this.closeAdjustModal();
  }

  openItemModal(item?: InventoryItem) {
    if (item) {
      this.itemForm.set({
        id: item.id,
        name: item.name,
        englishName: item.englishName,
        brand: item.brand,
        category: item.category,
        unit: item.unit,
        currentStock: String(item.currentStock),
        minStockThreshold: String(item.minStockThreshold),
        unitRate: String(item.unitRate)
      });
    } else {
      this.itemForm.set({
        name: '',
        englishName: '',
        brand: '',
        category: 'বাথরুম এক্সেসরিজ',
        unit: 'পিস',
        currentStock: '0',
        minStockThreshold: '5',
        unitRate: '0'
      });
    }
    this.showItemModal.set(true);
  }

  updateFormField(field: string, value: string) {
    this.itemForm.update(prev => ({ ...prev, [field]: value }));
  }

  saveItemForm() {
    const form = this.itemForm();
    if (!form.name.trim()) {
      this.notificationService.error('মালামালের নাম অবশ্যই দিতে হবে।');
      return;
    }

    const saved = this.dataService.upsertInventoryItem({
      id: form.id,
      name: form.name,
      englishName: form.englishName,
      brand: form.brand,
      category: form.category,
      unit: form.unit,
      currentStock: parseNumericValue(form.currentStock),
      minStockThreshold: parseNumericValue(form.minStockThreshold),
      unitRate: parseNumericValue(form.unitRate)
    });

    this.notificationService.success(`${saved.name} সফলভাবে সংরক্ষিত হয়েছে।`);
    this.showItemModal.set(false);
  }

  viewItemHistory(item: InventoryItem) {
    this.historyItemFilterId.set(item.id);
    this.historyFilter.set('All');
    this.activeTab.set('history');
  }

  deleteItem(item: InventoryItem) {
    if (confirm(`আপনি কি "${item.name}" ইনভেন্টরি থেকে মুছে ফেলতে চান?`)) {
      this.dataService.deleteInventoryItem(item.id);
      this.notificationService.success(`${item.name} মুছে ফেলা হয়েছে।`);
    }
  }

  syncWithChecklist() {
    try {
      const raw = localStorage.getItem('shohel_enterprise_data');
      if (!raw) {
        this.notificationService.warning('ফিনিশিং চেকলিস্টে এখনো কোনো সংরক্ষিত তথ্য পাওয়া যায়নি।');
        return;
      }
      const parsed = JSON.parse(raw);
      const items = Array.isArray(parsed?.items) ? parsed.items : [];
      const { addedCount, updatedCount } = this.dataService.syncChecklistCatalog(items);
      if (addedCount === 0 && updatedCount === 0) {
        this.notificationService.success('চেকলিস্ট ও ইনভেন্টরি ইতোমধ্যেই সম্পূর্ণ সিঙ্ক অবস্থায় আছে।');
      } else {
        this.notificationService.success(
          `সিঙ্ক সম্পন্ন: ${this.toBengaliNumber(addedCount)}টি নতুন যুক্ত, ${this.toBengaliNumber(updatedCount)}টি আপডেট হয়েছে।`
        );
      }
    } catch (err) {
      console.error('Checklist sync failed:', err);
      this.notificationService.error('চেকলিস্ট সিঙ্ক করতে সমস্যা হয়েছে।');
    }
  }

  exportCSV() {
    try {
      const rows: string[] = [
        '"মেসার্স সোহেল এন্টারপ্রাইজ - ইনভেন্টরি স্টক রিপোর্ট"',
        `"তারিখ: ${new Date().toLocaleDateString('bn-BD')}"`,
        '',
        '"SKU","নাম (Bengali)","English Name","ব্র্যান্ড","ক্যাটাগরি","বর্তমান মজুদ","একক","সর্বনিম্ন সীমা","একক দর","মোট মূল্য","অবস্থা"'
      ];

      this.inventory().forEach(item => {
        const total = item.currentStock * item.unitRate;
        rows.push(
          `"${item.sku}","${item.name}","${item.englishName}","${item.brand}","${item.category}","${item.currentStock}","${item.unit}","${item.minStockThreshold}","${item.unitRate}","${total}","${item.status}"`
        );
      });

      const blob = new Blob(['\uFEFF' + rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Sohel_Enterprise_Inventory_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      this.notificationService.success('ইনভেন্টরি CSV রিপোর্ট ডাউনলোড হয়েছে।');
    } catch (err) {
      console.error('Inventory CSV export failed:', err);
      this.notificationService.error('CSV এক্সপোর্টে সমস্যা হয়েছে।');
    }
  }
}
