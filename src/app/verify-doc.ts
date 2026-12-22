import { ChangeDetectionStrategy, Component, inject, signal, OnInit, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { BrandLogoComponent } from './brand-logo';
import { ErpDataService, ErpPublicVerifyRecord } from './erp-data.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-verify-doc',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, MatIconModule, BrandLogoComponent],
  template: `
    <div class="min-h-screen bg-[#060b14] text-slate-200 flex items-center justify-center p-4">
      <div class="w-full max-w-lg se-card p-6 sm:p-8 space-y-6">
        <div class="flex items-center justify-between border-b border-slate-400/15 pb-4">
          <app-brand-logo [size]="40" subtitle="Document Verification" />
          <a routerLink="/" class="text-xs font-semibold text-sky-400 hover:underline">Home</a>
        </div>
        <form (ngSubmit)="check()" class="flex gap-2">
          <label for="verify-ref" class="sr-only">Document Reference</label>
          <input id="verify-ref" [(ngModel)]="refInput" name="refInput" placeholder="e.g. SE-Q-2026-1001" class="se-input font-mono flex-1" />
          <button type="submit" [disabled]="loading()" class="se-btn-primary shrink-0">Verify</button>
        </form>
        @if (record(); as rec) {
          <div class="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-5 space-y-3 text-xs">
            <div class="flex items-center gap-2"><mat-icon class="text-emerald-400">verified_user</mat-icon><span class="text-sm font-bold text-slate-100">Authentic Official Document — {{ rec.company }}</span></div>
            <div class="grid grid-cols-2 gap-3 pt-2 border-t border-slate-400/15">
              <div><p class="text-slate-400">Ref No.</p><p class="font-mono font-bold text-slate-100">{{ rec.refNo }}</p></div>
              <div><p class="text-slate-400">Status</p><p class="font-bold text-slate-100">{{ rec.status }}</p></div>
              <div><p class="text-slate-400">Type</p><p class="text-slate-100">{{ rec.docType }}</p></div>
              <div><p class="text-slate-400">Issued</p><p class="font-mono text-slate-100">{{ rec.issuedAt }}</p></div>
              <div class="col-span-2"><p class="text-slate-400">Checksum</p><p class="font-mono text-sky-300 break-all">{{ rec.checksum }}</p></div>
            </div>
            <p class="text-[11px] text-slate-400 pt-2 border-t border-slate-400/15">Customer details and financial totals are never exposed publicly.</p>
          </div>
        } @else if (searched() && !loading()) {
          <div class="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">No official record found for reference <span class="font-mono">{{ refInput }}</span>.</div>
        }
      </div>
    </div>
  `,
})
export class VerifyDocComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly erp = inject(ErpDataService);
  private readonly platformId = inject(PLATFORM_ID);
  refInput = '';
  readonly loading = signal(false);
  readonly searched = signal(false);
  readonly record = signal<ErpPublicVerifyRecord | null>(null);

  ngOnInit() {
    if (!isPlatformBrowser(this.platformId)) return;
    this.route.queryParamMap.subscribe((params) => {
      const ref = params.get('ref');
      if (ref) { this.refInput = ref; this.check(); }
    });
  }

  async check() {
    if (!this.refInput.trim()) return;
    this.loading.set(true); this.searched.set(true);
    try { this.record.set(await this.erp.lookupPublicVerification(this.refInput.trim())); } finally { this.loading.set(false); }
  }
}
