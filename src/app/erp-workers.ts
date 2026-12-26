import { ChangeDetectionStrategy, Component, inject, signal, computed, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import JsBarcode from 'jsbarcode';
import { ErpDataService, ErpWorker } from './erp-data.service';
import { FirebaseService } from './firebase.service';
import { NotificationService } from './notification.service';
import { BrandLogoComponent } from './brand-logo';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-erp-workers',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, BrandLogoComponent],
  template: `
    <div class="space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-xl font-extrabold text-slate-100">Workers &amp; ID Cards</h2>
          <p class="text-xs text-slate-400">Profiles, daily wages, overtime rates, advances, and barcode ID cards</p>
        </div>
        @if (fb.canManageHR()) {
          <button type="button" (click)="openForm()" class="se-btn-primary text-xs py-2 px-3.5">
            <mat-icon class="!text-base">person_add</mat-icon>
            <span>Add Worker</span>
          </button>
        }
      </div>

      <label for="wrk-search" class="sr-only">Search workers</label>
      <input id="wrk-search" type="text" [(ngModel)]="searchTerm" placeholder="Search name, ID code, skill, or phone..." class="se-input max-w-sm" />

      @if (filtered().length === 0) {
        <div class="se-card p-10 text-center text-sm text-slate-400">No workers added yet.</div>
      } @else {
        <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          @for (w of filtered(); track w.id) {
            <div class="se-card-hover p-4 space-y-3">
              <div class="flex items-center gap-3">
                <div class="relative w-12 h-12 rounded-xl overflow-hidden bg-[#080e1a] border border-[#d4af37]/25 flex items-center justify-center shrink-0 group">
                  @if (w.photoUrl) { <img [src]="w.photoUrl" [alt]="w.name" class="w-full h-full object-cover" /> }
                  @else { <mat-icon class="text-slate-500">person</mat-icon> }
                  @if (fb.canManageHR()) {
                    <label
                      [attr.for]="'wrk-quick-photo-' + w.id"
                      title="Photo Update"
                      class="absolute inset-0 bg-black/65 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity flex flex-col items-center justify-center text-[8px] font-bold text-[#f4dc82] leading-tight text-center px-0.5 cursor-pointer">
                      <mat-icon class="!text-xs">photo_camera</mat-icon>
                      <span>Photo</span>
                    </label>
                    <input [id]="'wrk-quick-photo-' + w.id" type="file" accept="image/*" (change)="quickUpdatePhoto($event, w)" class="sr-only" [attr.aria-label]="'Update photo for ' + w.name" />
                  }
                </div>
                <div class="min-w-0 flex-1">
                  <p class="text-[10px] font-mono text-[#f4dc82]">{{ w.employeeCode }}</p>
                  <h3 class="text-sm font-bold text-slate-100 truncate">{{ w.name }}</h3>
                  <p class="text-xs text-slate-400 truncate">{{ w.roleTitle }} · {{ w.status }}</p>
                </div>
              </div>
              <div class="grid grid-cols-3 gap-2 rounded-xl bg-[#080e1a] border border-[#d4af37]/12 p-2.5 text-xs">
                <div><p class="text-[10px] text-slate-500">Daily Wage</p><p class="font-mono tabular-nums text-slate-200">৳{{ w.dailyWage | number:'1.0-0' }}</p></div>
                <div><p class="text-[10px] text-slate-500">Advance</p><p class="font-mono tabular-nums text-amber-300">৳{{ w.advanceBalance | number:'1.0-0' }}</p></div>
                <div><p class="text-[10px] text-slate-500">Pending</p><p class="font-mono tabular-nums text-emerald-300">৳{{ w.pendingSalary | number:'1.0-0' }}</p></div>
              </div>
              <div class="text-[11px] text-slate-400">
                <p>Site: <span class="text-slate-200">{{ w.assignedProjectName || 'Unassigned' }}</span></p>
                <p class="font-mono">Phone: {{ w.phone }}</p>
              </div>
              <div class="flex flex-wrap gap-2 pt-1">
                <button type="button" (click)="openIdCard(w)" class="se-btn-secondary text-xs py-1.5 px-3">ID Card</button>
                @if (fb.canManageHR()) { <button type="button" (click)="openForm(w)" class="se-btn-secondary text-xs py-1.5 px-3">Edit</button> }
                @if (fb.isAdmin()) { <button type="button" (click)="confirmDelete.set(w)" class="se-btn-danger text-xs py-1.5 px-3 ml-auto">Delete</button> }
              </div>
            </div>
          }
        </div>
      }

      @if (showForm()) {
        <div class="fixed inset-0 z-[400] bg-slate-950/85 p-4 flex items-center justify-center overflow-y-auto">
          <div class="se-card w-full max-w-xl p-5 space-y-4 my-4">
            <div class="flex justify-between items-center border-b border-[#d4af37]/12 pb-3">
              <h3 class="text-base font-bold text-slate-100">{{ editingId ? 'Edit Worker' : 'Register Worker' }}</h3>
              <button type="button" (click)="showForm.set(false)" class="text-slate-400"><mat-icon>close</mat-icon></button>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div><label for="wrk-name" class="text-slate-300 font-semibold block mb-1">Full Name *</label><input id="wrk-name" type="text" [(ngModel)]="form.name" class="se-input" /></div>
              <div><label for="wrk-code" class="text-slate-300 font-semibold block mb-1">Employee Code</label><input id="wrk-code" type="text" [(ngModel)]="form.employeeCode" class="se-input font-mono" /></div>
              <div><label for="wrk-phone" class="text-slate-300 font-semibold block mb-1">Phone *</label><input id="wrk-phone" type="text" [(ngModel)]="form.phone" class="se-input font-mono" /></div>
              <div><label for="wrk-role" class="text-slate-300 font-semibold block mb-1">Role / Trade *</label><input id="wrk-role" type="text" [(ngModel)]="form.roleTitle" placeholder="Senior Plumber" class="se-input" /></div>
              <div><label for="wrk-wage" class="text-slate-300 font-semibold block mb-1">Daily Wage (BDT)</label><input id="wrk-wage" type="number" [(ngModel)]="form.dailyWage" class="se-input font-mono" /></div>
              <div><label for="wrk-ot" class="text-slate-300 font-semibold block mb-1">Overtime / Hour (BDT)</label><input id="wrk-ot" type="number" [(ngModel)]="form.overtimeRate" class="se-input font-mono" /></div>
              <div><label for="wrk-adv" class="text-slate-300 font-semibold block mb-1">Advance Balance</label><input id="wrk-adv" type="number" [(ngModel)]="form.advanceBalance" class="se-input font-mono" /></div>
              <div><label for="wrk-pend" class="text-slate-300 font-semibold block mb-1">Pending Salary</label><input id="wrk-pend" type="number" [(ngModel)]="form.pendingSalary" class="se-input font-mono" /></div>
              <div><label for="wrk-nid" class="text-slate-300 font-semibold block mb-1">NID Number</label><input id="wrk-nid" type="text" [(ngModel)]="form.nid" class="se-input font-mono" /></div>
              <div><label for="wrk-status" class="text-slate-300 font-semibold block mb-1">Status</label><select id="wrk-status" [(ngModel)]="form.status" class="se-input"><option value="Active">Active</option><option value="Leave">Leave</option><option value="Inactive">Inactive</option></select></div>
              <div class="sm:col-span-2">
                <label for="wrk-proj" class="text-slate-300 font-semibold block mb-1">Assigned Site</label>
                <select id="wrk-proj" [(ngModel)]="form.assignedProjectId" class="se-input">
                  <option value="">Unassigned</option>
                  @for (p of data.projects(); track p.id) { <option [value]="p.id">{{ p.name }}</option> }
                </select>
              </div>
              <div class="sm:col-span-2">
                <label for="wrk-photo" class="text-slate-300 font-semibold block mb-1">Photo (max 80KB)</label>
                <input id="wrk-photo" type="file" accept="image/*" (change)="onPhoto($event)" class="se-input text-xs" />
              </div>
            </div>
            <div class="flex justify-end gap-2">
              <button type="button" (click)="showForm.set(false)" class="se-btn-secondary text-xs">Cancel</button>
              <button type="button" (click)="save()" class="se-btn-primary text-xs">Save Worker</button>
            </div>
          </div>
        </div>
      }

      @if (idCardWorker(); as w) {
        <div class="fixed inset-0 z-[450] bg-slate-950/90 p-4 flex items-center justify-center">
          <div class="space-y-4 w-full max-w-sm">
            <div class="rounded-2xl border border-[#d4af37]/35 bg-[#080e1a] p-5 text-center space-y-4 shadow-2xl">
              <div class="flex justify-center"><app-brand-logo [size]="36" subtitle="Official Employee ID" /></div>
              <div class="w-24 h-24 mx-auto rounded-2xl overflow-hidden border-2 border-sky-400/50 bg-slate-900 flex items-center justify-center">
                @if (w.photoUrl) { <img [src]="w.photoUrl" [alt]="w.name" class="w-full h-full object-cover" /> }
                @else { <mat-icon class="text-slate-500 !text-4xl">person</mat-icon> }
              </div>
              <div>
                <h3 class="text-lg font-extrabold text-slate-100">{{ w.name }}</h3>
                <p class="text-xs text-[#f4dc82] font-semibold">{{ w.roleTitle }}</p>
                <p class="text-[11px] font-mono text-slate-400 mt-1">ID: {{ w.employeeCode }} · {{ w.phone }}</p>
              </div>
              <div class="bg-white rounded-xl p-2 flex justify-center">
                <svg id="worker-id-barcode" class="max-w-full h-12"></svg>
              </div>
            </div>
            <div class="flex justify-center gap-2 no-print">
              <button type="button" (click)="printCard()" class="se-btn-primary text-xs">Print Card</button>
              <button type="button" (click)="idCardWorker.set(null)" class="se-btn-secondary text-xs">Close</button>
            </div>
          </div>
        </div>
      }

      @if (confirmDelete(); as t) {
        <div class="fixed inset-0 z-[450] bg-slate-950/85 flex items-center justify-center p-4">
          <div class="se-card max-w-sm w-full p-5 space-y-4">
            <h3 class="text-base font-bold text-slate-100">Delete Worker?</h3>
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
export class ErpWorkersComponent {
  private readonly platformId = inject(PLATFORM_ID);
  protected readonly data = inject(ErpDataService);
  protected readonly fb = inject(FirebaseService);
  private readonly notify = inject(NotificationService);

  protected searchTerm = '';
  protected editingId = '';
  protected readonly showForm = signal(false);
  protected readonly idCardWorker = signal<ErpWorker | null>(null);
  protected readonly confirmDelete = signal<ErpWorker | null>(null);
  protected form: Omit<ErpWorker, 'id' | 'createdBy'> = this.emptyForm();

  protected readonly filtered = computed(() => {
    const q = this.searchTerm.trim().toLowerCase();
    return this.data.workers().filter((w) => !q || `${w.name} ${w.employeeCode} ${w.roleTitle} ${w.phone}`.toLowerCase().includes(q));
  });

  private emptyForm(): Omit<ErpWorker, 'id' | 'createdBy'> {
    return { employeeCode: `SE-W-${Date.now().toString().slice(-4)}`, name: '', phone: '', roleTitle: 'Plumber', skills: '', dailyWage: 800, overtimeRate: 120, advanceBalance: 0, pendingSalary: 0, assignedProjectId: '', assignedProjectName: '', photoUrl: '', nid: '', joiningDate: new Date().toISOString().slice(0, 10), status: 'Active' };
  }

  openForm(w?: ErpWorker) {
    this.editingId = w?.id || '';
    this.form = w ? { employeeCode: w.employeeCode, name: w.name, phone: w.phone, roleTitle: w.roleTitle, skills: w.skills, dailyWage: w.dailyWage, overtimeRate: w.overtimeRate, advanceBalance: w.advanceBalance, pendingSalary: w.pendingSalary, assignedProjectId: w.assignedProjectId, assignedProjectName: w.assignedProjectName, photoUrl: w.photoUrl, nid: w.nid, joiningDate: w.joiningDate, status: w.status } : this.emptyForm();
    this.showForm.set(true);
  }

  onPhoto(ev: Event) {
    if (!isPlatformBrowser(this.platformId)) return;
    const file = (ev.target as HTMLInputElement).files?.[0];
    if (!file) return;
    if (file.size > 80 * 1024) { this.notify.warning('Worker photo must be 80KB or smaller.'); return; }
    const reader = new FileReader();
    reader.onload = () => { this.form.photoUrl = String(reader.result || ''); };
    reader.readAsDataURL(file);
  }

  quickUpdatePhoto(ev: Event, w: ErpWorker) {
    if (!isPlatformBrowser(this.platformId) || !this.fb.canManageHR()) return;
    const input = ev.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    if (file.size > 80 * 1024) {
      this.notify.warning('Worker photo must be 80KB or smaller.');
      input.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const photoUrl = String(reader.result || '');
      if (!photoUrl) return;
      try {
        await this.data.saveWorker({ ...w, photoUrl });
        this.notify.success(`Photo updated for ${w.name}.`);
      } catch {
        this.notify.error('Could not update worker photo.');
      }
    };
    reader.readAsDataURL(file);
    input.value = '';
  }

  async save() {
    if (!this.form.name.trim() || !this.form.phone.trim()) { this.notify.warning('Name and phone are required.'); return; }
    const proj = this.data.projects().find((p) => p.id === this.form.assignedProjectId);
    const payload = { ...this.form, assignedProjectName: proj?.name || '' };
    try {
      await this.data.saveWorker(this.editingId ? { ...payload, id: this.editingId } : payload);
      this.notify.success('Worker saved.');
      this.showForm.set(false);
    } catch { this.notify.error('Failed to save worker.'); }
  }

  openIdCard(w: ErpWorker) {
    this.idCardWorker.set(w);
    if (isPlatformBrowser(this.platformId)) {
      setTimeout(() => {
        const el = document.getElementById('worker-id-barcode');
        if (el) { try { JsBarcode(el, w.employeeCode || w.id, { format: 'CODE128', width: 1.8, height: 42, displayValue: true, fontSize: 11, margin: 4 }); } catch { /* ignore */ } }
      }, 40);
    }
  }

  printCard() { if (isPlatformBrowser(this.platformId)) window.print(); }

  async doDelete(id: string) {
    try { await this.data.deleteWorker(id); this.notify.success('Worker deleted.'); }
    catch { this.notify.error('Delete failed.'); }
    finally { this.confirmDelete.set(null); }
  }
}
