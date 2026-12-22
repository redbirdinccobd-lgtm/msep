import { ChangeDetectionStrategy, Component, inject, output, signal, computed, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ErpDataService, ErpProject, PLUMBING_CATEGORIES, ProjectDailyReport } from './erp-data.service';
import { FirebaseService } from './firebase.service';
import { NotificationService } from './notification.service';
import { A4DocumentPayload } from './document-engine';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-erp-projects',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-xl font-extrabold text-slate-100">Projects &amp; Plumbing Sites</h2>
          <p class="text-xs text-slate-400">Manage sites, 10 plumbing categories, daily reports, photos, and official certificates</p>
        </div>
        @if (fb.canManageProjects()) {
          <button type="button" (click)="openForm()" class="se-btn-primary text-xs py-2 px-3.5">
            <mat-icon class="!text-base">add</mat-icon>
            <span>New Site</span>
          </button>
        }
      </div>

      <div class="flex flex-wrap gap-2">
        <label for="proj-search" class="sr-only">Search projects</label>
        <input id="proj-search" type="text" [(ngModel)]="searchTerm" placeholder="Search site, code, owner, or location..." class="se-input max-w-sm" />
        <label for="proj-status-filter" class="sr-only">Filter status</label>
        <select id="proj-status-filter" [(ngModel)]="statusFilter" class="se-input w-auto min-w-[140px]">
          <option value="All">All Status</option>
          <option value="Planning">Planning</option>
          <option value="Active">Active</option>
          <option value="On Hold">On Hold</option>
          <option value="Completed">Completed</option>
        </select>
      </div>

      @if (filteredProjects().length === 0) {
        <div class="se-card p-10 text-center text-sm text-slate-400">No projects found. Add a construction site to begin tracking plumbing works.</div>
      } @else {
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
          @for (p of filteredProjects(); track p.id) {
            <div class="se-card-hover p-4 space-y-3 flex flex-col justify-between">
              <div class="space-y-2.5">
                <div class="flex items-start justify-between gap-2">
                  <div class="min-w-0">
                    <p class="text-[10px] font-mono text-[#f4dc82] uppercase">{{ p.code }}</p>
                    <h3 class="text-base font-bold text-slate-100 truncate">{{ p.name }}</h3>
                    <p class="text-xs text-slate-400">{{ p.location }} · Owner: {{ p.ownerName || '—' }}</p>
                  </div>
                  <span class="shrink-0 text-[10px] font-bold uppercase px-2 py-0.5 rounded border"
                    [class]="p.status === 'Active' ? 'border-[#d4af37]/35 bg-[#d4af37]/10 text-[#f4dc82]' : p.status === 'Completed' ? 'border-emerald-400/35 bg-emerald-400/10 text-emerald-300' : p.status === 'On Hold' ? 'border-amber-400/35 bg-amber-400/10 text-amber-300' : 'border-slate-400/25 bg-slate-800 text-slate-300'">
                    {{ p.status }}
                  </span>
                </div>

                <div class="grid grid-cols-3 gap-2 text-xs bg-[#080e1a] border border-[#d4af37]/12 rounded-xl p-2.5">
                  <div><p class="text-[10px] text-slate-500">Budget</p><p class="font-mono font-semibold text-slate-200 tabular-nums">৳{{ p.budget | number:'1.0-0' }}</p></div>
                  <div><p class="text-[10px] text-slate-500">Spent</p><p class="font-mono font-semibold text-amber-300 tabular-nums">৳{{ p.spentAmount | number:'1.0-0' }}</p></div>
                  <div><p class="text-[10px] text-slate-500">Progress</p><p class="font-mono font-semibold text-[#f4dc82] tabular-nums">{{ p.progressPercent }}%</p></div>
                </div>

                <div class="flex flex-wrap gap-1.5">
                  @for (cat of (p.plumbingCategories || []).slice(0, 4); track cat) {
                    <span class="text-[10px] px-2 py-0.5 rounded bg-slate-800 border border-[#d4af37]/15 text-slate-300">{{ cat }}</span>
                  }
                  @if ((p.plumbingCategories || []).length > 4) {
                    <span class="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-400">+{{ p.plumbingCategories.length - 4 }} more</span>
                  }
                </div>
              </div>

              <div class="flex flex-wrap gap-2 pt-2 border-t border-[#d4af37]/12">
                <button type="button" (click)="openDetail(p)" class="se-btn-secondary text-xs py-1.5 px-3">Details &amp; Reports</button>
                <button type="button" (click)="emitProjectDoc(p, 'Project Report')" class="se-btn-secondary text-xs py-1.5 px-3">A4 Report</button>
                @if (p.status === 'Completed' || p.progressPercent >= 100) {
                  <button type="button" (click)="emitProjectDoc(p, 'Completion Certificate')" class="se-btn-secondary text-xs py-1.5 px-3 text-emerald-300">Certificate</button>
                }
                @if (fb.canManageProjects()) {
                  <button type="button" (click)="openForm(p)" class="se-btn-secondary text-xs py-1.5 px-2.5">Edit</button>
                }
                @if (fb.isAdmin()) {
                  <button type="button" (click)="confirmDelete.set(p)" class="se-btn-danger text-xs py-1.5 px-2.5 ml-auto">Delete</button>
                }
              </div>
            </div>
          }
        </div>
      }

      @if (showForm()) {
        <div class="fixed inset-0 z-[400] bg-slate-950/85 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto flex items-start justify-center">
          <div class="se-card w-full max-w-2xl p-5 sm:p-6 space-y-4 my-4">
            <div class="flex items-center justify-between border-b border-[#d4af37]/12 pb-3">
              <h3 class="text-base font-bold text-slate-100">{{ editingId ? 'Edit Site Profile' : 'New Site Profile' }}</h3>
              <button type="button" (click)="showForm.set(false)" class="text-slate-400 hover:text-slate-200"><mat-icon>close</mat-icon></button>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div class="space-y-1"><label for="prj-name" class="text-slate-300 font-semibold">Project Name *</label><input id="prj-name" type="text" [(ngModel)]="form.name" class="se-input" /></div>
              <div class="space-y-1"><label for="prj-code" class="text-slate-300 font-semibold">Site Code</label><input id="prj-code" type="text" [(ngModel)]="form.code" class="se-input font-mono" /></div>
              <div class="space-y-1"><label for="prj-owner" class="text-slate-300 font-semibold">Building Owner</label><input id="prj-owner" type="text" [(ngModel)]="form.ownerName" class="se-input" /></div>
              <div class="space-y-1"><label for="prj-phone" class="text-slate-300 font-semibold">Owner Phone</label><input id="prj-phone" type="text" [(ngModel)]="form.ownerPhone" class="se-input font-mono" /></div>
              <div class="space-y-1"><label for="prj-loc" class="text-slate-300 font-semibold">Area / Location *</label><input id="prj-loc" type="text" [(ngModel)]="form.location" class="se-input" /></div>
              <div class="space-y-1"><label for="prj-addr" class="text-slate-300 font-semibold">Full Address</label><input id="prj-addr" type="text" [(ngModel)]="form.address" class="se-input" /></div>
              <div class="space-y-1"><label for="prj-start" class="text-slate-300 font-semibold">Start Date</label><input id="prj-start" type="date" [(ngModel)]="form.startDate" class="se-input" /></div>
              <div class="space-y-1"><label for="prj-end" class="text-slate-300 font-semibold">Target End Date</label><input id="prj-end" type="date" [(ngModel)]="form.endDate" class="se-input" /></div>
              <div class="space-y-1"><label for="prj-budget" class="text-slate-300 font-semibold">Budget (BDT)</label><input id="prj-budget" type="number" [(ngModel)]="form.budget" class="se-input font-mono" /></div>
              <div class="space-y-1"><label for="prj-spent" class="text-slate-300 font-semibold">Spent (BDT)</label><input id="prj-spent" type="number" [(ngModel)]="form.spentAmount" class="se-input font-mono" /></div>
              <div class="space-y-1"><label for="prj-prog" class="text-slate-300 font-semibold">Progress (%)</label><input id="prj-prog" type="number" min="0" max="100" [(ngModel)]="form.progressPercent" class="se-input font-mono" /></div>
              <div class="space-y-1">
                <label for="prj-status" class="text-slate-300 font-semibold">Status</label>
                <select id="prj-status" [(ngModel)]="form.status" class="se-input">
                  <option value="Planning">Planning</option>
                  <option value="Active">Active</option>
                  <option value="On Hold">On Hold</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
            </div>
            <div class="space-y-2">
              <p class="text-xs font-semibold text-slate-300">Plumbing Work Categories</p>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                @for (cat of categories; track cat) {
                  <label class="flex items-center gap-2 text-xs text-slate-300 bg-[#080e1a] border border-[#d4af37]/12 rounded-lg px-2.5 py-1.5 cursor-pointer">
                    <input type="checkbox" [checked]="form.plumbingCategories.includes(cat)" (change)="toggleCategory(cat)" class="accent-sky-400" />
                    <span>{{ cat }}</span>
                  </label>
                }
              </div>
            </div>
            <div class="space-y-1"><label for="prj-notes" class="text-xs text-slate-300 font-semibold">Site Notes</label><textarea id="prj-notes" rows="2" [(ngModel)]="form.notes" class="se-input"></textarea></div>
            <div class="flex justify-end gap-2 pt-2">
              <button type="button" (click)="showForm.set(false)" class="se-btn-secondary text-xs">Cancel</button>
              <button type="button" (click)="save()" [disabled]="saving()" class="se-btn-primary text-xs">{{ saving() ? 'Saving...' : 'Save Site' }}</button>
            </div>
          </div>
        </div>
      }

      @if (selectedProject(); as proj) {
        <div class="fixed inset-0 z-[400] bg-slate-950/85 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto flex items-start justify-center">
          <div class="se-card w-full max-w-3xl p-5 sm:p-6 space-y-5 my-4">
            <div class="flex items-start justify-between border-b border-[#d4af37]/12 pb-3">
              <div>
                <p class="text-[10px] font-mono text-[#f4dc82]">{{ proj.code }}</p>
                <h3 class="text-lg font-bold text-slate-100">{{ proj.name }}</h3>
                <p class="text-xs text-slate-400">{{ proj.address || proj.location }} · {{ proj.ownerName }} ({{ proj.ownerPhone || '—' }})</p>
              </div>
              <button type="button" (click)="selectedProject.set(null)" class="text-slate-400 hover:text-slate-200"><mat-icon>close</mat-icon></button>
            </div>

            <div class="space-y-3">
              <h4 class="text-xs font-bold uppercase tracking-wider text-[#f4dc82]">Daily Site Reports</h4>
              @if (fb.canManageProjects()) {
                <div class="grid grid-cols-1 sm:grid-cols-12 gap-2 bg-[#080e1a] p-3 rounded-xl border border-[#d4af37]/12">
                  <div class="sm:col-span-3"><label for="dr-date" class="sr-only">Date</label><input id="dr-date" type="date" [(ngModel)]="reportDraft.date" class="se-input text-xs" /></div>
                  <div class="sm:col-span-2"><label for="dr-workers" class="sr-only">Workers</label><input id="dr-workers" type="number" min="0" [(ngModel)]="reportDraft.workersPresent" placeholder="Workers" class="se-input text-xs font-mono" /></div>
                  <div class="sm:col-span-5"><label for="dr-sum" class="sr-only">Summary</label><input id="dr-sum" type="text" [(ngModel)]="reportDraft.summary" placeholder="Work completed today..." class="se-input text-xs" /></div>
                  <div class="sm:col-span-2"><button type="button" (click)="addDailyReport(proj)" class="se-btn-primary w-full text-xs py-2">Add</button></div>
                </div>
              }
              <div class="space-y-2 max-h-48 overflow-y-auto">
                @for (rep of (proj.dailyReports || []); track rep.id) {
                  <div class="rounded-xl bg-[#080e1a] border border-[#d4af37]/12 p-3 text-xs">
                    <div class="flex justify-between text-slate-400 mb-1"><span class="font-mono">{{ rep.date }}</span><span>{{ rep.workersPresent }} workers · {{ rep.authorName }}</span></div>
                    <p class="text-slate-200">{{ rep.summary }}</p>
                  </div>
                } @empty {
                  <p class="text-xs text-slate-500">No daily reports yet.</p>
                }
              </div>
            </div>

            <div class="space-y-3">
              <div class="flex items-center justify-between">
                <h4 class="text-xs font-bold uppercase tracking-wider text-[#f4dc82]">Site Photos &amp; Attachments</h4>
                @if (fb.canManageProjects()) {
                  <label for="proj-photo-upload" class="se-btn-secondary text-xs py-1.5 px-3 cursor-pointer">
                    <mat-icon class="!text-sm">upload</mat-icon>
                    <span>Upload Photo</span>
                    <input id="proj-photo-upload" type="file" accept="image/*" (change)="uploadPhoto($event, proj)" class="hidden" />
                  </label>
                }
              </div>
              <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                @for (att of (proj.attachments || []); track att.id) {
                  <div class="rounded-xl overflow-hidden border border-[#d4af37]/15 bg-[#080e1a]">
                    <img [src]="att.dataUrl" [alt]="att.name" class="w-full h-24 object-cover" />
                    <p class="text-[10px] text-slate-400 truncate px-2 py-1">{{ att.name }}</p>
                  </div>
                } @empty {
                  <p class="text-xs text-slate-500 col-span-full">No photos attached yet (max 600KB per image).</p>
                }
              </div>
            </div>
          </div>
        </div>
      }

      @if (confirmDelete(); as target) {
        <div class="fixed inset-0 z-[450] bg-slate-950/85 flex items-center justify-center p-4">
          <div class="se-card max-w-sm w-full p-5 space-y-4">
            <h3 class="text-base font-bold text-slate-100">Delete Project?</h3>
            <p class="text-xs text-slate-400">Remove <strong class="text-slate-200">{{ target.name }}</strong> permanently from Firestore? This cannot be undone.</p>
            <div class="flex justify-end gap-2">
              <button type="button" (click)="confirmDelete.set(null)" class="se-btn-secondary text-xs">Cancel</button>
              <button type="button" (click)="doDelete(target.id)" class="se-btn-danger text-xs">Confirm Delete</button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class ErpProjectsComponent {
  private readonly platformId = inject(PLATFORM_ID);
  protected readonly data = inject(ErpDataService);
  protected readonly fb = inject(FirebaseService);
  private readonly notify = inject(NotificationService);
  openDoc = output<A4DocumentPayload>();

  protected readonly categories = PLUMBING_CATEGORIES;
  protected searchTerm = '';
  protected statusFilter = 'All';
  protected editingId = '';
  protected readonly showForm = signal(false);
  protected readonly saving = signal(false);
  protected readonly selectedProject = signal<ErpProject | null>(null);
  protected readonly confirmDelete = signal<ErpProject | null>(null);

  protected form: Omit<ErpProject, 'id' | 'createdBy'> = this.emptyForm();
  protected reportDraft = { date: new Date().toISOString().slice(0, 10), workersPresent: 0, summary: '' };

  protected readonly filteredProjects = computed(() => {
    const q = this.searchTerm.trim().toLowerCase();
    return this.data.projects().filter((p) => {
      if (this.statusFilter !== 'All' && p.status !== this.statusFilter) return false;
      if (!q) return true;
      return `${p.name} ${p.code} ${p.location} ${p.ownerName}`.toLowerCase().includes(q);
    });
  });

  private emptyForm(): Omit<ErpProject, 'id' | 'createdBy'> {
    return {
      name: '', code: `SE-P-${Date.now().toString().slice(-4)}`, ownerName: '', ownerPhone: '', address: '', location: '',
      startDate: new Date().toISOString().slice(0, 10), endDate: '', budget: 0, spentAmount: 0, progressPercent: 0,
      status: 'Active', plumbingCategories: ['Water Supply Pipelines', 'Bathroom Plumbing'], notes: '',
      materials: [], dailyReports: [], plumbingTasks: [], attachments: [],
    };
  }

  openForm(p?: ErpProject) {
    if (p) {
      this.editingId = p.id;
      this.form = {
        name: p.name, code: p.code, ownerName: p.ownerName, ownerPhone: p.ownerPhone, address: p.address, location: p.location,
        startDate: p.startDate, endDate: p.endDate, budget: p.budget, spentAmount: p.spentAmount, progressPercent: p.progressPercent,
        status: p.status, plumbingCategories: [...(p.plumbingCategories || [])], notes: p.notes,
        materials: [...(p.materials || [])], dailyReports: [...(p.dailyReports || [])], plumbingTasks: [...(p.plumbingTasks || [])], attachments: [...(p.attachments || [])],
      };
    } else {
      this.editingId = '';
      this.form = this.emptyForm();
    }
    this.showForm.set(true);
  }

  toggleCategory(cat: string) {
    this.form.plumbingCategories = this.form.plumbingCategories.includes(cat)
      ? this.form.plumbingCategories.filter((c) => c !== cat)
      : [...this.form.plumbingCategories, cat];
  }

  async save() {
    if (!this.form.name.trim() || !this.form.location.trim()) {
      this.notify.warning('Project name and location are required.');
      return;
    }
    this.saving.set(true);
    try {
      await this.data.saveProject(this.editingId ? { ...this.form, id: this.editingId } : this.form);
      this.notify.success(this.editingId ? 'Site updated.' : 'Site created.');
      this.showForm.set(false);
    } catch { this.notify.error('Failed to save project.'); } finally { this.saving.set(false); }
  }

  openDetail(p: ErpProject) { this.selectedProject.set(p); }

  async addDailyReport(p: ErpProject) {
    if (!this.reportDraft.summary.trim()) { this.notify.warning('Enter report summary.'); return; }
    const rep: ProjectDailyReport = {
      id: `DR-${Date.now().toString(36)}`, date: this.reportDraft.date,
      workersPresent: Math.max(0, Number(this.reportDraft.workersPresent) || 0),
      summary: this.reportDraft.summary.trim(), authorName: this.fb.profile()?.displayName || 'Staff',
    };
    const updated: ErpProject = { ...p, dailyReports: [rep, ...(p.dailyReports || [])] };
    try {
      await this.data.saveProject(updated);
      this.selectedProject.set(updated);
      this.reportDraft = { date: new Date().toISOString().slice(0, 10), workersPresent: 0, summary: '' };
      this.notify.success('Daily report saved.');
    } catch { this.notify.error('Could not save report.'); }
  }

  uploadPhoto(ev: Event, p: ErpProject) {
    if (!isPlatformBrowser(this.platformId)) return;
    const input = ev.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    if (file.size > 600 * 1024) { this.notify.warning('Image must be 600KB or smaller.'); return; }
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || '');
      if (!dataUrl) return;
      const updated: ErpProject = { ...p, attachments: [{ id: `ATT-${Date.now().toString(36)}`, name: file.name.slice(0, 80), dataUrl, uploadedAt: new Date().toISOString().slice(0, 10) }, ...(p.attachments || [])] };
      try {
        await this.data.saveProject(updated);
        this.selectedProject.set(updated);
        this.notify.success('Photo uploaded.');
      } catch { this.notify.error('Photo upload failed.'); }
    };
    reader.readAsDataURL(file);
    input.value = '';
  }

  async doDelete(id: string) {
    try { await this.data.deleteProject(id); this.notify.success('Project deleted.'); }
    catch { this.notify.error('Delete failed.'); }
    finally { this.confirmDelete.set(null); }
  }

  async emitProjectDoc(p: ErpProject, docType: 'Project Report' | 'Completion Certificate') {
    const refNo = `${docType === 'Project Report' ? 'SE-PR' : 'SE-CC'}-${p.code.replace(/[^a-zA-Z0-9]/g, '')}-${Date.now().toString().slice(-4)}`;
    try {
      const issued = await this.data.issueOfficialDocument({ refNo, docType, title: `${docType}: ${p.name}`, partyName: p.ownerName || 'Client', projectName: p.name, amount: p.budget, status: docType === 'Completion Certificate' ? 'Approved' : 'Issued' });
      const s = this.data.settings();
      this.openDoc.emit({
        refNo: issued.refNo, docType, title: issued.title, issuedAt: issued.issuedAt, status: issued.status, checksum: issued.checksum,
        partyName: p.ownerName || 'Valued Client', partyPhone: p.ownerPhone, partyAddress: p.address || p.location, projectName: p.name,
        rows: (p.plumbingCategories || []).map((cat) => ({ label: cat, category: 'Scope', qty: 1, unit: 'Lot', rate: 'Included', total: p.status })),
        grandTotal: p.budget, advanceAmount: p.spentAmount, balanceDue: Math.max(0, p.budget - p.spentAmount),
        notes: p.notes || `${docType} — Progress ${p.progressPercent}%`, companyName: s.companyName, companyAddress: s.address, companyPhone: s.phone, companyEmail: s.email,
      });
    } catch { this.notify.error('Failed to issue A4 document.'); }
  }
}
