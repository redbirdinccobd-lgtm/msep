import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { BrandLogoComponent } from './brand-logo';
import { ErpDataService } from './erp-data.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-landing-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, MatIconModule, BrandLogoComponent],
  template: `
    <div class="min-h-screen text-[#e6ecf5] flex flex-col">
      <!-- Top Bar: Strictly 3 clean zones, zero Admin/Dashboard exposure -->
      <header class="sticky top-0 z-40 border-b border-slate-400/12 bg-[#09111f]/90 backdrop-blur-md">
        <div class="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a href="#top" class="flex items-center gap-3 whitespace-nowrap shrink-0">
            <img src="/sohel-logo.jpg" alt="SOHEL ENTERPRISE" referrerPolicy="no-referrer" class="w-9 h-9 rounded-lg object-cover border border-rose-300/20" />
            <span class="text-base sm:text-lg font-extrabold tracking-tight text-slate-100">
              SOHEL <span class="text-[#e28fa6]">ENTERPRISE</span>
            </span>
          </a>

          <nav class="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300" aria-label="Primary navigation">
            <a href="#services" class="hover:text-[#e28fa6] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0">Services</a>
            <a href="#process" class="hover:text-[#e28fa6] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0">Process</a>
            <a href="#clients" class="hover:text-[#e28fa6] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0">Testimonials</a>
            <a routerLink="/verify" class="hover:text-[#e28fa6] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0">Verify Doc</a>
          </nav>

          <div class="flex items-center shrink-0">
            <a href="#contact" class="se-btn-primary text-xs sm:text-sm py-2 px-4 whitespace-nowrap shrink-0">
              Request Quote
            </a>
          </div>
        </div>
      </header>

      <main id="top" class="flex-1">
        <!-- Hero Section -->
        <section class="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-10 sm:pt-16 sm:pb-14">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div class="lg:col-span-6 flex flex-col justify-center space-y-6">
              <p class="text-xs font-semibold tracking-wide text-[#e28fa6]">
                মেসার্স সোহেল এন্টারপ্রাইজ <span aria-hidden="true" class="mx-1.5 text-slate-500">·</span> Licensed Plumbing Contractors, Dhaka
              </p>
              <h1 class="text-3xl sm:text-5xl font-extrabold text-slate-100 leading-[1.12] tracking-tight" style="font-size: clamp(2.1rem, 3.8vw, 3.35rem); text-wrap: balance;">
                Precision Plumbing &amp; Sanitary Engineering for Modern Buildings.
              </h1>
              <p class="text-sm sm:text-base text-slate-300/90 max-w-xl leading-relaxed">
                From concealed PPR and CPVC water supply risers to commercial booster stations, drainage engineering, and luxury sanitary fitting—delivered with hydrostatic pressure certification and itemized A4 estimates.
              </p>
              <div class="flex flex-wrap items-center gap-4 pt-1">
                <a href="#contact" class="se-btn-primary py-3 px-6">
                  Book Site Inspection
                </a>
                <a routerLink="/verify" class="se-btn-secondary py-3 px-5">
                  Verify Official Document
                </a>
              </div>
            </div>

            <div class="lg:col-span-6 flex">
              <div class="relative w-full min-h-[280px] lg:min-h-[390px] rounded-2xl overflow-hidden border border-rose-300/20 bg-gradient-to-br from-[#12213a] via-[#101b2e] to-[#2e1622] shadow-2xl flex items-center justify-center">
                @if (!heroImgFailed()) {
                  <img
                    src="/images/hero-plumbing.jpg"
                    alt="Precision brushed steel and copper plumbing manifold installation"
                    referrerPolicy="no-referrer"
                    (error)="heroImgFailed.set(true)"
                    class="w-full h-full object-cover" />
                } @else {
                  <div class="p-8 text-center space-y-3">
                    <mat-icon class="!text-5xl text-[#e28fa6]">plumbing</mat-icon>
                    <p class="text-sm font-semibold text-slate-200">SOHEL ENTERPRISE Engineering</p>
                  </div>
                }
                <div class="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09111f]/85 via-[#09111f]/20 to-transparent"></div>
                <div class="absolute bottom-4 left-4 right-4 flex flex-wrap items-end justify-between gap-2 text-xs">
                  <div>
                    <p class="font-semibold text-slate-100">Commercial &amp; Residential Sanitary Works</p>
                    <p class="text-slate-300/80">Dhaka Metropolitan &amp; Nationwide Contracting</p>
                  </div>
                  <span class="font-mono text-[11px] text-[#f0b4c4] tabular-nums">BNBC &amp; ISO Pressure Standards</span>
                </div>
              </div>
            </div>
          </div>

          <!-- 4-Column Standards Strip -->
          <div class="mt-10 grid grid-cols-2 lg:grid-cols-4 border border-slate-400/14 rounded-2xl bg-[#101b2e]/90 divide-y lg:divide-y-0 lg:divide-x divide-slate-400/12">
            <div class="p-4 sm:p-5 space-y-1">
              <p class="text-xl sm:text-2xl font-extrabold text-[#e28fa6] font-mono tabular-nums">10+</p>
              <p class="text-xs font-semibold text-slate-100">Engineering Disciplines</p>
              <p class="text-[11px] text-slate-400">Supply, drainage, pumps &amp; fixtures</p>
            </div>
            <div class="p-4 sm:p-5 space-y-1">
              <p class="text-xl sm:text-2xl font-extrabold text-[#e28fa6] font-mono tabular-nums">100%</p>
              <p class="text-xs font-semibold text-slate-100">Hydrostatic Pressure Tested</p>
              <p class="text-[11px] text-slate-400">Zero-leak validation before handover</p>
            </div>
            <div class="p-4 sm:p-5 space-y-1">
              <p class="text-xl sm:text-2xl font-extrabold text-[#e28fa6] font-mono tabular-nums">A4 QR</p>
              <p class="text-xs font-semibold text-slate-100">Verified Official Quotes</p>
              <p class="text-[11px] text-slate-400">Tamper-evident document checksum</p>
            </div>
            <div class="p-4 sm:p-5 space-y-1">
              <p class="text-xl sm:text-2xl font-extrabold text-[#e28fa6] font-mono tabular-nums">24h</p>
              <p class="text-xs font-semibold text-slate-100">Rapid Maintenance Response</p>
              <p class="text-[11px] text-slate-400">Emergency leak &amp; valve repair team</p>
            </div>
          </div>
        </section>

        <!-- Asymmetric Core Services Bento Grid -->
        <section id="services" class="max-w-6xl mx-auto px-4 sm:px-6 py-14 border-t border-slate-400/12 space-y-8">
          <div class="flex flex-wrap items-end justify-between gap-4">
            <div class="space-y-2 max-w-2xl">
              <p class="text-xs font-semibold text-[#e28fa6]">Core Capabilities</p>
              <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-100 tracking-tight" style="text-wrap: balance;">
                Complete Plumbing &amp; Sanitary Infrastructure
              </h2>
            </div>
            <a href="#contact" class="text-xs font-semibold text-[#e28fa6] hover:underline underline-offset-4 whitespace-nowrap">
              Schedule technical survey
            </a>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
            <!-- Featured Wide Card 01 -->
            <article class="md:col-span-2 se-card-hover overflow-hidden flex flex-col sm:flex-row">
              <div class="sm:w-1/2 min-h-[220px] relative bg-gradient-to-br from-[#12213a] to-[#2e1622] flex items-center justify-center overflow-hidden">
                <img
                  src="/images/service-pipelines.jpg"
                  alt="PPR and CPVC water supply riser pipelines with brass gate valves"
                  referrerPolicy="no-referrer"
                  class="w-full h-full object-cover" />
                <div class="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent to-[#101b2e]/40"></div>
              </div>
              <div class="sm:w-1/2 p-6 flex flex-col justify-between space-y-4">
                <div class="space-y-2">
                  <p class="text-xs font-mono text-[#e28fa6]">01. Water Supply Engineering</p>
                  <h3 class="text-lg font-bold text-slate-100">Water Supply Risers &amp; Concealed Piping</h3>
                  <p class="text-xs text-slate-300/85 leading-relaxed">
                    Thermal-fusion PPR, schedule-40 CPVC, and GI main distribution shafts with isolation gate valves, pressure-reducing manifolds, and hot/cold circuit balancing.
                  </p>
                </div>
                <p class="text-[11px] text-slate-400">Residential Towers · Commercial Complexes · Hospitals</p>
              </div>
            </article>

            <!-- Card 02 -->
            <article class="se-card-hover overflow-hidden flex flex-col">
              <div class="h-44 relative bg-gradient-to-br from-[#12213a] to-[#2e1622] overflow-hidden">
                <img
                  src="/images/service-sanitary.jpg"
                  alt="Luxury architectural bathroom sanitary fitting"
                  referrerPolicy="no-referrer"
                  class="w-full h-full object-cover" />
              </div>
              <div class="p-5 space-y-2 flex-1">
                <p class="text-xs font-mono text-[#e28fa6]">02. Sanitary Installation</p>
                <h3 class="text-base font-bold text-slate-100">Luxury Bathroom Fitting</h3>
                <p class="text-xs text-slate-300/85 leading-relaxed">
                  Concealed cistern frames, wall-hung commodes, thermostatic shower mixers, and precision waterproofing seals.
                </p>
              </div>
            </article>

            <!-- Card 03 -->
            <article class="se-card-hover overflow-hidden flex flex-col">
              <div class="h-44 relative bg-gradient-to-br from-[#12213a] to-[#2e1622] overflow-hidden">
                <img
                  src="/images/service-pumps.jpg"
                  alt="Multi-stage stainless booster pump and overhead tank system"
                  referrerPolicy="no-referrer"
                  class="w-full h-full object-cover" />
              </div>
              <div class="p-5 space-y-2 flex-1">
                <p class="text-xs font-mono text-[#e28fa6]">03. Pumping &amp; Storage</p>
                <h3 class="text-base font-bold text-slate-100">Water Tanks &amp; Booster Pumps</h3>
                <p class="text-xs text-slate-300/85 leading-relaxed">
                  Submersible, multi-stage pressure booster pumps, non-return check valves, and automated float-level controls.
                </p>
              </div>
            </article>

            <!-- Clean Typographic Cards 04-06 -->
            <article class="md:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div class="se-card-hover p-5 flex flex-col justify-between space-y-3">
                <div class="space-y-2">
                  <p class="text-xs font-mono text-[#e28fa6]">04. Drainage</p>
                  <h3 class="text-base font-bold text-slate-100">Sewerage &amp; Storm Lines</h3>
                  <p class="text-xs text-slate-300/85 leading-relaxed">
                    Laser-leveled gradient soil and waste stacks, floor traps, catch basins, and inspection chambers built for zero backflow.
                  </p>
                </div>
                <span class="text-[11px] text-slate-400">uPVC Grade-B &amp; SWR</span>
              </div>
              <div class="se-card-hover p-5 flex flex-col justify-between space-y-3">
                <div class="space-y-2">
                  <p class="text-xs font-mono text-[#e28fa6]">05. Kitchen &amp; Utility</p>
                  <h3 class="text-base font-bold text-slate-100">Kitchen &amp; RO Integration</h3>
                  <p class="text-xs text-slate-300/85 leading-relaxed">
                    Grease interceptors, double-bowl sink drainage, dishwasher points, geyser thermal loops, and central RO feed lines.
                  </p>
                </div>
                <span class="text-[11px] text-slate-400">Apartment &amp; Restaurant Fit-out</span>
              </div>
              <div class="se-card-hover p-5 flex flex-col justify-between space-y-3">
                <div class="space-y-2">
                  <p class="text-xs font-mono text-[#e28fa6]">06. Maintenance</p>
                  <h3 class="text-base font-bold text-slate-100">Testing &amp; Rapid Repair</h3>
                  <p class="text-xs text-slate-300/85 leading-relaxed">
                    Hydrostatic pressure testing, concealed leak diagnostics, faulty valve replacement, and pipeline descaling.
                  </p>
                </div>
                <span class="text-[11px] text-slate-400">Certified Mechanic Dispatch</span>
              </div>
            </article>
          </div>
        </section>

        <!-- Engineering Process & Client Testimonials -->
        <section id="process" class="max-w-6xl mx-auto px-4 sm:px-6 py-14 border-t border-slate-400/12 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div class="lg:col-span-5 space-y-5">
            <div class="space-y-1.5">
              <p class="text-xs font-semibold text-[#e28fa6]">Execution Standard</p>
              <h2 class="text-2xl font-extrabold text-slate-100 tracking-tight">How We Deliver Every Site</h2>
            </div>
            <div class="space-y-3">
              @for (step of workflow; track step.num) {
                <div class="se-card p-4 flex gap-3.5 items-start">
                  <span class="font-mono text-xs font-bold text-[#e28fa6] pt-0.5 shrink-0">{{ step.num }}</span>
                  <div class="space-y-1">
                    <h3 class="text-sm font-bold text-slate-100">{{ step.title }}</h3>
                    <p class="text-xs text-slate-400 leading-relaxed">{{ step.desc }}</p>
                  </div>
                </div>
              }
            </div>
          </div>

          <div id="clients" class="lg:col-span-7 space-y-5">
            <div class="space-y-1.5">
              <p class="text-xs font-semibold text-[#e28fa6]">Client Feedback</p>
              <h2 class="text-2xl font-extrabold text-slate-100 tracking-tight">Trusted by Property Owners &amp; Developers</h2>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              @for (rev of testimonials; track rev.name) {
                <blockquote class="se-card p-5 flex flex-col justify-between space-y-4">
                  <p class="text-xs sm:text-sm text-slate-300 leading-relaxed">“{{ rev.quote }}”</p>
                  <footer class="pt-3 border-t border-slate-400/12 space-y-0.5">
                    <p class="text-xs font-bold text-slate-100">{{ rev.name }}</p>
                    <p class="text-[11px] text-slate-400">{{ rev.role }} <span aria-hidden="true">·</span> {{ rev.project }}</p>
                  </footer>
                </blockquote>
              }
            </div>
          </div>
        </section>

        <!-- Contact & Live Service Booking -->
        <section id="contact" class="max-w-6xl mx-auto px-4 sm:px-6 py-14 border-t border-slate-400/12 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div class="lg:col-span-5 space-y-5">
            <div class="space-y-2">
              <p class="text-xs font-semibold text-[#e28fa6]">Direct Dispatch</p>
              <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-100 tracking-tight" style="text-wrap: balance;">
                Book an Inspection or Request an Itemized Quote
              </h2>
              <p class="text-sm text-slate-400 leading-relaxed">
                Submit your site requirements below. Our engineering desk logs your inquiry immediately and assigns a live tracking reference.
              </p>
            </div>

            <div class="se-card p-5 space-y-3 text-xs text-slate-300">
              <div class="flex items-start gap-3">
                <mat-icon class="text-[#e28fa6] !text-lg shrink-0">location_on</mat-icon>
                <span>Rampura Main Road, Hatirjheel, Dhaka-1219, Bangladesh</span>
              </div>
              <div class="flex items-center gap-3 font-mono">
                <mat-icon class="text-[#e28fa6] !text-lg shrink-0">call</mat-icon>
                <span>+880 1800-000000</span>
              </div>
              <div class="flex items-center gap-3">
                <mat-icon class="text-[#e28fa6] !text-lg shrink-0">mail</mat-icon>
                <span>redbird.inc.co.bd&#64;gmail.com</span>
              </div>
            </div>
          </div>

          <div class="lg:col-span-7 se-card p-6 sm:p-7 space-y-4">
            @if (trackingNo(); as ref) {
              <div class="rounded-xl border border-emerald-400/35 bg-emerald-500/10 p-6 space-y-3 text-center">
                <mat-icon class="text-emerald-400 !text-4xl">verified</mat-icon>
                <h3 class="text-base font-bold text-slate-100">Service Request Logged</h3>
                <p class="text-xs text-slate-300">Your Tracking Number: <strong class="font-mono text-white">{{ ref }}</strong></p>
                <p class="text-xs text-slate-400">Our site supervisor will call you shortly to confirm the inspection time.</p>
                <button type="button" (click)="trackingNo.set(null)" class="se-btn-secondary text-xs mt-2">Submit Another Inquiry</button>
              </div>
            } @else {
              <form (ngSubmit)="submit()" class="space-y-4">
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                  <div>
                    <label for="pub-name" class="text-slate-300 font-semibold block mb-1">Full Name *</label>
                    <input id="pub-name" name="customerName" type="text" [(ngModel)]="form.customerName" class="se-input" placeholder="e.g. Tariqul Islam" required />
                  </div>
                  <div>
                    <label for="pub-phone" class="text-slate-300 font-semibold block mb-1">Mobile Number *</label>
                    <input id="pub-phone" name="mobileNumber" type="tel" [(ngModel)]="form.mobileNumber" class="se-input font-mono" placeholder="01XXXXXXXXX" required />
                  </div>
                  <div>
                    <label for="pub-type" class="text-slate-300 font-semibold block mb-1">Request Type</label>
                    <select id="pub-type" name="requestType" [(ngModel)]="form.requestType" class="se-input">
                      <option value="quote">Project Quotation</option>
                      <option value="issue">Repair / Maintenance</option>
                    </select>
                  </div>
                  <div>
                    <label for="pub-urgency" class="text-slate-300 font-semibold block mb-1">Priority</label>
                    <select id="pub-urgency" name="urgency" [(ngModel)]="form.urgency" class="se-input">
                      <option value="normal">Standard Inspection</option>
                      <option value="urgent">Urgent (Within 24h)</option>
                      <option value="emergency">Emergency Leak / Burst</option>
                    </select>
                  </div>
                  <div class="sm:col-span-2">
                    <label for="pub-cat" class="text-slate-300 font-semibold block mb-1">Service Category</label>
                    <select id="pub-cat" name="serviceCategory" [(ngModel)]="form.serviceCategory" class="se-input">
                      @for (cat of serviceCategories; track cat) {
                        <option [value]="cat">{{ cat }}</option>
                      }
                    </select>
                  </div>
                  <div class="sm:col-span-2">
                    <label for="pub-addr" class="text-slate-300 font-semibold block mb-1">Site Address</label>
                    <input id="pub-addr" name="address" type="text" [(ngModel)]="form.address" class="se-input" placeholder="House, road, block, Dhaka" />
                  </div>
                  <div class="sm:col-span-2">
                    <label for="pub-desc" class="text-slate-300 font-semibold block mb-1">Project Scope / Issue *</label>
                    <textarea id="pub-desc" name="description" rows="3" [(ngModel)]="form.description" class="se-input" placeholder="Floors, bathroom count, or specific plumbing requirement..." required></textarea>
                  </div>
                </div>
                @if (errorMsg(); as err) {
                  <div class="rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">{{ err }}</div>
                }
                <button type="submit" [disabled]="submitting()" class="w-full se-btn-primary py-3">
                  {{ submitting() ? 'Submitting Request...' : 'Submit Service Request' }}
                </button>
              </form>
            }
          </div>
        </section>
      </main>

      <!-- Quiet Footer: Zero Admin Portal Links -->
      <footer class="border-t border-slate-400/12 bg-[#070e1b] py-8 px-4 sm:px-6">
        <div class="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <app-brand-logo [size]="32" subtitle="মেসার্স সোহেল এন্টারপ্রাইজ · Dhaka" />
          <div class="flex flex-wrap items-center gap-5">
            <a href="#services" class="hover:text-[#e28fa6] transition-colors">Services</a>
            <a href="#process" class="hover:text-[#e28fa6] transition-colors">Process</a>
            <a routerLink="/verify" class="hover:text-[#e28fa6] transition-colors">Verify Document</a>
            <a href="#contact" class="hover:text-[#e28fa6] transition-colors">Contact</a>
          </div>
          <p class="text-[11px] text-slate-500">© {{ year }} SOHEL ENTERPRISE</p>
        </div>
      </footer>
    </div>
  `,
})
export class LandingPageComponent {
  private readonly data = inject(ErpDataService);

