import { ChangeDetectionStrategy, Component, inject, output, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ErpAttendance, ErpDataService, ErpFinanceEntry, ErpWorker } from './erp-data.service';
import { FirebaseService } from './firebase.service';
import { NotificationService } from './notification.service';
import { A4DocumentPayload } from './document-engine';

interface WorkerPayrollRow {
  worker: ErpWorker;
  presentDays: number;
  halfDays: number;
  absentDays: number;
  totalOtHours: number;
  grossEarned: number;
  currentAdvance: number;
  paidThisMonth: number;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-erp-attendance',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="space-y-5">
      <!-- Header -->
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-xl font-extrabold text-slate-100">
            {{ isBn() ? 'হাজিরা, ওভারটাইম ও মাসিক বেতন (পেরোল)' : 'Attendance, Overtime & Monthly Payroll' }}
          </h2>
          <p class="text-xs text-slate-400">
            {{ isBn()
              ? 'এক ক্লিকে সবার হাজিরা, স্বয়ংক্রিয় অগ্রিম কর্তন এবং সরাসরি হিসাব (Cashbook)-এ বেতন পোস্টিং'
              : 'One-click bulk attendance, automatic advance deduction & atomic salary posting to Accounts' }}
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <div class="inline-flex rounded-xl border border-[#d4af37]/30 bg-[#080e1a] p-0.5 text-xs font-bold">
            <button
              type="button"
              (click)="activeView.set('daily')"
              class="px-3 py-1.5 rounded-lg transition-colors"
              [class]="activeView() === 'daily' ? 'bg-[#d4af37] text-[#050811]' : 'text-slate-300 hover:text-white'">
              {{ isBn() ? 'দৈনিক হাজিরা' : 'Daily Attendance' }}
            </button>
            <button
              type="button"
              (click)="activeView.set('payroll')"
              class="px-3 py-1.5 rounded-lg transition-colors"
              [class]="activeView() === 'payroll' ? 'bg-[#d4af37] text-[#050811]' : 'text-slate-300 hover:text-white'">
              {{ isBn() ? 'মাসিক বেতন শিট' : 'Monthly Payroll' }}
            </button>
          </div>
          @if (activeView() === 'daily') {
            <button type="button" (click)="exportAttendanceReport()" class="se-btn-primary text-xs py-2 px-3.5">
              <mat-icon class="!text-base">print</mat-icon>
              <span>{{ isBn() ? 'A4 হাজিরা রিপোর্ট' : 'A4 Attendance Report' }}</span>
            </button>
          } @else {
            <button type="button" (click)="exportMonthlyPayrollPdf()" class="se-btn-primary text-xs py-2 px-3.5">
              <mat-icon class="!text-base">print</mat-icon>
              <span>{{ isBn() ? 'A4 বেতন শিট' : 'A4 Payroll Sheet' }}</span>
            </button>
          }
        </div>
      </div>

