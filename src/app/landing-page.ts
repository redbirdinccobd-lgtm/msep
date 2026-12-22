import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { BrandLogoComponent } from './brand-logo';
import { ErpDataService } from './erp-data.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-landing-page',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, BrandLogoComponent],
  template: `
    <div class="min-h-screen bg-[#060b14] text-slate-200 flex flex-col">
      <header class="sticky top-0 z-40 border-b border-slate-400/12 bg-[#060b14]/90 backdrop-blur">
        <div class="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <app-brand-logo [size]="38" subtitle="Smart Plumbing & Sanitary" />
          <div class="flex items-center gap-2">
            <a href="/verify" class="se-btn-secondary text-xs py-2 px-3 hidden sm:inline-flex">Verify Document</a>
            <button type="button" (click)="openAdmin.emit()" class="se-btn-primary text-xs py-2 px-3.5">
              <mat-icon class="!text-base">admin_panel_settings</mat-icon>
              <span>Admin ERP</span>
            </button>
          </div>
        </div>
      </header>

      <main class="flex-1">
        <section class="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div class="lg:col-span-7 space-y-6">
            <p class="text-[11px] font-bold uppercase tracking-[0.22em] text-sky-400">মেসার্স সোহেল এন্টারপ্রাইজ · Dhaka</p>
            <h1 class="text-3xl sm:text-5xl font-extrabold text-slate-100 leading-tight tracking-tight">
              Industrial &amp; Residential <span class="text-sky-400">Plumbing Engineering</span> Done Right.
            </h1>
            <p class="text-sm sm:text-base text-slate-400 max-w-xl leading-relaxed">
              Full-stack sanitary installation, concealed water supply pipelines, drainage &amp; sewerage engineering, pump systems, and maintenance backed by verified A4 quotations and transparent project tracking.
            </p>
            <div class="flex flex-wrap gap-3 pt-1">
              <a href="#contact" class="se-btn-primary py-3 px-5">Request a Quote</a>
              <button type="button" (click)="openAdmin.emit()" class="se-btn-secondary py-3 px-5">Staff Login</button>
            </div>
          </div>

          <div class="lg:col-span-5">
            <div class="se-card p-6 sm:p-8 flex flex-col items-center text-center space-y-4 border-sky-400/20">
              <img src="/sohel-logo.jpg" alt="SOHEL ENTERPRISE emblem" class="w-40 h-40 rounded-2xl object-cover border border-slate-400/20 shadow-2xl" />
              <div class="space-y-1">
                <h2 class="text-lg font-extrabold text-slate-100">SOHEL <span class="text-sky-400">ENTERPRISE</span></h2>
                <p class="text-xs text-slate-400">Licensed Plumbing &amp; Sanitary Contractors</p>
              </div>
              <div class="grid grid-cols-3 gap-2 w-full pt-2 border-t border-slate-400/10 text-xs">
                <div><p class="font-mono font-bold text-sky-300">10+</p><p class="text-[10px] text-slate-500">Disciplines</p></div>
                <div><p class="font-mono font-bold text-sky-300">A4</p><p class="text-[10px] text-slate-500">QR Verified</p></div>
                <div><p class="font-mono font-bold text-sky-300">24/7</p><p class="text-[10px] text-slate-500">Emergency</p></div>
              </div>
            </div>
          </div>
        </section>

        <section class="max-w-6xl mx-auto px-4 sm:px-6 py-12 border-t border-slate-400/10 space-y-6">
          <div class="space-y-1">
            <p class="text-[11px] font-bold uppercase tracking-[0.2em] text-sky-400">Core Services</p>
            <h2 class="text-2xl font-extrabold text-slate-100">Complete Plumbing &amp; Sanitary Solutions</h2>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            @for (svc of services; track svc.title) {
              <div class="se-card-hover p-5 space-y-2.5">
                <div class="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-400/25 flex items-center justify-center text-sky-400">
                  <mat-icon>{{ svc.icon }}</mat-icon>
                </div>
                <h3 class="text-base font-bold text-slate-100">{{ svc.title }}</h3>
                <p class="text-xs text-slate-400 leading-relaxed">{{ svc.desc }}</p>
              </div>
            }
          </div>
        </section>

        <section id="contact" class="max-w-6xl mx-auto px-4 sm:px-6 py-14 border-t border-slate-400/10 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div class="lg:col-span-5 space-y-4">
            <p class="text-[11px] font-bold uppercase tracking-[0.2em] text-sky-400">Contact Us</p>
            <h2 class="text-2xl font-extrabold text-slate-100">Book an Inspection or Request an Estimate</h2>
            <p class="text-sm text-slate-400 leading-relaxed">Submit your project details below. Your request goes straight into our dispatch system and generates a live tracking number.</p>
            <div class="space-y-2.5 pt-2 text-xs text-slate-300">
              <p class="flex items-center gap-2.5"><mat-icon class="text-sky-400 !text-lg">location_on</mat-icon><span>Rampura Main Road, Hatirjheel, Dhaka-1219</span></p>
              <p class="flex items-center gap-2.5 font-mono"><mat-icon class="text-sky-400 !text-lg">call</mat-icon><span>+880 1800-000000</span></p>
              <p class="flex items-center gap-2.5"><mat-icon class="text-sky-400 !text-lg">mail</mat-icon><span>redbird.inc.co.bd&#64;gmail.com</span></p>
            </div>
          </div>

          <div class="lg:col-span-7 se-card p-6 space-y-4">
            @if (trackingNo(); as ref) {
              <div class="rounded-xl border border-emerald-400/35 bg-emerald-500/10 p-5 space-y-2 text-center">
                <mat-icon class="text-emerald-400 !text-4xl">verified</mat-icon>
                <h3 class="text-base font-bold text-emerald-200">Request Submitted Successfully</h3>
                <p class="text-xs text-slate-300">Tracking Number: <strong class="font-mono text-white">{{ ref }}</strong></p>
                <button type="button" (click)="trackingNo.set(null)" class="se-btn-secondary text-xs mt-2">Submit Another Request</button>
              </div>
            } @else {
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div><label for="pub-name" class="text-slate-300 font-semibold block mb-1">Your Name *</label><input id="pub-name" type="text" [(ngModel)]="form.customerName" class="se-input" placeholder="Full name" /></div>
                <div><label for="pub-phone" class="text-slate-300 font-semibold block mb-1">Mobile Number *</label><input id="pub-phone" type="tel" [(ngModel)]="form.mobileNumber" class="se-input font-mono" placeholder="01XXXXXXXXX" /></div>
                <div><label for="pub-type" class="text-slate-300 font-semibold block mb-1">Request Type</label>
                  <select id="pub-type" [(ngModel)]="form.requestType" class="se-input">
                    <option value="quote">Project Quotation</option>
                    <option value="issue">Repair / Emergency Issue</option>
                  </select>
                </div>
                <div><label for="pub-urgency" class="text-slate-300 font-semibold block mb-1">Urgency</label>
                  <select id="pub-urgency" [(ngModel)]="form.urgency" class="se-input">
                    <option value="normal">Normal</option>
                    <option value="urgent">Urgent</option>
                    <option value="emergency">Emergency</option>
                  </select>
                </div>
                <div class="sm:col-span-2"><label for="pub-cat" class="text-slate-300 font-semibold block mb-1">Service Category</label>
                  <select id="pub-cat" [(ngModel)]="form.serviceCategory" class="se-input">
                    @for (svc of services; track svc.title) { <option [value]="svc.title">{{ svc.title }}</option> }
                  </select>
                </div>
                <div class="sm:col-span-2"><label for="pub-addr" class="text-slate-300 font-semibold block mb-1">Site Address</label><input id="pub-addr" type="text" [(ngModel)]="form.address" class="se-input" placeholder="House, road, area" /></div>
                <div class="sm:col-span-2"><label for="pub-desc" class="text-slate-300 font-semibold block mb-1">Message / Details *</label><textarea id="pub-desc" rows="3" [(ngModel)]="form.description" class="se-input" placeholder="Describe the plumbing work or issue..."></textarea></div>
              </div>
              @if (errorMsg(); as err) {
                <p class="text-xs text-rose-300">{{ err }}</p>
              }
              <button type="button" (click)="submit()" [disabled]="submitting()" class="w-full se-btn-primary py-3">
                {{ submitting() ? 'Submitting...' : 'Submit Service Request' }}
              </button>
            }
          </div>
        </section>
      </main>

      <footer class="border-t border-slate-400/12 bg-[#080f1c] py-6 px-4 text-center text-xs text-slate-500">
        © {{ year }} SOHEL ENTERPRISE (মেসার্স সোহেল এন্টারপ্রাইজ) · Smart Plumbing &amp; Sanitary Engineering Contractors
      </footer>
    </div>
  `,
})
export class LandingPageComponent {
  private readonly data = inject(ErpDataService);
  openAdmin = output<void>();

