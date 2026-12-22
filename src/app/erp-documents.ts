import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ErpDataService, ErpOfficialDocument, OfficialDocStatus, OfficialDocType } from './erp-data.service';
import { FirebaseService } from './firebase.service';
import { NotificationService } from './notification.service';
import { A4DocumentPayload } from './document-engine';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-erp-documents',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-xl font-extrabold text-slate-100">Official A4 Document Hub</h2>
          <p class="text-xs text-slate-400">Watermarked 210×297 mm PDFs with scannable QR verification endpoints</p>
        </div>
        @if (fb.isStaff()) {
          <button type="button" (click)="showForm.set(true)" class="se-btn-primary text-xs py-2 px-3.5">
            <mat-icon class="!text-base">note_add</mat-icon>
            <span>Issue Document</span>
          </button>
        }
      </div>

      @if (data.documents().length === 0) {
        <div class="se-card p-10 text-center text-sm text-slate-400">No official documents issued yet. Issue one here or from Projects, Quotations, Attendance, Materials, or Accounts.</div>
      } @else {
        <div class="se-card overflow-x-auto">
          <table class="w-full text-left text-xs min-w-[680px]">
            <thead>
              <tr class="border-b border-[#d4af37]/15 bg-[#080e1a] text-[11px] uppercase text-slate-400">
                <th class="py-3 px-4">Ref / Checksum</th><th class="py-3 px-4">Type / Title</th><th class="py-3 px-4">Party</th>
                <th class="py-3 px-4">Status</th><th class="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (d of data.documents(); track d.id) {
                <tr class="border-b border-[#d4af37]/12 hover:bg-[#132035]/50">
                  <td class="py-3 px-4 font-mono"><p class="text-[#f4dc82] font-semibold">{{ d.refNo }}</p><p class="text-[10px] text-slate-500">{{ d.checksum }}</p></td>
                  <td class="py-3 px-4"><p class="text-[10px] font-bold uppercase text-slate-400">{{ d.docType }}</p><p class="font-semibold text-slate-100">{{ d.title }}</p></td>
                  <td class="py-3 px-4 text-slate-300">{{ d.partyName || '—' }}</td>
                  <td class="py-3 px-4"><span class="text-[10px] font-bold uppercase px-2 py-0.5 rounded border border-sky-400/30 bg-[#d4af37]/10 text-[#f4dc82]">{{ d.status }}</span></td>
                  <td class="py-3 px-4 text-right">
                    <div class="inline-flex gap-2">
                      <button type="button" (click)="preview(d)" class="se-btn-secondary text-[11px] py-1 px-2.5">Open A4</button>
                      <a [href]="'/verify?ref=' + d.refNo" target="_blank" rel="noopener noreferrer" class="se-btn-secondary text-[11px] py-1 px-2.5">Verify</a>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }

      @if (showForm()) {
        <div class="fixed inset-0 z-[400] bg-slate-950/85 p-4 flex items-center justify-center">
          <div class="se-card w-full max-w-md p-5 space-y-4">
            <h3 class="text-base font-bold text-slate-100">Issue Official A4 Document</h3>
            <div class="space-y-3 text-xs">
              <div><label for="doc-type" class="text-slate-300 font-semibold block mb-1">Document Type</label>
                <select id="doc-type" [(ngModel)]="form.docType" class="se-input">
                  @for (t of docTypes; track t) { <option [value]="t">{{ t }}</option> }
                </select>
              </div>
              <div><label for="doc-title" class="text-slate-300 font-semibold block mb-1">Title *</label><input id="doc-title" type="text" [(ngModel)]="form.title" class="se-input" /></div>
              <div><label for="doc-party" class="text-slate-300 font-semibold block mb-1">Party Name</label><input id="doc-party" type="text" [(ngModel)]="form.partyName" class="se-input" /></div>
              <div><label for="doc-proj" class="text-slate-300 font-semibold block mb-1">Project Name</label><input id="doc-proj" type="text" [(ngModel)]="form.projectName" class="se-input" /></div>
              <div class="grid grid-cols-2 gap-2">
                <div><label for="doc-amt" class="text-slate-300 font-semibold block mb-1">Amount (BDT)</label><input id="doc-amt" type="number" [(ngModel)]="form.amount" class="se-input font-mono" /></div>
                <div><label for="doc-st" class="text-slate-300 font-semibold block mb-1">Status</label>
                  <select id="doc-st" [(ngModel)]="form.status" class="se-input">
                    <option value="Issued">Issued</option><option value="Approved">Approved</option><option value="Paid">Paid</option><option value="Draft">Draft</option>
                  </select>
                </div>
              </div>
            </div>
            <div class="flex justify-end gap-2">
              <button type="button" (click)="showForm.set(false)" class="se-btn-secondary text-xs">Cancel</button>
              <button type="button" (click)="issue()" class="se-btn-primary text-xs">Issue &amp; Preview</button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class ErpDocumentsComponent {
  protected readonly data = inject(ErpDataService);
  protected readonly fb = inject(FirebaseService);
  private readonly notify = inject(NotificationService);
  openDoc = output<A4DocumentPayload>();

  protected readonly showForm = signal(false);
  protected readonly docTypes: OfficialDocType[] = ['Quotation', 'Invoice', 'Payment Receipt', 'Work Order', 'Worker Attendance Report', 'Material Purchase Order', 'Project Report', 'Completion Certificate'];
  protected form: { docType: OfficialDocType; title: string; partyName: string; projectName: string; amount: number; status: OfficialDocStatus } = { docType: 'Work Order', title: '', partyName: '', projectName: '', amount: 0, status: 'Issued' };

  preview(d: ErpOfficialDocument) {
    const s = this.data.settings();
    this.openDoc.emit({
      refNo: d.refNo, docType: d.docType, title: d.title, issuedAt: d.issuedAt, status: d.status, checksum: d.checksum,
      partyName: d.partyName, projectName: d.projectName,
      rows: [{ label: d.title, category: d.docType, qty: 1, unit: 'Doc', rate: d.amount, total: d.amount }],
      grandTotal: d.amount, companyName: s.companyName, companyAddress: s.address, companyPhone: s.phone, companyEmail: s.email,
    });
  }

  async issue() {
    if (!this.form.title.trim()) { this.notify.warning('Title is required.'); return; }
    const refNo = `SE-DOC-${Date.now().toString().slice(-6)}`;
    try {
      const issued = await this.data.issueOfficialDocument({ refNo, ...this.form });
      this.showForm.set(false);
      this.preview(issued);
      this.notify.success(`Issued ${issued.refNo}`);
    } catch { this.notify.error('Failed to issue document.'); }
  }
}
