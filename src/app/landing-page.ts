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
    <div class="min-h-screen text-[#f1f5f9] flex flex-col">
      <!-- Top Bar: Strictly 3 clean zones, luxury bronze & graphite styling -->
      <header class="sticky top-0 z-40 border-b border-[#d4af37]/15 bg-[#050811]/90 backdrop-blur-md">
        <div class="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a href="#top" class="flex items-center gap-3 whitespace-nowrap shrink-0">
            <img src="/sohel-logo.jpg" alt="SOHEL ENTERPRISE" referrerPolicy="no-referrer" class="w-9 h-9 rounded-lg object-contain bg-[#041126] border border-[#d4af37]/40 shadow-md p-0.5" />
            <span class="text-base sm:text-lg font-extrabold tracking-tight text-slate-100">
              SOHEL <span class="text-[#f4dc82]">ENTERPRISE</span>
            </span>
          </a>

          <nav class="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300" aria-label="Primary navigation">
            <a href="#technology" class="hover:text-[#f4dc82] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0">Technology</a>
            <a href="#services" class="hover:text-[#f4dc82] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0">Services</a>
            <a href="#process" class="hover:text-[#f4dc82] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0">Process</a>
            <a href="#testimonials" class="hover:text-[#f4dc82] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0">Reviews</a>
            <a routerLink="/card" class="hover:text-[#f4dc82] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0">Digital Card</a>
            <a routerLink="/verify" class="hover:text-[#f4dc82] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0">Verify Doc</a>
          </nav>

          <div class="flex items-center shrink-0">
            <a href="#contact" class="se-btn-primary text-xs sm:text-sm py-2 px-4 whitespace-nowrap shrink-0">
              Request Quote
            </a>
          </div>
        </div>
      </header>

      <main id="top" class="flex-1">
        <!-- Hero Section with Cinematic Plumbing Technology Video / Poster Cover -->
        <section class="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-12 sm:pt-16 sm:pb-16">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div class="lg:col-span-6 space-y-6">
              <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#d4af37]/10 border border-[#d4af37]/30 text-xs font-semibold text-[#f4dc82]">
                <mat-icon class="!text-sm text-[#d4af37]">verified</mat-icon>
                <span>Advanced Plumbing Technology &amp; Sanitary Contractors</span>
              </div>
              <h1 class="text-3xl sm:text-5xl font-extrabold text-slate-100 leading-[1.12] tracking-tight" style="font-size: clamp(2.1rem, 3.8vw, 3.35rem); text-wrap: balance;">
                Precision Plumbing Engineering &amp; Automated Testing.
              </h1>
              <p class="text-sm sm:text-base text-slate-300/90 max-w-xl leading-relaxed">
                Experience high-performance water supply networks, hydrostatic pressure testing laboratories, and luxury architectural sanitary installations engineered for Dhaka's premier residential and commercial towers.
              </p>
              <div class="flex flex-wrap items-center gap-4 pt-1">
                <a href="#contact" class="se-btn-primary py-3.5 px-6">
                  Book Site Inspection
                </a>
                <a href="#technology" class="se-btn-secondary py-3.5 px-5">
                  Watch Tech Showcase
                </a>
              </div>
            </div>

            <div class="lg:col-span-6">
              <div id="technology" class="relative rounded-2xl overflow-hidden border border-[#d4af37]/30 bg-[#0c1220] shadow-2xl group">
                <div class="absolute top-3 left-3 z-20 px-2.5 py-1 rounded bg-black/65 backdrop-blur border border-[#d4af37]/30 text-[10px] font-mono text-[#f4dc82] flex items-center gap-1.5">
                  <mat-icon class="!text-xs text-[#d4af37]">science</mat-icon>
                  <span>TECH LAB // HYDROSTATIC PRESSURE TESTING</span>
                </div>
                <div class="relative aspect-video w-full overflow-hidden flex items-center justify-center bg-black">
                  <img
                    src="/images/hero-tech-video-poster.jpg"
                    alt="Plumbing testing technology laboratory"
                    referrerPolicy="no-referrer"
                    class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                  <div class="absolute inset-0 bg-gradient-to-t from-[#050811]/90 via-transparent to-transparent"></div>
                  <div class="absolute inset-0 flex items-center justify-center">
                    <button type="button" (click)="toggleVideoModal()" class="w-16 h-16 rounded-full bg-[#d4af37]/90 hover:bg-[#d4af37] text-slate-950 flex items-center justify-center shadow-2xl transition-transform hover:scale-110" aria-label="Play technology overview video">
                      <mat-icon class="!text-3xl ml-1">play_arrow</mat-icon>
                    </button>
                  </div>
                </div>
                <div class="p-4 bg-[#0c1628] border-t border-[#d4af37]/20 flex items-center justify-between text-xs text-slate-300">
                  <span>Automated Telemetry &amp; Hydrostatic Diagnostics</span>
                  <span class="font-mono text-[#f4dc82]">ISO 9001 Standard</span>
                </div>
              </div>
            </div>
          </div>

          <!-- 4-Column Luxury Stats Strip -->
          <div class="mt-12 grid grid-cols-2 lg:grid-cols-4 border border-[#d4af37]/20 rounded-2xl bg-[#0c1220]/95 divide-y lg:divide-y-0 lg:divide-x divide-[#d4af37]/15 shadow-xl">
            <div class="p-4 sm:p-5 space-y-1">
              <p class="text-xl sm:text-2xl font-extrabold text-[#f4dc82] font-mono tabular-nums">12+</p>
              <p class="text-xs font-semibold text-slate-100">Specialized Disciplines</p>
              <p class="text-[11px] text-slate-400">Complete hydraulic solutions</p>
            </div>
            <div class="p-4 sm:p-5 space-y-1">
              <p class="text-xl sm:text-2xl font-extrabold text-[#f4dc82] font-mono tabular-nums">0 Leak</p>
              <p class="text-xs font-semibold text-slate-100">Hydrostatic Guarantee</p>
              <p class="text-[11px] text-slate-400">Rigorous bar-pressure trials</p>
            </div>
            <div class="p-4 sm:p-5 space-y-1">
              <p class="text-xl sm:text-2xl font-extrabold text-[#f4dc82] font-mono tabular-nums">A4 QR</p>
              <p class="text-xs font-semibold text-slate-100">Verified Secure Documents</p>
              <p class="text-[11px] text-slate-400">Tamper-evident authenticity check</p>
            </div>
            <div class="p-4 sm:p-5 space-y-1">
              <p class="text-xl sm:text-2xl font-extrabold text-[#f4dc82] font-mono tabular-nums">24/7</p>
              <p class="text-xs font-semibold text-slate-100">Emergency Maintenance</p>
              <p class="text-[11px] text-slate-400">Rapid dispatch across Dhaka</p>
            </div>
          </div>
        </section>

        <!-- Asymmetric Bento Services Grid -->
        <section id="services" class="max-w-6xl mx-auto px-4 sm:px-6 py-14 border-t border-[#d4af37]/15 space-y-8">
          <div class="flex flex-wrap items-end justify-between gap-4">
            <div class="space-y-2 max-w-2xl">
              <p class="text-xs font-semibold text-[#f4dc82]">Engineering Portfolio</p>
              <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-100 tracking-tight" style="text-wrap: balance;">
                Plumbing, Sanitary &amp; Hydronic Systems
              </h2>
            </div>
            <a href="#contact" class="text-xs font-semibold text-[#f4dc82] hover:underline underline-offset-4 whitespace-nowrap">
              Request custom estimate
            </a>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
            <!-- Card 01 -->
            <article class="md:col-span-2 se-card-hover overflow-hidden flex flex-col sm:flex-row">
              <div class="sm:w-1/2 min-h-[220px] relative bg-[#0c1220] overflow-hidden">
                <img
                  src="/images/service-pipelines.jpg"
                  alt="PPR and CPVC water supply riser pipelines"
                  referrerPolicy="no-referrer"
                  class="w-full h-full object-cover" />
              </div>
              <div class="sm:w-1/2 p-6 flex flex-col justify-between space-y-4">
                <div class="space-y-2">
                  <p class="text-xs font-mono text-[#f4dc82]">01. Water Supply Network</p>
                  <h3 class="text-lg font-bold text-slate-100">PPR, CPVC &amp; GI High-Pressure Risers</h3>
                  <p class="text-xs text-slate-300/85 leading-relaxed">
                    Thermal fusion risers, dedicated pressure-reducing loops, and hot/cold distribution manifolds designed for optimal flow and zero pressure drops.
                  </p>
                </div>
                <span class="text-[11px] text-slate-400">High-Rise Towers · Commercial Plazas</span>
              </div>
            </article>

            <!-- Card 02 -->
            <article class="se-card-hover overflow-hidden flex flex-col">
              <div class="h-44 relative bg-[#0c1220] overflow-hidden">
                <img
                  src="/images/service-sanitary.jpg"
                  alt="Luxury bathroom sanitary fixture installation"
                  referrerPolicy="no-referrer"
                  class="w-full h-full object-cover" />
              </div>
              <div class="p-5 space-y-2 flex-1">
                <p class="text-xs font-mono text-[#f4dc82]">02. Sanitary Fitting</p>
                <h3 class="text-base font-bold text-slate-100">Luxury Bathroom Fit-Out</h3>
                <p class="text-xs text-slate-300/85 leading-relaxed">
                  Concealed cisterns, thermostatic shower panels, wall-hung sanitary ware, and waterproof seal integration.
                </p>
              </div>
            </article>

            <!-- Card 03 -->
            <article class="se-card-hover overflow-hidden flex flex-col">
              <div class="h-44 relative bg-[#0c1220] overflow-hidden">
                <img
                  src="/images/service-pumps.jpg"
                  alt="Booster pump station"
                  referrerPolicy="no-referrer"
                  class="w-full h-full object-cover" />
              </div>
              <div class="p-5 space-y-2 flex-1">
                <p class="text-xs font-mono text-[#f4dc82]">03. Pumping Automation</p>
                <h3 class="text-base font-bold text-slate-100">Booster Pumps &amp; Storage Tanks</h3>
                <p class="text-xs text-slate-300/85 leading-relaxed">
                  Multi-stage stainless steel booster pump stations, overhead tank sensors, and automated water level control.
                </p>
              </div>
            </article>

            <!-- Cards 04-06 -->
            <article class="md:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div class="se-card-hover p-5 flex flex-col justify-between space-y-3">
                <div class="space-y-2">
                  <p class="text-xs font-mono text-[#f4dc82]">04. Drainage</p>
                  <h3 class="text-base font-bold text-slate-100">Sewerage &amp; Storm Stacks</h3>
                  <p class="text-xs text-slate-300/85 leading-relaxed">
                    Laser-graded gravity soil lines, trap ventilation, and grease interceptors preventing backflow and odors.
                  </p>
                </div>
                <span class="text-[11px] text-slate-400">uPVC Grade-B SWR</span>
              </div>
              <div class="se-card-hover p-5 flex flex-col justify-between space-y-3">
                <div class="space-y-2">
                  <p class="text-xs font-mono text-[#f4dc82]">05. Kitchen &amp; RO</p>
                  <h3 class="text-base font-bold text-slate-100">Kitchen Hydronics</h3>
                  <p class="text-xs text-slate-300/85 leading-relaxed">
                    Heavy-duty sink traps, commercial dishwasher drainage, and central RO water supply lines.
                  </p>
                </div>
                <span class="text-[11px] text-slate-400">Residential &amp; Hospitality</span>
              </div>
              <div class="se-card-hover p-5 flex flex-col justify-between space-y-3">
                <div class="space-y-2">
                  <p class="text-xs font-mono text-[#f4dc82]">06. Maintenance</p>
                  <h3 class="text-base font-bold text-slate-100">Hydrostatic Testing</h3>
                  <p class="text-xs text-slate-300/85 leading-relaxed">
                    Certified pressure diagnostics, pipeline descaling, valve replacement, and emergency leak repairs.
                  </p>
                </div>
                <span class="text-[11px] text-slate-400">Certified Technicians</span>
              </div>
            </article>
          </div>
        </section>

        <!-- Process & Testimonials -->
        <section id="process" class="max-w-6xl mx-auto px-4 sm:px-6 py-14 border-t border-[#d4af37]/15 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div class="lg:col-span-5 space-y-5">
            <div class="space-y-1.5">
              <p class="text-xs font-semibold text-[#f4dc82]">Execution Workflow</p>
              <h2 class="text-2xl font-extrabold text-slate-100 tracking-tight">Our Precision Steps</h2>
            </div>
            <div class="space-y-3">
              @for (step of workflow; track step.num) {
                <div class="se-card p-4 flex gap-3.5 items-start">
                  <span class="font-mono text-xs font-bold text-[#f4dc82] pt-0.5 shrink-0">{{ step.num }}</span>
                  <div class="space-y-1">
                    <h3 class="text-sm font-bold text-slate-100">{{ step.title }}</h3>
                    <p class="text-xs text-slate-400 leading-relaxed">{{ step.desc }}</p>
                  </div>
                </div>
              }
            </div>
          </div>

          <div id="testimonials" class="lg:col-span-7 space-y-5">
            <div class="space-y-1.5">
              <p class="text-xs font-semibold text-[#f4dc82]">Verified Reviews</p>
              <h2 class="text-2xl font-extrabold text-slate-100 tracking-tight">Trusted by Developers &amp; Architects</h2>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              @for (rev of testimonials; track rev.name) {
                <blockquote class="se-card p-5 flex flex-col justify-between space-y-4">
                  <p class="text-xs sm:text-sm text-slate-300 leading-relaxed">“{{ rev.quote }}”</p>
                  <footer class="pt-3 border-t border-[#d4af37]/15 space-y-0.5">
                    <p class="text-xs font-bold text-slate-100">{{ rev.name }}</p>
                    <p class="text-[11px] text-slate-400">{{ rev.role }} <span aria-hidden="true">·</span> {{ rev.project }}</p>
                  </footer>
                </blockquote>
              }
            </div>
          </div>
        </section>

        <!-- Contact Section -->
        <section id="contact" class="max-w-6xl mx-auto px-4 sm:px-6 py-14 border-t border-[#d4af37]/15 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div class="lg:col-span-5 space-y-5">
            <div class="space-y-2">
              <p class="text-xs font-semibold text-[#f4dc82]">Direct Dispatch Desk</p>
              <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-100 tracking-tight" style="text-wrap: balance;">
                Book Site Inspection or Request Quotation
              </h2>
              <p class="text-sm text-slate-400 leading-relaxed">
                Submit project details to receive an itemized cost estimate and a secure tracking number.
              </p>
            </div>

            <div class="se-card p-5 space-y-3 text-xs text-slate-300">
              <div class="flex items-start gap-3">
                <mat-icon class="text-[#d4af37] !text-lg shrink-0">person</mat-icon>
                <div>
                  <p class="font-bold text-slate-100">মোঃ সোহেল রানা</p>
                  <p class="text-[11px] text-[#f4dc82]">প্রোপাইটার · Proprietor</p>
                </div>
              </div>
              <div class="flex items-start gap-3">
                <mat-icon class="text-[#d4af37] !text-lg shrink-0">location_on</mat-icon>
                <span>ফরিদপুর সদর উপজেলা, ফরিদপুর, বাংলাদেশ</span>
              </div>
              <div class="flex items-center gap-3 font-mono">
                <mat-icon class="text-[#d4af37] !text-lg shrink-0">call</mat-icon>
                <a href="tel:+8801721645608" class="hover:text-[#f4dc82] transition-colors">+880 1721-645608</a>
              </div>
              <div class="flex items-center gap-3">
                <mat-icon class="text-[#d4af37] !text-lg shrink-0">mail</mat-icon>
                <a href="mailto:connect.info@gmail.com" class="hover:text-[#f4dc82] transition-colors">connect.info&#64;gmail.com</a>
              </div>
              <div class="pt-2 border-t border-[#d4af37]/15">
                <a routerLink="/card" class="w-full se-btn-secondary py-2.5 text-xs">
                  <mat-icon class="!text-base text-[#f4dc82]">badge</mat-icon>
                  <span>ডিজিটাল বিজনেস কার্ড ও QR সেভ করুন</span>
                </a>
              </div>
            </div>
          </div>

          <div class="lg:col-span-7 se-card p-6 sm:p-7 space-y-4">
            @if (trackingNo(); as ref) {
              <div class="rounded-xl border border-emerald-400/35 bg-emerald-500/10 p-6 space-y-3 text-center">
                <mat-icon class="text-emerald-400 !text-4xl">verified</mat-icon>
                <h3 class="text-base font-bold text-slate-100">Service Request Logged</h3>
                <p class="text-xs text-slate-300">Tracking Number: <strong class="font-mono text-white">{{ ref }}</strong></p>
                <p class="text-xs text-slate-400">Our engineering lead will call you shortly.</p>
                <button type="button" (click)="trackingNo.set(null)" class="se-btn-secondary text-xs mt-2">Submit Another Inquiry</button>
              </div>
            } @else {
              <form (ngSubmit)="submit()" class="space-y-4">
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                  <div>
                    <label for="pub-name" class="text-slate-300 font-semibold block mb-1">Full Name *</label>
                    <input id="pub-name" name="customerName" type="text" [(ngModel)]="form.customerName" class="se-input" placeholder="Full name" required />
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
                      <option value="emergency">Emergency Leak</option>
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
                    <textarea id="pub-desc" name="description" rows="3" [(ngModel)]="form.description" class="se-input" placeholder="Describe the plumbing work or issue..." required></textarea>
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

      <!-- Video Modal Preview -->
      @if (showVideoModal()) {
        <div class="fixed inset-0 z-[500] bg-black/90 backdrop-blur-md p-4 flex items-center justify-center">
          <div class="se-card max-w-3xl w-full p-4 space-y-4">
            <div class="flex items-center justify-between border-b border-[#d4af37]/20 pb-3">
              <h3 class="text-base font-bold text-slate-100 flex items-center gap-2">
                <mat-icon class="text-[#d4af37]">smart_display</mat-icon>
                <span>SOHEL ENTERPRISE — Automated Pressure Testing &amp; Plumbing Lab</span>
              </h3>
              <button type="button" (click)="showVideoModal.set(false)" class="text-slate-400 hover:text-white" aria-label="Close modal">
                <mat-icon>close</mat-icon>
              </button>
            </div>
            <div class="aspect-video w-full rounded-xl overflow-hidden bg-black relative flex items-center justify-center border border-[#d4af37]/30">
              <img src="/images/hero-tech-video-poster.jpg" alt="Technology preview" class="w-full h-full object-cover" />
              <div class="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end p-6">
                <div class="space-y-1">
                  <p class="text-sm font-bold text-white">Live Hydrostatic Testing Facility</p>
                  <p class="text-xs text-slate-300">Demonstrating automated digital pressure gauges and thermal fusion joint integrity.</p>
                </div>
              </div>
            </div>
            <div class="flex justify-end">
              <button type="button" (click)="showVideoModal.set(false)" class="se-btn-secondary text-xs py-2 px-4">Close Preview</button>
            </div>
          </div>
        </div>
      }

      <!-- Quiet Footer -->
      <footer class="border-t border-[#d4af37]/15 bg-[#03050a] py-8 px-4 sm:px-6">
        <div class="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <app-brand-logo [size]="32" subtitle="মেসার্স সোহেল এন্টারপ্রাইজ · ফরিদপুর" />
          <div class="flex flex-wrap items-center gap-5">
            <a href="#technology" class="hover:text-[#f4dc82] transition-colors">Technology</a>
            <a href="#services" class="hover:text-[#f4dc82] transition-colors">Services</a>
            <a routerLink="/card" class="hover:text-[#f4dc82] transition-colors">Digital Card</a>
            <a routerLink="/verify" class="hover:text-[#f4dc82] transition-colors">Verify Document</a>
            <a href="#contact" class="hover:text-[#f4dc82] transition-colors">Contact</a>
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
  protected readonly showVideoModal = signal(false);

  protected readonly serviceCategories = [
    'Water Supply Pipelines',
    'Bathroom & Sanitary Fitting',
    'Drainage & Sewerage Systems',
    'Kitchen Plumbing & RO Lines',
    'Water Tanks & Booster Pumps',
    'Testing, Commissioning & Repair',
  ];

  protected readonly workflow = [
    { num: '01.', title: 'Hydraulic Survey & Design', desc: 'Precise flow calculations and pressure profiling for risers and fixture branches.' },
    { num: '02.', title: 'Itemized Cost Estimation', desc: 'Transparent A4 quotations detailing pipe grades, fittings, and labor.' },
    { num: '03.', title: 'Precision Installation', desc: 'Thermal fusion, laser-leveled drainage gradients, and concealed water seals.' },
    { num: '04.', title: 'Hydrostatic Pressure Certification', desc: 'Rigorous bar-pressure testing and official quality sign-off before handover.' },
  ];

  protected readonly testimonials = [
    {
      quote: 'Installed all concealed PPR lines and luxury bathroom fittings across our 10-story commercial building with zero leakage on pressure test.',
      name: 'Engr. Tanvir Ahmed',
      role: 'Project Director',
      project: 'Gulshan Grand Tower',
    },
    {
      quote: 'Their itemized A4 quotation and transparent material tracking made budgeting straightforward. Exceptional workmanship.',
      name: 'Dr. Zobair Hossain',
      role: 'Property Owner',
      project: 'Dhanmondi Lake View Residence',
    },
    {
      quote: 'Rapid response for our booster pump automation upgrade. The system runs flawlessly with automated tank control.',
      name: 'Nasrin Sultana',
      role: 'Facility Manager',
      project: 'Uttara Heights Complex',
    },
    {
      quote: 'Clean concealed drainage gradient work and waterproof testing. Highly professional plumbing contractors in Dhaka.',
      name: 'Arifur Rahman',
      role: 'Chief Architect',
      project: 'Banani Commercial Plaza',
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

  toggleVideoModal() {
    this.showVideoModal.set(true);
  }

  async submit() {
    this.errorMsg.set(null);
    const phone = this.form.mobileNumber.trim();
    if (!this.form.customerName.trim() || phone.length < 8 || !this.form.description.trim()) {
      this.errorMsg.set('Please enter your name, a valid mobile number, and project details.');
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
