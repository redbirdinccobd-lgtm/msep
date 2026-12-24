import { ChangeDetectionStrategy, Component, inject, signal, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ErpCompanySettings, ErpDataService, ErpServiceRequest } from './erp-data.service';
import { ErpRole, FirebaseService, UserStatus } from './firebase.service';
import { NotificationService } from './notification.service';
import { VoiceControlPanelComponent } from './voice-control-panel';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-erp-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, VoiceControlPanelComponent],
  template: `
    <div class="space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-xl font-extrabold text-slate-100">Settings, RBAC &amp; Audit Logs</h2>
          <p class="text-xs text-slate-400">Company profile, web service inquiries, user roles, backup, and immutable audit trail</p>
        </div>
        @if (fb.isAdmin()) {
          <button type="button" (click)="downloadBackup()" class="se-btn-secondary text-xs py-2 px-3.5">
            <mat-icon class="!text-base text-[#f4dc82]">download</mat-icon>
            <span>JSON Backup</span>
          </button>
        }
      </div>

      <div class="se-card p-5 space-y-4">
        <h3 class="text-sm font-bold text-slate-100">Company Profile &amp; Quotation Defaults</h3>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div><label for="set-name" class="text-slate-300 font-semibold block mb-1">Company Name</label><input id="set-name" type="text" [(ngModel)]="form.companyName" [disabled]="!fb.isAdmin()" class="se-input" /></div>
          <div><label for="set-tag" class="text-slate-300 font-semibold block mb-1">Tagline</label><input id="set-tag" type="text" [(ngModel)]="form.tagline" [disabled]="!fb.isAdmin()" class="se-input" /></div>
          <div><label for="set-phone" class="text-slate-300 font-semibold block mb-1">Phone</label><input id="set-phone" type="text" [(ngModel)]="form.phone" [disabled]="!fb.isAdmin()" class="se-input font-mono" /></div>
          <div><label for="set-email" class="text-slate-300 font-semibold block mb-1">Email</label><input id="set-email" type="email" [(ngModel)]="form.email" [disabled]="!fb.isAdmin()" class="se-input" /></div>
          <div class="sm:col-span-2"><label for="set-addr" class="text-slate-300 font-semibold block mb-1">Address</label><input id="set-addr" type="text" [(ngModel)]="form.address" [disabled]="!fb.isAdmin()" class="se-input" /></div>
          <div><label for="set-vat" class="text-slate-300 font-semibold block mb-1">Default VAT (%)</label><input id="set-vat" type="number" [(ngModel)]="form.defaultVatPercent" [disabled]="!fb.isAdmin()" class="se-input font-mono" /></div>
          <div><label for="set-days" class="text-slate-300 font-semibold block mb-1">Quote Validity (days)</label><input id="set-days" type="number" [(ngModel)]="form.quotationValidityDays" [disabled]="!fb.isAdmin()" class="se-input font-mono" /></div>
        </div>
        @if (fb.isAdmin()) {
          <div class="flex justify-end"><button type="button" (click)="saveSettings()" [disabled]="saving()" class="se-btn-primary text-xs">{{ saving() ? 'Saving...' : 'Save Settings' }}</button></div>
        }
      </div>

      <app-voice-control-panel />

      @if (data.serviceRequests().length > 0) {
        <div class="se-card p-5 space-y-3">
          <h3 class="text-sm font-bold text-slate-100">Public Website Service Requests</h3>
          <div class="space-y-2">
            @for (sr of data.serviceRequests(); track sr.id) {
              <div class="rounded-xl bg-[#080e1a] border border-[#d4af37]/12 p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div class="min-w-0">
                  <p class="font-bold text-slate-100">{{ sr.customerName }} <span class="font-mono text-[#f4dc82] ml-1">{{ sr.trackingNumber }}</span></p>
                  <p class="text-slate-400">{{ sr.mobileNumber }} · {{ sr.serviceCategory }} · {{ sr.urgency }}</p>
                  <p class="text-slate-300 mt-0.5">{{ sr.description }}</p>
                </div>
                <select [ngModel]="sr.status" (ngModelChange)="updateReqStatus(sr, $event)" class="se-input w-auto text-xs py-1.5" [attr.aria-label]="'Status for ' + sr.customerName">
                  <option value="Pending">Pending</option><option value="Contacted">Contacted</option><option value="In Progress">In Progress</option><option value="Resolved">Resolved</option><option value="Cancelled">Cancelled</option>
                </select>
              </div>
            }
          </div>
        </div>
      }

      @if (fb.isAdmin()) {
        <div class="se-card p-5 space-y-3">
          <h3 class="text-sm font-bold text-slate-100">User Access &amp; RBAC Roles</h3>
          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs min-w-[600px]">
              <thead>
                <tr class="border-b border-[#d4af37]/15 text-[11px] uppercase text-slate-400">
                  <th class="py-2 px-3">User</th><th class="py-2 px-3">Role</th><th class="py-2 px-3">Status</th>
                </tr>
              </thead>
              <tbody>
                @for (u of data.managedUsers(); track u.uid) {
                  <tr class="border-b border-[#d4af37]/12">
                    <td class="py-2.5 px-3"><p class="font-semibold text-slate-100">{{ u.displayName }}</p><p class="text-[11px] text-slate-400">{{ u.email }}</p></td>
                    <td class="py-2.5 px-3">
                      <select [ngModel]="u.role" (ngModelChange)="changeUser(u.uid, $event, u.status)" class="se-input w-auto text-xs py-1" [attr.aria-label]="'Role for ' + u.email">
                        <option value="pending">Pending</option><option value="worker">Worker</option><option value="supervisor">Supervisor</option>
                        <option value="accountant">Accountant</option><option value="manager">Manager</option><option value="admin">Admin</option>
                      </select>
                    </td>
                    <td class="py-2.5 px-3">
                      <select [ngModel]="u.status" (ngModelChange)="changeUser(u.uid, u.role, $event)" class="se-input w-auto text-xs py-1" [attr.aria-label]="'Status for ' + u.email">
                        <option value="pending">Pending</option><option value="active">Active</option><option value="disabled">Disabled</option>
                      </select>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      @if (fb.isAdmin() || fb.currentRole() === 'manager') {
        <div class="se-card p-5 space-y-3">
          <h3 class="text-sm font-bold text-slate-100">Immutable Audit Logs</h3>
          <div class="max-h-72 overflow-y-auto space-y-1.5">
            @for (log of data.auditLogs(); track log.id) {
              <div class="rounded-lg bg-[#080e1a] border border-[#d4af37]/12 px-3 py-2 text-[11px] flex flex-wrap justify-between gap-2">
                <div><span class="font-bold text-[#f4dc82] uppercase mr-2">{{ log.action }}</span><span class="text-slate-200">{{ log.module }}: {{ log.summary }}</span></div>
                <span class="font-mono text-slate-500">{{ log.actorEmail }} · {{ log.createdAtLabel }}</span>
              </div>
            } @empty {
              <p class="text-xs text-slate-500">No audit entries recorded yet.</p>
            }
          </div>
        </div>
      }
    </div>
  `,
})
export class ErpSettingsComponent {
  private readonly platformId = inject(PLATFORM_ID);
  protected readonly data = inject(ErpDataService);
  protected readonly fb = inject(FirebaseService);
  private readonly notify = inject(NotificationService);