  protected readonly year = new Date().getFullYear();
  protected readonly submitting = signal(false);
  protected readonly trackingNo = signal<string | null>(null);
  protected readonly errorMsg = signal<string | null>(null);
  protected readonly heroImgFailed = signal(false);

  protected readonly serviceCategories = [
    'Water Supply Pipelines',
    'Bathroom & Sanitary Fitting',
    'Drainage & Sewerage Systems',
    'Kitchen Plumbing & RO Lines',
    'Water Tanks & Booster Pumps',
    'Testing, Commissioning & Repair',
  ];

  protected readonly workflow = [
    { num: '01.', title: 'Technical Site Inspection', desc: 'Measurement survey of risers, wet areas, gradients, and pump head requirements.' },
    { num: '02.', title: 'Itemized A4 Quotation', desc: 'Clear breakdown of pipe grades, sanitary fixtures, labor rates, and timeline.' },
    { num: '03.', title: 'Standards-Based Execution', desc: 'Neat concealed chases, calibrated drainage slopes, and thermal-fusion joints.' },
    { num: '04.', title: 'Pressure Test & Handover', desc: 'Hydrostatic bar-pressure certification with Mechanic & Manager sign-off.' },
  ];

  protected readonly testimonials = [
    {
      quote: 'Delivered full sanitary and PPR riser plumbing across our 8-story residential apartment ahead of schedule with zero leakage on pressure testing.',
      name: 'Engr. Kamrul Hasan',
      role: 'Managing Partner',
      project: 'Greenview Heights, Banasree',
    },
    {
      quote: 'Very disciplined team. Their itemized A4 quotation kept material quantities transparent and bathroom fittings aligned cleanly.',
      name: 'Mahmudul Haque',
      role: 'Property Owner',
      project: 'Uttara Sector 11 Residence',
    },
    {
      quote: 'Replaced our commercial booster pump manifold and resolved recurring basement backflow in a single planned shutdown.',
      name: 'Farhana Rahman',
      role: 'Facility Administrator',
      project: 'Rampura Commercial Arcade',
    },
    {
      quote: 'Clean workmanship on concealed cisterns and rain showers. Every line was labeled and tested before tiling started.',
      name: 'Sajjadul Karim',
      role: 'Interior Architect',
      project: 'Gulshan Duplex Renovation',
    },
  ];

  protected form: {
    customerName: string;
    mobileNumber: string;
    address: string;
    requestType: 'quote' | 'issue';
    serviceCategory: string;
    urgency: 'normal' | 'urgent' | 'emergency';
    description: string;
  } = {
    customerName: '',
    mobileNumber: '',
    address: '',
    requestType: 'quote',
    serviceCategory: 'Water Supply Pipelines',
    urgency: 'normal',
    description: '',
  };

  async submit() {
    this.errorMsg.set(null);
    const phone = this.form.mobileNumber.trim();
    if (!this.form.customerName.trim() || phone.length < 8 || !this.form.description.trim()) {
      this.errorMsg.set('Please enter your name, a valid mobile number, and brief project details.');
      return;
    }
    this.submitting.set(true);
    try {
      const ref = await this.data.submitPublicServiceRequest(this.form);
      this.trackingNo.set(ref);
      this.form = {
        customerName: '',
        mobileNumber: '',
        address: '',
        requestType: 'quote',
        serviceCategory: 'Water Supply Pipelines',
        urgency: 'normal',
        description: '',
      };
    } catch {
      this.errorMsg.set('Unable to submit your request right now. Please try again shortly.');
    } finally {
      this.submitting.set(false);
    }
  }
}
