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
    <div class="min-h-screen text-slate-200 flex items-center justify-center p-4">
      <div class="w-full max-w-md se-card p-8 space-y-6">
        <div class="flex flex-col items-center text-center space-y-3">
          <app-brand-logo [size]="64" [showWordmark]="false" />
          <div>
            <h1 class="text-xl font-extrabold text-slate-100">মেসার্স <span class="text-[#f4dc82]">সোহেল এন্টারপ্রাইজ</span></h1>
            <p class="text-xs text-slate-400 mt-1">অ্যাডমিন ও অনুমোদিত স্টাফ পোর্টাল · Admin &amp; Staff ERP Login</p>
          </div>
        </div>
        @if (!fb.isSignedIn()) {
          <div class="space-y-4 pt-2 border-t border-slate-400/12">
            <p class="text-xs sm:text-sm text-slate-300 text-center leading-relaxed">
              প্রকল্প, কর্মচারী, মালামাল, গ্রাহক CRM ও কোটেশন পরিচালনা করতে আপনার অনুমোদিত Google অ্যাকাউন্ট দিয়ে লগইন করুন।
            </p>
            @if (fb.authError(); as err) {
              <div class="rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-200">{{ err }}</div>
            }
            <button type="button" (click)="signIn()" [disabled]="fb.isSigningIn()" class="w-full se-btn-primary py-3 text-sm">
              <mat-icon class="!text-lg">login</mat-icon>
              <span>{{ fb.isSigningIn() ? 'লগইন হচ্ছে... (Signing in)' : 'Google দিয়ে অ্যাডমিন লগইন করুন' }}</span>
            </button>
            <button type="button" (click)="backToPublic.emit()" class="w-full se-btn-secondary py-2.5 text-xs">পাবলিক ওয়েবসাইটে ফিরে যান</button>
          </div>
        } @else if (!fb.isActive()) {
          <div class="space-y-4 pt-2 border-t border-slate-400/12 text-center">
            <mat-icon class="text-amber-400 !text-4xl">hourglass_top</mat-icon>
            <h2 class="text-base font-bold text-slate-100">অ্যাডমিন অনুমোদনের অপেক্ষায় (Pending Approval)</h2>
            <p class="text-xs text-slate-400">লগইনকৃত ইমেইল: <strong class="text-slate-200">{{ fb.firebaseUser()?.email }}</strong>। ড্যাশবোর্ডে প্রবেশ করতে অ্যাডমিনের অনুমোদন প্রয়োজন।</p>
            <div class="flex gap-2">
              <button type="button" (click)="fb.logout()" class="flex-1 se-btn-danger py-2.5 text-xs">Sign Out</button>
              <button type="button" (click)="backToPublic.emit()" class="flex-1 se-btn-secondary py-2.5 text-xs">Public Site</button>
            </div>
          </div>
        } @else {
          <button type="button" (click)="authenticated.emit()" class="w-full se-btn-primary py-3 text-sm">অ্যাডমিন ড্যাশবোর্ড খুলুন (Open Admin Dashboard)</button>
        }
      </div>
    </div>
  `,
})
export class AuthComponent {
  protected readonly fb = inject(FirebaseService);
  authenticated = output<void>();
  backToPublic = output<void>();

  async signIn() {
    const ok = await this.fb.signInWithGoogle();
    if (ok && this.fb.isActive()) this.authenticated.emit();
  }
}
