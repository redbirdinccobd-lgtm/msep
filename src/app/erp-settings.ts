import { ChangeDetectionStrategy, Component, inject, signal, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ErpCompanySettings, ErpDataService, ErpServiceRequest } from './erp-data.service';
import { ErpRole, FirebaseService, UserStatus } from './firebase.service';
import { NotificationService } from './notification.service';
import { VoiceControlPanelComponent } from './voice-control-panel';
import { PwaInstallButtonComponent } from './pwa-install';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-erp-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, VoiceControlPanelComponent, PwaInstallButtonComponent],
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

      <div class="se-card p-5 space-y-4 border-[#d4af37]/30">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="flex items-start gap-3">
            <div class="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center shrink-0">
              <mat-icon class="!text-xl text-emerald-300">android</mat-icon>
            </div>
            <div>
              <h3 class="text-sm font-bold text-slate-100">Android APK ও মোবাইল অ্যাপ (PWA Ready)</h3>
              <p class="text-[11px] text-slate-400">ফোনে সরাসরি অ্যাপ হিসেবে ইনস্টল করুন বা Signed Android APK তৈরি করুন</p>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button type="button" (click)="copyLiveUrl()" class="se-btn-secondary text-[11px] py-2 px-3">
              <mat-icon class="!text-sm text-[#fde588]">content_copy</mat-icon>
              <span>লিংক কপি করুন</span>
            </button>
          </div>
        </div>

        <app-pwa-install-button />

        <div class="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-[11px]">
          <div class="rounded-xl bg-[#071022] border border-emerald-400/25 p-3">
            <p class="font-bold text-emerald-300 mb-1">১. Manifest ও Icons প্রস্তুত</p>
            <p class="text-slate-300 leading-relaxed"><code class="font-mono text-[#fde588]">manifest.webmanifest</code>, ১৯২px / ৫১২px PNG ও maskable আইকন যুক্ত আছে।</p>
          </div>
          <div class="rounded-xl bg-[#071022] border border-emerald-400/25 p-3">
            <p class="font-bold text-emerald-300 mb-1">২. Offline Service Worker</p>
            <p class="text-slate-300 leading-relaxed"><code class="font-mono text-[#fde588]">sw.js</code> চালু আছে; API ও Firestore রিয়েলটাইম ডাটা কখনো পুরনো ক্যাশে আটকাবে না।</p>
          </div>
          <div class="rounded-xl bg-[#071022] border border-[#d4af37]/30 p-3">
            <p class="font-bold text-[#fde588] mb-1">৩. Signed APK তৈরি করুন</p>
            <p class="text-slate-300 leading-relaxed">লাইভ HTTPS URL নিয়ে <strong>PWABuilder</strong> বা <strong>Bubblewrap CLI</strong> দিয়ে সরাসরি <code class="font-mono">.apk</code> / <code class="font-mono">.aab</code> বানিয়ে নিন।</p>
          </div>
        </div>

        <div class="rounded-xl bg-[#050b18] border border-[#d4af37]/20 p-3.5 text-[11px] text-slate-300 space-y-1.5">
          <p class="font-bold text-slate-100">দ্রুত APK তৈরির কমান্ড (Bubblewrap CLI):</p>
          <pre class="overflow-x-auto font-mono text-[10.5px] text-[#fde588] bg-[#030710] border border-[#d4af37]/15 rounded-lg p-2.5 leading-relaxed">npx @bubblewrap/cli init --manifest {{ liveOrigin() }}/manifest.webmanifest
npx @bubblewrap/cli build</pre>
          <p class="text-slate-400">APK সাইন করার পর আপনার Keystore-এর SHA-256 fingerprint <code class="font-mono text-slate-200">public/.well-known/assetlinks.json</code> ফাইলে বসিয়ে রি-ডিপ্লয় করলে ঠিকানা বার ছাড়াই ফুলস্ক্রিন নেটিভ অভিজ্ঞতায় চলবে।</p>
        </div>
      </div>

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

  liveOrigin(): string {
    if (!isPlatformBrowser(this.platformId)) return 'https://your-domain.run.app';
    return window.location.origin;
  }

  async copyLiveUrl() {
    if (!isPlatformBrowser(this.platformId)) return;
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/`);
      this.notify.success('অ্যাপের লাইভ লিংক কপি হয়েছে!');
    } catch {
      this.notify.warning('লিংক কপি করা যায়নি, অ্যাড্রেস বার থেকে কপি করুন।');
    }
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
