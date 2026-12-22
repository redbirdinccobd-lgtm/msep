import { ChangeDetectionStrategy, Component, inject, output, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ErpAttendance, ErpDataService, ErpWorker } from './erp-data.service';
import { FirebaseService } from './firebase.service';
import { NotificationService } from './notification.service';
import { A4DocumentPayload } from './document-engine';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-erp-attendance',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-xl font-extrabold text-slate-100">Daily Attendance &amp; Overtime</h2>
          <p class="text-xs text-slate-400">Auto-calculates daily wage + overtime and exports A4 attendance reports</p>
        </div>
        <button type="button" (click)="exportAttendanceReport()" class="se-btn-primary text-xs py-2 px-3.5">
          <mat-icon class="!text-base">print</mat-icon>
          <span>A4 Attendance Report</span>
        </button>
      </div>

      <div class="se-card p-4 flex flex-wrap items-end gap-3">
        <div>
          <label for="att-date" class="text-[11px] font-semibold text-slate-400 block mb-1">Attendance Date</label>
          <input id="att-date" type="date" [ngModel]="selectedDate()" (ngModelChange)="selectedDate.set($event)" class="se-input w-auto" />
        </div>
        <div class="flex-1 min-w-[180px]">
          <label for="att-proj" class="text-[11px] font-semibold text-slate-400 block mb-1">Default Site</label>
          <select id="att-proj" [(ngModel)]="defaultProjectId" class="se-input">
            <option value="">All / Worker's Assigned Site</option>
            @for (p of data.projects(); track p.id) { <option [value]="p.id">{{ p.name }}</option> }
          </select>
        </div>
        <div class="text-right">
          <p class="text-[10px] text-slate-500 uppercase">Total Payroll ({{ selectedDate() }})</p>
          <p class="text-lg font-mono font-extrabold text-[#f4dc82] tabular-nums">৳{{ totalWageForDate() | number:'1.0-0' }}</p>
        </div>
      </div>

      @if (data.workers().length === 0) {
        <div class="se-card p-10 text-center text-sm text-slate-400">Add workers first to mark daily attendance.</div>
      } @else {
        <div class="se-card overflow-x-auto">
          <table class="w-full text-left text-xs min-w-[680px]">
            <thead>
              <tr class="border-b border-[#d4af37]/15 text-[11px] uppercase text-slate-400 bg-[#080e1a]">
                <th class="py-3 px-4">Worker</th>
                <th class="py-3 px-4">Daily Rate</th>
                <th class="py-3 px-4">Status</th>
                <th class="py-3 px-4">OT Hours</th>
                <th class="py-3 px-4 text-right">Calculated Wage</th>
                <th class="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              @for (w of data.workers(); track w.id) {
                <tr class="border-b border-[#d4af37]/12 hover:bg-[#132035]/50">
                  <td class="py-3 px-4">
                    <p class="font-semibold text-slate-100">{{ w.name }}</p>
                    <p class="text-[11px] text-slate-400 font-mono">{{ w.employeeCode }} · {{ w.assignedProjectName || 'Unassigned' }}</p>
                  </td>
                  <td class="py-3 px-4 font-mono text-slate-300">৳{{ w.dailyWage }} <span class="text-slate-500">(OT ৳{{ w.overtimeRate }}/h)</span></td>
                  <td class="py-3 px-4">
                    @if (existingFor(w.id); as rec) {
                      <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase border"
                        [class]="rec.status === 'Present' ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300' : rec.status === 'Half Day' ? 'border-amber-400/30 bg-amber-400/10 text-amber-300' : 'border-rose-400/30 bg-rose-400/10 text-rose-300'">
                        {{ rec.status }}
                      </span>
                    } @else {
                      <span class="text-slate-500">Unmarked</span>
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
                      <button type="button" (click)="mark(w, 'Present')" class="px-2 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/30 text-emerald-300 text-[11px] font-semibold">P</button>
                      <button type="button" (click)="mark(w, 'Half Day')" class="px-2 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/30 text-amber-300 text-[11px] font-semibold">H</button>
                      <button type="button" (click)="mark(w, 'Absent')" class="px-2 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-rose-300 text-[11px] font-semibold">A</button>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>
  `,
})
export class ErpAttendanceComponent {
  protected readonly data = inject(ErpDataService);
  protected readonly fb = inject(FirebaseService);
  private readonly notify = inject(NotificationService);
  openDoc = output<A4DocumentPayload>();

  readonly selectedDate = signal(new Date().toISOString().slice(0, 10));
  protected defaultProjectId = '';
  protected otHours: Partial<Record<string, number>> = {};

  protected readonly dateRecords = computed(() => this.data.attendance().filter((a) => a.date === this.selectedDate()));
  protected readonly totalWageForDate = computed(() => this.dateRecords().reduce((sum, r) => sum + r.wageCalculated, 0));

  existingFor(workerId: string): ErpAttendance | undefined {
    return this.dateRecords().find((r) => r.workerId === workerId);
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

  async exportAttendanceReport() {
    const records = this.dateRecords();
    const refNo = `SE-ATT-${this.selectedDate().replace(/-/g, '')}`;
    try {
      const issued = await this.data.issueOfficialDocument({ refNo, docType: 'Worker Attendance Report', title: `Daily Attendance Report (${this.selectedDate()})`, partyName: 'SOHEL ENTERPRISE Workforce', amount: this.totalWageForDate(), status: 'Issued' });
      const s = this.data.settings();
      this.openDoc.emit({
        refNo: issued.refNo, docType: 'Worker Attendance Report', title: issued.title, issuedAt: issued.issuedAt, status: issued.status, checksum: issued.checksum,
        rows: records.map((r) => ({ label: r.workerName, category: r.projectName || 'General', qty: r.overtimeHours, unit: 'OT hrs', rate: r.status, total: `৳${r.wageCalculated}` })),
        grandTotal: this.totalWageForDate(), companyName: s.companyName, companyAddress: s.address, companyPhone: s.phone, companyEmail: s.email,
      });
    } catch { this.notify.error('Failed to issue attendance report.'); }
  }
}
