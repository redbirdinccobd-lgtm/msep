import { ChangeDetectionStrategy, Component, inject, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { FirebaseService } from './firebase.service';
import { BrandLogoComponent } from './brand-logo';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-auth',
  standalone: true,
  imports: [CommonModule, MatIconModule, BrandLogoComponent],
  template: `
    <div class="min-h-screen bg-[#060b14] text-slate-200 flex items-center justify-center p-4">
      <div class="w-full max-w-md se-card p-8 space-y-6">
        <div class="flex flex-col items-center text-center space-y-3">
          <app-brand-logo [size]="64" [showWordmark]="false" />
          <div>
            <h1 class="text-xl font-extrabold text-slate-100">SOHEL <span class="text-sky-400">ENTERPRISE</span></h1>
            <p class="text-xs text-slate-400 mt-1">Smart Plumbing &amp; Contractor ERP Portal</p>
          </div>
        </div>
        @if (!fb.isSignedIn()) {
          <div class="space-y-4 pt-2 border-t border-slate-400/10">
            <p class="text-sm text-slate-300 text-center">Sign in with your verified Google account to access project operations, inventory, payroll, quotations, and accounting.</p>
            @if (fb.authError(); as err) {
              <div class="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">{{ err }}</div>
            }
            <button type="button" (click)="signIn()" [disabled]="fb.isSigningIn()" class="w-full se-btn-primary py-3 text-sm">
              <mat-icon class="!text-lg">login</mat-icon>
              <span>{{ fb.isSigningIn() ? 'Signing in...' : 'Continue with Google' }}</span>
            </button>
            <button type="button" (click)="backToPublic.emit()" class="w-full se-btn-secondary py-2.5 text-xs">Back to Public Website</button>
          </div>
        } @else if (!fb.isActive()) {
          <div class="space-y-4 pt-2 border-t border-slate-400/10 text-center">
            <mat-icon class="text-amber-400 !text-4xl">hourglass_top</mat-icon>
            <h2 class="text-base font-bold text-slate-100">Access Approval Pending</h2>
            <p class="text-xs text-slate-400">Signed in as <strong class="text-slate-200">{{ fb.firebaseUser()?.email }}</strong>. An administrator must activate your account and assign an ERP role.</p>
            <div class="flex gap-2">
              <button type="button" (click)="fb.logout()" class="flex-1 se-btn-danger py-2.5 text-xs">Sign Out</button>
              <button type="button" (click)="backToPublic.emit()" class="flex-1 se-btn-secondary py-2.5 text-xs">Public Site</button>
            </div>
          </div>
        } @else {
          <button type="button" (click)="authenticated.emit()" class="w-full se-btn-primary py-3 text-sm">Open Admin Dashboard</button>
        }
      </div>
    </div>
  `,
})
export class AuthComponent {
  protected readonly fb = inject(FirebaseService);
  authenticated = output<void>();
  backToPublic = output<void>();
  async signIn() { const ok = await this.fb.signInWithGoogle(); if (ok && this.fb.isActive()) this.authenticated.emit(); }
}
