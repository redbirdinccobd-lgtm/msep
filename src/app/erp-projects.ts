import { ChangeDetectionStrategy, Component, inject, output, signal, computed, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ErpDataService, ErpProject, PLUMBING_CATEGORIES, ProjectDailyReport, ProjectMaterialLine, ProjectPlumbingTask } from './erp-data.service';
import { FirebaseService } from './firebase.service';
import { NotificationService } from './notification.service';
import { A4DocumentPayload } from './document-engine';
import { PLUMBING_MASTER_CATALOG } from './plumbing-catalog';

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

            <div class="space-y-3 pt-2 border-t border-[#d4af37]/12">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <h4 class="text-xs font-bold uppercase tracking-wider text-[#f4dc82]">
                  {{ data.isBn() ? 'সাইট মালামাল ট্র্যাকিং' : 'Site Material Tracking' }}
                </h4>
                @if (fb.canManageProjects()) {
                  <button type="button" (click)="showChecklistImport.set(!showChecklistImport())" class="se-btn-secondary text-[11px] py-1 px-2.5 border-[#d4af37]/35 text-[#f4dc82]">
                    <mat-icon class="!text-sm">checklist</mat-icon>
                    <span>{{ data.isBn() ? 'চেকলিস্ট থেকে মালামাল ইমপোর্ট' : 'Import from Checklist' }}</span>
                  </button>
                }
              </div>

              @if (showChecklistImport() && fb.canManageProjects()) {
                <div class="rounded-xl bg-[#080e1a] border border-[#d4af37]/25 p-3 space-y-2.5">
                  <div class="flex flex-wrap items-center gap-2">
                    <input type="text" [(ngModel)]="checklistSearch" [placeholder]="data.isBn() ? 'মালামাল খুঁজুন...' : 'Search sanitary item...'" class="se-input text-xs py-1.5 flex-1 min-w-[160px]" />
                    <input type="number" min="1" [(ngModel)]="checklistImportQty" class="se-input text-xs py-1.5 w-20 font-mono" aria-label="Import quantity" />
                  </div>
                  <div class="max-h-36 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    @for (item of filteredCatalogItems(); track item.id) {
                      <button
                        type="button"
                        (click)="importCatalogMaterial(proj, item)"
                        class="text-left rounded-lg border border-[#d4af37]/15 bg-[#0c1220] hover:border-[#d4af37]/45 px-2.5 py-1.5 text-[11px] flex items-center justify-between gap-2">
                        <span class="truncate text-slate-200">{{ data.isBn() ? item.nameBn : item.nameEn }}</span>
                        <span class="text-[#f4dc82] font-semibold shrink-0">+ {{ data.isBn() ? item.unitBn : item.unitEn }}</span>
                      </button>
                    }
                  </div>
                </div>
              }

              <div class="space-y-1.5 max-h-48 overflow-y-auto">
                @for (mat of (proj.materials || []); track $index; let idx = $index) {
                  <div class="rounded-xl bg-[#080e1a] border border-[#d4af37]/12 px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2">
                    <div class="min-w-0">
                      <p class="font-semibold text-slate-100 truncate">{{ mat.name }}</p>
                      <p class="text-[10px] text-slate-400 font-mono">{{ mat.quantity }} {{ mat.unit }}</p>
                    </div>
                    <div class="flex items-center gap-1.5 shrink-0">
                      <select
                        [ngModel]="mat.status"
                        (ngModelChange)="updateMaterialStatus(proj, idx, $event)"
                        [disabled]="!fb.canManageProjects()"
                        class="se-input py-1 px-2 text-[11px] w-auto"
                        aria-label="Material status">
                        <option value="Needed">Pending / Needed</option>
                        <option value="Issued">Active / Issued</option>
                        <option value="Installed">Installed</option>
                        <option value="Returned">Returned</option>
                      </select>
                      @if (fb.canManageProjects()) {
                        <button type="button" (click)="removeMaterial(proj, idx)" class="text-rose-300/80 hover:text-rose-200 p-1" aria-label="Remove material">
                          <mat-icon class="!text-sm">delete</mat-icon>
                        </button>
                      }
                    </div>
                  </div>
                } @empty {
                  <p class="text-xs text-slate-500">{{ data.isBn() ? 'এখনো কোনো মালামাল যোগ করা হয়নি।' : 'No site materials tracked yet.' }}</p>
                }
              </div>
            </div>

            <div class="space-y-3 pt-2 border-t border-[#d4af37]/12">
              <div class="flex items-center justify-between gap-2">
                <h4 class="text-xs font-bold uppercase tracking-wider text-[#f4dc82]">
                  {{ data.isBn() ? 'কাজের তালিকা ও প্রগতি' : 'Site Task Lists & Progress' }}
                </h4>
                <span class="text-[11px] font-mono text-emerald-300 font-semibold">{{ proj.progressPercent }}%</span>
              </div>
              @if (fb.canManageProjects()) {
                <div class="grid grid-cols-1 sm:grid-cols-12 gap-2 bg-[#080e1a] p-3 rounded-xl border border-[#d4af37]/12">
                  <div class="sm:col-span-9">
                    <label for="pt-desc" class="sr-only">Task description</label>
                    <input id="pt-desc" type="text" [(ngModel)]="taskDraftDesc" [placeholder]="data.isBn() ? 'নতুন কাজের নাম লিখুন...' : 'Add site task (e.g., Concealed PPR testing)...'" class="se-input text-xs" />
                  </div>
                  <div class="sm:col-span-3">
                    <button type="button" (click)="addTask(proj)" class="se-btn-primary w-full text-xs py-2">{{ data.isBn() ? 'যোগ করুন' : 'Add Task' }}</button>
                  </div>
                </div>
              }
              <div class="space-y-1.5 max-h-48 overflow-y-auto">
                @for (task of (proj.plumbingTasks || []); track task.id) {
                  <div class="rounded-xl bg-[#080e1a] border border-[#d4af37]/12 px-3 py-2 text-xs flex items-center justify-between gap-2">
                    <label class="flex items-center gap-2.5 min-w-0 cursor-pointer flex-1">
                      <input
                        type="checkbox"
                        [checked]="task.status === 'Completed'"
                        [disabled]="!fb.canManageProjects()"
                        (change)="toggleTaskDone(proj, task.id)"
                        class="accent-emerald-400 w-4 h-4 shrink-0" />
                      <span class="truncate" [class]="task.status === 'Completed' ? 'line-through text-slate-500' : 'text-slate-100'">
                        {{ task.description }}
                      </span>
                    </label>
                    <div class="flex items-center gap-2 shrink-0">
                      <span class="text-[10px] font-semibold px-2 py-0.5 rounded border"
                        [class]="task.status === 'Completed' ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-300' : 'border-amber-400/30 bg-amber-500/10 text-amber-200'">
                        {{ task.status }}
                      </span>
                      @if (fb.canManageProjects()) {
                        <button type="button" (click)="removeTask(proj, task.id)" class="text-rose-300/80 hover:text-rose-200 p-0.5" aria-label="Delete task">
                          <mat-icon class="!text-sm">delete</mat-icon>
                        </button>
                      }
                    </div>
                  </div>
                } @empty {
                  <p class="text-xs text-slate-500">{{ data.isBn() ? 'কোনো কাজের তালিকা নেই।' : 'No tasks added for this site yet.' }}</p>
                }
              </div>
            </div>

            <div class="space-y-3 pt-2 border-t border-[#d4af37]/12">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <h4 class="text-xs font-bold uppercase tracking-wider text-[#f4dc82]">Before / After Site Photos (Auto-Compressed)</h4>
                @if (fb.canManageProjects()) {
                  <div class="flex flex-wrap gap-1.5">
                    <label for="proj-photo-before" class="se-btn-secondary text-[11px] py-1.5 px-2.5 cursor-pointer border-amber-400/35 text-amber-200">
                      <mat-icon class="!text-sm">photo_camera</mat-icon>
                      <span>Before</span>
                      <input id="proj-photo-before" type="file" accept="image/*" (change)="uploadPhoto($event, proj, 'Before')" class="hidden" />
                    </label>
                    <label for="proj-photo-after" class="se-btn-secondary text-[11px] py-1.5 px-2.5 cursor-pointer border-emerald-400/35 text-emerald-200">
                      <mat-icon class="!text-sm">verified</mat-icon>
                      <span>After</span>
                      <input id="proj-photo-after" type="file" accept="image/*" (change)="uploadPhoto($event, proj, 'After')" class="hidden" />
                    </label>
                  </div>
                }
              </div>
              <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                @for (att of (proj.attachments || []); track att.id) {
                  <div class="relative rounded-xl overflow-hidden border border-[#d4af37]/15 bg-[#080e1a]">
                    <span
                      class="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase"
                      [class]="att.tag === 'After' ? 'bg-emerald-500/90 text-white' : att.tag === 'Before' ? 'bg-amber-400 text-[#040814]' : 'bg-slate-800/90 text-slate-200'">
                      {{ att.tag || 'Site' }}
                    </span>
                    <img [src]="att.dataUrl" [alt]="att.name" class="w-full h-24 object-cover" />
                    <p class="text-[10px] text-slate-400 truncate px-2 py-1">{{ att.uploadedAt }} · {{ att.name }}</p>
                  </div>
                } @empty {
                  <p class="text-xs text-slate-500 col-span-full">Upload Before/After photos (automatically resized &amp; compressed for fast cloud sync).</p>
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

  protected readonly showChecklistImport = signal(false);
  protected checklistSearch = '';
  protected checklistImportQty = 1;
  protected taskDraftDesc = '';

  protected form: Omit<ErpProject, 'id' | 'createdBy'> = this.emptyForm();
  protected reportDraft = { date: new Date().toISOString().slice(0, 10), workersPresent: 0, summary: '' };

  protected filteredCatalogItems() {
    const q = this.checklistSearch.trim().toLowerCase();
    return PLUMBING_MASTER_CATALOG.filter((it) => !q || `${it.nameBn} ${it.nameEn} ${it.id}`.toLowerCase().includes(q)).slice(0, 20);
  }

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

  async importCatalogMaterial(p: ErpProject, item: { id: string; nameBn: string; nameEn: string; unitBn: string; unitEn: string }) {
    const qty = Math.max(1, Number(this.checklistImportQty) || 1);
    const line: ProjectMaterialLine = {
      materialId: item.id,
      name: this.data.isBn() ? item.nameBn : item.nameEn,
      unit: this.data.isBn() ? item.unitBn : item.unitEn,
      quantity: qty,
      status: 'Needed',
    };
    const updated: ErpProject = { ...p, materials: [line, ...(p.materials || [])] };
    try {
      await this.data.saveProject(updated);
      this.selectedProject.set(updated);
      this.notify.success(this.data.isBn() ? `${line.name} যোগ করা হয়েছে।` : `Added ${line.name} from checklist.`);
    } catch {
      this.notify.error('Could not add material.');
    }
  }

  async updateMaterialStatus(p: ErpProject, idx: number, status: ProjectMaterialLine['status']) {
    const materials = [...(p.materials || [])];
    if (!materials[idx]) return;
    materials[idx] = { ...materials[idx], status };
    const updated: ErpProject = { ...p, materials };
    try {
      await this.data.saveProject(updated);
      this.selectedProject.set(updated);
      this.notify.success('Material status updated.');
    } catch {
      this.notify.error('Failed to update material status.');
    }
  }

  async removeMaterial(p: ErpProject, idx: number) {
    const materials = (p.materials || []).filter((_, i) => i !== idx);
    const updated: ErpProject = { ...p, materials };
    try {
      await this.data.saveProject(updated);
      this.selectedProject.set(updated);
      this.notify.success('Material removed.');
    } catch {
      this.notify.error('Failed to remove material.');
    }
  }

  private recomputeProgress(tasks: ProjectPlumbingTask[], fallback: number): number {
    if (!tasks.length) return fallback;
    const done = tasks.filter((t) => t.status === 'Completed').length;
    return Math.round((done / tasks.length) * 100);
  }

  async addTask(p: ErpProject) {
    const desc = this.taskDraftDesc.trim();
    if (!desc) { this.notify.warning('Enter task name.'); return; }
    const task: ProjectPlumbingTask = {
      id: `PT-${Date.now().toString(36)}`,
      category: p.plumbingCategories?.[0] || 'General',
      description: desc,
      measurement: '',
      quantity: 1,
      unit: 'lot',
      unitRate: 0,
      laborCost: 0,
      progress: 0,
      status: 'Pending',
    };
    const nextTasks = [task, ...(p.plumbingTasks || [])];
    const updated: ErpProject = { ...p, plumbingTasks: nextTasks, progressPercent: this.recomputeProgress(nextTasks, p.progressPercent) };
    try {
      await this.data.saveProject(updated);
      this.selectedProject.set(updated);
      this.taskDraftDesc = '';
      this.notify.success('Task added.');
    } catch {
      this.notify.error('Could not add task.');
    }
  }

  async toggleTaskDone(p: ErpProject, taskId: string) {
    const nextTasks: ProjectPlumbingTask[] = (p.plumbingTasks || []).map((t) =>
      t.id === taskId ? { ...t, status: t.status === 'Completed' ? 'Pending' : 'Completed', progress: t.status === 'Completed' ? 0 : 100 } : t,
    );
    const updated: ErpProject = { ...p, plumbingTasks: nextTasks, progressPercent: this.recomputeProgress(nextTasks, p.progressPercent) };
    try {
      await this.data.saveProject(updated);
      this.selectedProject.set(updated);
    } catch {
      this.notify.error('Failed to update task.');
    }
  }

  async removeTask(p: ErpProject, taskId: string) {
    const nextTasks = (p.plumbingTasks || []).filter((t) => t.id !== taskId);
    const updated: ErpProject = { ...p, plumbingTasks: nextTasks, progressPercent: this.recomputeProgress(nextTasks, p.progressPercent) };
    try {
      await this.data.saveProject(updated);
      this.selectedProject.set(updated);
      this.notify.success('Task removed.');
    } catch {
      this.notify.error('Failed to delete task.');
    }
  }

  private compressImageToDataUrl(file: File, maxDim = 960, quality = 0.72): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Read failed'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Invalid image'));
        img.onload = () => {
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) { reject(new Error('Canvas unavailable')); return; }
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
    });
  }

  async uploadPhoto(ev: Event, p: ErpProject, tag: 'Before' | 'After' | 'General' = 'General') {
    if (!isPlatformBrowser(this.platformId)) return;
    const input = ev.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    input.value = '';
    try {
      const dataUrl = await this.compressImageToDataUrl(file);
      const updated: ErpProject = {
        ...p,
        attachments: [
          {
            id: `ATT-${Date.now().toString(36)}`,
            name: file.name.slice(0, 80),
            dataUrl,
            uploadedAt: new Date().toISOString().slice(0, 10),
            tag,
          },
          ...(p.attachments || []),
        ].slice(0, 40),
      };
      await this.data.saveProject(updated);
      this.selectedProject.set(updated);
      this.notify.success(`${tag} photo compressed & uploaded.`);
    } catch {
      this.notify.error('Photo upload failed.');
    }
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