  protected readonly year = new Date().getFullYear();
  protected readonly submitting = signal(false);
  protected readonly trackingNo = signal<string | null>(null);
  protected readonly errorMsg = signal<string | null>(null);

  protected readonly services = [
    { icon: 'water_drop', title: 'Water Supply Pipelines', desc: 'CPVC, PPR, and GI pressure-tested main risers and concealed distribution lines.' },
    { icon: 'plumbing', title: 'Bathroom & Sanitary Fitting', desc: 'Luxury commodes, concealed cisterns, mixers, shower panels, and waterproofing.' },
    { icon: 'waves', title: 'Drainage & Sewerage Systems', desc: 'Slope-calibrated soil, waste, storm drainage, inspection chambers, and traps.' },
    { icon: 'countertops', title: 'Kitchen Plumbing', desc: 'Sink traps, grease interceptors, hot/cold lines, and RO filtration hookups.' },
    { icon: 'precision_manufacturing', title: 'Water Tanks & Pumps', desc: 'Submersible, booster, and overhead tank auto-level control installations.' },
    { icon: 'build_circle', title: 'Testing & Repair Maintenance', desc: 'Hydrostatic pressure testing, leak detection, valve replacement, and 24/7 repair.' },
  ];

  protected form: {
    customerName: string; mobileNumber: string; address: string;
    requestType: 'quote' | 'issue'; serviceCategory: string; urgency: 'normal' | 'urgent' | 'emergency'; description: string;
  } = {
    customerName: '', mobileNumber: '', address: '',
    requestType: 'quote', serviceCategory: 'Water Supply Pipelines', urgency: 'normal', description: '',
  };

  async submit() {
    this.errorMsg.set(null);
    if (!this.form.customerName.trim() || !this.form.mobileNumber.trim() || !this.form.description.trim()) {
      this.errorMsg.set('Please enter your name, mobile number, and message.');
      return;
    }
    this.submitting.set(true);
    try {
      const ref = await this.data.submitPublicServiceRequest(this.form);
      this.trackingNo.set(ref);
      this.form = { customerName: '', mobileNumber: '', address: '', requestType: 'quote', serviceCategory: 'Water Supply Pipelines', urgency: 'normal', description: '' };
    } catch {
      this.errorMsg.set('Could not submit request right now. Please try again shortly.');
    } finally {
      this.submitting.set(false);
    }
  }
}
