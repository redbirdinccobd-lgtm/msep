import {ChangeDetectionStrategy, Component, signal, computed, inject} from '@angular/core';
import {CommonModule} from '@angular/common';
import {MatIconModule} from '@angular/material/icon';
import {NotificationService} from './notification.service';

export interface ServiceItem {
  id: string;
  titleBn: string;
  titleEn: string;
  category: string;
  icon: string;
  priceRange: string;
  duration: string;
  description: string;
  features: string[];
  popular?: boolean;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-services-grid',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  template: `
    <section id="services-grid-section" class="py-20 px-6 lg:px-12 max-w-6xl mx-auto w-full">
      <!-- Section Header -->
      <div class="text-center max-w-2xl mx-auto space-y-4 mb-12">
        <span class="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-widest text-indigo-700 bg-indigo-50 border border-indigo-200/60 px-3.5 py-1.5 rounded-full">
          <mat-icon class="!text-sm text-indigo-600">handyman</mat-icon>
          সার্ভিস সমূহ (Our Plumbing Services)
        </span>
        <h2 class="text-3xl lg:text-4xl font-black text-indigo-950 tracking-tight leading-tight">
          মেসার্স সোহেল এন্টারপ্রাইজ-এর পেশাদার সার্ভিসসমূহ
        </h2>
        <p class="text-slate-500 text-xs lg:text-sm font-semibold leading-relaxed">
          বাথরুম ফিটিংস, পাইপ মেরামত, পানির মোটর ও গিজার ইন্সটলেশন সহ স্যানিটারি সংক্রান্ত যেকোনো সমস্যার অভিজ্ঞ কারিগর দিয়ে ১০০% বিশ্বস্ত ও দ্রুত সমাধান।
        </p>
      </div>

