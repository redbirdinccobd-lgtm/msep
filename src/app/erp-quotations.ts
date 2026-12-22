import { ChangeDetectionStrategy, Component, inject, output, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { calculateQuotationTotals, ErpDataService, ErpQuotation, QuotationLineItem } from './erp-data.service';
import { FirebaseService } from './firebase.service';
import { NotificationService } from './notification.service';
import { A4DocumentPayload } from './document-engine';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-erp-quotations',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-xl font-extrabold text-slate-100">Quotations &amp; Estimation</h2>
          <p class="text-xs text-slate-400">Itemized material + labor + transport + VAT + advance calculations and A4 PDF/Invoice export</p>
        </div>
        @if (fb.canManageQuotations()) {
          <button type="button" (click)="openForm()" class="se-btn-primary text-xs py-2 px-3.5">
            <mat-icon class="!text-base">add</mat-icon>
            <span>New Quotation</span>
          </button>
        }
      </div>

      @if (data.quotations().length === 0) {
        <div class="se-card p-10 text-center text-sm text-slate-400">No quotations created yet.</div>
      } @else {
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
          @for (q of data.quotations(); track q.id) {
            <div class="se-card-hover p-4 space-y-3">
              <div class="flex items-start justify-between gap-2">
                <div>
                  <p class="text-[10px] font-mono text-[#f4dc82]">{{ q.refNo }} · Rev {{ q.revision }}</p>
                  <h3 class="text-base font-bold text-slate-100">{{ q.title }}</h3>
                  <p class="text-xs text-slate-400">{{ q.customerName }} · {{ q.customerPhone || '—' }}</p>
                </div>
                <span class="text-[10px] font-bold uppercase px-2 py-0.5 rounded border border-sky-400/30 bg-[#d4af37]/10 text-[#f4dc82]">{{ q.status }}</span>
              </div>
              <div class="grid grid-cols-3 gap-2 rounded-xl bg-[#080e1a] border border-[#d4af37]/12 p-2.5 text-xs">
                <div><p class="text-[10px] text-slate-500">Grand Total</p><p class="font-mono font-bold text-slate-100 tabular-nums">৳{{ q.grandTotal | number:'1.0-0' }}</p></div>
                <div><p class="text-[10px] text-slate-500">Advance</p><p class="font-mono text-emerald-300 tabular-nums">৳{{ q.advanceAmount | number:'1.0-0' }}</p></div>
                <div><p class="text-[10px] text-slate-500">VAT</p><p class="font-mono text-slate-300">{{ q.vatPercent }}%</p></div>
              </div>
              <div class="flex flex-wrap gap-2 pt-1">
                <button type="button" (click)="emitDoc(q, 'Quotation')" class="se-btn-primary text-xs py-1.5 px-3">A4 Quotation</button>
                <button type="button" (click)="emitDoc(q, 'Invoice')" class="se-btn-secondary text-xs py-1.5 px-3">A4 Invoice</button>
                @if (fb.canManageQuotations()) {
                  <button type="button" (click)="openForm(q)" class="se-btn-secondary text-xs py-1.5 px-3">Revise / Edit</button>
                }
                @if (fb.isAdmin()) {
                  <button type="button" (click)="confirmDelete.set(q)" class="se-btn-danger text-xs py-1.5 px-3 ml-auto">Delete</button>
                }
              </div>
            </div>
          }
        </div>
      }

      @if (showForm()) {
        <div class="fixed inset-0 z-[400] bg-slate-950/85 p-3 sm:p-6 overflow-y-auto flex items-start justify-center">
          <div class="se-card w-full max-w-3xl p-5 sm:p-6 space-y-4 my-4">
            <div class="flex justify-between items-center border-b border-[#d4af37]/12 pb-3">
              <h3 class="text-base font-bold text-slate-100">{{ editingId ? 'Edit / Revise Quotation' : 'New Quotation' }}</h3>
              <button type="button" (click)="showForm.set(false)" class="text-slate-400"><mat-icon>close</mat-icon></button>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div><label for="quo-title" class="text-slate-300 font-semibold block mb-1">Title *</label><input id="quo-title" type="text" [(ngModel)]="form.title" class="se-input" /></div>
              <div><label for="quo-ref" class="text-slate-300 font-semibold block mb-1">Reference No</label><input id="quo-ref" type="text" [(ngModel)]="form.refNo" class="se-input font-mono" /></div>
              <div><label for="quo-cust" class="text-slate-300 font-semibold block mb-1">Customer Name *</label><input id="quo-cust" type="text" [(ngModel)]="form.customerName" class="se-input" /></div>
              <div><label for="quo-phone" class="text-slate-300 font-semibold block mb-1">Customer Phone</label><input id="quo-phone" type="text" [(ngModel)]="form.customerPhone" class="se-input font-mono" /></div>
              <div class="sm:col-span-2"><label for="quo-addr" class="text-slate-300 font-semibold block mb-1">Customer Address</label><input id="quo-addr" type="text" [(ngModel)]="form.customerAddress" class="se-input" /></div>
              <div><label for="quo-valid" class="text-slate-300 font-semibold block mb-1">Valid Until</label><input id="quo-valid" type="date" [(ngModel)]="form.validUntil" class="se-input" /></div>
              <div><label for="quo-status" class="text-slate-300 font-semibold block mb-1">Status</label><select id="quo-status" [(ngModel)]="form.status" class="se-input"><option value="Draft">Draft</option><option value="Sent">Sent</option><option value="Approved">Approved</option><option value="Revised">Revised</option><option value="Rejected">Rejected</option></select></div>
            </div>

            <div class="space-y-2">
              <div class="flex items-center justify-between">
                <p class="text-xs font-bold uppercase text-[#f4dc82]">Line Items</p>
                <button type="button" (click)="addLine()" class="se-btn-secondary text-xs py-1 px-2.5">+ Add Row</button>
              </div>
              <div class="space-y-2">
                @for (item of form.items; track $index) {
                  <div class="grid grid-cols-12 gap-2 items-center bg-[#080e1a] p-2 rounded-xl border border-[#d4af37]/12">
                    <input type="text" [(ngModel)]="item.description" placeholder="Material / Work" class="se-input col-span-5 text-xs py-1.5" [attr.aria-label]="'Description row ' + ($index + 1)" />
                    <input type="number" [(ngModel)]="item.quantity" placeholder="Qty" class="se-input col-span-2 text-xs py-1.5 font-mono" [attr.aria-label]="'Quantity row ' + ($index + 1)" />
                    <input type="text" [(ngModel)]="item.unit" placeholder="Unit" class="se-input col-span-2 text-xs py-1.5" [attr.aria-label]="'Unit row ' + ($index + 1)" />
                    <input type="number" [(ngModel)]="item.unitRate" placeholder="Rate" class="se-input col-span-2 text-xs py-1.5 font-mono" [attr.aria-label]="'Rate row ' + ($index + 1)" />
                    <button type="button" (click)="removeLine($index)" class="col-span-1 text-rose-400 hover:text-rose-300 flex justify-center" aria-label="Remove row"><mat-icon class="!text-base">delete</mat-icon></button>
                  </div>
                }
              </div>
            </div>

            <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div><label for="quo-labor" class="text-slate-300 font-semibold block mb-1">Labor Charge</label><input id="quo-labor" type="number" [(ngModel)]="form.laborCharge" class="se-input font-mono" /></div>
              <div><label for="quo-trans" class="text-slate-300 font-semibold block mb-1">Transport</label><input id="quo-trans" type="number" [(ngModel)]="form.transportCharge" class="se-input font-mono" /></div>
              <div><label for="quo-extra" class="text-slate-300 font-semibold block mb-1">Extra Expense</label><input id="quo-extra" type="number" [(ngModel)]="form.additionalExpense" class="se-input font-mono" /></div>
              <div><label for="quo-disc" class="text-slate-300 font-semibold block mb-1">Discount</label><input id="quo-disc" type="number" [(ngModel)]="form.discount" class="se-input font-mono" /></div>
              <div><label for="quo-vat" class="text-slate-300 font-semibold block mb-1">VAT (%)</label><input id="quo-vat" type="number" [(ngModel)]="form.vatPercent" class="se-input font-mono" /></div>
              <div><label for="quo-adv" class="text-slate-300 font-semibold block mb-1">Advance</label><input id="quo-adv" type="number" [(ngModel)]="form.advanceAmount" class="se-input font-mono" /></div>
            </div>

            <div class="rounded-xl bg-[#080e1a] border border-[#d4af37]/25 p-3.5 flex flex-wrap justify-between gap-4 text-xs">
              <div><span class="text-slate-400">Subtotal:</span> <span class="font-mono font-bold text-slate-100 ml-1">৳{{ liveTotals().materialsSubtotal | number:'1.0-0' }}</span></div>
              <div><span class="text-slate-400">VAT:</span> <span class="font-mono font-bold text-slate-100 ml-1">৳{{ liveTotals().vatAmount | number:'1.0-0' }}</span></div>
              <div><span class="text-slate-400">Grand Total:</span> <span class="font-mono font-extrabold text-[#f4dc82] ml-1">৳{{ liveTotals().grandTotal | number:'1.0-0' }}</span></div>
              <div><span class="text-slate-400">Balance Due:</span> <span class="font-mono font-bold text-amber-300 ml-1">৳{{ liveTotals().balanceDue | number:'1.0-0' }}</span></div>
            </div>

            <div class="flex justify-end gap-2">
              <button type="button" (click)="showForm.set(false)" class="se-btn-secondary text-xs">Cancel</button>
              <button type="button" (click)="save()" class="se-btn-primary text-xs">Save Quotation</button>
            </div>
          </div>
        </div>
      }

      @if (confirmDelete(); as t) {
        <div class="fixed inset-0 z-[450] bg-slate-950/85 flex items-center justify-center p-4">
          <div class="se-card max-w-sm w-full p-5 space-y-4">
            <h3 class="text-base font-bold text-slate-100">Delete Quotation?</h3>
            <p class="text-xs text-slate-400">Delete <strong class="text-slate-200">{{ t.refNo }}</strong> permanently?</p>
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
export class ErpQuotationsComponent {
  protected readonly data = inject(ErpDataService);
  protected readonly fb = inject(FirebaseService);
  private readonly notify = inject(NotificationService);
  openDoc = output<A4DocumentPayload>();

  protected editingId = '';
  protected readonly showForm = signal(false);
  protected readonly confirmDelete = signal<ErpQuotation | null>(null);
  protected form: Omit<ErpQuotation, 'id' | 'createdBy'> = this.emptyForm();

  protected readonly liveTotals = computed(() => calculateQuotationTotals(this.form));

  private emptyForm(): Omit<ErpQuotation, 'id' | 'createdBy'> {
    const s = this.data.settings();
    const valid = new Date(Date.now() + s.quotationValidityDays * 86400000).toISOString().slice(0, 10);
    return {
      refNo: `SE-Q-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`, revision: 1, title: '',
      customerName: '', customerPhone: '', customerAddress: '', projectId: '', projectName: '',
      items: [{ description: '', category: 'Plumbing', unit: 'pcs', quantity: 1, unitRate: 0 }],
      laborCharge: 0, transportCharge: 0, additionalExpense: 0, discount: 0, vatPercent: s.defaultVatPercent,
      grandTotal: 0, advanceAmount: 0, paymentTerms: '50% advance on work order, balance upon completion.', validUntil: valid, status: 'Draft', notes: '',
    };
  }

  openForm(q?: ErpQuotation) {
    this.editingId = q?.id || '';
    this.form = q ? {
      refNo: q.refNo, revision: q.revision + 1, title: q.title, customerName: q.customerName, customerPhone: q.customerPhone, customerAddress: q.customerAddress,
      projectId: q.projectId, projectName: q.projectName, items: q.items.map((i) => ({ ...i })), laborCharge: q.laborCharge, transportCharge: q.transportCharge,
      additionalExpense: q.additionalExpense, discount: q.discount, vatPercent: q.vatPercent, grandTotal: q.grandTotal, advanceAmount: q.advanceAmount,
      paymentTerms: q.paymentTerms, validUntil: q.validUntil, status: q.status, notes: q.notes,
    } : this.emptyForm();
    this.showForm.set(true);
  }

  addLine() { this.form.items = [...this.form.items, { description: '', category: 'Plumbing', unit: 'pcs', quantity: 1, unitRate: 0 } as QuotationLineItem]; }
  removeLine(idx: number) { this.form.items = this.form.items.filter((_, i) => i !== idx); }

  async save() {
    if (!this.form.title.trim() || !this.form.customerName.trim()) { this.notify.warning('Title and customer name are required.'); return; }
    try {
      await this.data.saveQuotation(this.editingId ? { ...this.form, id: this.editingId } : this.form);
      this.notify.success('Quotation saved.');
      this.showForm.set(false);
    } catch { this.notify.error('Failed to save quotation.'); }
  }

  async doDelete(id: string) {
    try { await this.data.deleteQuotation(id); this.notify.success('Quotation deleted.'); }
    catch { this.notify.error('Delete failed.'); }
    finally { this.confirmDelete.set(null); }
  }

  async emitDoc(q: ErpQuotation, docType: 'Quotation' | 'Invoice') {
    const totals = calculateQuotationTotals(q);
    const refNo = docType === 'Invoice' ? q.refNo.replace('SE-Q-', 'SE-INV-') : q.refNo;
    try {
      const issued = await this.data.issueOfficialDocument({ refNo, docType, title: q.title, partyName: q.customerName, projectName: q.projectName, amount: totals.grandTotal, status: q.status === 'Approved' ? 'Approved' : 'Issued' });
      const s = this.data.settings();
      this.openDoc.emit({
        refNo: issued.refNo, docType, title: q.title, issuedAt: issued.issuedAt, status: issued.status, checksum: issued.checksum,
        partyName: q.customerName, partyPhone: q.customerPhone, partyAddress: q.customerAddress, projectName: q.projectName, validUntil: q.validUntil,
        paymentTerms: q.paymentTerms, notes: q.notes,
        rows: q.items.map((it) => ({ label: it.description, category: it.category, qty: it.quantity, unit: it.unit, rate: it.unitRate, total: Math.round(it.quantity * it.unitRate) })),
        subtotal: totals.materialsSubtotal, laborCharge: q.laborCharge, transportCharge: q.transportCharge, additionalExpense: q.additionalExpense,
        discount: totals.discount, vatPercent: q.vatPercent, vatAmount: totals.vatAmount, grandTotal: totals.grandTotal, advanceAmount: totals.advance, balanceDue: totals.balanceDue,
        companyName: s.companyName, companyAddress: s.address, companyPhone: s.phone, companyEmail: s.email,
      });
    } catch { this.notify.error('Failed to issue document.'); }
  }
}