      @if (activeView() === 'daily') {
        <!-- Daily Controls -->
        <div class="se-card p-4 flex flex-wrap items-end gap-3">
          <div>
            <label for="att-date" class="text-[11px] font-semibold text-slate-400 block mb-1">
              {{ isBn() ? 'হাজিরার তারিখ' : 'Attendance Date' }}
            </label>
            <input id="att-date" type="date" [ngModel]="selectedDate()" (ngModelChange)="selectedDate.set($event)" class="se-input w-auto font-mono" />
          </div>
          <div class="flex-1 min-w-[180px]">
            <label for="att-proj" class="text-[11px] font-semibold text-slate-400 block mb-1">
              {{ isBn() ? 'ডিফল্ট সাইট' : 'Default Site' }}
            </label>
            <select id="att-proj" [(ngModel)]="defaultProjectId" class="se-input">
              <option value="">{{ isBn() ? 'কর্মীর নির্ধারিত সাইট' : "All / Worker's Assigned Site" }}</option>
              @for (p of data.projects(); track p.id) { <option [value]="p.id">{{ p.name }}</option> }
            </select>
          </div>
          @if (fb.canManageProjects() && unmarkedActiveCount() > 0) {
            <button
              type="button"
              (click)="markAllPresent()"
              [disabled]="bulkMarking()"
              class="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold bg-emerald-500/20 border border-emerald-400/45 text-emerald-200 hover:bg-emerald-500/30 transition-colors disabled:opacity-50">
              <mat-icon class="!text-base" [class.animate-spin]="bulkMarking()">{{ bulkMarking() ? 'autorenew' : 'done_all' }}</mat-icon>
              <span>{{ isBn() ? 'সবাইকে উপস্থিত করুন (' + unmarkedActiveCount() + ')' : 'Mark All Present (' + unmarkedActiveCount() + ')' }}</span>
            </button>
          }
          <div class="text-right ml-auto">
            <p class="text-[10px] text-slate-500 uppercase">{{ isBn() ? 'আজকের মোট মজুরি' : 'Total Wage' }} ({{ selectedDate() }})</p>
            <p class="text-lg font-mono font-extrabold text-[#f4dc82] tabular-nums">৳{{ totalWageForDate() | number:'1.0-0' }}</p>
          </div>
        </div>

        @if (data.workers().length === 0) {
          <div class="se-card p-10 text-center text-sm text-slate-400">
            {{ isBn() ? 'হাজিরা দেওয়ার জন্য আগে কর্মচারী যোগ করুন।' : 'Add workers first to mark daily attendance.' }}
          </div>
        } @else {
          <div class="se-card overflow-x-auto">
            <table class="w-full text-left text-xs min-w-[680px]">
              <thead>
                <tr class="border-b border-[#d4af37]/15 text-[11px] uppercase text-slate-400 bg-[#080e1a]">
                  <th class="py-3 px-4">{{ isBn() ? 'কর্মচারী' : 'Worker' }}</th>
                  <th class="py-3 px-4">{{ isBn() ? 'দৈনিক হার' : 'Daily Rate' }}</th>
                  <th class="py-3 px-4">{{ isBn() ? 'অবস্থা' : 'Status' }}</th>
                  <th class="py-3 px-4">{{ isBn() ? 'ওভারটাইম ঘণ্টা' : 'OT Hours' }}</th>
                  <th class="py-3 px-4 text-right">{{ isBn() ? 'হিসাবকৃত মজুরি' : 'Calculated Wage' }}</th>
                  <th class="py-3 px-4 text-right">{{ isBn() ? 'অ্যাকশন' : 'Action' }}</th>
                </tr>
              </thead>
              <tbody>
                @for (w of data.workers(); track w.id) {
                  <tr class="border-b border-[#d4af37]/12 hover:bg-[#132035]/50">
                    <td class="py-3 px-4">
                      <p class="font-semibold text-slate-100">{{ w.name }}</p>
                      <p class="text-[11px] text-slate-400 font-mono">{{ w.employeeCode }} · {{ w.assignedProjectName || (isBn() ? 'অনির্ধারিত' : 'Unassigned') }}</p>
                    </td>
                    <td class="py-3 px-4 font-mono text-slate-300">৳{{ w.dailyWage }} <span class="text-slate-500">(OT ৳{{ w.overtimeRate }}/h)</span></td>
                    <td class="py-3 px-4">
                      @if (existingFor(w.id); as rec) {
                        <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase border"
                          [class]="rec.status === 'Present' ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300' : rec.status === 'Half Day' ? 'border-amber-400/30 bg-amber-400/10 text-amber-300' : 'border-rose-400/30 bg-rose-400/10 text-rose-300'">
                          {{ rec.status }}
                        </span>
                      } @else {
                        <span class="text-slate-500">{{ isBn() ? 'বাকি' : 'Unmarked' }}</span>
                      }
                    </td>
                    <td class="py-3 px-4">
                      <label [attr.for]="'ot-' + w.id" class="sr-only">Overtime hours</label>
                      <input [id]="'ot-' + w.id" type="number" min="0" max="24" [ngModel]="otHours[w.id] ?? existingFor(w.id)?.overtimeHours ?? 0" (ngModelChange)="otHours[w.id] = +$event" class="se-input w-20 py-1 px-2 text-xs font-mono" />
                    </td>
                    <td class="py-3 px-4 text-right font-mono font-bold text-slate-100 tabular-nums">
                      ৳{{ (existingFor(w.id)?.wageCalculated ?? 0) | number:'1.0-0' }}
                    </td>
                    <td class="py-3 px-4 text-right">
                      <div class="inline-flex gap-1.5">
                        <button type="button" (click)="mark(w, 'Present')" class="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/30 text-emerald-300 text-[11px] font-semibold">P</button>
                        <button type="button" (click)="mark(w, 'Half Day')" class="px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/30 text-amber-300 text-[11px] font-semibold">H</button>
                        <button type="button" (click)="mark(w, 'Absent')" class="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-rose-300 text-[11px] font-semibold">A</button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      } @else {
        <!-- Monthly Payroll Controls & KPIs -->
        <div class="se-card p-4 flex flex-wrap items-end justify-between gap-3">
          <div class="flex flex-wrap items-end gap-3">
            <div>
              <label for="pay-month" class="text-[11px] font-semibold text-slate-400 block mb-1">
                {{ isBn() ? 'বেতনের মাস' : 'Payroll Month' }}
              </label>
              <input id="pay-month" type="month" [ngModel]="selectedMonth()" (ngModelChange)="selectedMonth.set($event)" class="se-input w-auto font-mono" />
            </div>
            <div class="text-xs text-slate-400 pb-2">
              {{ isBn()
                ? 'অগ্রিম টাকা স্বয়ংক্রিয়ভাবে কর্তন করে Accounts-এ পোস্টিং করা হবে।'
                : 'Advance balance is auto-deducted and posted directly to Accounts cashbook.' }}
            </div>
          </div>
          @if (!fb.canManageFinance()) {
            <span class="text-[11px] px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-400/30 text-amber-300 font-semibold">
              {{ isBn() ? 'বেতন পোস্ট করতে Admin / Accountant অনুমতি প্রয়োজন' : 'Admin / Accountant role required to post payments' }}
            </span>
          }
        </div>

        <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div class="se-card p-4">
            <p class="text-[10px] uppercase text-slate-400">{{ isBn() ? 'মোট অর্জিত মজুরি' : 'Gross Earned' }}</p>
            <p class="text-lg sm:text-xl font-mono font-extrabold text-slate-100 tabular-nums">৳{{ payrollTotals().gross | number:'1.0-0' }}</p>
          </div>
          <div class="se-card p-4">
            <p class="text-[10px] uppercase text-slate-400">{{ isBn() ? 'মোট অগ্রিম বাকি' : 'Total Advance Due' }}</p>
            <p class="text-lg sm:text-xl font-mono font-extrabold text-amber-300 tabular-nums">৳{{ payrollTotals().advance | number:'1.0-0' }}</p>
          </div>
          <div class="se-card p-4">
            <p class="text-[10px] uppercase text-slate-400">{{ isBn() ? 'নিট প্রদেয় বেতন' : 'Net Payable' }}</p>
            <p class="text-lg sm:text-xl font-mono font-extrabold text-[#f4dc82] tabular-nums">৳{{ payrollTotals().netPayable | number:'1.0-0' }}</p>
          </div>
          <div class="se-card p-4">
            <p class="text-[10px] uppercase text-slate-400">{{ isBn() ? 'এই মাসে পরিশোধিত' : 'Paid This Month' }}</p>
            <p class="text-lg sm:text-xl font-mono font-extrabold text-emerald-300 tabular-nums">৳{{ payrollTotals().paid | number:'1.0-0' }}</p>
          </div>
        </div>

        @if (payrollRows().length === 0) {
          <div class="se-card p-10 text-center text-sm text-slate-400">
            {{ isBn() ? 'কোনো কর্মচারী পাওয়া যায়নি।' : 'No workers found.' }}
          </div>
        } @else {
          <div class="se-card overflow-x-auto">
            <table class="w-full text-left text-xs min-w-[820px]">
              <thead>
                <tr class="border-b border-[#d4af37]/15 text-[11px] uppercase text-slate-400 bg-[#080e1a]">
                  <th class="py-3 px-4">{{ isBn() ? 'কর্মচারী' : 'Worker' }}</th>
                  <th class="py-3 px-3 text-center">{{ isBn() ? 'হাজিরা (P/H/A)' : 'Days (P/H/A)' }}</th>
                  <th class="py-3 px-3 text-right">{{ isBn() ? 'অর্জিত বেতন' : 'Gross Earned' }}</th>
                  <th class="py-3 px-3 text-right">{{ isBn() ? 'অগ্রিম বাকি' : 'Advance Bal.' }}</th>
                  <th class="py-3 px-3 text-right">{{ isBn() ? 'অগ্রিম কর্তন' : 'Deduct Adv.' }}</th>
                  <th class="py-3 px-3 text-right">{{ isBn() ? 'নিট প্রদেয়' : 'Net Pay' }}</th>
                  <th class="py-3 px-3 text-center">{{ isBn() ? 'অবস্থা' : 'Status' }}</th>
                  <th class="py-3 px-4 text-right">{{ isBn() ? 'অ্যাকশন' : 'Actions' }}</th>
                </tr>
              </thead>
              <tbody>
                @for (row of payrollRows(); track row.worker.id) {
                  <tr class="border-b border-[#d4af37]/12 hover:bg-[#132035]/50">
                    <td class="py-3 px-4">
                      <p class="font-semibold text-slate-100">{{ row.worker.name }}</p>
                      <p class="text-[10px] text-slate-400 font-mono">{{ row.worker.employeeCode }} · OT {{ row.totalOtHours }}h</p>
                    </td>
                    <td class="py-3 px-3 text-center font-mono text-slate-200">
                      <span class="text-emerald-300">{{ row.presentDays }}</span> /
                      <span class="text-amber-300">{{ row.halfDays }}</span> /
                      <span class="text-rose-300">{{ row.absentDays }}</span>
                    </td>
                    <td class="py-3 px-3 text-right font-mono text-slate-100 tabular-nums">৳{{ row.grossEarned | number:'1.0-0' }}</td>
                    <td class="py-3 px-3 text-right font-mono text-amber-300 tabular-nums">৳{{ row.currentAdvance | number:'1.0-0' }}</td>
                    <td class="py-3 px-3 text-right">
                      <input
                        type="number"
                        min="0"
                        [max]="Math.min(row.currentAdvance, row.grossEarned)"
                        [ngModel]="getDeductAmount(row)"
                        (ngModelChange)="advanceDeductMap[row.worker.id] = +$event"
                        class="se-input w-24 py-1 px-2 text-xs font-mono text-right ml-auto"
                        [attr.aria-label]="'Advance deduction for ' + row.worker.name" />
                    </td>
                    <td class="py-3 px-3 text-right font-mono font-bold text-[#f4dc82] tabular-nums">
                      ৳{{ getNetPay(row) | number:'1.0-0' }}
                    </td>
                    <td class="py-3 px-3 text-center">
                      @if (row.paidThisMonth > 0) {
                        <span class="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-[10px] font-bold">
                          {{ isBn() ? 'পরিশোধিত' : 'Paid' }} (৳{{ row.paidThisMonth | number:'1.0-0' }})
                        </span>
                      } @else if (row.grossEarned === 0) {
                        <span class="text-slate-500 text-[10px]">{{ isBn() ? 'হাজিরা নেই' : 'No Logs' }}</span>
                      } @else {
                        <span class="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/35 text-amber-300 text-[10px] font-bold">
                          {{ isBn() ? 'বাকি' : 'Due' }}
                        </span>
                      }
                    </td>
                    <td class="py-3 px-4 text-right">
                      <div class="inline-flex gap-1.5">
                        @if (fb.canManageFinance()) {
                          <button
                            type="button"
                            (click)="openAdvanceModal(row.worker)"
                            class="se-btn-secondary text-[10px] py-1 px-2 border-amber-400/35 text-amber-200">
                            {{ isBn() ? '+ অগ্রিম' : '+ Advance' }}
                          </button>
                          <button
                            type="button"
                            (click)="openPayModal(row)"
                            [disabled]="row.grossEarned <= 0"
                            class="se-btn-primary text-[10px] py-1 px-2.5 disabled:opacity-40">
                            {{ isBn() ? 'বেতন দিন' : 'Pay & Post' }}
                          </button>
                        }
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      }

      <!-- Give Worker Advance Modal -->
      @if (advanceTarget(); as w) {
        <div class="fixed inset-0 z-[420] bg-slate-950/85 backdrop-blur-sm p-4 flex items-center justify-center">
          <div class="se-card w-full max-w-md p-5 space-y-4">
            <div class="flex items-center justify-between border-b border-[#d4af37]/15 pb-3">
              <div>
                <h3 class="text-base font-bold text-slate-100">{{ isBn() ? 'অগ্রিম টাকা প্রদান' : 'Issue Worker Advance' }}</h3>
                <p class="text-[11px] text-[#f4dc82]">{{ w.name }} · {{ w.employeeCode }}</p>
              </div>
              <button type="button" (click)="advanceTarget.set(null)" class="text-slate-400"><mat-icon>close</mat-icon></button>
            </div>
            <div class="space-y-3 text-xs">
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label for="adv-amt" class="text-slate-300 font-semibold block mb-1">{{ isBn() ? 'পরিমাণ (টাকা)' : 'Amount (BDT)' }} *</label>
                  <input id="adv-amt" type="number" min="1" [(ngModel)]="advanceForm.amount" class="se-input font-mono" />
                </div>
                <div>
                  <label for="adv-method" class="text-slate-300 font-semibold block mb-1">{{ isBn() ? 'মাধ্যম' : 'Method' }}</label>
                  <select id="adv-method" [(ngModel)]="advanceForm.paymentMethod" class="se-input">
                    <option value="Cash">Cash</option>
                    <option value="bKash">bKash</option>
                    <option value="Nagad">Nagad</option>
                    <option value="Bank">Bank</option>
                    <option value="Check">Check</option>
                  </select>
                </div>
              </div>
              <div>
                <label for="adv-date" class="text-slate-300 font-semibold block mb-1">{{ isBn() ? 'তারিখ' : 'Date' }}</label>
                <input id="adv-date" type="date" [(ngModel)]="advanceForm.date" class="se-input font-mono" />
              </div>
              <div>
                <label for="adv-note" class="text-slate-300 font-semibold block mb-1">{{ isBn() ? 'মন্তব্য' : 'Note' }}</label>
                <input id="adv-note" type="text" [(ngModel)]="advanceForm.note" class="se-input" />
              </div>
            </div>
            <div class="flex justify-end gap-2">
              <button type="button" (click)="advanceTarget.set(null)" class="se-btn-secondary text-xs">{{ isBn() ? 'বাতিল' : 'Cancel' }}</button>
              <button type="button" [disabled]="submittingAction()" (click)="submitAdvance()" class="se-btn-primary text-xs">
                {{ submittingAction() ? '...' : (isBn() ? 'অগ্রিম ও হিসাব সেভ করুন' : 'Issue & Post to Accounts') }}
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Pay Monthly Salary Modal -->
      @if (payTarget(); as row) {
        <div class="fixed inset-0 z-[420] bg-slate-950/85 backdrop-blur-sm p-4 flex items-center justify-center">
          <div class="se-card w-full max-w-md p-5 space-y-4">
            <div class="flex items-center justify-between border-b border-[#d4af37]/15 pb-3">
              <div>
                <h3 class="text-base font-bold text-slate-100">{{ isBn() ? 'বেতন পরিশোধ ও পোস্টিং' : 'Post Monthly Salary' }}</h3>
                <p class="text-[11px] text-[#f4dc82]">{{ row.worker.name }} · {{ selectedMonth() }}</p>
              </div>
              <button type="button" (click)="payTarget.set(null)" class="text-slate-400"><mat-icon>close</mat-icon></button>
            </div>
            <div class="rounded-xl bg-[#080e1a] border border-[#d4af37]/15 p-3 space-y-1.5 text-xs">
              <div class="flex justify-between"><span class="text-slate-400">{{ isBn() ? 'মোট অর্জিত মজুরি:' : 'Gross Earned:' }}</span><span class="font-mono font-bold text-slate-100">৳{{ row.grossEarned | number:'1.0-0' }}</span></div>
              <div class="flex justify-between"><span class="text-slate-400">{{ isBn() ? 'অগ্রিম কর্তন:' : 'Advance Deduction:' }}</span><span class="font-mono font-bold text-amber-300">-৳{{ getDeductAmount(row) | number:'1.0-0' }}</span></div>
              <div class="flex justify-between border-t border-[#d4af37]/15 pt-1.5 text-sm"><span class="font-bold text-slate-200">{{ isBn() ? 'নিট প্রদেয়:' : 'Net Cash Payout:' }}</span><span class="font-mono font-extrabold text-[#f4dc82]">৳{{ getNetPay(row) | number:'1.0-0' }}</span></div>
            </div>
            <div class="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label for="pay-method" class="text-slate-300 font-semibold block mb-1">{{ isBn() ? 'পেমেন্ট মাধ্যম' : 'Payment Method' }}</label>
                <select id="pay-method" [(ngModel)]="payForm.paymentMethod" class="se-input">
                  <option value="Cash">Cash</option>
                  <option value="bKash">bKash</option>
                  <option value="Nagad">Nagad</option>
                  <option value="Bank">Bank</option>
                  <option value="Check">Check</option>
                </select>
              </div>
              <div>
                <label for="pay-date" class="text-slate-300 font-semibold block mb-1">{{ isBn() ? 'তারিখ' : 'Payment Date' }}</label>
                <input id="pay-date" type="date" [(ngModel)]="payForm.date" class="se-input font-mono" />
              </div>
            </div>
            <div class="text-xs">
              <label for="pay-note" class="text-slate-300 font-semibold block mb-1">{{ isBn() ? 'মন্তব্য' : 'Remarks' }}</label>
              <input id="pay-note" type="text" [(ngModel)]="payForm.note" class="se-input" />
            </div>
            <div class="flex justify-end gap-2">
              <button type="button" (click)="payTarget.set(null)" class="se-btn-secondary text-xs">{{ isBn() ? 'বাতিল' : 'Cancel' }}</button>
              <button type="button" [disabled]="submittingAction()" (click)="confirmPaySalary()" class="se-btn-primary text-xs">
                {{ submittingAction() ? '...' : (isBn() ? 'পরিশোধ নিশ্চিত ও পোস্টিং' : 'Confirm & Post Salary') }}
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class ErpAttendanceComponent {
  protected readonly data = inject(ErpDataService);
  protected readonly fb = inject(FirebaseService);
  private readonly notify = inject(NotificationService);
  protected readonly Math = Math;
  openDoc = output<A4DocumentPayload>();

  readonly isBn = this.data.isBn;
  readonly activeView = signal<'daily' | 'payroll'>('daily');
  readonly selectedDate = signal(new Date().toISOString().slice(0, 10));
  readonly selectedMonth = signal(new Date().toISOString().slice(0, 7));
  readonly bulkMarking = signal(false);
  readonly submittingAction = signal(false);
  readonly advanceTarget = signal<ErpWorker | null>(null);
  readonly payTarget = signal<WorkerPayrollRow | null>(null);

  protected defaultProjectId = '';
  protected otHours: Partial<Record<string, number>> = {};
  protected advanceDeductMap: Partial<Record<string, number>> = {};
  protected advanceForm: { amount: number; paymentMethod: ErpFinanceEntry['paymentMethod']; date: string; note: string } = {
    amount: 1000, paymentMethod: 'Cash', date: new Date().toISOString().slice(0, 10), note: '',
  };
  protected payForm: { paymentMethod: ErpFinanceEntry['paymentMethod']; date: string; note: string } = {
    paymentMethod: 'Cash', date: new Date().toISOString().slice(0, 10), note: '',
  };

  protected readonly dateRecords = computed(() => this.data.attendance().filter((a) => a.date === this.selectedDate()));
  protected readonly totalWageForDate = computed(() => this.dateRecords().reduce((sum, r) => sum + r.wageCalculated, 0));
  protected readonly unmarkedActiveCount = computed(() => {
    const marked = new Set(this.dateRecords().map((r) => r.workerId));
    return this.data.workers().filter((w) => w.status === 'Active' && !marked.has(w.id)).length;
  });

  protected readonly payrollRows = computed<WorkerPayrollRow[]>(() => {
    const month = this.selectedMonth();
    const monthAtt = this.data.attendance().filter((a) => a.date.startsWith(month));
    const monthPayroll = this.data.financeEntries().filter(
      (f) => f.entryType === 'worker_payroll' && (f.date.startsWith(month) || f.category.includes(month)),
    );
    return this.data.workers().map((worker) => {
      const logs = monthAtt.filter((a) => a.workerId === worker.id);
      const presentDays = logs.filter((l) => l.status === 'Present').length;
      const halfDays = logs.filter((l) => l.status === 'Half Day').length;
      const absentDays = logs.filter((l) => l.status === 'Absent').length;
      const totalOtHours = logs.reduce((s, l) => s + (Number(l.overtimeHours) || 0), 0);
      const grossEarned = logs.reduce((s, l) => s + (Number(l.wageCalculated) || 0), 0);
      const paidThisMonth = monthPayroll
        .filter((f) => f.partyName.trim().toLowerCase() === worker.name.trim().toLowerCase())
        .reduce((s, f) => s + f.amount, 0);
      return {
        worker, presentDays, halfDays, absentDays, totalOtHours, grossEarned,
        currentAdvance: Math.max(0, Number(worker.advanceBalance) || 0),
        paidThisMonth,
      };
    });
  });

  protected readonly payrollTotals = computed(() => {
    const rows = this.payrollRows();
    return {
      gross: rows.reduce((s, r) => s + r.grossEarned, 0),
      advance: rows.reduce((s, r) => s + r.currentAdvance, 0),
      netPayable: rows.reduce((s, r) => s + this.getNetPay(r), 0),
      paid: rows.reduce((s, r) => s + r.paidThisMonth, 0),
    };
  });

  existingFor(workerId: string): ErpAttendance | undefined {
    return this.dateRecords().find((r) => r.workerId === workerId);
  }

  getDeductAmount(row: WorkerPayrollRow): number {
    const maxAllowed = Math.min(row.currentAdvance, row.grossEarned);
    const raw = this.advanceDeductMap[row.worker.id];
    if (raw === undefined || Number.isNaN(raw)) return maxAllowed;
    return Math.min(maxAllowed, Math.max(0, Math.round(raw)));
  }

  getNetPay(row: WorkerPayrollRow): number {
    return Math.max(0, row.grossEarned - this.getDeductAmount(row));
  }

  async mark(w: ErpWorker, status: ErpAttendance['status']) {
    const ot = Math.max(0, Math.min(24, Number(this.otHours[w.id] ?? this.existingFor(w.id)?.overtimeHours ?? 0)));
    const base = status === 'Present' ? w.dailyWage : status === 'Half Day' ? Math.round(w.dailyWage / 2) : 0;
    const wageCalculated = base + Math.round(ot * w.overtimeRate);
    const projId = this.defaultProjectId || w.assignedProjectId;
    const projName = this.data.projects().find((p) => p.id === projId)?.name || w.assignedProjectName || '';
    try {
      await this.data.markAttendance({ date: this.selectedDate(), workerId: w.id, workerName: w.name, projectId: projId, projectName: projName, status, overtimeHours: ot, wageCalculated, notes: '' });
      this.notify.success(`${w.name}: ${status} (৳${wageCalculated})`);
    } catch { this.notify.error('Could not mark attendance.'); }
  }

  async markAllPresent() {
    this.bulkMarking.set(true);
    try {
      const count = await this.data.markAllWorkersPresent(this.selectedDate(), this.defaultProjectId || undefined);
      if (count > 0) {
        this.notify.success(
          this.isBn() ? `${count} জন কর্মচারীকে উপস্থিত মার্ক করা হয়েছে।` : `Marked ${count} active workers Present.`,
        );
      } else {
        this.notify.warning(this.isBn() ? 'সবাই ইতিমধ্যে মার্ক করা আছে।' : 'All active workers are already marked.');
      }
    } catch {
      this.notify.error('Could not mark all workers present.');
    } finally {
      this.bulkMarking.set(false);
    }
  }

  openAdvanceModal(w: ErpWorker) {
    this.advanceForm = { amount: 1000, paymentMethod: 'Cash', date: new Date().toISOString().slice(0, 10), note: '' };
    this.advanceTarget.set(w);
  }

  async submitAdvance() {
    const w = this.advanceTarget();
    if (!w || Number(this.advanceForm.amount) <= 0) return;
    this.submittingAction.set(true);
    try {
      const ref = await this.data.issueWorkerAdvance({
        worker: w,
        amount: Number(this.advanceForm.amount),
        paymentMethod: this.advanceForm.paymentMethod,
        date: this.advanceForm.date,
        note: this.advanceForm.note,
      });
      this.notify.success(
        this.isBn() ? `অগ্রিম প্রদান সম্পন্ন (${ref})` : `Advance issued & posted (${ref}).`,
      );
      this.advanceTarget.set(null);
    } catch {
      this.notify.error('Failed to issue advance.');
    } finally {
      this.submittingAction.set(false);
    }
  }

  openPayModal(row: WorkerPayrollRow) {
    this.payForm = { paymentMethod: 'Cash', date: new Date().toISOString().slice(0, 10), note: '' };
    this.payTarget.set(row);
  }

  async confirmPaySalary() {
    const row = this.payTarget();
    if (!row) return;
    this.submittingAction.set(true);
    try {
      const deduct = this.getDeductAmount(row);
      const res = await this.data.payWorkerMonthlySalary({
        worker: row.worker,
        month: this.selectedMonth(),
        grossEarned: row.grossEarned,
        advanceDeduct: deduct,
        paymentMethod: this.payForm.paymentMethod,
        date: this.payForm.date,
        note: this.payForm.note,
      });
      delete this.advanceDeductMap[row.worker.id];
      this.notify.success(
        this.isBn()
          ? `${row.worker.name}-এর বেতন পরিশোধ সম্পন্ন (নিট ৳${res.netPaid})`
          : `Payroll posted for ${row.worker.name}: Net ৳${res.netPaid} (${res.refNo}).`,
      );
      this.payTarget.set(null);
    } catch {
      this.notify.error('Failed to post monthly salary.');
    } finally {
      this.submittingAction.set(false);
    }
  }

  async exportAttendanceReport() {
    const records = this.dateRecords();
    const refNo = `SE-ATT-${this.selectedDate().replace(/-/g, '')}`;
    try {
      const issued = await this.data.issueOfficialDocument({ refNo, docType: 'Worker Attendance Report', title: `Daily Attendance Report (${this.selectedDate()})`, partyName: 'SOHEL ENTERPRISE Workforce', amount: this.totalWageForDate(), status: 'Issued' });
      const s = this.data.settings();
      this.openDoc.emit({
        refNo: issued.refNo, docType: 'Worker Attendance Report', title: issued.title, issuedAt: issued.issuedAt, status: issued.status, checksum: issued.checksum,
        language: this.data.adminLang(),
        rows: records.map((r) => ({ label: r.workerName, category: r.projectName || 'General', qty: r.overtimeHours, unit: 'OT hrs', rate: r.status, total: `৳${r.wageCalculated}` })),
        grandTotal: this.totalWageForDate(), companyName: s.companyName, companyAddress: s.address, companyPhone: s.phone, companyEmail: s.email,
      });
    } catch { this.notify.error('Failed to issue attendance report.'); }
  }

  async exportMonthlyPayrollPdf() {
    const rows = this.payrollRows();
    const month = this.selectedMonth();
    const refNo = `SE-PAY-${month.replace(/[^0-9]/g, '')}`;
    try {
      const issued = await this.data.issueOfficialDocument({
        refNo,
        docType: 'Worker Attendance Report',
        title: this.isBn() ? `মাসিক বেতন শিট (${month})` : `Monthly Payroll Sheet (${month})`,
        partyName: 'SOHEL ENTERPRISE Workforce',
        amount: this.payrollTotals().netPayable,
        status: 'Issued',
      });
      const s = this.data.settings();
      this.openDoc.emit({
        refNo: issued.refNo,
        docType: 'Worker Attendance Report',
        title: issued.title,
        issuedAt: issued.issuedAt,
        status: issued.status,
        checksum: issued.checksum,
        language: this.data.adminLang(),
        rows: rows.map((r) => ({
          label: `${r.worker.name} (${r.worker.employeeCode})`,
          category: `P:${r.presentDays} H:${r.halfDays} A:${r.absentDays} · OT:${r.totalOtHours}h`,
          qty: r.grossEarned,
          unit: 'BDT',
          rate: -this.getDeductAmount(r),
          total: `৳${this.getNetPay(r)}`,
        })),
        grandTotal: this.payrollTotals().netPayable,
        companyName: s.companyName,
        companyAddress: s.address,
        companyPhone: s.phone,
        companyEmail: s.email,
      });
    } catch {
      this.notify.error('Failed to export payroll sheet.');
    }
  }
}
