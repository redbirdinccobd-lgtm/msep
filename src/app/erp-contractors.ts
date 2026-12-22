import { ChangeDetectionStrategy, Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ErpContractor, ErpDataService } from './erp-data.service';
import { FirebaseService } from './firebase.service';
import { NotificationService } from './notification.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-erp-contractors',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-xl font-extrabold text-slate-100">Contractors &amp; Subcontractors</h2>
          <p class="text-xs text-slate-400">Track assignments, contract totals, paid amounts, and balances due</p>
        </div>
        @if (fb.canManageHR()) {
          <button type="button" (click)="openForm()" class="se-btn-primary text-xs py-2 px-3.5">
            <mat-icon class="!text-base">add</mat-icon>
            <span>Add Contractor</span>
          </button>
        }
      </div>

      <label for="ctr-search" class="sr-only">Search contractors</label>
      <input id="ctr-search" type="text" [(ngModel)]="searchTerm" placeholder="Search name, company, specialty..." class="se-input max-w-sm" />

      @if (filtered().length === 0) {
        <div class="se-card p-10 text-center text-sm text-slate-400">No contractors registered yet.</div>
      } @else {
        <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          @for (c of filtered(); track c.id) {
            <div class="se-card-hover p-4 space-y-3">
              <div class="flex items-start justify-between gap-2">
                <div>
                  <span class="text-[10px] font-bold uppercase text-[#f4dc82]">{{ c.type }}</span>
                  <h3 class="text-base font-bold text-slate-100">{{ c.name }}</h3>
                  <p class="text-xs text-slate-400">{{ c.company || 'Independent' }} · {{ c.specialty }}</p>
                </div>
                <span class="text-[10px] font-bold uppercase px-2 py-0.5 rounded border border-[#d4af37]/20 bg-slate-800 text-slate-300">{{ c.status }}</span>
              </div>
              <div class="text-xs text-slate-300 space-y-1">
                <p class="font-mono"><mat-icon class="!text-xs align-middle mr-1 text-slate-500">call</mat-icon>{{ c.phone }}</p>
                <p><mat-icon class="!text-xs align-middle mr-1 text-slate-500">location_city</mat-icon>{{ c.assignedProjectName || 'Unassigned' }}</p>
              </div>
              <div class="grid grid-cols-3 gap-2 rounded-xl bg-[#080e1a] border border-[#d4af37]/12 p-2.5 text-xs">
                <div><p class="text-[10px] text-slate-500">Contract</p><p class="font-mono tabular-nums text-slate-200">৳{{ c.contractAmount | number:'1.0-0' }}</p></div>
                <div><p class="text-[10px] text-slate-500">Paid</p><p class="font-mono tabular-nums text-emerald-300">৳{{ c.paidAmount | number:'1.0-0' }}</p></div>
                <div><p class="text-[10px] text-slate-500">Due</p><p class="font-mono tabular-nums text-amber-300">৳{{ Math.max(0, c.contractAmount - c.paidAmount) | number:'1.0-0' }}</p></div>
              </div>
              @if (fb.canManageHR() || fb.isAdmin()) {
                <div class="flex gap-2 pt-1">
                  @if (fb.canManageHR()) { <button type="button" (click)="openForm(c)" class="se-btn-secondary text-xs py-1.5 px-3">Edit</button> }
                  @if (fb.isAdmin()) { <button type="button" (click)="confirmDelete.set(c)" class="se-btn-danger text-xs py-1.5 px-3 ml-auto">Delete</button> }
                </div>
              }
            </div>
          }
        </div>
      }

      @if (showForm()) {
        <div class="fixed inset-0 z-[400] bg-slate-950/85 p-4 flex items-center justify-center overflow-y-auto">
          <div class="se-card w-full max-w-xl p-5 space-y-4">
            <div class="flex justify-between items-center border-b border-[#d4af37]/12 pb-3">
              <h3 class="text-base font-bold text-slate-100">{{ editingId ? 'Edit Contractor' : 'Register Contractor' }}</h3>
              <button type="button" (click)="showForm.set(false)" class="text-slate-400"><mat-icon>close</mat-icon></button>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div><label for="ctr-name" class="text-slate-300 font-semibold block mb-1">Full Name *</label><input id="ctr-name" type="text" [(ngModel)]="form.name" class="se-input" /></div>
              <div><label for="ctr-comp" class="text-slate-300 font-semibold block mb-1">Company</label><input id="ctr-comp" type="text" [(ngModel)]="form.company" class="se-input" /></div>
              <div><label for="ctr-phone" class="text-slate-300 font-semibold block mb-1">Phone *</label><input id="ctr-phone" type="text" [(ngModel)]="form.phone" class="se-input font-mono" /></div>
              <div><label for="ctr-spec" class="text-slate-300 font-semibold block mb-1">Specialty *</label><input id="ctr-spec" type="text" [(ngModel)]="form.specialty" placeholder="e.g. Drainage & Sewerage" class="se-input" /></div>
              <div><label for="ctr-type" class="text-slate-300 font-semibold block mb-1">Type</label><select id="ctr-type" [(ngModel)]="form.type" class="se-input"><option value="contractor">Contractor</option><option value="subcontractor">Subcontractor</option></select></div>
              <div><label for="ctr-status" class="text-slate-300 font-semibold block mb-1">Status</label><select id="ctr-status" [(ngModel)]="form.status" class="se-input"><option value="Active">Active</option><option value="Completed">Completed</option><option value="Inactive">Inactive</option></select></div>
              <div class="sm:col-span-2">
                <label for="ctr-proj" class="text-slate-300 font-semibold block mb-1">Assigned Project</label>
                <select id="ctr-proj" [(ngModel)]="form.assignedProjectId" class="se-input">
                  <option value="">Unassigned</option>
                  @for (p of data.projects(); track p.id) { <option [value]="p.id">{{ p.name }}</option> }
                </select>
              </div>
              <div><label for="ctr-amt" class="text-slate-300 font-semibold block mb-1">Contract Amount (BDT)</label><input id="ctr-amt" type="number" [(ngModel)]="form.contractAmount" class="se-input font-mono" /></div>
              <div><label for="ctr-paid" class="text-slate-300 font-semibold block mb-1">Paid Amount (BDT)</label><input id="ctr-paid" type="number" [(ngModel)]="form.paidAmount" class="se-input font-mono" /></div>
              <div class="sm:col-span-2"><label for="ctr-notes" class="text-slate-300 font-semibold block mb-1">Notes</label><textarea id="ctr-notes" rows="2" [(ngModel)]="form.notes" class="se-input"></textarea></div>
            </div>
            <div class="flex justify-end gap-2">
              <button type="button" (click)="showForm.set(false)" class="se-btn-secondary text-xs">Cancel</button>
              <button type="button" (click)="save()" class="se-btn-primary text-xs">Save</button>
            </div>
          </div>
        </div>
      }

      @if (confirmDelete(); as t) {
        <div class="fixed inset-0 z-[450] bg-slate-950/85 flex items-center justify-center p-4">
          <div class="se-card max-w-sm w-full p-5 space-y-4">
            <h3 class="text-base font-bold text-slate-100">Delete Contractor?</h3>
            <p class="text-xs text-slate-400">Remove <strong class="text-slate-200">{{ t.name }}</strong> permanently?</p>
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
export class ErpContractorsComponent {
  protected readonly data = inject(ErpDataService);
  protected readonly fb = inject(FirebaseService);
  private readonly notify = inject(NotificationService);
  protected readonly Math = Math;
  protected searchTerm = '';
  protected editingId = '';
  protected readonly showForm = signal(false);
  protected readonly confirmDelete = signal<ErpContractor | null>(null);
  protected form: Omit<ErpContractor, 'id' | 'createdBy'> = this.emptyForm();

  protected readonly filtered = computed(() => {
    const q = this.searchTerm.trim().toLowerCase();
    return this.data.contractors().filter((c) => !q || `${c.name} ${c.company} ${c.specialty} ${c.phone}`.toLowerCase().includes(q));
  });

  private emptyForm(): Omit<ErpContractor, 'id' | 'createdBy'> {
    return { name: '', company: '', phone: '', specialty: '', type: 'subcontractor', assignedProjectId: '', assignedProjectName: '', contractAmount: 0, paidAmount: 0, status: 'Active', notes: '' };
  }

  openForm(c?: ErpContractor) {
    this.editingId = c?.id || '';
    this.form = c ? { name: c.name, company: c.company, phone: c.phone, specialty: c.specialty, type: c.type, assignedProjectId: c.assignedProjectId, assignedProjectName: c.assignedProjectName, contractAmount: c.contractAmount, paidAmount: c.paidAmount, status: c.status, notes: c.notes } : this.emptyForm();
    this.showForm.set(true);
  }

  async save() {
    if (!this.form.name.trim() || !this.form.phone.trim()) { this.notify.warning('Name and phone are required.'); return; }
    const proj = this.data.projects().find((p) => p.id === this.form.assignedProjectId);
    const payload = { ...this.form, assignedProjectName: proj?.name || '' };
    try {
      await this.data.saveContractor(this.editingId ? { ...payload, id: this.editingId } : payload);
      this.notify.success('Contractor saved.');
      this.showForm.set(false);
    } catch { this.notify.error('Failed to save contractor.'); }
  }

  async doDelete(id: string) {
    try { await this.data.deleteContractor(id); this.notify.success('Contractor deleted.'); }
    catch { this.notify.error('Delete failed.'); }
    finally { this.confirmDelete.set(null); }
  }
}
