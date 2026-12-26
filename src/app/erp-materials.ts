import { ChangeDetectionStrategy, Component, inject, output, signal, computed, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import QRCode from 'qrcode';
import JsBarcode from 'jsbarcode';
import {
  ErpDataService,
  ErpInventoryTx,
  ErpMaterial,
  ErpPurchaseOrder,
  ErpSupplier,
  PurchaseOrderLine,
} from './erp-data.service';
import { FirebaseService } from './firebase.service';
import { NotificationService } from './notification.service';
import { A4DocumentPayload } from './document-engine';
import { sumMoney } from './finance-math';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-erp-materials',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-xl font-extrabold text-slate-100">Procurement, Inventory &amp; Ledger</h2>
          <p class="text-xs text-slate-400">Purchase Orders (PO), GRN receiving, returns &amp; damaged stock, supplier price history, and QR/Barcode labels</p>
        </div>
        <div class="flex flex-wrap gap-2">
          @if (data.lowStockMaterials().length > 0) {
            <button type="button" (click)="emitLowStockPO()" class="se-btn-secondary text-xs py-2 px-3 text-amber-300 border-amber-400/30">
              <mat-icon class="!text-base">warning</mat-icon>
              <span>Low-Stock PO ({{ data.lowStockMaterials().length }})</span>
            </button>
          }
          @if (fb.canManageInventory()) {
            <button type="button" (click)="openPoForm()" class="se-btn-secondary text-xs py-2 px-3 border-[#eab93f]/35 text-[#fde588]">
              <mat-icon class="!text-base">shopping_cart</mat-icon>
              <span>New PO</span>
            </button>
            <button type="button" (click)="openMatForm()" class="se-btn-primary text-xs py-2 px-3.5">
              <mat-icon class="!text-base">add</mat-icon>
              <span>Add Material</span>
            </button>
          }
        </div>
      </div>

      <div class="flex flex-wrap gap-2">
        <button type="button" (click)="tab.set('catalog')" [class]="tab() === 'catalog' ? 'se-btn-primary text-xs py-1.5 px-3.5' : 'se-btn-secondary text-xs py-1.5 px-3.5'">Catalog ({{ data.materials().length }})</button>
        <button type="button" (click)="tab.set('po')" [class]="tab() === 'po' ? 'se-btn-primary text-xs py-1.5 px-3.5' : 'se-btn-secondary text-xs py-1.5 px-3.5'">PO &amp; GRN ({{ data.purchaseOrders().length }})</button>
        <button type="button" (click)="tab.set('suppliers')" [class]="tab() === 'suppliers' ? 'se-btn-primary text-xs py-1.5 px-3.5' : 'se-btn-secondary text-xs py-1.5 px-3.5'">Suppliers &amp; Prices ({{ data.suppliers().length }})</button>
        <button type="button" (click)="tab.set('ledger')" [class]="tab() === 'ledger' ? 'se-btn-primary text-xs py-1.5 px-3.5' : 'se-btn-secondary text-xs py-1.5 px-3.5'">Stock Ledger ({{ data.inventoryTransactions().length }})</button>
      </div>

      <!-- TAB 1: CATALOG + QR/BARCODE LABELS -->
      @if (tab() === 'catalog') {
        <label for="mat-search" class="sr-only">Search materials</label>
        <input id="mat-search" type="text" [(ngModel)]="searchTerm" placeholder="Search material, SKU, size, or category..." class="se-input max-w-sm" />
        @if (filteredMaterials().length === 0) {
          <div class="se-card p-10 text-center text-sm text-slate-400">No materials in inventory yet.</div>
        } @else {
          <div class="se-card overflow-x-auto">
            <table class="w-full text-left text-xs min-w-[740px]">
              <thead>
                <tr class="border-b border-[#d4af37]/15 bg-[#080e1a] text-[11px] uppercase text-slate-400">
                  <th class="py-3 px-4">Item / SKU</th><th class="py-3 px-4">Category / Size</th><th class="py-3 px-4 text-right">Stock</th>
                  <th class="py-3 px-4 text-right">Rate</th><th class="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (m of filteredMaterials(); track m.id) {
                  <tr class="border-b border-[#d4af37]/12 hover:bg-[#132035]/50">
                    <td class="py-3 px-4"><p class="font-semibold text-slate-100">{{ m.name }}</p><p class="text-[10px] font-mono text-slate-400">{{ m.sku }}</p></td>
                    <td class="py-3 px-4 text-slate-300">{{ m.category }} {{ m.sizeSpec ? '· ' + m.sizeSpec : '' }}</td>
                    <td class="py-3 px-4 text-right font-mono font-bold tabular-nums" [class]="m.stockQty <= 0 ? 'text-rose-300' : m.stockQty <= m.minThreshold ? 'text-amber-300' : 'text-emerald-300'">
                      {{ m.stockQty }} {{ m.unit }}
                    </td>
                    <td class="py-3 px-4 text-right font-mono text-slate-200 tabular-nums">৳{{ m.unitRate | number:'1.2-2' }}</td>
                    <td class="py-3 px-4 text-right">
                      <div class="inline-flex flex-wrap justify-end gap-1.5">
                        <button type="button" (click)="openLabelModal(m)" class="se-btn-secondary text-[11px] py-1 px-2" title="Print QR & Barcode label">
                          <mat-icon class="!text-sm text-[#fde588]">qr_code_2</mat-icon>
                        </button>
                        @if (fb.canManageInventory()) {
                          <button type="button" (click)="openTxModal(m)" class="se-btn-secondary text-[11px] py-1 px-2.5">Move Stock</button>
                          <button type="button" (click)="openMatForm(m)" class="se-btn-secondary text-[11px] py-1 px-2">Edit</button>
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
      }

      <!-- TAB 2: PURCHASE ORDERS & GRN -->
      @else if (tab() === 'po') {
        <div class="space-y-3">
          @for (po of data.purchaseOrders(); track po.id) {
            <div class="se-card p-4 space-y-3">
              <div class="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div class="flex items-center gap-2 flex-wrap">
                    <span class="font-mono text-sm font-extrabold text-[#fde588]">{{ po.poNo }}</span>
                    <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase border"
                      [class]="po.status === 'Received' ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300' : 'bg-amber-500/15 border-amber-400/40 text-amber-300'">
                      {{ po.status }}
                    </span>
                  </div>
                  <p class="text-xs text-slate-300 mt-0.5">Supplier: <strong>{{ po.supplierName }}</strong> {{ po.projectName ? '· Site: ' + po.projectName : '' }}</p>
                </div>
                <div class="text-right">
                  <p class="text-sm font-mono font-extrabold text-slate-100 tabular-nums">৳{{ po.totalAmount | number:'1.2-2' }}</p>
                  <p class="text-[10px] text-slate-400">{{ po.items.length }} items · Received: ৳{{ po.receivedAmount | number:'1.2-2' }}</p>
                </div>
              </div>

              <div class="overflow-x-auto rounded-xl bg-[#080e1a] border border-[#d4af37]/12">
                <table class="w-full text-left text-[11px] min-w-[500px]">
                  <thead>
                    <tr class="border-b border-[#d4af37]/10 text-slate-400 uppercase text-[10px]">
                      <th class="py-2 px-3">Material</th><th class="py-2 px-3 text-right">Ordered</th><th class="py-2 px-3 text-right">Received</th><th class="py-2 px-3 text-right">Rate</th><th class="py-2 px-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (it of po.items; track it.materialId) {
                      <tr class="border-b border-[#d4af37]/10">
                        <td class="py-2 px-3 text-slate-100">{{ it.materialName }} <span class="font-mono text-slate-500">({{ it.sku }})</span></td>
                        <td class="py-2 px-3 text-right font-mono">{{ it.orderedQty }} {{ it.unit }}</td>
                        <td class="py-2 px-3 text-right font-mono" [class]="it.receivedQty >= it.orderedQty ? 'text-emerald-300' : 'text-amber-300'">{{ it.receivedQty }}</td>
                        <td class="py-2 px-3 text-right font-mono">৳{{ it.unitRate | number:'1.2-2' }}</td>
                        <td class="py-2 px-3 text-right font-mono font-bold">৳{{ (it.orderedQty * it.unitRate) | number:'1.2-2' }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>

              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="text-[11px] text-slate-400">
                  @if ((po.grnHistory || []).length > 0) {
                    <span>GRN History: {{ formatGrnHistory(po) }}</span>
                  } @else {
                    <span>No GRN received yet</span>
                  }
                </div>
                <div class="flex gap-2">
                  <button type="button" (click)="emitPoDocument(po)" class="se-btn-secondary text-[11px] py-1.5 px-3">A4 PO</button>
                  @if (fb.canManageInventory() && po.status !== 'Received' && po.status !== 'Cancelled') {
                    <button type="button" (click)="receiveGrnNow(po)" [disabled]="receivingGrnId() === po.id" class="se-btn-primary text-[11px] py-1.5 px-3">
                      <mat-icon class="!text-sm">inventory</mat-icon>
                      <span>{{ receivingGrnId() === po.id ? 'Receiving...' : 'Receive GRN' }}</span>
                    </button>
                  }
                </div>
              </div>
            </div>
          } @empty {
            <div class="se-card p-10 text-center space-y-3">
              <p class="text-sm text-slate-400">No Purchase Orders created yet.</p>
              @if (fb.canManageInventory()) {
                <button type="button" (click)="openPoForm()" class="se-btn-primary text-xs py-2 px-4">Create First PO</button>
              }
            </div>
          }
        </div>
      }

      <!-- TAB 3: SUPPLIERS & PRICE HISTORY -->
      @else if (tab() === 'suppliers') {
        @if (fb.canManageInventory()) {
          <button type="button" (click)="openSupForm()" class="se-btn-secondary text-xs py-1.5 px-3">+ Add Supplier</button>
        }
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          @for (s of data.suppliers(); track s.id) {
            <div class="se-card p-4 space-y-2 text-xs">
              <h3 class="text-sm font-bold text-slate-100">{{ s.name }}</h3>
              <p class="text-slate-400">{{ s.contactPerson }} · <span class="font-mono">{{ s.phone }}</span></p>
              <p class="text-slate-400">{{ s.categories || s.address }}</p>
              <p class="font-mono text-amber-300 font-bold pt-1">Balance Due: ৳{{ s.balanceDue | number:'1.2-2' }}</p>
            </div>
          } @empty {
            <div class="se-card p-8 text-center text-sm text-slate-400 col-span-full">No suppliers added yet.</div>
          }
        </div>

        <div class="se-card p-4 space-y-3">
          <h3 class="text-sm font-bold text-slate-100">Supplier Price History (Recent Purchases)</h3>
          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs min-w-[580px]">
              <thead>
                <tr class="border-b border-[#d4af37]/15 text-[10px] uppercase text-slate-400">
                  <th class="py-2 pr-3">Date</th><th class="py-2 pr-3">Material</th><th class="py-2 pr-3">Supplier</th><th class="py-2 pr-3 text-right">Qty</th><th class="py-2 text-right">Unit Rate</th>
                </tr>
              </thead>
              <tbody>
                @for (h of supplierPriceHistory(); track h.id) {
                  <tr class="border-b border-[#d4af37]/10">
                    <td class="py-2 pr-3 font-mono text-slate-400">{{ h.createdAtLabel || '—' }}</td>
                    <td class="py-2 pr-3 font-semibold text-slate-100">{{ h.materialName }}</td>
                    <td class="py-2 pr-3 text-slate-300">{{ supplierNameFor(h.supplierId) }}</td>
                    <td class="py-2 pr-3 text-right font-mono text-emerald-300">+{{ h.quantityDelta }}</td>
                    <td class="py-2 text-right font-mono font-bold text-[#fde588]">৳{{ h.unitRate | number:'1.2-2' }}</td>
                  </tr>
                } @empty {
                  <tr><td colspan="5" class="py-6 text-center text-slate-400">Receive a GRN or purchase entry to build price history.</td></tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- TAB 4: IMMUTABLE STOCK LEDGER -->
      @else {
        <div class="se-card overflow-x-auto">
          <table class="w-full text-left text-xs min-w-[680px]">
            <thead>
              <tr class="border-b border-[#d4af37]/15 bg-[#080e1a] text-[11px] uppercase text-slate-400">
                <th class="py-3 px-4">Date</th><th class="py-3 px-4">Material</th><th class="py-3 px-4">Type</th><th class="py-3 px-4 text-right">Qty</th><th class="py-3 px-4">Site / Reason / Note</th>
              </tr>
            </thead>
            <tbody>
              @for (tx of data.inventoryTransactions(); track tx.id) {
                <tr class="border-b border-[#d4af37]/12">
                  <td class="py-2.5 px-4 font-mono text-slate-400">{{ tx.createdAtLabel || '—' }}</td>
                  <td class="py-2.5 px-4 font-semibold text-slate-100">{{ tx.materialName }}</td>
                  <td class="py-2.5 px-4 uppercase text-[10px] font-bold" [class]="tx.txType === 'wastage' ? 'text-rose-300' : tx.txType === 'return' ? 'text-sky-300' : 'text-[#fde588]'">{{ tx.txType.replaceAll('_', ' ') }}</td>
                  <td class="py-2.5 px-4 text-right font-mono font-bold" [class]="tx.quantityDelta >= 0 ? 'text-emerald-300' : 'text-rose-300'">{{ tx.quantityDelta >= 0 ? '+' : '' }}{{ tx.quantityDelta }}</td>
                  <td class="py-2.5 px-4 text-slate-300">{{ tx.projectName || '' }} {{ tx.note ? '· ' + tx.note : '' }}</td>
                </tr>
              } @empty {
                <tr><td colspan="5" class="py-8 text-center text-slate-400">No stock movements logged yet.</td></tr>
              }
            </tbody>
          </table>
        </div>
      }

      <!-- CREATE MATERIAL MODAL -->
      @if (showMatForm()) {
        <div class="fixed inset-0 z-[400] bg-slate-950/85 p-4 flex items-center justify-center overflow-y-auto">
          <div class="se-card w-full max-w-xl p-5 space-y-4">
            <div class="flex justify-between items-center border-b border-[#d4af37]/12 pb-3">
              <h3 class="text-base font-bold text-slate-100">{{ editingId ? 'Edit Material' : 'Add Material' }}</h3>
              <button type="button" (click)="showMatForm.set(false)" class="text-slate-400" aria-label="Close"><mat-icon>close</mat-icon></button>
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

      <!-- CREATE PURCHASE ORDER MODAL -->
      @if (showPoForm()) {
        <div class="fixed inset-0 z-[400] bg-slate-950/85 p-4 flex items-center justify-center overflow-y-auto">
          <div class="se-card w-full max-w-2xl p-5 space-y-4 max-h-[90vh] overflow-y-auto">
            <div class="flex justify-between items-center border-b border-[#d4af37]/12 pb-3">
              <h3 class="text-base font-bold text-slate-100">Create Purchase Order (PO)</h3>
              <button type="button" (click)="showPoForm.set(false)" class="text-slate-400" aria-label="Close"><mat-icon>close</mat-icon></button>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label for="po-sup" class="text-slate-300 font-semibold block mb-1">Supplier *</label>
                <select id="po-sup" [(ngModel)]="poSupplierId" class="se-input">
                  <option value="">Select Supplier...</option>
                  @for (s of data.suppliers(); track s.id) { <option [value]="s.id">{{ s.name }}</option> }
                </select>
              </div>
              <div>
                <label for="po-proj" class="text-slate-300 font-semibold block mb-1">Target Project (Optional)</label>
                <select id="po-proj" [(ngModel)]="poProjectId" class="se-input">
                  <option value="">General Store</option>
                  @for (p of data.projects(); track p.id) { <option [value]="p.id">{{ p.name }}</option> }
                </select>
              </div>
            </div>

            <div class="space-y-2">
              <div class="flex items-center justify-between">
                <p class="text-xs font-bold text-[#fde588]">PO Items</p>
                <button type="button" (click)="addPoLine()" class="se-btn-secondary text-[11px] py-1 px-2.5">+ Add Item</button>
              </div>
              @for (line of poLines; track $index) {
                <div class="grid grid-cols-12 gap-2 items-center text-xs bg-[#080e1a] border border-[#d4af37]/15 rounded-xl p-2">
                  <select class="se-input col-span-5 py-1.5 text-xs" [(ngModel)]="line.materialId" (ngModelChange)="syncPoLineMaterial($index)" [attr.aria-label]="'Material row ' + ($index + 1)">
                    <option value="">Pick Material...</option>
                    @for (m of data.materials(); track m.id) { <option [value]="m.id">{{ m.name }} ({{ m.unit }})</option> }
                  </select>
                  <input type="number" min="1" [(ngModel)]="line.orderedQty" class="se-input col-span-2 py-1.5 text-xs font-mono text-right" placeholder="Qty" [attr.aria-label]="'Qty row ' + ($index + 1)" />
                  <input type="number" min="0" [(ngModel)]="line.unitRate" class="se-input col-span-3 py-1.5 text-xs font-mono text-right" placeholder="Rate" [attr.aria-label]="'Rate row ' + ($index + 1)" />
                  <button type="button" (click)="poLines.splice($index, 1)" class="col-span-2 text-rose-300 hover:text-rose-200 text-center" aria-label="Remove row">
                    <mat-icon class="!text-base">delete</mat-icon>
                  </button>
                </div>
              }
              <p class="text-right text-sm font-mono font-extrabold text-[#fde588]">PO Total: ৳{{ poDraftTotal() | number:'1.2-2' }}</p>
            </div>

            <div>
              <label for="po-note" class="text-slate-300 font-semibold text-xs block mb-1">Delivery Notes</label>
              <input id="po-note" type="text" [(ngModel)]="poNotes" placeholder="Expected delivery date / instructions" class="se-input text-xs" />
            </div>
            <div class="flex justify-end gap-2">
              <button type="button" (click)="showPoForm.set(false)" class="se-btn-secondary text-xs">Cancel</button>
              <button type="button" (click)="submitPo()" class="se-btn-primary text-xs">Issue Purchase Order</button>
            </div>
          </div>
        </div>
      }

      <!-- STOCK MOVEMENT MODAL (INCL. RETURN & DAMAGED) -->
      @if (txTarget(); as m) {
        <div class="fixed inset-0 z-[400] bg-slate-950/85 p-4 flex items-center justify-center">
          <div class="se-card w-full max-w-md p-5 space-y-4">
            <div class="flex justify-between items-center border-b border-[#d4af37]/12 pb-2">
              <div><h3 class="text-sm font-bold text-slate-100">Stock Movement</h3><p class="text-[11px] text-slate-400">{{ m.name }} ({{ m.stockQty }} {{ m.unit }})</p></div>
              <button type="button" (click)="txTarget.set(null)" class="text-slate-400" aria-label="Close"><mat-icon>close</mat-icon></button>
            </div>
            <div class="space-y-3 text-xs">
              <div><label for="tx-type" class="text-slate-300 font-semibold block mb-1">Transaction Type</label>
                <select id="tx-type" [(ngModel)]="txDraft.txType" class="se-input">
                  <option value="purchase">Stock In / Purchase (+)</option>
                  <option value="issue_to_project">Issue to Project (-)</option>
                  <option value="return">Material Return from Site (+)</option>
                  <option value="wastage">Damaged / Wastage (-)</option>
                  <option value="adjustment">Audit Adjustment (+)</option>
                </select>
              </div>
              <div><label for="tx-qty" class="text-slate-300 font-semibold block mb-1">Quantity ({{ m.unit }})</label><input id="tx-qty" type="number" min="1" [(ngModel)]="txDraft.quantity" class="se-input font-mono" /></div>
              <div><label for="tx-proj" class="text-slate-300 font-semibold block mb-1">Project / Store</label>
                <select id="tx-proj" [(ngModel)]="txDraft.projectId" class="se-input">
                  <option value="">General Store</option>
                  @for (p of data.projects(); track p.id) { <option [value]="p.id">{{ p.name }}</option> }
                </select>
              </div>
              <div><label for="tx-note" class="text-slate-300 font-semibold block mb-1">Reason / Note *</label><input id="tx-note" type="text" [(ngModel)]="txDraft.note" placeholder="e.g. Damaged during transit / leftover return" class="se-input" /></div>
            </div>
            <div class="flex justify-end gap-2">
              <button type="button" (click)="txTarget.set(null)" class="se-btn-secondary text-xs">Cancel</button>
              <button type="button" (click)="submitTx(m)" class="se-btn-primary text-xs">Apply Movement</button>
            </div>
          </div>
        </div>
      }

      <!-- QR & BARCODE LABEL MODAL -->
      @if (labelTarget(); as lm) {
        <div class="fixed inset-0 z-[500] bg-slate-950/88 p-4 flex items-center justify-center">
          <div class="se-card w-full max-w-sm p-5 space-y-4">
            <div class="flex items-center justify-between no-print">
              <h3 class="text-sm font-bold text-slate-100">Material QR &amp; Barcode Label</h3>
              <button type="button" (click)="labelTarget.set(null)" class="text-slate-400" aria-label="Close"><mat-icon>close</mat-icon></button>
            </div>
            <div class="bg-white text-slate-900 rounded-xl p-4 text-center space-y-2 border-2 border-slate-900">
              <p class="text-[10px] font-extrabold uppercase tracking-wider text-slate-600">SOHEL ENTERPRISE · INVENTORY TAG</p>
              <p class="text-sm font-extrabold">{{ lm.name }}</p>
              <p class="text-xs text-slate-600">{{ lm.category }} {{ lm.sizeSpec ? '· ' + lm.sizeSpec : '' }} · ৳{{ lm.unitRate }}</p>
              @if (labelQrDataUrl()) {
                <img [src]="labelQrDataUrl()" [alt]="'QR for ' + lm.sku" class="w-28 h-28 mx-auto" />
              }
              <svg id="se-mat-barcode" class="mx-auto max-w-full"></svg>
              <p class="text-[10px] font-mono text-slate-600">{{ lm.sku }}</p>
            </div>
            <div class="flex gap-2 no-print">
              <button type="button" (click)="labelTarget.set(null)" class="se-btn-secondary flex-1 text-xs">Close</button>
              <button type="button" (click)="printLabel()" class="se-btn-primary flex-1 text-xs">Print Label</button>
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
  private readonly platformId = inject(PLATFORM_ID);
  protected readonly data = inject(ErpDataService);
  protected readonly fb = inject(FirebaseService);
  private readonly notify = inject(NotificationService);
  openDoc = output<A4DocumentPayload>();

  readonly tab = signal<'catalog' | 'po' | 'suppliers' | 'ledger'>('catalog');
  protected searchTerm = '';
  protected editingId = '';
  protected readonly showMatForm = signal(false);
  protected readonly showSupForm = signal(false);
  protected readonly showPoForm = signal(false);
  protected readonly receivingGrnId = signal('');
  protected readonly txTarget = signal<ErpMaterial | null>(null);
  protected readonly confirmDelete = signal<ErpMaterial | null>(null);
  protected readonly labelTarget = signal<ErpMaterial | null>(null);
  protected readonly labelQrDataUrl = signal('');

  protected matForm: Omit<ErpMaterial, 'id' | 'createdBy'> = this.emptyMat();
  protected supForm: Omit<ErpSupplier, 'id' | 'createdBy'> = { name: '', contactPerson: '', phone: '', address: '', categories: '', balanceDue: 0 };
  protected txDraft: { txType: ErpInventoryTx['txType']; quantity: number; projectId: string; note: string } = { txType: 'purchase', quantity: 10, projectId: '', note: '' };

  protected poSupplierId = '';
  protected poProjectId = '';
  protected poNotes = '';
  protected poLines: PurchaseOrderLine[] = [];

  protected readonly filteredMaterials = computed(() => {
    const q = this.searchTerm.trim().toLowerCase();
    return this.data.materials().filter((m) => !q || `${m.name} ${m.sku} ${m.category} ${m.sizeSpec}`.toLowerCase().includes(q));
  });

  protected readonly supplierPriceHistory = computed(() =>
    this.data.inventoryTransactions().filter((tx) => tx.txType === 'purchase' && tx.unitRate > 0).slice(0, 30),
  );

  poDraftTotal(): number {
    return sumMoney(this.poLines.map((l) => Math.max(0, l.orderedQty) * Math.max(0, l.unitRate)));
  }

  supplierNameFor(supplierId: string): string {
    return this.data.suppliers().find((s) => s.id === supplierId)?.name || 'Direct / Market';
  }

  formatGrnHistory(po: ErpPurchaseOrder): string {
    return (po.grnHistory || []).map((g) => `${g.grnNo} (${g.date})`).join(', ');
  }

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

  openPoForm() {
    this.poSupplierId = this.data.suppliers()[0]?.id || '';
    this.poProjectId = '';
    this.poNotes = '';
    this.poLines = [];
    this.addPoLine();
    this.showPoForm.set(true);
  }

  addPoLine() {
    this.poLines.push({ materialId: '', materialName: '', sku: '', unit: 'pcs', orderedQty: 10, receivedQty: 0, unitRate: 0 });
  }

  syncPoLineMaterial(idx: number) {
    const line = this.poLines[idx];
    const m = this.data.materials().find((x) => x.id === line.materialId);
    if (!m) return;
    line.materialName = m.name;
    line.sku = m.sku;
    line.unit = m.unit;
    line.unitRate = m.unitRate;
  }

  async submitPo() {
    const sup = this.data.suppliers().find((s) => s.id === this.poSupplierId);
    const validLines = this.poLines.filter((l) => l.materialId && l.orderedQty > 0);
    if (!sup || validLines.length === 0) {
      this.notify.warning('Select a supplier and at least one material line.');
      return;
    }
    const proj = this.data.projects().find((p) => p.id === this.poProjectId);
    try {
      const poNo = await this.data.createPurchaseOrder({ supplier: sup, projectId: proj?.id, projectName: proj?.name, items: validLines, notes: this.poNotes });
      this.notify.success(`Purchase Order ${poNo} issued!`);
      this.showPoForm.set(false);
      this.tab.set('po');
    } catch {
      this.notify.error('Failed to issue PO.');
    }
  }

  async receiveGrnNow(po: ErpPurchaseOrder) {
    this.receivingGrnId.set(po.id);
    try {
      const grnNo = await this.data.receiveGrn(po);
      this.notify.success(`${grnNo} received — stock, ledger & supplier payable updated!`);
    } catch {
      this.notify.error('GRN receive failed.');
    } finally {
      this.receivingGrnId.set('');
    }
  }

  openTxModal(m: ErpMaterial) { this.txDraft = { txType: 'purchase', quantity: 10, projectId: '', note: '' }; this.txTarget.set(m); }

  async submitTx(m: ErpMaterial) {
    const proj = this.data.projects().find((p) => p.id === this.txDraft.projectId);
    try {
      await this.data.recordInventoryTransaction({ material: m, txType: this.txDraft.txType, quantity: this.txDraft.quantity, projectId: proj?.id, projectName: proj?.name, note: this.txDraft.note });
      this.notify.success('Stock ledger updated.'); this.txTarget.set(null);
    } catch { this.notify.error('Transaction failed.'); }
  }

  async openLabelModal(m: ErpMaterial) {
    this.labelTarget.set(m);
    if (!isPlatformBrowser(this.platformId)) return;
    try {
      const qr = await QRCode.toDataURL(`SE-MAT|${m.sku}|${m.name}`, { width: 180, margin: 1 });
      this.labelQrDataUrl.set(qr);
      setTimeout(() => {
        const svg = document.getElementById('se-mat-barcode');
        if (svg) {
          JsBarcode(svg, m.sku || m.id, { format: 'CODE128', width: 1.5, height: 38, displayValue: false, margin: 4 });
        }
      }, 60);
    } catch { /* ignore render issue */ }
  }

  printLabel() {
    if (isPlatformBrowser(this.platformId)) window.print();
  }

  async doDelete(id: string) {
    try { await this.data.deleteMaterial(id); this.notify.success('Material deleted.'); }
    catch { this.notify.error('Delete failed.'); }
    finally { this.confirmDelete.set(null); }
  }

  async emitPoDocument(po: ErpPurchaseOrder) {
    try {
      const issued = await this.data.issueOfficialDocument({ refNo: po.poNo, docType: 'Material Purchase Order', title: `Purchase Order — ${po.supplierName}`, partyName: po.supplierName, projectName: po.projectName, amount: po.totalAmount, status: 'Issued' });
      const s = this.data.settings();
      this.openDoc.emit({
        refNo: issued.refNo, docType: 'Material Purchase Order', title: issued.title, issuedAt: issued.issuedAt, status: issued.status, checksum: issued.checksum,
        partyName: po.supplierName, projectName: po.projectName,
        rows: po.items.map((it) => ({ label: `${it.materialName} (${it.sku})`, category: 'PO', qty: it.orderedQty, unit: it.unit, rate: it.unitRate, total: Math.round(it.orderedQty * it.unitRate) })),
        grandTotal: po.totalAmount, companyName: s.companyName, companyAddress: s.address, companyPhone: s.phone, companyEmail: s.email,
      });
    } catch { this.notify.error('Could not generate PO PDF.'); }
  }

  async emitLowStockPO() {
    const low = this.data.lowStockMaterials();
    const total = sumMoney(low.map((m) => Math.max(10, m.minThreshold * 2 - m.stockQty) * m.unitRate));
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
