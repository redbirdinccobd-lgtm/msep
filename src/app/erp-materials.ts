import { ChangeDetectionStrategy, Component, inject, output, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ErpDataService, ErpInventoryTx, ErpMaterial, ErpSupplier } from './erp-data.service';
import { FirebaseService } from './firebase.service';
import { NotificationService } from './notification.service';
import { A4DocumentPayload } from './document-engine';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-erp-materials',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-xl font-extrabold text-slate-100">Materials &amp; Inventory</h2>
          <p class="text-xs text-slate-400">Stock catalog, suppliers, movement ledger, wastage tracking, and low-stock A4 POs</p>
        </div>
        <div class="flex flex-wrap gap-2">
          @if (data.lowStockMaterials().length > 0) {
            <button type="button" (click)="emitLowStockPO()" class="se-btn-secondary text-xs py-2 px-3 text-amber-300 border-amber-400/30">
              <mat-icon class="!text-base">warning</mat-icon>
              <span>Low-Stock PO ({{ data.lowStockMaterials().length }})</span>
            </button>
          }
          @if (fb.canManageInventory()) {
            <button type="button" (click)="openMatForm()" class="se-btn-primary text-xs py-2 px-3.5">
              <mat-icon class="!text-base">add</mat-icon>
              <span>Add Material</span>
            </button>
          }
        </div>
      </div>

      <div class="flex flex-wrap gap-2">
        <button type="button" (click)="tab.set('catalog')" [class]="tab() === 'catalog' ? 'se-btn-primary text-xs py-1.5 px-3.5' : 'se-btn-secondary text-xs py-1.5 px-3.5'">Catalog ({{ data.materials().length }})</button>
        <button type="button" (click)="tab.set('suppliers')" [class]="tab() === 'suppliers' ? 'se-btn-primary text-xs py-1.5 px-3.5' : 'se-btn-secondary text-xs py-1.5 px-3.5'">Suppliers ({{ data.suppliers().length }})</button>
        <button type="button" (click)="tab.set('ledger')" [class]="tab() === 'ledger' ? 'se-btn-primary text-xs py-1.5 px-3.5' : 'se-btn-secondary text-xs py-1.5 px-3.5'">Stock Ledger ({{ data.inventoryTransactions().length }})</button>
      </div>

      @if (tab() === 'catalog') {
        <label for="mat-search" class="sr-only">Search materials</label>
        <input id="mat-search" type="text" [(ngModel)]="searchTerm" placeholder="Search material, SKU, size, or category..." class="se-input max-w-sm" />
        @if (filteredMaterials().length === 0) {
          <div class="se-card p-10 text-center text-sm text-slate-400">No materials in inventory yet.</div>
        } @else {
          <div class="se-card overflow-x-auto">
            <table class="w-full text-left text-xs min-w-[700px]">
              <thead>
                <tr class="border-b border-[#d4af37]/15 bg-[#080e1a] text-[11px] uppercase text-slate-400">
                  <th class="py-3 px-4">Item</th><th class="py-3 px-4">Category / Size</th><th class="py-3 px-4 text-right">Stock</th>
                  <th class="py-3 px-4 text-right">Rate</th><th class="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (m of filteredMaterials(); track m.id) {
                  <tr class="border-b border-[#d4af37]/12 hover:bg-[#132035]/50">
                    <td class="py-3 px-4"><p class="font-semibold text-slate-100">{{ m.name }}</p><p class="text-[10px] font-mono text-slate-500">{{ m.sku }}</p></td>
                    <td class="py-3 px-4 text-slate-300">{{ m.category }} {{ m.sizeSpec ? '· ' + m.sizeSpec : '' }}</td>
                    <td class="py-3 px-4 text-right font-mono font-bold tabular-nums" [class]="m.stockQty <= 0 ? 'text-rose-300' : m.stockQty <= m.minThreshold ? 'text-amber-300' : 'text-emerald-300'">
                      {{ m.stockQty }} {{ m.unit }}
                    </td>
                    <td class="py-3 px-4 text-right font-mono text-slate-200 tabular-nums">৳{{ m.unitRate | number:'1.0-0' }}</td>
                    <td class="py-3 px-4 text-right">
                      <div class="inline-flex gap-1.5">
                        @if (fb.canManageInventory()) {
                          <button type="button" (click)="openTxModal(m)" class="se-btn-secondary text-[11px] py-1 px-2.5">Move Stock</button>
                          <button type="button" (click)="openMatForm(m)" class="se-btn-secondary text-[11px] py-1 px-2.5">Edit</button>
                        }
                        @if (fb.isAdmin()) {
                          <button type="button" (click)="confirmDelete.set(m)" class="se-btn-danger text-[11px] py-1 px-2">Del</button>
                        }
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      } @else if (tab() === 'suppliers') {
        @if (fb.canManageInventory()) {
          <button type="button" (click)="openSupForm()" class="se-btn-secondary text-xs py-1.5 px-3">+ Add Supplier</button>
        }
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          @for (s of data.suppliers(); track s.id) {
            <div class="se-card p-4 space-y-2 text-xs">
              <h3 class="text-sm font-bold text-slate-100">{{ s.name }}</h3>
              <p class="text-slate-400">{{ s.contactPerson }} · <span class="font-mono">{{ s.phone }}</span></p>
              <p class="text-slate-400">{{ s.categories || s.address }}</p>
              <p class="font-mono text-amber-300 pt-1">Balance Due: ৳{{ s.balanceDue | number:'1.0-0' }}</p>
            </div>
          } @empty {
            <div class="se-card p-8 text-center text-sm text-slate-400 col-span-full">No suppliers added yet.</div>
          }
        </div>
      } @else {
        <div class="se-card overflow-x-auto">
          <table class="w-full text-left text-xs min-w-[640px]">
            <thead>
              <tr class="border-b border-[#d4af37]/15 bg-[#080e1a] text-[11px] uppercase text-slate-400">
                <th class="py-3 px-4">Date</th><th class="py-3 px-4">Material</th><th class="py-3 px-4">Type</th><th class="py-3 px-4 text-right">Qty</th><th class="py-3 px-4">Site / Note</th>
              </tr>
            </thead>
            <tbody>
              @for (tx of data.inventoryTransactions(); track tx.id) {
                <tr class="border-b border-[#d4af37]/12">
                  <td class="py-2.5 px-4 font-mono text-slate-400">{{ tx.createdAtLabel || '—' }}</td>
                  <td class="py-2.5 px-4 font-semibold text-slate-100">{{ tx.materialName }}</td>
                  <td class="py-2.5 px-4 uppercase text-[10px] font-bold text-[#f4dc82]">{{ tx.txType.replaceAll('_', ' ') }}</td>
                  <td class="py-2.5 px-4 text-right font-mono font-bold" [class]="tx.quantityDelta >= 0 ? 'text-emerald-300' : 'text-rose-300'">{{ tx.quantityDelta >= 0 ? '+' : '' }}{{ tx.quantityDelta }}</td>
                  <td class="py-2.5 px-4 text-slate-400">{{ tx.projectName || tx.note || '—' }}</td>
                </tr>
              } @empty {
                <tr><td colspan="5" class="py-8 text-center text-slate-400">No stock movements logged yet.</td></tr>
              }
            </tbody>
          </table>
        </div>
      }

      @if (showMatForm()) {
        <div class="fixed inset-0 z-[400] bg-slate-950/85 p-4 flex items-center justify-center overflow-y-auto">
          <div class="se-card w-full max-w-xl p-5 space-y-4">
            <div class="flex justify-between items-center border-b border-[#d4af37]/12 pb-3">
              <h3 class="text-base font-bold text-slate-100">{{ editingId ? 'Edit Material' : 'Add Material' }}</h3>
              <button type="button" (click)="showMatForm.set(false)" class="text-slate-400"><mat-icon>close</mat-icon></button>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div><label for="mat-name" class="text-slate-300 font-semibold block mb-1">Material Name *</label><input id="mat-name" type="text" [(ngModel)]="matForm.name" class="se-input" /></div>
              <div><label for="mat-sku" class="text-slate-300 font-semibold block mb-1">SKU</label><input id="mat-sku" type="text" [(ngModel)]="matForm.sku" class="se-input font-mono" /></div>
              <div><label for="mat-cat" class="text-slate-300 font-semibold block mb-1">Category *</label><input id="mat-cat" type="text" [(ngModel)]="matForm.category" placeholder="uPVC Pipes / Valves / Sanitary" class="se-input" /></div>
              <div><label for="mat-size" class="text-slate-300 font-semibold block mb-1">Size / Spec</label><input id="mat-size" type="text" [(ngModel)]="matForm.sizeSpec" placeholder="e.g. 4 inch / 1.5 HP" class="se-input" /></div>
              <div><label for="mat-unit" class="text-slate-300 font-semibold block mb-1">Unit *</label><input id="mat-unit" type="text" [(ngModel)]="matForm.unit" class="se-input" /></div>
              <div><label for="mat-rate" class="text-slate-300 font-semibold block mb-1">Unit Rate (BDT)</label><input id="mat-rate" type="number" [(ngModel)]="matForm.unitRate" class="se-input font-mono" /></div>
              <div><label for="mat-qty" class="text-slate-300 font-semibold block mb-1">Current Stock</label><input id="mat-qty" type="number" [(ngModel)]="matForm.stockQty" class="se-input font-mono" /></div>
              <div><label for="mat-min" class="text-slate-300 font-semibold block mb-1">Low-Stock Threshold</label><input id="mat-min" type="number" [(ngModel)]="matForm.minThreshold" class="se-input font-mono" /></div>
            </div>
            <div class="flex justify-end gap-2">
              <button type="button" (click)="showMatForm.set(false)" class="se-btn-secondary text-xs">Cancel</button>
              <button type="button" (click)="saveMaterial()" class="se-btn-primary text-xs">Save Material</button>
            </div>
          </div>
        </div>
      }

      @if (txTarget(); as m) {
        <div class="fixed inset-0 z-[400] bg-slate-950/85 p-4 flex items-center justify-center">
          <div class="se-card w-full max-w-md p-5 space-y-4">
            <div class="flex justify-between items-center border-b border-[#d4af37]/12 pb-2">
              <div><h3 class="text-sm font-bold text-slate-100">Stock Movement</h3><p class="text-[11px] text-slate-400">{{ m.name }} ({{ m.stockQty }} {{ m.unit }})</p></div>
              <button type="button" (click)="txTarget.set(null)" class="text-slate-400"><mat-icon>close</mat-icon></button>
            </div>
            <div class="space-y-3 text-xs">
              <div><label for="tx-type" class="text-slate-300 font-semibold block mb-1">Transaction Type</label>
                <select id="tx-type" [(ngModel)]="txDraft.txType" class="se-input">
                  <option value="purchase">Purchase (+)</option>
                  <option value="issue_to_project">Issue to Project (-)</option>
                  <option value="return">Return (+)</option>
                  <option value="wastage">Wastage (-)</option>
                  <option value="adjustment">Adjustment (+)</option>
                </select>
              </div>
              <div><label for="tx-qty" class="text-slate-300 font-semibold block mb-1">Quantity ({{ m.unit }})</label><input id="tx-qty" type="number" min="1" [(ngModel)]="txDraft.quantity" class="se-input font-mono" /></div>
              <div><label for="tx-proj" class="text-slate-300 font-semibold block mb-1">Project</label>
                <select id="tx-proj" [(ngModel)]="txDraft.projectId" class="se-input">
                  <option value="">General Store</option>
                  @for (p of data.projects(); track p.id) { <option [value]="p.id">{{ p.name }}</option> }
                </select>
              </div>
              <div><label for="tx-note" class="text-slate-300 font-semibold block mb-1">Note</label><input id="tx-note" type="text" [(ngModel)]="txDraft.note" class="se-input" /></div>
            </div>
            <div class="flex justify-end gap-2">
              <button type="button" (click)="txTarget.set(null)" class="se-btn-secondary text-xs">Cancel</button>
              <button type="button" (click)="submitTx(m)" class="se-btn-primary text-xs">Apply Movement</button>
            </div>
          </div>
        </div>
      }

      @if (showSupForm()) {
        <div class="fixed inset-0 z-[400] bg-slate-950/85 p-4 flex items-center justify-center">
          <div class="se-card w-full max-w-md p-5 space-y-4">
            <h3 class="text-base font-bold text-slate-100">Add Supplier</h3>
            <div class="space-y-3 text-xs">
              <div><label for="sup-name" class="text-slate-300 font-semibold block mb-1">Supplier Name *</label><input id="sup-name" type="text" [(ngModel)]="supForm.name" class="se-input" /></div>
              <div><label for="sup-cp" class="text-slate-300 font-semibold block mb-1">Contact Person</label><input id="sup-cp" type="text" [(ngModel)]="supForm.contactPerson" class="se-input" /></div>
              <div><label for="sup-ph" class="text-slate-300 font-semibold block mb-1">Phone *</label><input id="sup-ph" type="text" [(ngModel)]="supForm.phone" class="se-input font-mono" /></div>
              <div><label for="sup-cat" class="text-slate-300 font-semibold block mb-1">Categories</label><input id="sup-cat" type="text" [(ngModel)]="supForm.categories" class="se-input" /></div>
              <div><label for="sup-due" class="text-slate-300 font-semibold block mb-1">Balance Due (BDT)</label><input id="sup-due" type="number" [(ngModel)]="supForm.balanceDue" class="se-input font-mono" /></div>
            </div>
            <div class="flex justify-end gap-2">
              <button type="button" (click)="showSupForm.set(false)" class="se-btn-secondary text-xs">Cancel</button>
              <button type="button" (click)="saveSupplier()" class="se-btn-primary text-xs">Save</button>
            </div>
          </div>
        </div>
      }

      @if (confirmDelete(); as t) {
        <div class="fixed inset-0 z-[450] bg-slate-950/85 flex items-center justify-center p-4">
          <div class="se-card max-w-sm w-full p-5 space-y-4">
            <h3 class="text-base font-bold text-slate-100">Delete Material?</h3>
            <p class="text-xs text-slate-400">Delete <strong class="text-slate-200">{{ t.name }}</strong> permanently?</p>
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
export class ErpMaterialsComponent {
  protected readonly data = inject(ErpDataService);
  protected readonly fb = inject(FirebaseService);
  private readonly notify = inject(NotificationService);
  openDoc = output<A4DocumentPayload>();

  readonly tab = signal<'catalog' | 'suppliers' | 'ledger'>('catalog');
  protected searchTerm = '';
  protected editingId = '';
  protected readonly showMatForm = signal(false);
  protected readonly showSupForm = signal(false);
  protected readonly txTarget = signal<ErpMaterial | null>(null);
  protected readonly confirmDelete = signal<ErpMaterial | null>(null);

  protected matForm: Omit<ErpMaterial, 'id' | 'createdBy'> = this.emptyMat();
  protected supForm: Omit<ErpSupplier, 'id' | 'createdBy'> = { name: '', contactPerson: '', phone: '', address: '', categories: '', balanceDue: 0 };
  protected txDraft: { txType: ErpInventoryTx['txType']; quantity: number; projectId: string; note: string } = { txType: 'purchase', quantity: 10, projectId: '', note: '' };

  protected readonly filteredMaterials = computed(() => {
    const q = this.searchTerm.trim().toLowerCase();
    return this.data.materials().filter((m) => !q || `${m.name} ${m.sku} ${m.category} ${m.sizeSpec}`.toLowerCase().includes(q));
  });

  private emptyMat(): Omit<ErpMaterial, 'id' | 'createdBy'> {
    return { sku: `SE-M-${Date.now().toString().slice(-4)}`, name: '', category: 'uPVC Pipes', sizeSpec: '', unit: 'pcs', stockQty: 0, minThreshold: 10, unitRate: 0, supplierId: '', supplierName: '' };
  }

  openMatForm(m?: ErpMaterial) {
    this.editingId = m?.id || '';
    this.matForm = m ? { sku: m.sku, name: m.name, category: m.category, sizeSpec: m.sizeSpec, unit: m.unit, stockQty: m.stockQty, minThreshold: m.minThreshold, unitRate: m.unitRate, supplierId: m.supplierId, supplierName: m.supplierName } : this.emptyMat();
    this.showMatForm.set(true);
  }

  async saveMaterial() {
    if (!this.matForm.name.trim()) { this.notify.warning('Material name is required.'); return; }
    try { await this.data.saveMaterial(this.editingId ? { ...this.matForm, id: this.editingId } : this.matForm); this.notify.success('Material saved.'); this.showMatForm.set(false); }
    catch { this.notify.error('Save failed.'); }
  }

  openSupForm() { this.supForm = { name: '', contactPerson: '', phone: '', address: '', categories: '', balanceDue: 0 }; this.showSupForm.set(true); }

  async saveSupplier() {
    if (!this.supForm.name.trim() || !this.supForm.phone.trim()) { this.notify.warning('Name and phone are required.'); return; }
    try { await this.data.saveSupplier(this.supForm); this.notify.success('Supplier saved.'); this.showSupForm.set(false); }
    catch { this.notify.error('Save failed.'); }
  }

  openTxModal(m: ErpMaterial) { this.txDraft = { txType: 'purchase', quantity: 10, projectId: '', note: '' }; this.txTarget.set(m); }

  async submitTx(m: ErpMaterial) {
    const proj = this.data.projects().find((p) => p.id === this.txDraft.projectId);
    try {
      await this.data.recordInventoryTransaction({ material: m, txType: this.txDraft.txType, quantity: this.txDraft.quantity, projectId: proj?.id, projectName: proj?.name, note: this.txDraft.note });
      this.notify.success('Stock updated.'); this.txTarget.set(null);
    } catch { this.notify.error('Transaction failed.'); }
  }

  async doDelete(id: string) {
    try { await this.data.deleteMaterial(id); this.notify.success('Material deleted.'); }
    catch { this.notify.error('Delete failed.'); }
    finally { this.confirmDelete.set(null); }
  }

  async emitLowStockPO() {
    const low = this.data.lowStockMaterials();
    const total = low.reduce((sum, m) => sum + Math.max(10, m.minThreshold * 2 - m.stockQty) * m.unitRate, 0);
    const refNo = `SE-PO-${Date.now().toString().slice(-6)}`;
    try {
      const issued = await this.data.issueOfficialDocument({ refNo, docType: 'Material Purchase Order', title: 'Low-Stock Replenishment Purchase Order', partyName: 'Approved Suppliers', amount: total, status: 'Issued' });
      const s = this.data.settings();
      this.openDoc.emit({
        refNo: issued.refNo, docType: 'Material Purchase Order', title: issued.title, issuedAt: issued.issuedAt, status: issued.status, checksum: issued.checksum,
        rows: low.map((m) => { const qty = Math.max(10, m.minThreshold * 2 - m.stockQty); return { label: `${m.name} (${m.sizeSpec || 'Std'})`, category: m.category, qty, unit: m.unit, rate: m.unitRate, total: Math.round(qty * m.unitRate) }; }),
        grandTotal: Math.round(total), companyName: s.companyName, companyAddress: s.address, companyPhone: s.phone, companyEmail: s.email,
      });
    } catch { this.notify.error('Could not generate Purchase Order.'); }
  }
}
