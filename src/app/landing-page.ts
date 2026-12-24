import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { BrandLogoComponent } from './brand-logo';
import { ErpDataService, ErpPublicRequestStatus } from './erp-data.service';
import { toBengaliDigits, translateStatusBn } from './plumbing-catalog';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-landing-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, MatIconModule, BrandLogoComponent],
  template: `
    <div class="min-h-screen text-[#f1f5f9] flex flex-col" [attr.lang]="lang()">
      <!-- Top Bar: Strictly 3 clean zones, luxury bronze & graphite styling -->
      <header class="sticky top-0 z-40 border-b border-[#d4af37]/15 bg-[#050811]/90 backdrop-blur-md">
        <div class="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-6">
          <a href="#top" class="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <img src="/sohel-logo.jpg" alt="SOHEL ENTERPRISE" referrerPolicy="no-referrer" class="w-9 h-9 rounded-lg object-contain bg-[#041126] border border-[#d4af37]/40 shadow-md p-0.5" />
            <span class="text-sm sm:text-lg font-extrabold tracking-tight text-slate-100">
              @if (isBn()) {
                মেসার্স <span class="text-[#f4dc82]">সোহেল এন্টারপ্রাইজ</span>
              } @else {
                SOHEL <span class="text-[#f4dc82]">ENTERPRISE</span>
              }
            </span>
          </a>

          <nav class="hidden lg:flex items-center gap-5 text-xs sm:text-sm font-medium text-slate-300" aria-label="Primary navigation">
            <a href="#technology" class="hover:text-[#f4dc82] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0">{{ isBn() ? 'প্রযুক্তি' : 'Technology' }}</a>
            <a href="#services" class="hover:text-[#f4dc82] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0">{{ isBn() ? 'সেবাসমূহ' : 'Services' }}</a>
            <a href="#gallery" class="hover:text-[#f4dc82] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0">{{ isBn() ? 'সাইট গ্যালারি' : 'Gallery' }}</a>
            <a href="#tracker" class="hover:text-[#f4dc82] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0">{{ isBn() ? 'ট্র্যাকিং' : 'Track Request' }}</a>
            <a routerLink="/card" class="hover:text-[#f4dc82] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0">{{ isBn() ? 'ভিজিটিং কার্ড' : 'Digital Card' }}</a>
            <a routerLink="/verify" class="hover:text-[#f4dc82] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0">{{ isBn() ? 'নথি যাচাই' : 'Verify Doc' }}</a>
          </nav>

          <div class="flex items-center gap-2 sm:gap-3 shrink-0">
            <div class="inline-flex rounded-lg border border-[#d4af37]/35 bg-[#080e1a] p-0.5 text-[11px] font-bold" role="group" aria-label="Language">
              <button
                type="button"
                (click)="lang.set('bn')"
                class="px-2.5 py-1 rounded-md transition"
                [class]="isBn() ? 'bg-[#d4af37] text-[#050811]' : 'text-slate-300 hover:text-white'">
                বাংলা
              </button>
              <button
                type="button"
                (click)="lang.set('en')"
                class="px-2.5 py-1 rounded-md transition"
                [class]="!isBn() ? 'bg-[#d4af37] text-[#050811]' : 'text-slate-300 hover:text-white'">
                EN
              </button>
            </div>
            <a routerLink="/admin" class="se-btn-secondary text-xs sm:text-sm py-2 px-3 whitespace-nowrap shrink-0 border-[#d4af37]/40 text-[#f4dc82]">
              <mat-icon class="!text-base">admin_panel_settings</mat-icon>
              <span>{{ isBn() ? 'অ্যাডমিন লগইন' : 'Admin Login' }}</span>
            </a>
            <a href="#contact" class="hidden sm:inline-flex se-btn-primary text-xs sm:text-sm py-2 px-3.5 sm:px-4 whitespace-nowrap shrink-0">
              {{ isBn() ? 'কোটেশন চান' : 'Request Quote' }}
            </a>
          </div>
        </div>
      </header>

      <main id="top" class="flex-1">
        <!-- Hero Section -->
        <section class="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-12 sm:pt-16 sm:pb-16">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div class="lg:col-span-6 space-y-6">
              <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#d4af37]/10 border border-[#d4af37]/30 text-xs font-semibold text-[#f4dc82]">
                <mat-icon class="!text-sm text-[#d4af37]">verified</mat-icon>
                <span>{{ isBn() ? 'আধুনিক প্লাম্বিং প্রকৌশল ও স্যানিটারি ঠিকাদার প্রতিষ্ঠান' : 'Advanced Plumbing Technology & Sanitary Contractors' }}</span>
              </div>
              <h1 class="text-3xl sm:text-5xl font-extrabold text-slate-100 leading-[1.15] tracking-tight" style="font-size: clamp(2rem, 3.8vw, 3.25rem); text-wrap: balance;">
                {{ isBn() ? 'নির্ভুল প্লাম্বিং ও আধুনিক স্যানিটারি সমাধান।' : 'Precision Plumbing Engineering & Automated Testing.' }}
              </h1>
              <p class="text-sm sm:text-base text-slate-300/90 max-w-xl leading-relaxed">
                {{ isBn()
                  ? 'আবাসিক ও বাণিজ্যিক ভবনের জন্য উচ্চমানের ওয়াটার সাপ্লাই নেটওয়ার্ক, প্রেশার টেস্টিং, কনসিল্ড পাইপলাইন এবং লাক্সারি স্যানিটারি ফিনিশিং সেবা — ফরিদপুর ও সমগ্র বাংলাদেশে।'
                  : "Experience high-performance water supply networks, hydrostatic pressure testing, and luxury architectural sanitary installations engineered for Bangladesh's residential and commercial towers." }}
              </p>
              <div class="flex flex-wrap items-center gap-3 pt-1">
                <a href="#contact" class="se-btn-primary py-3.5 px-6">
                  {{ isBn() ? 'সাইট পরিদর্শন বুক করুন' : 'Book Site Inspection' }}
                </a>
                <a href="#tracker" class="se-btn-secondary py-3.5 px-5">
                  <mat-icon class="!text-base text-[#f4dc82]">track_changes</mat-icon>
                  <span>{{ isBn() ? 'আবেদন ট্র্যাক করুন' : 'Track Request' }}</span>
                </a>
              </div>
            </div>

            <div class="lg:col-span-6">
              <div id="technology" class="relative rounded-2xl overflow-hidden border border-[#d4af37]/30 bg-[#0c1220] shadow-2xl group">
                <div class="absolute top-3 left-3 z-20 px-2.5 py-1 rounded bg-black/75 backdrop-blur border border-[#d4af37]/35 text-[10px] font-mono text-[#f4dc82] flex items-center gap-1.5">
                  <mat-icon class="!text-xs text-[#d4af37]">engineering</mat-icon>
                  <span>{{ isBn() ? 'বাংলাদেশ সাইট // লাইভ পাইপলাইন স্থাপন' : 'BANGLADESH SITE // LIVE PIPELINE INSTALLATION' }}</span>
                </div>
                <div class="relative aspect-video w-full overflow-hidden flex items-center justify-center bg-black">
                  <img
                    src="/src/assets/images/bd_hero_pipeline_1797953647198.jpg"
                    alt="Bangladeshi plumber fitting uPVC and CPVC water supply pipe manifold on brick masonry wall"
                    referrerPolicy="no-referrer"
                    class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                  <div class="absolute inset-0 bg-gradient-to-t from-[#050811]/90 via-transparent to-transparent"></div>
                  <div class="absolute inset-0 flex items-center justify-center">
                    <button type="button" (click)="toggleVideoModal()" class="w-16 h-16 rounded-full bg-[#d4af37]/90 hover:bg-[#d4af37] text-slate-950 flex items-center justify-center shadow-2xl transition-transform hover:scale-110" aria-label="Play technology overview">
                      <mat-icon class="!text-3xl ml-1">play_arrow</mat-icon>
                    </button>
                  </div>
                </div>
                <div class="p-4 bg-[#0c1628] border-t border-[#d4af37]/20 flex items-center justify-between text-xs text-slate-300">
                  <span>{{ isBn() ? 'অভিজ্ঞ বাংলাদেশি প্লাম্বার · uPVC, CPVC ও প্রেশার টেস্টিং' : 'Certified Plumbers · uPVC, CPVC & Pressure Testing' }}</span>
                  <span class="font-mono text-[#f4dc82]">ISO 9001 Standard</span>
                </div>
              </div>
            </div>
          </div>

          <!-- 4-Column Luxury Stats Strip -->
          <div class="mt-12 grid grid-cols-2 lg:grid-cols-4 border border-[#d4af37]/20 rounded-2xl bg-[#0c1220]/95 divide-y lg:divide-y-0 lg:divide-x divide-[#d4af37]/15 shadow-xl">
            <div class="p-4 sm:p-5 space-y-1">
              <p class="text-xl sm:text-2xl font-extrabold text-[#f4dc82] font-mono tabular-nums">{{ isBn() ? '১২+' : '12+' }}</p>
              <p class="text-xs font-semibold text-slate-100">{{ isBn() ? 'বিশেষায়িত প্লাম্বিং বিভাগ' : 'Specialized Disciplines' }}</p>
              <p class="text-[11px] text-slate-400">{{ isBn() ? 'সম্পূর্ণ হাইড্রোলিক ও স্যানিটারি সমাধান' : 'Complete hydraulic solutions' }}</p>
            </div>
            <div class="p-4 sm:p-5 space-y-1">
              <p class="text-xl sm:text-2xl font-extrabold text-[#f4dc82] font-mono tabular-nums">{{ isBn() ? '০ লিক' : '0 Leak' }}</p>
              <p class="text-xs font-semibold text-slate-100">{{ isBn() ? 'প্রেশার টেস্ট গ্যারান্টি' : 'Hydrostatic Guarantee' }}</p>
              <p class="text-[11px] text-slate-400">{{ isBn() ? 'হস্তান্তরের আগে বার-প্রেশার পরীক্ষা' : 'Rigorous bar-pressure trials' }}</p>
            </div>
            <div class="p-4 sm:p-5 space-y-1">
              <p class="text-xl sm:text-2xl font-extrabold text-[#f4dc82] font-mono tabular-nums">A4 QR</p>
              <p class="text-xs font-semibold text-slate-100">{{ isBn() ? 'প্রত্যয়িত ও ডিজিটাল নথি' : 'Verified Secure Documents' }}</p>
              <p class="text-[11px] text-slate-400">{{ isBn() ? 'ম্যাপ, কল ও সত্যতা যাচাই QR কোড' : 'Maps, Call & authenticity QR verification' }}</p>
            </div>
            <div class="p-4 sm:p-5 space-y-1">
              <p class="text-xl sm:text-2xl font-extrabold text-[#f4dc82] font-mono tabular-nums">{{ isBn() ? '২৪/৭' : '24/7' }}</p>
              <p class="text-xs font-semibold text-slate-100">{{ isBn() ? 'জরুরি মেরামত ও সেবা' : 'Emergency Maintenance' }}</p>
              <p class="text-[11px] text-slate-400">{{ isBn() ? 'ফরিদপুর ও সারা বাংলাদেশে দ্রুত টিম প্রেরণ' : 'Rapid dispatch across Bangladesh' }}</p>
            </div>
          </div>
        </section>

        <!-- Asymmetric Bento Services Grid -->
        <section id="services" class="max-w-6xl mx-auto px-4 sm:px-6 py-14 border-t border-[#d4af37]/15 space-y-8">
          <div class="flex flex-wrap items-end justify-between gap-4">
            <div class="space-y-2 max-w-2xl">
              <p class="text-xs font-semibold text-[#f4dc82]">{{ isBn() ? 'মাঠপর্যায়ের কারিগরি দক্ষতা · বাংলাদেশের ভবন নির্মাণে' : 'Engineering Portfolio · Field Proven Workmanship' }}</p>
              <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-100 tracking-tight" style="text-wrap: balance;">
                {{ isBn() ? 'প্লাম্বিং, স্যানিটারি ও ওয়াশরুম ফিটিংস সেবাসমূহ' : 'Plumbing, Sanitary & Washroom Fit-Out Services' }}
              </h2>
            </div>
            <a href="#contact" class="text-xs font-semibold text-[#f4dc82] hover:underline underline-offset-4 whitespace-nowrap">
              {{ isBn() ? 'বিস্তারিত দরপত্র নিন →' : 'Request custom estimate →' }}
            </a>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
            <!-- Card 01 -->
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
                  <p class="text-xs font-mono text-[#f4dc82]">{{ isBn() ? '০১. ওয়াশরুম কনসিল্ড পাইপলাইন' : '01. CONCEALED PIPING' }}</p>
                  <h3 class="text-lg font-bold text-slate-100">{{ isBn() ? 'ওয়াশরুম কনসিল্ড CPVC, PPR ও uPVC ওয়্যারিং' : 'Washroom Concealed CPVC, PPR & uPVC Piping' }}</h3>
                  <p class="text-xs text-slate-300/85 leading-relaxed">
                    {{ isBn()
                      ? 'ইটের দেয়াল কেটে নিখুঁত কনসিল্ড গরম ও ঠান্ডা পানির লাইন, শাওয়ার ডাইভার্টার, ব্রাস স্টপ কক ও রাইজার নেটওয়ার্ক স্থাপন।'
                      : 'Precision masonry wall chasing for hot/cold PPR and CPVC concealed water supply, diverter mixers, and pressure-tested risers.' }}
                  </p>
                </div>
                <span class="text-[11px] text-slate-400">{{ isBn() ? 'আবাসিক ফ্ল্যাট · বহুতল বাণিজ্যিক ভবন' : 'Residential Flats · Multi-Story Towers' }}</span>
              </div>
            </article>

            <!-- Card 02 -->
            <article class="se-card-hover overflow-hidden flex flex-col">
              <div class="h-48 relative bg-[#0c1220] overflow-hidden">
                <img
                  src="/src/assets/images/bd_basin_fitting_1797953645584.jpg"
                  alt="Bangladeshi sanitary plumber installing ceramic washbasin and chrome pillar tap"
                  referrerPolicy="no-referrer"
                  class="w-full h-full object-cover" />
              </div>
              <div class="p-5 space-y-2 flex-1">
                <p class="text-xs font-mono text-[#f4dc82]">{{ isBn() ? '০২. বেসিন ও ট্যাপ ফিটিংস' : '02. BASIN & TAP FITTINGS' }}</p>
                <h3 class="text-base font-bold text-slate-100">{{ isBn() ? 'বেসিন, পিলার ট্যাপ ও মিক্সার সংযোজন' : 'Washbasin, Pillar Tap & Mixer Fit-Out' }}</h3>
                <p class="text-xs text-slate-300/85 leading-relaxed">
                  {{ isBn()
                    ? 'টাইলসকৃত ওয়াশরুমে ক্যাবিনেট বেসিন, ওয়াল-হাং বেসিন, অ্যাঙ্গেল স্টপ কক এবং ওয়েস্ট কাপলিং নির্ভুলভাবে সংযোজন।'
                    : 'Laser-aligned cabinet basins, pillar cocks, angle valves, and leak-free waste couplings mounted cleanly onto tiled walls.' }}
                </p>
              </div>
            </article>

            <!-- Card 03 -->
            <article class="se-card-hover overflow-hidden flex flex-col">
              <div class="h-48 relative bg-[#0c1220] overflow-hidden">
                <img
                  src="/src/assets/images/bd_commode_fitting_1797953648504.jpg"
                  alt="Bangladeshi plumber installing and sealing one-piece ceramic commode toilet in bathroom"
                  referrerPolicy="no-referrer"
                  class="w-full h-full object-cover" />
              </div>
              <div class="p-5 space-y-2 flex-1">
                <p class="text-xs font-mono text-[#f4dc82]">{{ isBn() ? '০৩. কমোড ও ফিনিশিং' : '03. COMMODE & FINISHING' }}</p>
                <h3 class="text-base font-bold text-slate-100">{{ isBn() ? 'কমোড সেটিং, পুশ শাওয়ার ও সিলিং' : 'Commode, Health Faucet & Waterproof Sealing' }}</h3>
                <p class="text-xs text-slate-300/85 leading-relaxed">
                  {{ isBn()
                    ? 'ওয়ান-পিস ও ওয়াল-হাং কমোড সেট, হেলথ ফসেট, এসএস ফ্লোর গ্র্যাটিং ট্র্যাপ ও সিলিকন ওয়াটারপ্রুফ সিলিং কাজ।'
                    : 'One-piece and wall-hung commodes, health faucets, stainless grating floor traps, and anti-fungal waterproof silicone sealing.' }}
                </p>
              </div>
            </article>

            <!-- Card 04 -->
            <article class="se-card-hover overflow-hidden flex flex-col">
              <div class="h-48 relative bg-[#0c1220] overflow-hidden">
                <img
                  src="/src/assets/images/bd_rooftop_swr_1797953648849.jpg"
                  alt="Bangladeshi plumber fitting 4-inch white SWR drainage pipes on concrete rooftop"
                  referrerPolicy="no-referrer"
                  class="w-full h-full object-cover" />
              </div>
              <div class="p-5 space-y-2 flex-1">
                <p class="text-xs font-mono text-[#f4dc82]">{{ isBn() ? '০৪. ছাদ ও এসডব্লিউআর ড্রেনেজ' : '04. ROOFTOP SWR DRAINAGE' }}</p>
                <h3 class="text-base font-bold text-slate-100">{{ isBn() ? '৪ ইঞ্চি SWR ড্রেনেজ ও রেইন ওয়াটার' : '4-Inch SWR Drainage & Roof Risers' }}</h3>
                <p class="text-xs text-slate-300/85 leading-relaxed">
                  {{ isBn()
                    ? 'ছাদ ও বহির্দেয়ালে ভারী মানের ৪ ইঞ্চি ও ২ ইঞ্চি এসডব্লিউআর ময়লা পানি এবং বৃষ্টির পানির নিষ্কাশন পাইপলাইন।'
                    : 'Heavy-duty 4-inch and 2-inch SWR soil, waste, and rainwater downspouts with calibrated gradient slopes.' }}
                </p>
              </div>
            </article>

            <!-- Card 05 -->
            <article class="se-card-hover overflow-hidden flex flex-col">
              <div class="h-48 relative bg-[#0c1220] overflow-hidden">
                <img
                  src="/src/assets/images/bd_pump_testing_1797953647769.jpg"
                  alt="Bangladeshi plumbing technician testing booster pump pressure gauge and 2000L overhead water tank"
                  referrerPolicy="no-referrer"
                  class="w-full h-full object-cover" />
              </div>
              <div class="p-5 space-y-2 flex-1">
                <p class="text-xs font-mono text-[#f4dc82]">{{ isBn() ? '০৫. পাম্প, ট্যাংক ও প্রেশার টেস্ট' : '05. PUMP & PRESSURE TEST' }}</p>
                <h3 class="text-base font-bold text-slate-100">{{ isBn() ? 'বুস্টার পাম্প, ওভারহেড ট্যাংক ও টেস্ট' : 'Booster Pump, Water Tank & Pressure Check' }}</h3>
                <p class="text-xs text-slate-300/85 leading-relaxed">
                  {{ isBn()
                    ? 'বুস্টার পাম্প, ওভারহেড ট্যাংক, অটো লেভেল কন্ট্রোলার ও ডিজিটাল/অ্যানালগ হাইড্রোস্ট্যাটিক লিক টেস্টিং সেবা।'
                    : 'Automated rooftop tanks, booster pumps, float switches, and documented hydrostatic bar-pressure trials.' }}
                </p>
              </div>
            </article>
          </div>
        </section>

        <!-- Authentic Bangladesh Site Work Gallery -->
        <section id="gallery" class="max-w-6xl mx-auto px-4 sm:px-6 py-14 border-t border-[#d4af37]/15 space-y-7">
          <div class="flex flex-wrap items-end justify-between gap-4">
            <div class="space-y-1.5">
              <p class="text-xs font-semibold text-[#f4dc82]">{{ isBn() ? 'বাংলাদেশের সাইটে আমাদের বাস্তব কাজের চিত্র' : 'Authentic Bangladesh Site Documentation' }}</p>
              <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-100 tracking-tight">
                {{ isBn() ? 'মাঠপর্যায়ের কাজের পরিবেশ ও ফিনিশিং গ্যালারি' : 'Live Site Environment & Workmanship Gallery' }}
              </h2>
            </div>
            <span class="text-xs text-slate-400">{{ isBn() ? 'ছবিতে ক্লিক করে বড় আকারে দেখুন' : 'Click any photo to inspect full size' }}</span>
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
                    {{ isBn() ? photo.tagBn : photo.tagEn }}
                  </span>
                </div>
                <div class="p-4 space-y-1">
                  <h3 class="text-sm font-bold text-slate-100 group-hover:text-[#f4dc82] transition-colors">{{ isBn() ? photo.titleBn : photo.titleEn }}</h3>
                  <p class="text-xs text-slate-400 leading-snug">{{ isBn() ? photo.captionBn : photo.captionEn }}</p>
                </div>
              </button>
            }
          </div>
        </section>

        <!-- Process & Testimonials -->
        <section id="process" class="max-w-6xl mx-auto px-4 sm:px-6 py-14 border-t border-[#d4af37]/15 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div class="lg:col-span-5 space-y-5">
            <div class="space-y-1.5">
              <p class="text-xs font-semibold text-[#f4dc82]">{{ isBn() ? 'কাজের ধাপসমূহ' : 'Execution Workflow' }}</p>
              <h2 class="text-2xl font-extrabold text-slate-100 tracking-tight">{{ isBn() ? 'আমাদের সুশৃঙ্খল কর্মপদ্ধতি' : 'Our Precision Steps' }}</h2>
            </div>
            <div class="space-y-3">
              @for (step of workflow; track step.numEn) {
                <div class="se-card p-4 flex gap-3.5 items-start">
                  <span class="font-mono text-xs font-bold text-[#f4dc82] pt-0.5 shrink-0">{{ isBn() ? step.numBn : step.numEn }}</span>
                  <div class="space-y-1">
                    <h3 class="text-sm font-bold text-slate-100">{{ isBn() ? step.titleBn : step.titleEn }}</h3>
                    <p class="text-xs text-slate-400 leading-relaxed">{{ isBn() ? step.descBn : step.descEn }}</p>
                  </div>
                </div>
              }
            </div>
          </div>

          <div id="testimonials" class="lg:col-span-7 space-y-5">
            <div class="space-y-1.5">
              <p class="text-xs font-semibold text-[#f4dc82]">{{ isBn() ? 'গ্রাহক মতামত' : 'Verified Reviews' }}</p>
              <h2 class="text-2xl font-extrabold text-slate-100 tracking-tight">{{ isBn() ? 'প্রকৌশলী ও ভবন মালিকদের আস্থা' : 'Trusted by Developers & Architects' }}</h2>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              @for (rev of testimonials; track rev.nameEn) {
                <blockquote class="se-card p-5 flex flex-col justify-between space-y-4">
                  <p class="text-xs sm:text-sm text-slate-300 leading-relaxed">“{{ isBn() ? rev.quoteBn : rev.quoteEn }}”</p>
                  <footer class="pt-3 border-t border-[#d4af37]/15 space-y-0.5">
                    <p class="text-xs font-bold text-slate-100">{{ isBn() ? rev.nameBn : rev.nameEn }}</p>
                    <p class="text-[11px] text-slate-400">{{ isBn() ? rev.roleBn : rev.roleEn }} <span aria-hidden="true">·</span> {{ isBn() ? rev.projectBn : rev.projectEn }}</p>
                  </footer>
                </blockquote>
              }
            </div>
          </div>
        </section>

        <!-- Contact, Booking & Live Service Request Tracker Section -->
        <section id="contact" class="max-w-6xl mx-auto px-4 sm:px-6 py-14 border-t border-[#d4af37]/15 space-y-10">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div class="lg:col-span-5 space-y-5">
              <div class="space-y-2">
                <p class="text-xs font-semibold text-[#f4dc82]">{{ isBn() ? 'সরাসরি ডিসপ্যাচ ডেস্ক' : 'Direct Dispatch Desk' }}</p>
                <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-100 tracking-tight" style="text-wrap: balance;">
                  {{ isBn() ? 'সাইট পরিদর্শন অথবা কাজের কোটেশন বুক করুন' : 'Book Site Inspection or Request Quotation' }}
                </h2>
                <p class="text-sm text-slate-400 leading-relaxed">
                  {{ isBn()
                    ? 'আপনার প্রকল্প বা মেরামতের তথ্য জমা দিলে একটি অনন্য ট্র্যাকিং নম্বর পাবেন এবং আমাদের টিম দ্রুত যোগাযোগ করবে।'
                    : 'Submit project details to receive an itemized cost estimate and a live tracking number.' }}
                </p>
              </div>

              <div class="se-card p-5 space-y-3 text-xs text-slate-300">
                <div class="flex items-start gap-3">
                  <mat-icon class="text-[#d4af37] !text-lg shrink-0">person</mat-icon>
                  <div>
                    <p class="font-bold text-slate-100">{{ isBn() ? 'মোঃ সোহেল রানা' : 'Md. Sohel Rana' }}</p>
                    <p class="text-[11px] text-[#f4dc82]">{{ isBn() ? 'প্রোপাইটার · মেসার্স সোহেল এন্টারপ্রাইজ' : 'Proprietor · SOHEL ENTERPRISE' }}</p>
                  </div>
                </div>
                <div class="flex items-start gap-3">
                  <mat-icon class="text-[#d4af37] !text-lg shrink-0">location_on</mat-icon>
                  <span>{{ isBn() ? 'ফরিদপুর সদর উপজেলা, ফরিদপুর, বাংলাদেশ' : 'Faridpur Sadar Upazila, Faridpur, Bangladesh' }}</span>
                </div>
                <div class="flex items-center gap-3 font-mono">
                  <mat-icon class="text-[#d4af37] !text-lg shrink-0">call</mat-icon>
                  <a href="tel:+8801721645608" class="hover:text-[#f4dc82] transition-colors">{{ isBn() ? bnDigits('+880 1721-645608') : '+880 1721-645608' }}</a>
                </div>
                <div class="flex items-center gap-3">
                  <mat-icon class="text-[#d4af37] !text-lg shrink-0">mail</mat-icon>
                  <a href="mailto:connect.info@gmail.com" class="hover:text-[#f4dc82] transition-colors">connect.info&#64;gmail.com</a>
                </div>
                <div class="pt-2 border-t border-[#d4af37]/15">
                  <a routerLink="/card" class="w-full se-btn-secondary py-2.5 text-xs">
                    <mat-icon class="!text-base text-[#f4dc82]">badge</mat-icon>
                    <span>{{ isBn() ? 'ডিজিটাল বিজনেস কার্ড ও QR সেভ করুন' : 'View Digital Business Card & QR' }}</span>
                  </a>
                </div>
              </div>
            </div>

            <div class="lg:col-span-7 se-card p-6 sm:p-7 space-y-4">
              @if (trackingNo(); as ref) {
                <div class="rounded-xl border border-emerald-400/35 bg-emerald-500/10 p-6 space-y-3 text-center">
                  <mat-icon class="text-emerald-400 !text-4xl">verified</mat-icon>
                  <h3 class="text-base font-bold text-slate-100">{{ isBn() ? 'আপনার অনুরোধ সফলভাবে গৃহীত হয়েছে!' : 'Service Request Logged' }}</h3>
                  <p class="text-xs text-slate-300">
                    {{ isBn() ? 'ট্র্যাকিং নম্বর:' : 'Tracking Number:' }} <strong class="font-mono text-white text-sm">{{ ref }}</strong>
                  </p>
                  <p class="text-xs text-slate-400">{{ isBn() ? 'আমাদের প্রকৌশলী/টিম লিডার শীঘ্রই আপনার সাথে যোগাযোগ করবেন।' : 'Our engineering lead will contact you shortly.' }}</p>
                  <div class="flex flex-wrap justify-center gap-2 pt-2">
                    <button type="button" (click)="jumpAndTrack(ref)" class="se-btn-primary text-xs">
                      <mat-icon class="!text-sm">track_changes</mat-icon>
                      <span>{{ isBn() ? 'লাইভ অবস্থা দেখুন' : 'Check Live Status' }}</span>
                    </button>
                    <button type="button" (click)="trackingNo.set(null)" class="se-btn-secondary text-xs">
                      {{ isBn() ? 'আরেকটি আবেদন পাঠান' : 'Submit Another Inquiry' }}
                    </button>
                  </div>
                </div>
              } @else {
                <form (ngSubmit)="submit()" class="space-y-4">
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                    <div>
                      <label for="pub-name" class="text-slate-300 font-semibold block mb-1">{{ isBn() ? 'পূর্ণ নাম *' : 'Full Name *' }}</label>
                      <input id="pub-name" name="customerName" type="text" [(ngModel)]="form.customerName" class="se-input" [placeholder]="isBn() ? 'আপনার নাম লিখুন' : 'Full name'" required />
                    </div>
                    <div>
                      <label for="pub-phone" class="text-slate-300 font-semibold block mb-1">{{ isBn() ? 'মুঠোফোন নম্বর *' : 'Mobile Number *' }}</label>
                      <input id="pub-phone" name="mobileNumber" type="tel" [(ngModel)]="form.mobileNumber" class="se-input font-mono" placeholder="01XXXXXXXXX" required />
                    </div>
                    <div>
                      <label for="pub-type" class="text-slate-300 font-semibold block mb-1">{{ isBn() ? 'আবেদনের ধরন' : 'Request Type' }}</label>
                      <select id="pub-type" name="requestType" [(ngModel)]="form.requestType" class="se-input">
                        <option value="quote">{{ isBn() ? 'প্রকল্প কোটেশন / নতুন কাজ' : 'Project Quotation' }}</option>
                        <option value="issue">{{ isBn() ? 'মেরামত / জরুরি রক্ষণাবেক্ষণ' : 'Repair / Maintenance' }}</option>
                      </select>
                    </div>
                    <div>
                      <label for="pub-urgency" class="text-slate-300 font-semibold block mb-1">{{ isBn() ? 'জরুরি মাত্রা' : 'Priority' }}</label>
                      <select id="pub-urgency" name="urgency" [(ngModel)]="form.urgency" class="se-input">
                        <option value="normal">{{ isBn() ? 'সাধারণ পরিদর্শন' : 'Standard Inspection' }}</option>
                        <option value="urgent">{{ isBn() ? 'জরুরি (২৪ ঘণ্টার মধ্যে)' : 'Urgent (Within 24h)' }}</option>
                        <option value="emergency">{{ isBn() ? 'অতি জরুরি লিক মেরামত' : 'Emergency Leak' }}</option>
                      </select>
                    </div>
                    <div class="sm:col-span-2">
                      <label for="pub-cat" class="text-slate-300 font-semibold block mb-1">{{ isBn() ? 'সেবার বিভাগ' : 'Service Category' }}</label>
                      <select id="pub-cat" name="serviceCategory" [(ngModel)]="form.serviceCategory" class="se-input">
                        @for (cat of serviceCategories; track cat.value) {
                          <option [value]="cat.value">{{ isBn() ? cat.bn : cat.en }}</option>
                        }
                      </select>
                    </div>
                    <div class="sm:col-span-2">
                      <label for="pub-addr" class="text-slate-300 font-semibold block mb-1">{{ isBn() ? 'কাজের সাইট ঠিকানা' : 'Site Address' }}</label>
                      <input id="pub-addr" name="address" type="text" [(ngModel)]="form.address" class="se-input" [placeholder]="isBn() ? 'বাড়ি, রোড, এলাকা, ফরিদপুর / ঢাকা' : 'House, road, block, Faridpur / Dhaka'" />
                    </div>
                    <div class="sm:col-span-2">
                      <label for="pub-desc" class="text-slate-300 font-semibold block mb-1">{{ isBn() ? 'কাজের বিবরণ বা সমস্যা *' : 'Project Scope / Issue *' }}</label>
                      <textarea id="pub-desc" name="description" rows="3" [(ngModel)]="form.description" class="se-input" [placeholder]="isBn() ? 'প্লাম্বিং বা স্যানিটারি কাজের বিস্তারিত লিখুন...' : 'Describe the plumbing work or issue...'" required></textarea>
                    </div>
                  </div>
                  @if (errorMsg(); as err) {
                    <div class="rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">{{ err }}</div>
                  }
                  <button type="submit" [disabled]="submitting()" class="w-full se-btn-primary py-3">
                    {{ submitting() ? (isBn() ? 'অনুরোধ পাঠানো হচ্ছে...' : 'Submitting Request...') : (isBn() ? 'সেবা অনুরোধ পাঠান' : 'Submit Service Request') }}
                  </button>
                </form>
              }
            </div>
          </div>

          <!-- Live Client Service Request Status Tracker -->
          <div id="tracker" class="se-card p-6 sm:p-7 border-[#d4af37]/30 space-y-5">
            <div class="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p class="text-xs font-semibold text-[#f4dc82] flex items-center gap-1.5">
                  <mat-icon class="!text-sm">track_changes</mat-icon>
                  <span>{{ isBn() ? 'গ্রাহক লাইভ ট্র্যাকার' : 'Client Live Request Tracker' }}</span>
                </p>
                <h3 class="text-lg sm:text-xl font-extrabold text-slate-100 mt-0.5">
                  {{ isBn() ? 'আপনার সার্ভিস আবেদনের বর্তমান অবস্থা জানুন' : 'Check Your Service Request Status' }}
                </h3>
                <p class="text-xs text-slate-400">
                  {{ isBn() ? 'বুকিংয়ের সময় পাওয়া ট্র্যাকিং নম্বর (যেমন: SE-123456) দিয়ে তাৎক্ষণিক আপডেট দেখুন।' : 'Enter your tracking number (e.g. SE-123456) to view live progress.' }}
                </p>
              </div>
              <form (ngSubmit)="trackRequest()" class="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full sm:w-auto">
                <input
                  type="text"
                  name="trackQuery"
                  [(ngModel)]="trackQuery"
                  placeholder="SE-123456"
                  class="se-input font-mono text-xs sm:w-48 uppercase"
                  aria-label="Tracking Number" />
                <button type="submit" [disabled]="trackingLoading()" class="se-btn-primary text-xs py-2.5 px-4 whitespace-nowrap">
                  <mat-icon class="!text-base">{{ trackingLoading() ? 'hourglass_top' : 'search' }}</mat-icon>
                  <span>{{ trackingLoading() ? (isBn() ? 'খোঁজা হচ্ছে...' : 'Checking...') : (isBn() ? 'অবস্থা দেখুন' : 'Track Status') }}</span>
                </button>
              </form>
            </div>

            @if (trackSearched()) {
              @if (trackedResult(); as res) {
                <div class="rounded-xl bg-[#080e1a] border border-[#d4af37]/25 p-4 space-y-4">
                  <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[#d4af37]/15 pb-3">
                    <div>
                      <p class="text-[11px] font-mono text-[#f4dc82]">{{ res.trackingNumber }}</p>
                      <h4 class="text-sm font-bold text-slate-100">{{ res.serviceCategory }}</h4>
                    </div>
                    <span
                      class="px-3 py-1 rounded-lg text-xs font-bold border"
                      [class]="statusBadgeClass(res.status)">
                      {{ isBn() ? bnStatusLabel(res.status) : res.status }}
                    </span>
                  </div>

                  <!-- 4-step live progress bar -->
                  @let activeIdx = statusStepIndex(res.status);
                  <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                    @for (stage of trackerStages; track stage.key; let i = $index) {
                      <div
                        class="rounded-lg border px-3 py-2 flex items-center gap-2"
                        [class]="res.status === 'Cancelled'
                          ? 'border-rose-500/25 bg-rose-500/5 text-slate-400'
                          : i <= activeIdx
                            ? 'border-emerald-400/40 bg-emerald-500/12 text-emerald-200 font-semibold'
                            : 'border-[#d4af37]/12 bg-[#050811]/60 text-slate-500'">
                        <mat-icon class="!text-base shrink-0">{{ i <= activeIdx && res.status !== 'Cancelled' ? 'check_circle' : 'radio_button_unchecked' }}</mat-icon>
                        <span>{{ isBn() ? stage.bn : stage.en }}</span>
                      </div>
                    }
                  </div>

                  <div class="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300 pt-1">
                    <div>
                      <span class="text-slate-400">{{ isBn() ? 'দায়িত্বপ্রাপ্ত টেকনিশিয়ান / সুপারভাইজার:' : 'Assigned Lead:' }}</span>
                      <strong class="text-slate-100 ml-1">{{ res.assignedTechnician || (isBn() ? 'শীঘ্রই নির্ধারিত হবে' : 'Assigning shortly') }}</strong>
                    </div>
                    <div class="font-mono text-[11px] text-slate-400">
                      {{ isBn() ? 'সর্বশেষ আপডেট:' : 'Last Updated:' }} {{ res.updatedDate }}
                    </div>
                  </div>
                </div>
              } @else {
                <div class="rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
                  {{ isBn() ? 'দুঃখিত, এই ট্র্যাকিং নম্বরের কোনো আবেদন পাওয়া যায়নি। নম্বরটি যাচাই করে আবার চেষ্টা করুন।' : 'No matching service request found for that tracking number. Please verify and try again.' }}
                </div>
              }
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
                <span>{{ isBn() ? 'মেসার্স সোহেল এন্টারপ্রাইজ — সাইট পাইপলাইন ও প্রেশার টেস্টিং' : 'SOHEL ENTERPRISE — Site Pipeline & Hydrostatic Pressure Testing' }}</span>
              </h3>
              <button type="button" (click)="showVideoModal.set(false)" class="text-slate-400 hover:text-white" aria-label="Close modal">
                <mat-icon>close</mat-icon>
              </button>
            </div>
            <div class="aspect-video w-full rounded-xl overflow-hidden bg-black relative flex items-center justify-center border border-[#d4af37]/30">
              <img src="/src/assets/images/bd_pump_testing_1797953647769.jpg" alt="Booster pump and pressure testing on Bangladesh building roof" referrerPolicy="no-referrer" class="w-full h-full object-cover" />
              <div class="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent flex items-end p-6">
                <div class="space-y-1">
                  <p class="text-sm font-bold text-white">{{ isBn() ? 'হাইড্রোস্ট্যাটিক প্রেশার টেস্টিং ও পাম্প স্টেশন' : 'Hydrostatic Pressure Testing & Pump Station' }}</p>
                  <p class="text-xs text-slate-300">
                    {{ isBn()
                      ? 'প্রতিটি ওয়াশরুম কনসিল্ড লাইন ও বুস্টার পাম্প ডেলিভারির আগে প্রেশার মিটার দিয়ে লিক-মুক্ত নিশ্চিত করা হয়।'
                      : 'Every concealed washroom line and rooftop booster manifold is pressure-gauged before handover.' }}
                  </p>
                </div>
              </div>
            </div>
            <div class="flex justify-end">
              <button type="button" (click)="showVideoModal.set(false)" class="se-btn-secondary text-xs py-2 px-4">{{ isBn() ? 'বন্ধ করুন' : 'Close Preview' }}</button>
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
                <p class="text-[10px] font-bold text-[#f4dc82]">{{ isBn() ? photo.tagBn : photo.tagEn }}</p>
                <h3 class="text-base font-bold text-slate-100">{{ isBn() ? photo.titleBn : photo.titleEn }}</h3>
              </div>
              <button type="button" (click)="selectedPhoto.set(null)" class="text-slate-400 hover:text-white p-1" aria-label="Close photo">
                <mat-icon>close</mat-icon>
              </button>
            </div>
            <div class="rounded-xl overflow-hidden bg-black border border-[#d4af37]/25 max-h-[70vh] flex items-center justify-center">
              <img [src]="photo.src" [alt]="photo.alt" referrerPolicy="no-referrer" class="w-full h-full max-h-[68vh] object-contain" />
            </div>
            <p class="text-xs text-slate-300">{{ isBn() ? photo.captionBn : photo.captionEn }}</p>
          </div>
        </div>
      }

      <!-- Quiet Footer -->
      <footer class="border-t border-[#d4af37]/15 bg-[#03050a] py-8 px-4 sm:px-6">
        <div class="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <app-brand-logo [size]="32" [subtitle]="isBn() ? 'মেসার্স সোহেল এন্টারপ্রাইজ · ফরিদপুর' : 'SOHEL ENTERPRISE · Faridpur, Bangladesh'" />
          <div class="flex flex-wrap items-center gap-5">
            <a href="#technology" class="hover:text-[#f4dc82] transition-colors">{{ isBn() ? 'প্রযুক্তি' : 'Technology' }}</a>
            <a href="#services" class="hover:text-[#f4dc82] transition-colors">{{ isBn() ? 'সেবাসমূহ' : 'Services' }}</a>
            <a href="#tracker" class="hover:text-[#f4dc82] transition-colors">{{ isBn() ? 'ট্র্যাকিং' : 'Tracker' }}</a>
            <a routerLink="/card" class="hover:text-[#f4dc82] transition-colors">{{ isBn() ? 'ভিজিটিং কার্ড' : 'Digital Card' }}</a>
            <a routerLink="/verify" class="hover:text-[#f4dc82] transition-colors">{{ isBn() ? 'নথি যাচাই' : 'Verify Document' }}</a>
            <a routerLink="/admin" class="text-[#f4dc82] font-semibold hover:underline transition-colors">{{ isBn() ? 'অ্যাডমিন ড্যাশবোর্ড লগইন' : 'Admin Login' }}</a>
            <a href="#contact" class="hover:text-[#f4dc82] transition-colors">{{ isBn() ? 'যোগাযোগ' : 'Contact' }}</a>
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
  protected readonly lang = signal<'bn' | 'en'>('bn');
  protected readonly isBn = computed(() => this.lang() === 'bn');
  protected readonly submitting = signal(false);
  protected readonly trackingNo = signal<string | null>(null);
  protected readonly errorMsg = signal<string | null>(null);
  protected readonly showVideoModal = signal(false);
  protected readonly selectedPhoto = signal<{
    src: string; alt: string; tagBn: string; tagEn: string; titleBn: string; titleEn: string; captionBn: string; captionEn: string;
  } | null>(null);

  // Public Live Request Status Tracker
  protected trackQuery = '';
  protected readonly trackingLoading = signal(false);
  protected readonly trackSearched = signal(false);
  protected readonly trackedResult = signal<ErpPublicRequestStatus | null>(null);

  protected readonly trackerStages = [
    { key: 'Pending', bn: 'আবেদন গৃহীত', en: 'Pending Review' },
    { key: 'Contacted', bn: 'যোগাযোগ সম্পন্ন', en: 'Contacted' },
    { key: 'In Progress', bn: 'কাজ চলমান', en: 'In Progress' },
    { key: 'Resolved', bn: 'সম্পন্ন হয়েছে', en: 'Resolved' },
  ];

  protected readonly fieldGallery = [
    {
      src: '/src/assets/images/bd_hero_pipeline_1797953647198.jpg',
      alt: 'Bangladeshi plumber fitting white PVC and CPVC pipe lines along brick wall',
      tagBn: 'বহির্দেয়াল ও রাইজার লাইন',
      tagEn: 'Exterior Riser Lines',
      titleBn: 'ইটের দেয়ালে ইউপিভিসি ও সিপিভিসি পাইপলাইন স্থাপন',
      titleEn: 'uPVC & CPVC Main Water Line Installation',
      captionBn: 'নির্মাণাধীন ভবনের ইটের দেয়ালে স্পিরিট লেভেল ও পাইপ রেঞ্জ দিয়ে নির্ভুল মেইন ওয়াটার সাপ্লাই লাইন সংযোজন।',
      captionEn: 'Spirit-leveled exterior supply risers fitted onto brick masonry walls under strict alignment.',
    },
    {
      src: '/src/assets/images/bd_washroom_piping_1797953645246.jpg',
      alt: 'Bangladeshi plumber installing concealed washroom pipes and shower mixer diverter inside brick washroom',
      tagBn: 'ওয়াশরুম কনসিল্ড ওয়্যারিং',
      tagEn: 'Washroom Concealed Piping',
      titleBn: 'বাথরুমের ভেতরে কনসিল্ড পাইপ ও মিক্সার ডাইভার্টার',
      titleEn: 'Concealed Hot/Cold Piping & Diverter Fitting',
      captionBn: 'দেয়াল কেটে গরম-ঠান্ডা পানির পিপিআর ও সিপিভিসি কনসিল্ড লাইন এবং ব্রাস কনসিল্ড ভালভ সেটিং।',
      captionEn: 'Concealed PPR/CPVC hot & cold water distribution with brass stop valves and diverters.',
    },
    {
      src: '/src/assets/images/bd_basin_fitting_1797953645584.jpg',
      alt: 'Bangladeshi plumber installing white ceramic washbasin and pillar tap on bathroom tile wall',
      tagBn: 'বেসিন ও ট্যাপ ফিটিংস',
      tagEn: 'Basin & Tap Fittings',
      titleBn: 'ওয়াশরুমে আধুনিক বেসিন ও পিলার ট্যাপ ইনস্টলেশন',
      titleEn: 'Ceramic Washbasin & Chrome Tap Fit-Out',
      captionBn: 'টাইলসকৃত দেয়ালে সিরামিক বেসিন, ক্রোম পিলার ট্যাপ, ফ্লেক্সিবল হোস এবং অ্যাঙ্গেল স্টপ কক লাগানো।',
      captionEn: 'Precision mounting of ceramic washbasins, chrome pillar cocks, and angle valves.',
    },
    {
      src: '/src/assets/images/bd_commode_fitting_1797953648504.jpg',
      alt: 'Bangladeshi plumber fitting white one-piece ceramic commode in bathroom',
      tagBn: 'কমোড ও স্যানিটারি ফিনিশিং',
      tagEn: 'Commode Finishing',
      titleBn: 'টাইলসকৃত বাথরুমে ওয়ান-পিস কমোড সেটিং ও সিলিং',
      titleEn: 'One-Piece Commode & Waterproof Sealing',
      captionBn: 'হাই-গ্রেড ওয়ান-পিস কমোড, হেলথ ফসেট, এসএস ফ্লোর জালি এবং পানিরোধী সিলিকন সিল্যান্ট ফিনিশিং।',
      captionEn: 'Flush-mounted commode installation with health faucet, floor trap, and waterproof silicone finish.',
    },
    {
      src: '/src/assets/images/bd_rooftop_swr_1797953648849.jpg',
      alt: 'Bangladeshi plumber connecting 4-inch SWR pipes on rooftop slab',
      tagBn: 'ছাদ ও ড্রেনেজ পাইপলাইন',
      tagEn: 'Rooftop SWR Drainage',
      titleBn: 'ভবনের ছাদে ৪ ইঞ্চি এসডব্লিউআর ড্রেনেজ লাইন',
      titleEn: '4-Inch Rooftop SWR Drainage Network',
      captionBn: 'ছাদের প্যারাপেট দেয়াল ঘেঁষে সলভেন্ট সিমেন্ট দিয়ে ৪ ইঞ্চি ভারী ড্রেনেজ পাইপ ও ডাউন স্পাউট সংযোগ।',
      captionEn: 'Heavy-duty 4-inch SWR drainage header and parapet rainwater discharge lines.',
    },
    {
      src: '/src/assets/images/bd_pump_testing_1797953647769.jpg',
      alt: 'Bangladeshi technician checking hydrostatic pressure gauge on rooftop booster pump and tank',
      tagBn: 'ট্যাংক ও প্রেশার টেস্টিং',
      tagEn: 'Pump & Pressure Trial',
      titleBn: '২০০০ লিটার ওভারহেড ট্যাংক, পাম্প ও প্রেশার টেস্ট',
      titleEn: 'Overhead Tank, Booster Pump & Pressure Test',
      captionBn: 'ছাদের ট্যাংক ও বুস্টার পাম্পে প্রেশার মিটার বসিয়ে প্রতিটি লাইন সম্পূর্ণ লিক-মুক্ত কি না যাচাই করা হচ্ছে।',
      captionEn: 'Hydrostatic pressure-gauge verification across overhead tanks and booster pump lines.',
    },
  ];

  protected readonly serviceCategories = [
    { value: 'Water Supply Pipelines', bn: 'পানি সরবরাহ পাইপলাইন (Water Supply)', en: 'Water Supply Pipelines' },
    { value: 'Bathroom & Sanitary Fitting', bn: 'বাথরুম ও স্যানিটারি ফিটিংস', en: 'Bathroom & Sanitary Fitting' },
    { value: 'Drainage & Sewerage Systems', bn: 'ড্রেনেজ ও স্যুয়ারেজ সিস্টেম', en: 'Drainage & Sewerage Systems' },
    { value: 'Kitchen Plumbing & RO Lines', bn: 'কিচেন প্লাম্বিং ও আরও লাইন', en: 'Kitchen Plumbing & RO Lines' },
    { value: 'Water Tanks & Booster Pumps', bn: 'ওয়াটার ট্যাংক ও বুস্টার পাম্প', en: 'Water Tanks & Booster Pumps' },
    { value: 'Testing, Commissioning & Repair', bn: 'প্রেশার টেস্টিং ও জরুরি মেরামত', en: 'Testing, Commissioning & Repair' },
  ];

  protected readonly workflow = [
    {
      numBn: '০১.',
      numEn: '01.',
      titleBn: 'সাইট পরিদর্শন ও হাইড্রোলিক নকশা',
      titleEn: 'Hydraulic Survey & Design',
      descBn: 'ভবনের প্রতিটি তলার পানির চাপ ও ফিক্সচারের চাহিদা অনুযায়ী নির্ভুল পাইপলাইন পরিকল্পনা।',
      descEn: 'Precise flow calculations and pressure profiling for risers and fixture branches.',
    },
    {
      numBn: '০২.',
      numEn: '02.',
      titleBn: 'বিস্তারিত এ-৪ কোটেশন ও বাজেট',
      titleEn: 'Itemized Cost Estimation',
      descBn: 'পাইপের গ্রেড, মালামালের তালিকা এবং মজুরির স্বচ্ছ হিসাবসহ QR যুক্ত এ-৪ দরপত্র।',
      descEn: 'Transparent A4 quotations detailing pipe grades, fittings, and labor.',
    },
    {
      numBn: '০৩.',
      numEn: '03.',
      titleBn: 'নিখুঁত স্থাপন ও কনসিল্ড ওয়্যারিং',
      titleEn: 'Precision Installation',
      descBn: 'হিট ফিউশন, সঠিক ঢাল (Gradient) ও পানিরোধী সিলিংসহ দক্ষ কারিগর দ্বারা কাজ সম্পন্ন।',
      descEn: 'Thermal fusion, laser-leveled drainage gradients, and concealed water seals.',
    },
    {
      numBn: '০৪.',
      numEn: '04.',
      titleBn: 'হাইড্রোস্ট্যাটিক প্রেশার টেস্ট ও হস্তান্তর',
      titleEn: 'Hydrostatic Pressure Certification',
      descBn: 'কাজ শেষে প্রেশার মিটার দিয়ে লিক-মুক্ত প্রমাণ করে দাপ্তরিক সনদসহ হস্তান্তর।',
      descEn: 'Rigorous bar-pressure testing and official quality sign-off before handover.',
    },
  ];

  protected readonly testimonials = [
    {
      quoteBn: 'আমাদের ১০ তলা বাণিজ্যিক ভবনের সব বাথরুমে কনসিল্ড পিপিআর লাইন ও স্যানিটারি ফিটিংস কোনো লিক ছাড়াই প্রেশার টেস্টে উত্তীর্ণ হয়েছে।',
      quoteEn: 'Installed all concealed PPR lines and luxury bathroom fittings across our 10-story commercial building with zero leakage on pressure test.',
      nameBn: 'প্রকৌশলী তানভীর আহমেদ',
      nameEn: 'Engr. Tanvir Ahmed',
      roleBn: 'প্রকল্প পরিচালক',
      roleEn: 'Project Director',
      projectBn: 'গুলশান গ্র্যান্ড টাওয়ার',
      projectEn: 'Gulshan Grand Tower',
    },
    {
      quoteBn: 'তাঁদের আইটেমভিত্তিক এ-৪ কোটেশন ও স্বচ্ছ মালামাল হিসাব আমাদের বাজেট নিয়ন্ত্রণে অসাধারণ সাহায্য করেছে।',
      quoteEn: 'Their itemized A4 quotation and transparent material tracking made budgeting straightforward. Exceptional workmanship.',
      nameBn: 'ডাঃ জোবায়ের হোসেন',
      nameEn: 'Dr. Zobair Hossain',
      roleBn: 'ভবন মালিক',
      roleEn: 'Property Owner',
      projectBn: 'ধানমন্ডি লেক ভিউ রেসিডেন্স',
      projectEn: 'Dhanmondi Lake View Residence',
    },
    {
      quoteBn: 'বুস্টার পাম্প ও অটো ট্যাংক কন্ট্রোলার আপগ্রেডের জন্য খুব দ্রুত সাড়া দিয়েছেন এবং নিখুঁত কাজ করেছেন।',
      quoteEn: 'Rapid response for our booster pump automation upgrade. The system runs flawlessly with automated tank control.',
      nameBn: 'নাসরিন সুলতানা',
      nameEn: 'Nasrin Sultana',
      roleBn: 'ফ্যাসিলিটি ম্যানেজার',
      roleEn: 'Facility Manager',
      projectBn: 'উত্তরা হাইটস কমপ্লেক্স',
      projectEn: 'Uttara Heights Complex',
    },
    {
      quoteBn: 'পরিচ্ছন্ন কনসিল্ড ড্রেনেজ ও ওয়াটারপ্রুফ সিলিংয়ের জন্য মেসার্স সোহেল এন্টারপ্রাইজ আমাদের প্রথম পছন্দ।',
      quoteEn: 'Clean concealed drainage gradient work and waterproof testing. Highly reliable plumbing contractors.',
      nameBn: 'স্থপতি আরিফুর রহমান',
      nameEn: 'Arifur Rahman',
      roleBn: 'প্রধান স্থপতি',
      roleEn: 'Chief Architect',
      projectBn: 'বনানী কমার্শিয়াল প্লাজা',
      projectEn: 'Banani Commercial Plaza',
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

  bnDigits(v: string | number): string {
    return toBengaliDigits(v);
  }

  bnStatusLabel(status: string): string {
    const map: Record<string, string> = {
      Pending: 'অপেক্ষমাণ (Pending)',
      Contacted: 'যোগাযোগ হয়েছে',
      'In Progress': 'কাজ চলছে',
      Resolved: 'সম্পন্ন হয়েছে',
      Cancelled: 'বাতিল',
    };
    return map[status] || translateStatusBn(status);
  }

  statusStepIndex(status: string): number {
    if (status === 'Resolved') return 3;
    if (status === 'In Progress') return 2;
    if (status === 'Contacted') return 1;
    if (status === 'Pending') return 0;
    return -1;
  }

  statusBadgeClass(status: string): string {
    if (status === 'Resolved') return 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300';
    if (status === 'In Progress') return 'bg-sky-500/15 border-sky-400/40 text-sky-300';
    if (status === 'Contacted') return 'bg-[#d4af37]/15 border-[#d4af37]/40 text-[#f4dc82]';
    if (status === 'Cancelled') return 'bg-rose-500/15 border-rose-400/40 text-rose-300';
    return 'bg-amber-500/15 border-amber-400/40 text-amber-200';
  }

  toggleVideoModal() {
    this.showVideoModal.set(true);
  }

  async trackRequest() {
    if (!this.trackQuery.trim()) return;
    this.trackingLoading.set(true);
    this.trackSearched.set(false);
    try {
      const res = await this.data.lookupPublicRequestStatus(this.trackQuery);
      this.trackedResult.set(res);
      this.trackSearched.set(true);
    } finally {
      this.trackingLoading.set(false);
    }
  }

  async jumpAndTrack(ref: string) {
    this.trackQuery = ref;
    await this.trackRequest();
    if (typeof document !== 'undefined') {
      document.getElementById('tracker')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  async submit() {
    this.errorMsg.set(null);
    const phone = this.form.mobileNumber.trim();
    if (!this.form.customerName.trim() || phone.length < 8 || !this.form.description.trim()) {
      this.errorMsg.set(
        this.isBn()
          ? 'দয়া করে আপনার নাম, সঠিক মোবাইল নম্বর এবং কাজের বিবরণ দিন।'
          : 'Please enter your name, a valid mobile number, and project details.',
      );
      return;
    }
    this.submitting.set(true);
    try {
      const ref = await this.data.submitPublicServiceRequest(this.form);
      this.trackingNo.set(ref);
      this.trackQuery = ref;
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
      this.errorMsg.set(
        this.isBn()
          ? 'এই মুহূর্তে আবেদন পাঠানো যাচ্ছে না। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।'
          : 'Unable to submit your request right now. Please try again shortly.',
      );
    } finally {
      this.submitting.set(false);
    }
  }
}