  protected readonly saving = signal(false);
  protected form: ErpCompanySettings = { ...this.data.settings() };

  async saveSettings() {
    this.saving.set(true);
    try { await this.data.saveSettings(this.form); this.notify.success('Company settings saved.'); }
    catch { this.notify.error('Could not save settings.'); }
    finally { this.saving.set(false); }
  }

  async updateReqStatus(sr: ErpServiceRequest, status: ErpServiceRequest['status']) {
    try {
      await this.data.updateServiceRequest(sr.id, status, this.fb.profile()?.displayName || '', {
        trackingNumber: sr.trackingNumber,
        requestType: sr.requestType,
        serviceCategory: sr.serviceCategory,
        urgency: sr.urgency,
      });
      this.notify.success('Request updated & live tracker synced.');
    } catch {
      this.notify.error('Update failed.');
    }
  }

  async changeUser(uid: string, role: ErpRole, status: UserStatus) {
    try { await this.data.updateUserRoleAndStatus(uid, role, status); this.notify.success('User permissions updated.'); }
    catch { this.notify.error('Permission update failed.'); }
  }

  downloadBackup() {
    if (!isPlatformBrowser(this.platformId)) return;
    const blob = new Blob([this.data.exportBackupJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `sohel-enterprise-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click(); URL.revokeObjectURL(url);
    this.notify.success('Full ERP JSON backup downloaded.');
  }
}
