import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ErpDataService, ErpFinanceEntry, FinanceEntryType } from './erp-data.service';
import { FirebaseService } from './firebase.service';
import { NotificationService } from './notification.service';
import { A4DocumentPayload } from './document-engine';
import { makeIdempotencyKey, roundMoney } from './finance-math';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-erp-accounts',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-xl font-extrabold text-slate-100">Accounting &amp; Cashbook</h2>
          <p class="text-xs text-slate-400">Track income, expenses, customer/contractor payments, payroll, and A4 receipts</p>
        </div>
        @if (fb.canManageFinance()) {
          <button type="button" (click)="openNewEntry()" class="se-btn-primary text-xs py-2 px-3.5">
            <mat-icon class="!text-base">add</mat-icon>
            <span>Post Entry</span>
          </button>
        }
      </div>

      @if (!fb.canViewFinance()) {
        <div class="se-card p-8 text-center text-sm text-amber-300">Your role does not have permission to view accounting records.</div>
      } @else {
        <div class="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <div class="se-card p-4"><p class="text-[11px] text-slate-400 uppercase">Total Income</p><p class="text-lg font-mono font-extrabold text-emerald-300 tabular-nums mt-1">৳{{ data.totalIncome() | number:'1.2-2' }}</p></div>
          <div class="se-card p-4"><p class="text-[11px] text-slate-400 uppercase">Total Expenses</p><p class="text-lg font-mono font-extrabold text-rose-300 tabular-nums mt-1">৳{{ data.totalExpenses() | number:'1.2-2' }}</p></div>
          <div class="se-card p-4 border-[#d4af37]/30"><p class="text-[11px] text-slate-400 uppercase">Net Balance</p><p class="text-lg font-mono font-extrabold tabular-nums mt-1" [class]="data.netCashflow() >= 0 ? 'text-[#f4dc82]' : 'text-rose-300'">৳{{ data.netCashflow() | number:'1.2-2' }}</p></div>
          <div class="se-card p-4"><p class="text-[11px] text-slate-400 uppercase">Receivables</p><p class="text-lg font-mono font-extrabold text-sky-300 tabular-nums mt-1">৳{{ data.totalReceivables() | number:'1.0-0' }}</p></div>
          <div class="se-card p-4"><p class="text-[11px] text-slate-400 uppercase">Supplier Payables</p><p class="text-lg font-mono font-extrabold text-amber-300 tabular-nums mt-1">৳{{ data.totalSupplierPayables() | number:'1.0-0' }}</p></div>
        </div>

        <div class="se-card overflow-x-auto">
          <table class="w-full text-left text-xs min-w-[700px]">
            <thead>
              <tr class="border-b border-[#d4af37]/15 bg-[#080e1a] text-[11px] uppercase text-slate-400">
                <th class="py-3 px-4">Ref / Date</th><th class="py-3 px-4">Type / Category</th><th class="py-3 px-4">Party / Site</th>
                <th class="py-3 px-4">Method</th><th class="py-3 px-4 text-right">Amount</th><th class="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (e of data.financeEntries(); track e.id) {
                <tr class="border-b border-[#d4af37]/12 hover:bg-[#132035]/50">
                  <td class="py-3 px-4 font-mono"><p class="text-[#f4dc82] font-semibold">{{ e.refNo }}</p><p class="text-[10px] text-slate-500">{{ e.date }}</p></td>
                  <td class="py-3 px-4"><p class="font-semibold text-slate-100 uppercase text-[10px]">{{ e.entryType.replaceAll('_', ' ') }}</p><p class="text-slate-400">{{ e.category }}</p></td>
                  <td class="py-3 px-4"><p class="text-slate-200">{{ e.partyName || '—' }}</p><p class="text-[11px] text-slate-500">{{ e.projectName || 'General' }}</p></td>
                  <td class="py-3 px-4 text-slate-300">{{ e.paymentMethod }}</td>
                  <td class="py-3 px-4 text-right font-mono font-bold tabular-nums" [class]="isInflow(e.entryType) ? 'text-emerald-300' : 'text-rose-300'">
                    {{ isInflow(e.entryType) ? '+' : '-' }}৳{{ e.amount | number:'1.0-0' }}
                  </td>
                  <td class="py-3 px-4 text-right">
                    <div class="inline-flex gap-1.5">
                      <button type="button" (click)="emitReceipt(e)" class="se-btn-secondary text-[11px] py-1 px-2.5">Receipt</button>
                      @if (fb.isAdmin()) { <button type="button" (click)="confirmDelete.set(e)" class="se-btn-danger text-[11px] py-1 px-2">Del</button> }
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="6" class="py-8 text-center text-slate-400">No accounting entries posted yet.</td></tr>
              }
            </tbody>
          </table>
        </div>
      }

      @if (showForm()) {
        <div class="fixed inset-0 z-[400] bg-slate-950/85 p-4 flex items-center justify-center overflow-y-auto">
          <div class="se-card w-full max-w-lg p-5 space-y-4">
            <div class="flex justify-between items-center border-b border-[#d4af37]/12 pb-2">
              <h3 class="text-base font-bold text-slate-100">Post Cashbook Entry</h3>
              <button type="button" (click)="showForm.set(false)" class="text-slate-400"><mat-icon>close</mat-icon></button>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div><label for="fin-type" class="text-slate-300 font-semibold block mb-1">Entry Type</label>
                <select id="fin-type" [(ngModel)]="form.entryType" class="se-input">
                  <option value="income">Income</option>
                  <option value="customer_payment">Customer Payment</option>
                  <option value="expense">Expense</option>
                  <option value="contractor_payment">Contractor Payment</option>
                  <option value="worker_payroll">Worker Payroll</option>
                  <option value="worker_advance">Worker Advance</option>
                </select>
              </div>
              <div><label for="fin-cat" class="text-slate-300 font-semibold block mb-1">Category *</label><input id="fin-cat" type="text" [(ngModel)]="form.category" placeholder="Materials / Labor / Milestone" class="se-input" /></div>
              <div><label for="fin-amt" class="text-slate-300 font-semibold block mb-1">Amount (BDT) *</label><input id="fin-amt" type="number" min="1" [(ngModel)]="form.amount" class="se-input font-mono" /></div>
              <div><label for="fin-date" class="text-slate-300 font-semibold block mb-1">Date</label><input id="fin-date" type="date" [(ngModel)]="form.date" class="se-input" /></div>
              <div><label for="fin-party" class="text-slate-300 font-semibold block mb-1">Party Name</label><input id="fin-party" type="text" [(ngModel)]="form.partyName" class="se-input" /></div>
              <div><label for="fin-method" class="text-slate-300 font-semibold block mb-1">Payment Method</label>
                <select id="fin-method" [(ngModel)]="form.paymentMethod" class="se-input">
                  <option value="Cash">Cash</option><option value="Bank">Bank</option><option value="bKash">bKash</option><option value="Nagad">Nagad</option><option value="Check">Check</option>
                </select>
              </div>
              <div class="sm:col-span-2"><label for="fin-proj" class="text-slate-300 font-semibold block mb-1">Project</label>
                <select id="fin-proj" [(ngModel)]="form.projectId" class="se-input">
                  <option value="">General Office</option>
                  @for (p of data.projects(); track p.id) { <option [value]="p.id">{{ p.name }}</option> }
                </select>
              </div>
              <div class="sm:col-span-2"><label for="fin-desc" class="text-slate-300 font-semibold block mb-1">Description</label><textarea id="fin-desc" rows="2" [(ngModel)]="form.description" class="se-input"></textarea></div>
            </div>
            <div class="flex items-center justify-between gap-2 text-[10px] text-slate-400 font-mono">
              <span>Idempotency Guard: {{ currentIdempotencyKey() }}</span>
              <span>Poisha-exact math</span>
            </div>
            <div class="flex justify-end gap-2">
              <button type="button" (click)="showForm.set(false)" [disabled]="submitting()" class="se-btn-secondary text-xs">Cancel</button>
              <button type="button" (click)="submit()" [disabled]="submitting()" class="se-btn-primary text-xs">{{ submitting() ? 'Posting...' : 'Confirm & Post' }}</button>
            </div>
          </div>
        </div>
      }

      @if (confirmDelete(); as t) {
        <div class="fixed inset-0 z-[450] bg-slate-950/85 flex items-center justify-center p-4">
          <div class="se-card max-w-sm w-full p-5 space-y-4">
            <h3 class="text-base font-bold text-slate-100">Delete Entry?</h3>
            <p class="text-xs text-slate-400">Delete <strong class="text-slate-200">{{ t.refNo }}</strong> (৳{{ t.amount | number:'1.0-0' }})? Logged in audit trail.</p>
            <div class="flex justify-end gap-2">
              <button type="button" (click)="confirmDelete.set(null)" class="se-btn-secondary text-xs">Cancel</button>
              <button type="button" (click)="doDelete(t.id)" class="se-btn-danger text-xs">Delete</button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class ErpAccountsComponent {
  protected readonly data = inject(ErpDataService);
  protected readonly fb = inject(FirebaseService);
  private readonly notify = inject(NotificationService);
  openDoc = output<A4DocumentPayload>();

  protected readonly showForm = signal(false);
  protected readonly submitting = signal(false);
  protected readonly confirmDelete = signal<ErpFinanceEntry | null>(null);
  protected readonly currentIdempotencyKey = signal<string>(makeIdempotencyKey('FIN'));
  protected form = this.emptyForm();

  private emptyForm(): Omit<ErpFinanceEntry, 'id' | 'createdBy' | 'refNo'> {
    return { entryType: 'customer_payment', category: 'Project Milestone', amount: 0, date: new Date().toISOString().slice(0, 10), projectId: '', projectName: '', partyName: '', paymentMethod: 'Bank', description: '' };
  }

  openNewEntry() {
    this.form = this.emptyForm();
    this.currentIdempotencyKey.set(makeIdempotencyKey('FIN'));
    this.showForm.set(true);
  }

  isInflow(type: FinanceEntryType): boolean { return type === 'income' || type === 'customer_payment'; }

  async submit() {
    if (this.submitting()) return;
    const safeAmount = roundMoney(this.form.amount);
    if (!this.form.category.trim() || safeAmount <= 0) { this.notify.warning('Enter valid category and amount.'); return; }
    const proj = this.data.projects().find((p) => p.id === this.form.projectId);
    this.submitting.set(true);
    try {
      const refNo = await this.data.addFinanceEntry(
        { ...this.form, amount: safeAmount, projectName: proj?.name || '' },
        this.currentIdempotencyKey(),
      );
      this.notify.success(`Posted ${refNo}`);
      this.form = this.emptyForm();
      this.showForm.set(false);
    } catch { this.notify.error('Failed to post entry.'); }
    finally { this.submitting.set(false); }
  }

  async doDelete(id: string) {
    try { await this.data.deleteFinanceEntry(id); this.notify.success('Entry deleted.'); }
    catch { this.notify.error('Delete failed.'); }
    finally { this.confirmDelete.set(null); }
  }

  async emitReceipt(e: ErpFinanceEntry) {
    try {
      const issued = await this.data.issueOfficialDocument({ refNo: e.refNo.replace('SE-F-', 'SE-RCP-'), docType: 'Payment Receipt', title: `Payment Receipt — ${e.category}`, partyName: e.partyName || 'Party', projectName: e.projectName, amount: e.amount, status: 'Paid' });
      const s = this.data.settings();
      this.openDoc.emit({
        refNo: issued.refNo, docType: 'Payment Receipt', title: issued.title, issuedAt: issued.issuedAt, status: 'Paid', checksum: issued.checksum,
        partyName: e.partyName || 'Valued Party', projectName: e.projectName,
        rows: [{ label: e.description || e.category, category: e.paymentMethod, qty: 1, unit: 'Tx', rate: e.amount, total: e.amount }],
        grandTotal: e.amount, companyName: s.companyName, companyAddress: s.address, companyPhone: s.phone, companyEmail: s.email,
      });
    } catch { this.notify.error('Failed to issue receipt.'); }
  }
}