      <!-- Filter Tabs -->
      <div class="flex flex-wrap items-center justify-center gap-2 mb-10">
        @for (cat of categories; track cat) {
          <button 
            (click)="selectedCategory.set(cat)"
            type="button"
            [class]="'px-4 py-2 rounded-2xl text-xs font-black transition-all duration-200 cursor-pointer border-none shadow-sm ' + 
              (selectedCategory() === cat ? 'bg-indigo-600 text-white shadow-indigo-200 shadow-md' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80')"
          >
            {{ cat }}
          </button>
        }
      </div>

      <!-- Services Icon Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        @for (service of filteredServices(); track service.id) {
          <div class="bg-white rounded-[2.5rem] border border-slate-200/80 p-8 shadow-sm hover:shadow-2xl hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between relative group text-left">
            
            <!-- Popular Badge -->
            @if (service.popular) {
              <div class="absolute -top-3.5 right-8 bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 text-[10px] font-black px-3.5 py-1 rounded-full shadow-md flex items-center gap-1">
                <mat-icon class="!text-xs !w-3.5 !h-3.5">star</mat-icon>
                জনপ্রিয় সার্ভিস
              </div>
            }

            <div class="space-y-5">
              <!-- Top Row: Icon & Category -->
              <div class="flex items-center justify-between">
                <div class="w-14 h-14 bg-indigo-50 border border-indigo-100/80 text-indigo-600 rounded-2xl flex items-center justify-center shadow-inner group-hover:scale-110 group-hover:bg-indigo-600 group-hover:text-white transition-all duration-300">
                  <mat-icon class="!w-8 !h-8 !text-[32px]">{{ service.icon }}</mat-icon>
                </div>
                <span class="text-[10px] font-black uppercase tracking-wider text-slate-500 bg-slate-100 px-3 py-1 rounded-xl">
                  {{ service.category }}
                </span>
              </div>

              <!-- Titles & Description -->
              <div class="space-y-1">
                <h3 class="text-xl font-black text-indigo-950 group-hover:text-indigo-600 transition-colors leading-snug">
                  {{ service.titleBn }}
                </h3>
                <p class="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{{ service.titleEn }}</p>
              </div>

              <p class="text-slate-500 text-xs leading-relaxed font-medium">
                {{ service.description }}
              </p>

              <!-- Feature Bullet points -->
              <div class="space-y-2 pt-3 border-t border-slate-100">
                @for (f of service.features; track f) {
                  <div class="flex items-center gap-2.5">
                    <div class="w-4 h-4 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                      <mat-icon class="!text-[12px] !w-3 !h-3">check</mat-icon>
                    </div>
                    <span class="text-xs font-bold text-slate-600">{{ f }}</span>
                  </div>
                }
              </div>
            </div>

            <!-- Card Footer: Rate, Duration & Action Button -->
            <div class="mt-6 pt-5 border-t border-slate-100 space-y-4">
              <div class="flex items-center justify-between text-xs font-bold">
                <div>
                  <span class="text-[10px] text-slate-400 font-bold uppercase block tracking-wider leading-none mb-1">আনুমানিক মূল্য</span>
                  <span class="text-emerald-700 bg-emerald-50 border border-emerald-200/60 px-2.5 py-1 rounded-lg font-black">
                    {{ service.priceRange }}
                  </span>
                </div>
                <div class="text-right">
                  <span class="text-[10px] text-slate-400 font-bold uppercase block tracking-wider leading-none mb-1">সময়সীমা</span>
                  <span class="text-slate-700 inline-flex items-center gap-1 font-extrabold">
                    <mat-icon class="!text-sm text-indigo-500">schedule</mat-icon>
                    {{ service.duration }}
                  </span>
                </div>
              </div>

              <button 
                (click)="selectService(service)"
                type="button"
                class="w-full bg-indigo-950 hover:bg-indigo-900 text-white font-black py-3 rounded-xl text-xs flex items-center justify-center gap-2 transition-all cursor-pointer border-none shadow-md active:scale-95"
              >
                <mat-icon class="!text-sm text-emerald-400">add_task</mat-icon>
                বুকিং বা কোটেশন চান
              </button>
            </div>

          </div>
        }
      </div>

      <!-- Quick Emergency Callout Footer Banner -->
      <div class="mt-16 bg-gradient-to-br from-indigo-950 via-slate-900 to-indigo-900 text-white rounded-[2.5rem] p-8 lg:p-12 shadow-2xl relative overflow-hidden border border-indigo-900 flex flex-col md:flex-row items-center justify-between gap-8 text-left">
        <div class="space-y-3 max-w-xl">
          <span class="bg-red-500/20 text-red-300 border border-red-500/30 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1">
            <span class="w-2 h-2 rounded-full bg-red-400 animate-ping"></span>
            জরুরি সার্ভিস প্রয়োজন?
          </span>
          <h3 class="text-2xl lg:text-3xl font-black text-white leading-tight">
            যেকোনো পাইপ ফেটে যাওয়া বা ওয়াটার এমার্জেন্সিতে সরাসরি ফোন দিন!
          </h3>
          <p class="text-indigo-200/80 text-xs font-semibold leading-relaxed">
            মেসার্স সোহেল এন্টারপ্রাইজ-এর হটলাইন সপ্তাহের ৭ দিনই খোলা থাকে। ফোন দিলেই পৌঁছে যাবে আমাদের কারিগর টিম।
          </p>
        </div>

        <div class="shrink-0 flex flex-col sm:flex-row gap-4 w-full md:w-auto">
          <a 
            href="tel:01800000000" 
            class="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black px-6 py-4 rounded-2xl shadow-xl shadow-emerald-500/20 text-xs flex items-center justify-center gap-2 transition-all"
          >
            <mat-icon>phone_in_talk</mat-icon>
            কল করুন: ০১৮********
          </a>
          <a 
            href="#request" 
            class="bg-white/10 hover:bg-white/20 text-white border border-white/10 font-bold px-6 py-4 rounded-2xl text-xs flex items-center justify-center gap-2 transition-all"
          >
            <mat-icon>send</mat-icon>
            অনলাইন ফর্ম পূরণ
          </a>
        </div>
      </div>
    </section>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
    }
  `]
})
export class ServicesGridComponent {
  notificationService = inject(NotificationService);

  selectedCategory = signal<string>('সব সেবা');

  categories = [
    'সব সেবা',
    'বাথরুম ফিটিংস',
    'পাইপ মেরামত',
    'পাম্প ও মোটর',
    'ড্রেনেজ ও সিঙ্ক',
    'গিজার ও ওয়াটার হিটার'
  ];

  services = signal<ServiceItem[]>([
    {
      id: 's1',
      titleBn: 'বাথরুম ফিটিংস ও শাওয়ার সেটআপ',
      titleEn: 'Bathroom Fittings & Modern Shower Set',
      category: 'বাথরুম ফিটিংস',
      icon: 'wc',
      priceRange: '৳১,৫০০ - ৳৫,০০০',
      duration: '৩-৬ ঘণ্টা',
      description: 'নতুন হাই কমোড, ওয়াশ বেসিন, মিক্সার টেপ, রেইন শাওয়ার এবং আধুনিক বাথরুম এক্সেসরিজ নিখুঁতভাবে স্থাপন।',
      features: ['কমোড ও ফ্ল্যাশ ট্যাংক ফিটিং', 'শাওয়ার ও বেসিন মিক্সার সেটআপ', 'গন্ধ ও লিক প্রতিরোধক রিং ইনস্টলেশন'],
      popular: true
    },
    {
      id: 's2',
      titleBn: 'পাইপলাইন লিক ও ড্যাম্প মেরামত',
      titleEn: 'Pipeline Leakage & Damp Repairing',
      category: 'পাইপ মেরামত',
      icon: 'water_drop',
      priceRange: '৳৮০০ - ৳৩,০০০',
      duration: '১-৪ ঘণ্টা',
      description: 'দেয়াল ও ছাদের ভেতরের লিক পাইপলাইন সনাক্তকরণ, জয়েন্ট মেরামত এবং কেমিক্যাল ড্যাম্প প্রুফ ট্রিটমেন্ট।',
      features: ['অত্যাধুনিক লিক সনাক্তকরণ', 'পিপিআর / জিআই পাইপ জয়েনিং', 'ওয়াটারপ্রুফ সীল প্রতিস্থাপন'],
      popular: true
    },
    {
      id: 's3',
      titleBn: 'পানির পাম্প ও সাবমার্সিবল মোটর',
      titleEn: 'Water Pump & Submersible Motor Repair',
      category: 'পাম্প ও মোটর',
      icon: 'speed',
      priceRange: '৳১,২০০ - ৳৪,০০০',
      duration: '২-৫ ঘণ্টা',
      description: 'পানির মোটর জ্যাম ছাড়ানো, অটো সুইচ কন্ট্রোলার স্থাপন, ক্যাপাসিটর রিভিশন ও পাইপ ফুট ভালভ রিপ্লেসমেন্ট।',
      features: ['অটো ওয়াটার অন-অফ সেন্সর', 'ফুট ভালভ (Foot Valve) টিউনিং', 'পাম্প লোড ও প্রেসার টেস্ট'],
      popular: false
    },
    {
      id: 's4',
      titleBn: 'গিজার ও ওয়াটার হিটার ইন্সটলেশন',
      titleEn: 'Geyser & Instant Water Heater Setup',
      category: 'গিজার ও ওয়াটার হিটার',
      icon: 'wb_sunny',
      priceRange: '৳১,৮০০ - ৳৩,৫০০',
      duration: '২-৩ ঘণ্টা',
      description: 'বাথরুম বা কিচেনে কমপ্যাক্ট গিজার ও হিটার মাউন্টিং, সেফটি ভালভ সহ হেভি ডিউটি কানেক্টিং পাইপ স্থাপন।',
      features: ['ভারী বোল্ট মাউন্টিং লোড সেফটি', 'মেটাল ও থ্রেড ফিল্টার সীল', 'থার্মোস্ট্যাট ও হিট ট্রায়াল টেস্ট'],
      popular: false
    },
    {
      id: 's5',
      titleBn: 'ড্রেনেজ ও কিচেন সিঙ্ক ক্লিনিং',
      titleEn: 'Drainage & Kitchen Sink Unclogging',
      category: 'ড্রেনেজ ও সিঙ্ক',
      icon: 'cleaning_services',
      priceRange: '৳৫০০ - ৳১,৮০০',
      duration: '১-২ ঘণ্টা',
      description: 'রান্নাঘরের বেসিন ও বাথরুমের ড্রেন পাইপের কঠিন জ্যাম ছাড়ানো এবং মেঝের ওয়েস্ট গ্র্যাটিং পরিবর্তন।',
      features: ['জ্যাম মুক্ত হাই প্রেসার ওয়াটার ফ্ল্যাশ', 'নতুন ট্র্যাপ পাইপ ও স্ট্রেইনার', 'পচা দুর্গন্ধ দূরীকরণ সল্যুশন'],
      popular: true
    },
    {
      id: 's6',
      titleBn: 'ওয়াটার ট্যাংক পরিষ্কার ও সেনিটাইজেশন',
      titleEn: 'Overhead Water Tank Cleaning',
      category: 'ড্রেনেজ ও সিঙ্ক',
      icon: 'sanitizer',
      priceRange: '৳২,০০০ - ৳৫,০০০',
      duration: '৩-৪ ঘণ্টা',
      description: 'ছাদের ওভারহেড পানির ট্যাংক ও ভূগর্ভস্থ রিজার্ভারের ক্ষতিকর শেওলা, কাদা ও আয়রন জীবাণুমুক্তকরণ।',
      features: ['হাই প্রেসার পাম্প ওয়াশিং', 'ক্লোরিন বা সেফ ব্লিচিং ওয়াশ', 'ট্যাংক ড্রেনিং ও ওয়াটার স্যাম্পল টেস্ট'],
      popular: false
    }
  ]);

  filteredServices = computed(() => {
    const cat = this.selectedCategory();
    const list = this.services();
    if (cat === 'সব সেবা') return list;
    return list.filter(s => s.category === cat);
  });

  selectService(service: ServiceItem) {
    this.notificationService.success(`"${service.titleBn}" নির্বাচন করা হয়েছে। অনুগ্রহ করে নিচের ফর্মে আপনার ঠিকানা লিখুন।`);
    const requestSection = document.getElementById('request');
    if (requestSection) {
      requestSection.scrollIntoView({ behavior: 'smooth' });
    }
  }
}
