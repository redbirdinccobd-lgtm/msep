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
            <a href="#gallery" class="hover:text-[#f4dc82] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0">Gallery</a>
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
                <div class="absolute top-3 left-3 z-20 px-2.5 py-1 rounded bg-black/75 backdrop-blur border border-[#d4af37]/35 text-[10px] font-mono text-[#f4dc82] flex items-center gap-1.5">
                  <mat-icon class="!text-xs text-[#d4af37]">engineering</mat-icon>
                  <span>বাংলাদেশ সাইট // LIVE PIPELINE INSTALLATION</span>
                </div>
                <div class="relative aspect-video w-full overflow-hidden flex items-center justify-center bg-black">
                  <img
                    src="/src/assets/images/bd_hero_pipeline_1797953647198.jpg"
                    alt="Bangladeshi plumber fitting uPVC and CPVC water supply pipe manifold on brick masonry wall"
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
                  <span>অভিজ্ঞ বাংলাদেশি প্লাম্বার · uPVC, CPVC ও প্রেশার টেস্টিং</span>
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
              <p class="text-[11px] text-slate-400">Rapid dispatch across Bangladesh</p>
            </div>
          </div>
        </section>

        <!-- Asymmetric Bento Services Grid -->
        <section id="services" class="max-w-6xl mx-auto px-4 sm:px-6 py-14 border-t border-[#d4af37]/15 space-y-8">
          <div class="flex flex-wrap items-end justify-between gap-4">
            <div class="space-y-2 max-w-2xl">
              <p class="text-xs font-semibold text-[#f4dc82]">Engineering Portfolio · বাংলাদেশের মাঠপর্যায়ের কাজ</p>
              <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-100 tracking-tight" style="text-wrap: balance;">
                Plumbing, Sanitary &amp; Washroom Fit-Out Services
              </h2>
            </div>
            <a href="#contact" class="text-xs font-semibold text-[#f4dc82] hover:underline underline-offset-4 whitespace-nowrap">
              Request custom estimate
            </a>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
            <!-- Card 01: Washroom Concealed Piping -->
            <article class="md:col-span-2 se-card-hover overflow-hidden flex flex-col sm:flex-row">
              <div class="sm:w-1/2 min-h-[240px] relative bg-[#0c1220] overflow-hidden">
                <img
                  src="/src/assets/images/bd_washroom_piping_1797953645246.jpg"
                  alt="Bangladeshi plumber installing concealed washroom CPVC and PPR pipeline on brick wall"
                  referrerPolicy="no-referrer"
                  class="w-full h-full object-cover" />
              </div>
              <div class="sm:w-1/2 p-6 flex flex-col justify-between space-y-4">
                <div class="space-y-2">
                  <p class="text-xs font-mono text-[#f4dc82]">01. ওয়াশরুম কনসিল্ড পাইপলাইন</p>
                  <h3 class="text-lg font-bold text-slate-100">Washroom Concealed CPVC, PPR &amp; uPVC Piping</h3>
                  <p class="text-xs text-slate-300/85 leading-relaxed">
                    ইটের দেয়াল কেটে নিখুঁত কনসিল্ড গরম ও ঠান্ডা পানির লাইন, শাওয়ার ডাইভার্টার, ব্রাস স্টপ কক ও রাইজার নেটওয়ার্ক স্থাপন।
                  </p>
                </div>
                <span class="text-[11px] text-slate-400">Residential Flats · Multi-Story Towers</span>
              </div>
            </article>

            <!-- Card 02: Basin & Tap Fitting -->
            <article class="se-card-hover overflow-hidden flex flex-col">
              <div class="h-48 relative bg-[#0c1220] overflow-hidden">
                <img
                  src="/src/assets/images/bd_basin_fitting_1797953645584.jpg"
                  alt="Bangladeshi sanitary plumber installing ceramic washbasin and chrome pillar tap"
                  referrerPolicy="no-referrer"
                  class="w-full h-full object-cover" />
              </div>
              <div class="p-5 space-y-2 flex-1">
                <p class="text-xs font-mono text-[#f4dc82]">02. বেসিন ও ট্যাপ ফিটিংস</p>
                <h3 class="text-base font-bold text-slate-100">Washbasin, Pillar Tap &amp; Mixer Fit-Out</h3>
                <p class="text-xs text-slate-300/85 leading-relaxed">
                  টাইলসকৃত ওয়াশরুমে ক্যাবিনেট বেসিন, ওয়াল-হাং বেসিন, অ্যাঙ্গেল স্টপ কক এবং ওয়েস্ট কাপলিং নির্ভুলভাবে সংযোজন।
                </p>
              </div>
            </article>

            <!-- Card 03: Commode Installation -->
            <article class="se-card-hover overflow-hidden flex flex-col">
              <div class="h-48 relative bg-[#0c1220] overflow-hidden">
                <img
                  src="/src/assets/images/bd_commode_fitting_1797953648504.jpg"
                  alt="Bangladeshi plumber installing and sealing one-piece ceramic commode toilet in bathroom"
                  referrerPolicy="no-referrer"
                  class="w-full h-full object-cover" />
              </div>
              <div class="p-5 space-y-2 flex-1">
                <p class="text-xs font-mono text-[#f4dc82]">03. কমোড ও ফিনিশিং</p>
                <h3 class="text-base font-bold text-slate-100">Commode, Health Faucet &amp; Waterproof Sealing</h3>
                <p class="text-xs text-slate-300/85 leading-relaxed">
                  ওয়ান-পিস ও ওয়াল-হাং কমোড সেট, পুশ শাওয়ার, এসএস ফ্লোর গ্র্যাটিং ট্র্যাপ ও সিলিকন ওয়াটারপ্রুফ সিলিং কাজ।
                </p>
              </div>
            </article>

            <!-- Card 04: Rooftop SWR & Tank -->
            <article class="se-card-hover overflow-hidden flex flex-col">
              <div class="h-48 relative bg-[#0c1220] overflow-hidden">
                <img
                  src="/src/assets/images/bd_rooftop_swr_1797953648849.jpg"
                  alt="Bangladeshi plumber fitting 4-inch white SWR drainage pipes on concrete rooftop"
                  referrerPolicy="no-referrer"
                  class="w-full h-full object-cover" />
              </div>
              <div class="p-5 space-y-2 flex-1">
                <p class="text-xs font-mono text-[#f4dc82]">04. ছাদ ও এসডব্লিউআর ড্রেনেজ</p>
                <h3 class="text-base font-bold text-slate-100">4-Inch SWR Drainage &amp; Roof Risers</h3>
                <p class="text-xs text-slate-300/85 leading-relaxed">
                  ছাদ ও বহির্দেয়ালে ভারী মানের ৪ ইঞ্চি ও ২ ইঞ্চি এসডব্লিউআর ময়লা পানি এবং বৃষ্টির পানির নিষ্কাশন পাইপলাইন।
                </p>
              </div>
            </article>

            <!-- Card 05: Pump & Pressure Testing -->
            <article class="se-card-hover overflow-hidden flex flex-col">
              <div class="h-48 relative bg-[#0c1220] overflow-hidden">
                <img
                  src="/src/assets/images/bd_pump_testing_1797953647769.jpg"
                  alt="Bangladeshi plumbing technician testing booster pump pressure gauge and 2000L overhead water tank"
                  referrerPolicy="no-referrer"
                  class="w-full h-full object-cover" />
              </div>
              <div class="p-5 space-y-2 flex-1">
                <p class="text-xs font-mono text-[#f4dc82]">05. পাম্প, ট্যাংক ও প্রেশার টেস্ট</p>
                <h3 class="text-base font-bold text-slate-100">Booster Pump, Water Tank &amp; Pressure Check</h3>
                <p class="text-xs text-slate-300/85 leading-relaxed">
                  বুস্টার পাম্প, ওভারহেড ট্যাংক, অটো লেভেল কন্ট্রোলার ও ডিজিটাল/অ্যানালগ হাইড্রোস্ট্যাটিক লিক টেস্টিং সেবা।
                </p>
              </div>
            </article>
          </div>
        </section>

        <!-- Authentic Bangladesh Site Work Gallery -->
        <section id="gallery" class="max-w-6xl mx-auto px-4 sm:px-6 py-14 border-t border-[#d4af37]/15 space-y-7">
          <div class="flex flex-wrap items-end justify-between gap-4">
            <div class="space-y-1.5">
              <p class="text-xs font-semibold text-[#f4dc82]">বাংলাদেশের সাইটে আমাদের বাস্তব কাজের চিত্র</p>
              <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-100 tracking-tight">
                Live Site Environment &amp; Workmanship Gallery
              </h2>
            </div>
            <span class="text-xs text-slate-400">ছবিতে ক্লিক করে বড় আকারে দেখুন</span>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            @for (photo of fieldGallery; track photo.src) {
              <button
                type="button"
                (click)="selectedPhoto.set(photo)"
                class="group text-left se-card-hover overflow-hidden flex flex-col focus:outline-none">
                <div class="relative aspect-[4/3] w-full overflow-hidden bg-[#0c1220]">
                  <img
                    [src]="photo.src"
                    [alt]="photo.alt"
                    referrerPolicy="no-referrer"
                    class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  <div class="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent"></div>
                  <span class="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-black/70 border border-[#d4af37]/35 text-[10px] font-bold text-[#f4dc82]">
                    {{ photo.tag }}
                  </span>
                </div>
                <div class="p-4 space-y-1">
                  <h3 class="text-sm font-bold text-slate-100 group-hover:text-[#f4dc82] transition-colors">{{ photo.title }}</h3>
                  <p class="text-xs text-slate-400 leading-snug">{{ photo.caption }}</p>
                </div>
              </button>
            }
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
                    <input id="pub-addr" name="address" type="text" [(ngModel)]="form.address" class="se-input" placeholder="House, road, block, Faridpur / Dhaka" />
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

      <!-- Video / Site Tech Modal Preview -->
      @if (showVideoModal()) {
        <div class="fixed inset-0 z-[500] bg-black/90 backdrop-blur-md p-4 flex items-center justify-center">
          <div class="se-card max-w-3xl w-full p-4 space-y-4">
            <div class="flex items-center justify-between border-b border-[#d4af37]/20 pb-3">
              <h3 class="text-base font-bold text-slate-100 flex items-center gap-2">
                <mat-icon class="text-[#d4af37]">smart_display</mat-icon>
                <span>SOHEL ENTERPRISE — Site Pipeline &amp; Hydrostatic Pressure Testing</span>
              </h3>
              <button type="button" (click)="showVideoModal.set(false)" class="text-slate-400 hover:text-white" aria-label="Close modal">
                <mat-icon>close</mat-icon>
              </button>
            </div>
            <div class="aspect-video w-full rounded-xl overflow-hidden bg-black relative flex items-center justify-center border border-[#d4af37]/30">
              <img src="/src/assets/images/bd_pump_testing_1797953647769.jpg" alt="Booster pump and pressure testing on Bangladesh building roof" referrerPolicy="no-referrer" class="w-full h-full object-cover" />
              <div class="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent flex items-end p-6">
                <div class="space-y-1">
                  <p class="text-sm font-bold text-white">হাইড্রোস্ট্যাটিক প্রেশার টেস্টিং ও পাম্প স্টেশন</p>
                  <p class="text-xs text-slate-300">প্রতিটি ওয়াশরুম কনসিল্ড লাইন ও বুস্টার পাম্প ডেলিভারির আগে প্রেশার মিটার দিয়ে লিক-মুক্ত নিশ্চিত করা হয়।</p>
                </div>
              </div>
            </div>
            <div class="flex justify-end">
              <button type="button" (click)="showVideoModal.set(false)" class="se-btn-secondary text-xs py-2 px-4">Close Preview</button>
            </div>
          </div>
        </div>
      }

      <!-- Lightbox Modal for Field Gallery Photos -->
      @if (selectedPhoto(); as photo) {
        <div class="fixed inset-0 z-[500] bg-black/92 backdrop-blur-md p-4 flex items-center justify-center">
          <div class="se-card max-w-3xl w-full p-4 space-y-3 border-[#d4af37]/40">
            <div class="flex items-center justify-between border-b border-[#d4af37]/20 pb-2.5">
              <div>
                <p class="text-[10px] font-bold text-[#f4dc82]">{{ photo.tag }}</p>
                <h3 class="text-base font-bold text-slate-100">{{ photo.title }}</h3>
              </div>
              <button type="button" (click)="selectedPhoto.set(null)" class="text-slate-400 hover:text-white p-1" aria-label="Close photo">
                <mat-icon>close</mat-icon>
              </button>
            </div>
            <div class="rounded-xl overflow-hidden bg-black border border-[#d4af37]/25 max-h-[70vh] flex items-center justify-center">
              <img [src]="photo.src" [alt]="photo.alt" referrerPolicy="no-referrer" class="w-full h-full max-h-[68vh] object-contain" />
            </div>
            <p class="text-xs text-slate-300">{{ photo.caption }}</p>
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
            <a href="#gallery" class="hover:text-[#f4dc82] transition-colors">Gallery</a>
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
  protected readonly selectedPhoto = signal<{ src: string; alt: string; tag: string; title: string; caption: string } | null>(null);

  protected readonly fieldGallery = [
    {
      src: '/src/assets/images/bd_hero_pipeline_1797953647198.jpg',
      alt: 'Bangladeshi plumber fitting white PVC and CPVC pipe lines along brick wall',
      tag: 'বহির্দেয়াল ও রাইজার লাইন',
      title: 'ইটের দেয়ালে ইউপিভিসি ও সিপিভিসি পাইপলাইন স্থাপন',
      caption: 'নির্মাণাধীন ভবনের ইটের দেয়ালে স্পিরিট লেভেল ও পাইপ রেঞ্জ দিয়ে নির্ভুল মেইন ওয়াটার সাপ্লাই লাইন সংযোজন।',
    },
    {
      src: '/src/assets/images/bd_washroom_piping_1797953645246.jpg',
      alt: 'Bangladeshi plumber installing concealed washroom pipes and shower mixer diverter inside brick washroom',
      tag: 'ওয়াশরুম কনসিল্ড ওয়্যারিং',
      title: 'বাথরুমের ভেতরে কনসিল্ড পাইপ ও মিক্সার ডাইভার্টার',
      caption: 'দেয়াল কেটে গরম-ঠান্ডা পানির পিপিআর ও সিপিভিসি কনসিল্ড লাইন এবং ব্রাস কনসিল্ড ভালভ সেটিং।',
    },
    {
      src: '/src/assets/images/bd_basin_fitting_1797953645584.jpg',
      alt: 'Bangladeshi plumber installing white ceramic washbasin and pillar tap on bathroom tile wall',
      tag: 'বেসিন ও ট্যাপ ফিটিংস',
      title: 'ওয়াশরুমে আধুনিক বেসিন ও পিলার ট্যাপ ইনস্টলেশন',
      caption: 'টাইলসকৃত দেয়ালে সিরামিক বেসিন, ক্রোম পিলার ট্যাপ, ফ্লেক্সিবল হোস এবং অ্যাঙ্গেল স্টপ কক লাগানো।',
    },
    {
      src: '/src/assets/images/bd_commode_fitting_1797953648504.jpg',
      alt: 'Bangladeshi plumber fitting white one-piece ceramic commode in bathroom',
      tag: 'কমোড ও স্যানিটারি ফিনিশিং',
      title: 'টাইলসকৃত বাথরুমে ওয়ান-পিস কমোড সেটিং ও সিলিং',
      caption: 'হাই-গ্রেড ওয়ান-পিস কমোড, হেলথ ফসেট, এসএস ফ্লোর জালি এবং পানিরোধী সিলিকন সিল্যান্ট ফিনিশিং।',
    },
    {
      src: '/src/assets/images/bd_rooftop_swr_1797953648849.jpg',
      alt: 'Bangladeshi plumber connecting 4-inch SWR pipes on rooftop slab',
      tag: 'ছাদ ও ড্রেনেজ পাইপলাইন',
      title: 'ভবনের ছাদে ৪ ইঞ্চি এসডব্লিউআর ড্রেনেজ লাইন',
      caption: 'ছাদের প্যারাপেট দেয়াল ঘেঁষে সলভেন্ট সিমেন্ট দিয়ে ৪ ইঞ্চি ভারী ড্রেনেজ পাইপ ও ডাউন স্পাউট সংযোগ।',
    },
    {
      src: '/src/assets/images/bd_pump_testing_1797953647769.jpg',
      alt: 'Bangladeshi technician checking hydrostatic pressure gauge on rooftop booster pump and tank',
      tag: 'ট্যাংক ও প্রেশার টেস্টিং',
      title: '২০০০ লিটার ওভারহেড ট্যাংক, পাম্প ও প্রেশার টেস্ট',
      caption: 'ছাদের ট্যাংক ও বুস্টার পাম্পে প্রেশার মিটার বসিয়ে প্রতিটি লাইন সম্পূর্ণ লিক-মুক্ত কি না যাচাই করা হচ্ছে।',
    },
  ];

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
