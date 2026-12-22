import {ChangeDetectionStrategy, Component, signal, computed, inject, OnInit} from '@angular/core';
import {CommonModule} from '@angular/common';
import {MatIconModule} from '@angular/material/icon';
import {ReactiveFormsModule, FormGroup, FormControl, Validators} from '@angular/forms';
import {DataService} from './data.service';
import {NotificationService} from './notification.service';

export interface SanitaryService {
  id: string;
  titleBn: string;
  titleEn: string;
  category: string;
  priceRange: string;
  duration: string;
  icon: string;
  descriptionBn: string;
  features: string[];
  isCustom?: boolean;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-services-list',
  standalone: true,
  imports: [CommonModule, MatIconModule, ReactiveFormsModule],
  template: `
    <div class="space-y-8 animate-in fade-in duration-500">
      <!-- Top Hero Header -->
      <div class="bg-indigo-900 rounded-[2.5rem] p-8 lg:p-12 text-white relative overflow-hidden shadow-xl border border-indigo-950">
        <div class="absolute top-0 right-0 w-80 h-80 bg-indigo-800 rounded-full translate-x-24 -translate-y-24 blur-3xl opacity-50 pointer-events-none"></div>
        <div class="absolute bottom-0 left-0 w-64 h-64 bg-emerald-500 rounded-full -translate-x-20 translate-y-20 blur-3xl opacity-20 pointer-events-none"></div>
        
        <div class="relative z-10 max-w-3xl space-y-4">
          <div class="inline-flex items-center gap-2 bg-white/10 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest text-indigo-200">
            <mat-icon class="!text-xs !w-4 !h-4">plumbing</mat-icon>
            সুপারিশকৃত স্যানিটারি রেটকার্ড ও সেবা তালিকা
          </div>
          <h1 class="text-3xl lg:text-5xl font-black text-white tracking-tight leading-none">
            আমাদের স্যানিটারি সার্ভিস ও প্রাইজ লিস্ট
          </h1>
          <p class="text-indigo-100 text-sm lg:text-base leading-relaxed font-medium">
            মেসার্স সোহেল এন্টারপ্রাইজ-এর পক্ষ থেকে গ্রাহকদের ও সাইট ম্যানেজারদের জন্য পাইপলাইন ইন্সটলেশন, চমৎকার লিক সমাধান, এবং ফিটিং রিফ্লেসমেন্টের স্ট্যান্ডার্ড আনুমানিক প্রাইসিং গাইডলাইন। প্রয়োজন অনুযায়ী নতুন কাস্টম সার্ভিস তৈরি করুন এবং মূল্যমান কাস্টমাইজ করুন।
          </p>
        </div>
      </div>

      <!-- Search, Categories, and Custom Button Row -->
      <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-6 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
        <!-- Live Search Input using Reactive Forms -->
        <div class="relative w-full lg:max-w-md">
          <mat-icon class="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">search</mat-icon>
          <input 
            [formControl]="searchControl"
            type="text" 
            placeholder="সার্ভিস খুঁজুন... (যেমন: পাইপলাইন, লিক, বেসিন, Commode)" 
            class="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white transition-all shadow-sm"
          />
        </div>

        <!-- Filter Categories Tabs -->
        <div class="flex flex-wrap items-center gap-2 overflow-x-auto no-scrollbar">
          @for (cat of categories; track cat.id) {
            <button 
              (click)="selectedCategory.set(cat.id)"
              type="button" 
              class="px-5 py-3 rounded-2xl text-xs font-black transition-all cursor-pointer whitespace-nowrap shadow-sm border"
              [class]="selectedCategory() === cat.id 
                ? 'bg-indigo-950 border-indigo-950 text-white scale-105' 
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-indigo-950'"
            >
              {{ cat.labelBn }}
            </button>
          }
        </div>

        <button 
          (click)="openAddServiceModal()"
          type="button"
          class="flex items-center justify-center gap-2 bg-indigo-600 text-white px-5 py-3.5 rounded-2xl hover:bg-indigo-700 active:scale-95 transition-all font-black text-xs cursor-pointer shadow-md shadow-indigo-100 self-stretch lg:self-auto shrink-0"
        >
          <mat-icon class="!text-sm">add_circle</mat-icon>
          নতুন সার্ভিস যোগ করুন
        </button>
      </div>

      <!-- Services List Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        @for (service of filteredServices(); track service.id) {
          <div class="bg-white rounded-[2rem] border border-slate-100 shadow-sm hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 flex flex-col overflow-hidden relative group">
            
            <!-- Category Badge & Custom badge -->
            <div class="p-6 pb-2 flex justify-between items-start">
              <span class="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-50 border border-indigo-100/50 rounded-xl text-[10px] font-black text-indigo-700">
                <span class="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
                {{ service.category }}
              </span>
              @if (service.isCustom) {
                <span class="px-2.5 py-1 bg-amber-50 border border-amber-100 text-amber-700 rounded-xl text-[9px] font-black uppercase">
                  Custom
                </span>
              }
            </div>

            <!-- Content Area -->
            <div class="p-6 pt-2 flex-1 space-y-4">
              <div class="flex items-center gap-4">
                <div class="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-700 flex items-center justify-center font-black shrink-0 shadow-sm group-hover:scale-110 transition-transform duration-300">
                  <mat-icon>{{ service.icon || 'plumbing' }}</mat-icon>
                </div>
                <div>
                  <h3 class="text-lg font-black text-indigo-950 leading-tight">
                    {{ service.titleBn }}
                  </h3>
                  <p class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">
                    {{ service.titleEn }}
                  </p>
                </div>
              </div>

              <p class="text-slate-500 text-xs font-bold leading-relaxed line-clamp-2">
                {{ service.descriptionBn }}
              </p>

              <!-- Features checklist inside service -->
              <div class="space-y-1.5 pt-1.5">
                @for (feat of service.features; track feat) {
                  <div class="flex items-center gap-2">
                    <mat-icon class="!text-[14px] !w-3.5 !h-3.5 text-emerald-500 shrink-0">check_circle_outline</mat-icon>
                    <span class="text-[11px] font-bold text-slate-600 line-clamp-1">{{ feat }}</span>
                  </div>
                }
              </div>

              <!-- Estimation Info Area -->
              <div class="bg-slate-50 border border-slate-100/50 p-4 rounded-2xl space-y-2 mt-auto">
                <div class="flex justify-between items-center text-xs">
                  <span class="text-slate-400 font-bold">আনুমানিক রেট (Rate):</span>
                  <span class="text-slate-900 font-black text-sm text-right bg-emerald-50 border border-emerald-100 text-emerald-700 px-2.5 py-1 rounded-xl">
                    {{ service.priceRange }}
                  </span>
                </div>
                <div class="flex justify-between items-center text-[11px]">
                  <span class="text-slate-400 font-bold">সম্ভাব্য সময় (Duration):</span>
                  <span class="text-slate-700 font-black flex items-center gap-1">
                    <mat-icon class="!text-[12px] !w-3 !h-3">schedule</mat-icon>
                    {{ service.duration }}
                  </span>
                </div>
              </div>
            </div>

            <!-- Card Actions -->
            <div class="p-6 pt-0 border-t border-slate-50 flex items-center gap-2 mt-auto">
              <button 
                (click)="addToTaskList(service)"
                type="button"
                title="টাস্ক হিসেবে অ্যাড করুন"
                class="flex-1 flex items-center justify-center gap-1.5 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-slate-700 px-3 py-3 rounded-xl transition-all font-black text-[11px] cursor-pointer"
              >
                <mat-icon class="!text-xs">playlist_add</mat-icon>
                টাস্ক যোগ
              </button>
              
              <button 
                (click)="addToQuotation(service)"
                type="button"
                title="কোটেশনে যুক্ত করুন"
                class="flex-1 flex items-center justify-center gap-1.5 bg-indigo-50 hover:bg-emerald-50 hover:text-emerald-700 text-indigo-700 px-3 py-3 rounded-xl transition-all font-black text-[11px] cursor-pointer"
              >
                <mat-icon class="!text-xs">add_business</mat-icon>
                কোটেশনে যোগ
              </button>

              <button 
                (click)="openEditModal(service)"
                type="button"
                title="এডিট করুন"
                class="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 p-3 rounded-xl transition-all font-black text-[11px] cursor-pointer"
              >
                <mat-icon class="!text-xs">edit</mat-icon>
              </button>
              @if (service.isCustom) {
                <button 
                  (click)="deleteCustomService(service.id)"
                  type="button"
                  title="মুছে ফেলুন"
                  class="bg-rose-50 hover:bg-rose-100 text-rose-700 p-3 rounded-xl transition-all font-black text-[11px] cursor-pointer"
                >
                  <mat-icon class="!text-xs">delete</mat-icon>
                </button>
              }
            </div>
          </div>
        } @empty {
          <div class="col-span-full bg-white border border-slate-100 rounded-3xl p-16 text-center space-y-4">
            <div class="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-300 mx-auto">
              <mat-icon class="!w-10 !h-10 !text-[40px]">search_off</mat-icon>
            </div>
            <div class="space-y-1">
              <h3 class="text-xl font-black text-slate-850">কোনো ম্যাচিং সার্ভিস পাওয়া যায়নি</h3>
              <p class="text-sm font-bold text-slate-400">খোঁজার ফিল্টার পরিবর্তন করুন অথবা ওপরে ডানদিকের বাটন দিয়ে নতুন কাস্টম সার্ভিস তৈরি করুন।</p>
            </div>
          </div>
        }
      </div>

      <!-- ADD / EDIT SERVICE MODAL -->
      @if (showModal()) {
        <div class="fixed inset-0 bg-indigo-950/40 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
          <div class="bg-white rounded-[2.5rem] border border-slate-100 shadow-2xl w-full max-w-xl overflow-hidden max-h-[90vh] flex flex-col animate-in zoom-in-95 duration-200">
            <!-- Modal Header -->
            <div class="p-8 border-b border-slate-100 flex items-center justify-between bg-indigo-950 text-white">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center text-indigo-300">
                  <mat-icon>{{ isEditingMode() ? 'edit' : 'add_circle' }}</mat-icon>
                </div>
                <div>
                  <h3 class="text-lg font-black tracking-tight leading-none">
                    {{ isEditingMode() ? 'সার্ভিস এডিট করুন' : 'নতুন স্যানিটারি সার্ভিস যোগ' }}
                  </h3>
                  <p class="text-[10px] uppercase tracking-widest text-indigo-300 font-bold mt-1">
                    {{ isEditingMode() ? 'Edit Service Details' : 'Add New Service Preset' }}
                  </p>
                </div>
              </div>
              <button (click)="closeModal()" type="button" class="text-white/70 hover:text-white bg-white/5 hover:bg-white/10 p-2 rounded-xl transition-all cursor-pointer">
                <mat-icon>close</mat-icon>
              </button>
            </div>

            <!-- Modal Form Scroll Container -->
            <form [formGroup]="serviceForm" (ngSubmit)="saveService()" class="flex-1 overflow-y-auto p-8 space-y-6">
              <!-- Grid split -->
              <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
                <!-- Title Bn -->
                <div class="space-y-1.5">
                  <label for="serviceTitleBn" class="text-xs font-black text-indigo-950 flex items-center gap-1">
                    সার্ভিস নাম (বাংলা) *
                  </label>
                  <input 
                    id="serviceTitleBn"
                    formControlName="titleBn"
                    type="text" 
                    placeholder="উদা: ডাবল সিঙ্ক পাইপ পরিবর্তন" 
                    class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white"
                  />
                  @if (serviceForm.get('titleBn')?.invalid && serviceForm.get('titleBn')?.touched) {
                    <p class="text-[10px] text-red-500 font-bold">বাংলা নাম দেওয়া আবশ্যক।</p>
                  }
                </div>

                <!-- Title En -->
                <div class="space-y-1.5">
                  <label for="serviceTitleEn" class="text-xs font-black text-indigo-950 flex items-center gap-1">
                    সার্ভিস নাম (ইংরেজি) *
                  </label>
                  <input 
                    id="serviceTitleEn"
                    formControlName="titleEn"
                    type="text" 
                    placeholder="Eg: Double Sink Pipe Fitting" 
                    class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white"
                  />
                  @if (serviceForm.get('titleEn')?.invalid && serviceForm.get('titleEn')?.touched) {
                    <p class="text-[10px] text-red-500 font-bold">ইংরেজি নাম দেওয়া আবশ্যক।</p>
                  }
                </div>
              </div>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
                <!-- Category Select -->
                <div class="space-y-1.5 font-sans">
                  <label for="serviceCategory" class="text-xs font-black text-indigo-950 flex items-center gap-1">
                    ক্যাটেগরি *
                  </label>
                  <select 
                    id="serviceCategory"
                    formControlName="category"
                    class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white cursor-pointer"
                  >
                    <option value="পাইপলাইন ও ড্রেনেজ">পাইপলাইন ও ড্রেনেজ</option>
                    <option value="লিক ও মেরামত">লিক ও মেরামত</option>
                    <option value="ফিটিংস স্থাপন">ফিটিংস স্থাপন</option>
                    <option value="বৈদ্যুতিক ও মোটর">বৈদ্যুতিক ও মোটর</option>
                    <option value="অন্যান্য">অন্যান্য</option>
                  </select>
                </div>

                <!-- Icon select -->
                <div class="space-y-1.5 font-sans">
                  <label for="serviceIcon" class="text-xs font-black text-indigo-950 flex items-center gap-1">
                    আইকন *
                  </label>
                  <select 
                    id="serviceIcon"
                    formControlName="icon"
                    class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white cursor-pointer font-mono"
                  >
                    <option value="plumbing">🛠 plumbing (রঞ্চ/টুলস)</option>
                    <option value="water_drop">💧 water_drop (পানি/লিক)</option>
                    <option value="hardware">🔧 hardware (কল পরিবর্তন)</option>
                    <option value="wc">🚽 wc (কমোড/বাথরুম)</option>
                    <option value="construction">🏗 construction (নির্মাণ কাজ)</option>
                    <option value="speed">⚡ speed (পাম্প ও মটর)</option>
                    <option value="wb_sunny">☀️ wb_sunny (গিজার/হিটার)</option>
                    <option value="cleaning_services">🧹 cleaning_services (ট্যাংক পরিস্কার)</option>
                  </select>
                </div>
              </div>

              <!-- Grid split for Price and Estimation -->
              <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
                <!-- Rate Placeholder -->
                <div class="space-y-1.5 font-sans">
                  <label for="servicePriceRange" class="text-xs font-black text-indigo-950 flex items-center gap-1">
                    আনুমানিক রেট (Rate Placeholder) *
                  </label>
                  <input 
                    id="servicePriceRange"
                    formControlName="priceRange"
                    type="text" 
                    placeholder="উদা: ৳১,৫০০ - ৳৩,০০০ বা আলোচনা সাপেক্ষ"
                    class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white"
                  />
                  @if (serviceForm.get('priceRange')?.invalid && serviceForm.get('priceRange')?.touched) {
                    <p class="text-[10px] text-red-500 font-bold">আনুমানিক রেট দেওয়া আবশ্যক।</p>
                  }
                </div>

                <!-- Duration -->
                <div class="space-y-1.5 font-sans">
                  <label for="serviceDuration" class="text-xs font-black text-indigo-950 flex items-center gap-1">
                    সম্ভাব্য সময় (Duration)
                  </label>
                  <input 
                    id="serviceDuration"
                    formControlName="duration"
                    type="text" 
                    placeholder="উদা: ১-২ ঘণ্টা"
                    class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white"
                  />
                </div>
              </div>

              <!-- Description Bn -->
              <div class="space-y-1.5 font-sans">
                <label for="serviceDescBn" class="text-xs font-black text-indigo-950 flex items-center gap-1">
                  সংক্ষিপ্ত বিবরণ (বাংলা) *
                </label>
                <textarea 
                  id="serviceDescBn"
                  formControlName="descriptionBn"
                  rows="3"
                  placeholder="সার্ভিসটির কাজের ধরন সম্পর্কে সংক্ষিপ্ত বর্ণনা দিন।" 
                  class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white resize-none"
                ></textarea>
                @if (serviceForm.get('descriptionBn')?.invalid && serviceForm.get('descriptionBn')?.touched) {
                  <p class="text-[10px] text-red-500 font-bold">সংক্ষিপ্ত বিবরণ থাকা লাগবে।</p>
                }
              </div>

              <!-- Key Features points (Comma separated) -->
              <div class="space-y-1.5 font-sans">
                <label for="serviceFeatures" class="text-xs font-black text-indigo-950">
                  কী কী সেবা অন্তর্ভুক্ত (কমা দিয়ে লিখুন)
                </label>
                <input 
                  id="serviceFeatures"
                  formControlName="featuresCsv"
                  type="text" 
                  placeholder="উদা: সেফটি ইন্সটলেশন, নিখুঁত এলাইনমেন্ট, ৩ দিনের ওয়ারেন্টি" 
                  class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white"
                />
                <p class="text-[10px] text-slate-400 font-bold">প্রতিটি পয়েন্ট কমা দিয়ে (,) আলাদা করুন। কার্ডে এগুলো বুলেট পয়েন্ট আকারে সজ্জাপ্রাপ্ত হবে।</p>
              </div>

              <!-- Actions inside modal -->
              <div class="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 bg-white sticky bottom-0 font-sans">
                <button 
                  (click)="closeModal()"
                  type="button" 
                  class="px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs cursor-pointer transition-colors"
                >
                  বাতিল করুন
                </button>
                <button 
                  type="submit" 
                  [disabled]="serviceForm.invalid"
                  class="px-6 py-3 bg-indigo-600 text-white rounded-xl font-black text-xs hover:bg-indigo-700 active:scale-95 transition-all disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
                >
                  {{ isEditingMode() ? 'পরিবর্তনটি সেভ করুন' : 'যুক্ত করুন' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .no-scrollbar::-webkit-scrollbar { display: none; }
    .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
  `]
})
export class ServicesListComponent implements OnInit {
  private dataService = inject(DataService);
  private notificationService = inject(NotificationService);

  // Search Filter
  searchControl = new FormControl('');

  // Default Categories Preset
  categories = [
    { id: 'all', labelBn: 'সকল সার্ভিস (All)' },
    { id: 'পাইপলাইন ও ড্রেনেজ', labelBn: 'পাইপ ও ড্রেনেজ' },
    { id: 'লিক ও মেরামত', labelBn: 'লিক ও মেরামত' },
    { id: 'ফিটিংস স্থাপন', labelBn: 'ফিটিংস স্থাপন' },
    { id: 'অন্যান্য', labelBn: 'অন্যান্য সেবা' }
  ];
  selectedCategory = signal<string>('all');

  // Interactive Services Array Signal - Loaded from Storage with defaults
  services = signal<SanitaryService[]>([]);

  // Modal Control
  showModal = signal(false);
  isEditingMode = signal(false);
  currentEditingId = signal<string | null>(null);

  // Form Group
  serviceForm = new FormGroup({
    titleBn: new FormControl('', [Validators.required]),
    titleEn: new FormControl('', [Validators.required]),
    category: new FormControl('পাইপলাইন ও ড্রেনেজ', [Validators.required]),
    icon: new FormControl('plumbing', [Validators.required]),
    priceRange: new FormControl('', [Validators.required]),
    duration: new FormControl('১-২ ঘণ্টা'),
    descriptionBn: new FormControl('', [Validators.required]),
    featuresCsv: new FormControl('')
  });

  // Default sanitary services matching user guidelines
  private defaultServices: SanitaryService[] = [
    {
      id: 'pipeline_fitting',
      titleBn: 'নতুন পাইপলাইন স্থাপন ও জয়েনিং',
      titleEn: 'Main Pipeline Fitting & Installation',
      category: 'পাইপলাইন ও ড্রেনেজ',
      priceRange: '৳২,০০০ - ৳৮,০০০',
      duration: '১-২ দিন',
      icon: 'plumbing',
      descriptionBn: 'জিআই, ইউপিভিসি বা পিপিআর ম্যাটেরিয়াল সহ সম্পূর্ণ নতুন গৃহস্থালী ও বাণিজ্যিক পানির পাইপলাইন টানানো এবং জয়েনিং সমাধান।',
      features: ['রুট প্ল্যানિંગ ও নিখুঁত ঢালাই কাটিং', 'উচ্চ চাপসহ পাইপ লিক ট্রায়াল টেস্ট', '৩ বছরের সার্ভিসিং সাপোর্ট ও নিশ্চয়তা']
    },
    {
      id: 'leak_repair',
      titleBn: 'ড্যাম্প ও স্যানিটারি লিক মেরামত',
      titleEn: 'Water Damp & Leakage Repairing',
      category: 'লিক ও মেরামত',
      priceRange: '৳৭০০ - ৳২,৫০০',
      duration: '২-৪ ঘণ্টা',
      icon: 'water_drop',
      descriptionBn: 'ভিজে দেয়াল, ছাদ চুইয়ে পানি পড়া, জয়েন্ট লিক এবং মেঝে বা বাথরুমের অভ্যন্তরের গোপন ওয়াটার কেস নিখুঁত আইডেন্টিফিকেশন ও সমাধান।',
      features: ['উন্নত কেমিক্যাল ড্যাম্প প্রুফ ট্রিটমেন্ট', 'পেশাদার জয়েন্ট রাবার সীল প্রতিস্থাপন', 'উন্নত লিক টেকনোলজি সল্যুশন']
    },
    {
      id: 'faucet_replace',
      titleBn: 'কল, মিক্সার ও বেসিন ট্যাপ পরিবর্তন',
      titleEn: 'Faucet, Mixer & Tap Replacement',
      category: 'ফিটিংস স্থাপন',
      priceRange: '৳৩০০ - ৳১,৫০০ (প্রতিটি)',
      duration: '৩০ মি. - ১ ঘণ্টা',
      icon: 'hardware',
      descriptionBn: 'উন্নত মানের ডিশ ট্যাপ, গ্ল্যামার ফসেট, ওয়াশ বেসিন মিক্সার কল এবং শাওয়ার পিলারের নিখুঁত ফিটিং ও ওয়াশার রিফ্লেসমেন্ট।',
      features: ['টেফলন ফিতে ও সিলিকন সিলিং', 'পুরনো ক্ষয়প্রাপ্ত কল নিষ্কাশন', 'ওয়াটার ফ্লো প্রেসার ভারসাম্য সমন্বয়']
    },
    {
      id: 'toilet_fittings',
      titleBn: 'কমোড এবং ফ্ল্যাশ ট্যাংক ফিটিং',
      titleEn: 'Commode & Flush Tank Installation',
      category: 'ফিটিংস স্থাপন',
      priceRange: '৳১,৫০০ - ৳৪,০০০',
      duration: '৩-৬ ঘণ্টা',
      icon: 'wc',
      descriptionBn: 'নতুন হাইকমোড বা ভারতীয় বাথরুম প্যান স্থাপন, পুশ শাওয়ার কানেকশন এবং কমোডের ভেতরের ফ্ল্যাশ কিট/সাইফন কিট ইন্সটলেশন।',
      features: ['মেঝে গ্যাসকেট ও গন্ধ প্রতিরোধক রিং', 'ফ্ল্যাশ ভালভ ও সলিনয়েড কিট ফিটিং', 'সিমেন্ট বা সিলিকন ফিনিশিং সিল']
    },
    {
      id: 'geyser_install',
      titleBn: 'ওয়াটার হিটার ও গিজার স্থাপন',
      titleEn: 'Water Heater & Geyser Installation',
      category: 'অন্যান্য',
      priceRange: '৳১,৮০০ - ৳৩,০০০',
      duration: '২-৩ ঘণ্টা',
      icon: 'wb_sunny',
      descriptionBn: 'বাথরুম ও কিচেনের গিজার, ইন্সট্যান্ট ওয়াটার হিটার মাউন্টিং এবং সেফটি ভালভসহ মেটাল ও পিপিআর ইনলেট কানেকশন।',
      features: ['ভারী বোল্ট মাউন্টিং ও লোড টেস্টিং', 'নিরাপদ থার্মোস্ট্যাট কানেকশন', 'মেটাল থ্রেড কানেক্টিং পাইপ ইনপুট']
    },
    {
      id: 'pump_servicing',
      titleBn: 'পানির পাম্প ও মোটর মেরামত',
      titleEn: 'Water Pump & Motor Maintenance',
      category: 'অন্যান্য',
      priceRange: '৳১,০০০ - ৳৩,৫০০',
      duration: '২-৫ ঘণ্টা',
      icon: 'speed',
      descriptionBn: 'পানির হাফ বা ১ ঘোড়া পাম্প মোটর জাম সমাধান, অটো ওয়াটার অন-অফ কন্ট্রোলার স্থাপন ও সাকশন পাইপ ফুট-ভালভ সংস্কার।',
      features: ['মোটর রিউইন্ডিং ও ক্যাপাসিটার রিপ্লেস', 'নতুন ফুট ভালভ (Foot Valve) সংযুক্তকরণ', 'অটো কন্ট্রোল পাওয়ার প্যানেল টিউন']
    },
    {
      id: 'cleaning_tank',
      titleBn: 'সেপটিক ও ছাদের পানির ট্যাংক পরিষ্কার',
      titleEn: 'Septic & Water Tank Cleaning',
      category: 'পাইপলাইন ও ড্রেনেজ',
      priceRange: '৳৪,০০০ - ৳১২,০০০',
      duration: '১ দিন',
      icon: 'cleaning_services',
      descriptionBn: 'ছাদের ৫০০/১০০০ লিটার পানির ট্যাংক বা সেপটিক ট্যাংক থেকে জমে থাকা কাদা, ময়লা ও ব্যাকটেরিয়া কেমিক্যাল ট্রিটমেন্ট দিয়ে পরিষ্কারকরণ।',
      features: ['ব্লিচিং ও জীবাণুনাশক থ্রাস্ট ওয়াশিং', 'ড্রেনিং লাইন ক্লিয়ারিং সার্ভিস', 'ট্যাংক লিক চেকআপ ট্রায়াল']
    }
  ];

  ngOnInit() {
    this.loadServices();
  }

  // Load services with fallback definition
  loadServices() {
    const saved = localStorage.getItem('sohel_sanitary_services');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed && Array.isArray(parsed) && parsed.length > 0) {
          this.services.set(parsed);
          return;
        }
      } catch (e) {
        console.error('Failed to parse sanitary services', e);
      }
    }
    // Set default if empty
    this.services.set(this.defaultServices);
    this.saveToStorage();
  }

  saveToStorage() {
    localStorage.setItem('sohel_sanitary_services', JSON.stringify(this.services()));
  }

  // Filter computation loop
  filteredServices = computed(() => {
    const searchVal = (this.searchControl.value || '').trim().toLowerCase();
    const catFilter = this.selectedCategory();
    let current = this.services();

    if (catFilter !== 'all') {
      current = current.filter(s => s.category === catFilter);
    }

    if (searchVal) {
      current = current.filter(s => 
        s.titleBn.toLowerCase().includes(searchVal) ||
        s.titleEn.toLowerCase().includes(searchVal) ||
        s.descriptionBn.toLowerCase().includes(searchVal) ||
        s.category.toLowerCase().includes(searchVal)
      );
    }

    return current;
  });

  // Action: Add directly to current TaskLists
  addToTaskList(service: SanitaryService) {
    try {
      const taskTitle = `${service.titleBn} - কাজের তালিকা`;
      const steps = service.features.length > 0 ? service.features : [`${service.titleBn} কাজ শুরু করা`];
      
      // Call standard dataService to append a brand new TaskList
      const list = this.dataService.createTaskList(taskTitle, steps, 'Medium');
      
      this.notificationService.success(`সফলভাবে "${service.titleBn}" কাজের তালিকায় ("${list.title}") যুক্ত করা হয়েছে!`);
    } catch (err) {
      console.error(err);
      this.notificationService.error('টাস্ক ক্রিয়েট করতে সমস্যা হয়েছে।');
    }
  }

  // Action: Prefill into Quotations
  addToQuotation(service: SanitaryService) {
    try {
      // Create a brand new quotation with prefilled details
      const quoteTitle = `${service.titleBn} কোটেশন - ${service.titleEn}`;
      const quote = this.dataService.createQuotation(quoteTitle);

      // Extract approximate rate estimation numbers out of priceRange if exists
      // eg: "৳২,০০০ - ৳৮,০০০" -> rate: 2000
      let baseRate = '1500';
      const cleanRange = service.priceRange.replace(/[৳,]/g, '');
      const match = cleanRange.match(/(\d+)/);
      if (match) {
        baseRate = match[1];
      }

      // Overwrite the single blank items from quotation with this custom service details on next frames!
      const currentQuotes = this.dataService.quotations();
      const updatedQuotes = currentQuotes.map(q => {
        if (q.id === quote.id) {
          return {
            ...q,
            items: [
              { id: 1, name: `${service.titleBn} (ফিটিং ও মালামাল শ্রম)`, qty: '১', rate: baseRate }
            ]
          };
        }
        return q;
      });
      this.dataService.quotations.set(updatedQuotes);

      this.notificationService.success(`কোটেশন "${quote.quotationNo}" সফলভাবে তৈরি হয়েছে এবং "${service.titleBn}" যুক্ত করা হয়েছে! এটি কোটেশন জেনারেটর মেনু থেকে দেখতে পারেন।`);
    } catch (err) {
      console.error(err);
      this.notificationService.error('কোটেশন তৈরি করতে সমস্যা হয়েছে।');
    }
  }

  // Delete Custom Service preset
  deleteCustomService(id: string) {
    if (confirm('আপনি কি নিশ্চিত যে এই সার্ভিসটি মুছে ফেলতে চান?')) {
      this.services.update(prev => prev.filter(s => s.id !== id));
      this.saveToStorage();
      this.notificationService.success('সার্ভিসটি সফলভাবে ডিলিট করা হয়েছে! (Service Deleted)');
    }
  }

  // MODAL LOGIC
  openAddServiceModal() {
    this.isEditingMode.set(false);
    this.currentEditingId.set(null);
    this.serviceForm.reset({
      category: 'পাইপলাইন ও ড্রেনেজ',
      icon: 'plumbing',
      duration: '১-২ ঘণ্টা'
    });
    this.showModal.set(true);
  }

  openEditModal(service: SanitaryService) {
    this.isEditingMode.set(true);
    this.currentEditingId.set(service.id);
    
    this.serviceForm.setValue({
      titleBn: service.titleBn,
      titleEn: service.titleEn,
      category: service.category,
      icon: service.icon || 'plumbing',
      priceRange: service.priceRange,
      duration: service.duration,
      descriptionBn: service.descriptionBn,
      featuresCsv: service.features ? service.features.join(', ') : ''
    });
    this.showModal.set(true);
  }

  closeModal() {
    this.showModal.set(false);
  }

  // Save Service implementation
  saveService() {
    if (this.serviceForm.invalid) {
      this.notificationService.error('অনুগ্রহ করে ফরামের সব লাল চিহ্নিত অংশগুলো সঠিকভাবে পূরণ করুন।');
      return;
    }

    const val = this.serviceForm.value;
    const featsArr = val.featuresCsv 
      ? val.featuresCsv.split(',').map(f => f.trim()).filter(f => f.length > 0)
      : [];

    if (this.isEditingMode()) {
      // Update existing Service preset
      const editId = this.currentEditingId();
      this.services.update(prev => prev.map(s => {
        if (s.id === editId) {
          return {
            ...s,
            titleBn: val.titleBn || '',
            titleEn: val.titleEn || '',
            category: val.category || 'অন্যান্য',
            icon: val.icon || 'plumbing',
            priceRange: val.priceRange || '',
            duration: val.duration || '১-২ ঘণ্টা',
            descriptionBn: val.descriptionBn || '',
            features: featsArr
          };
        }
        return s;
      }));
      this.notificationService.success('সার্ভিসটি সফলভাবে আপডেট করা হয়েছে!');
    } else {
      // Create a brand new Custom Service preset
      const newS: SanitaryService = {
        id: `custom_${Date.now()}`,
        titleBn: val.titleBn || '',
        titleEn: val.titleEn || '',
        category: val.category || 'অন্যান্য',
        icon: val.icon || 'plumbing',
        priceRange: val.priceRange || '',
        duration: val.duration || '১-২ ঘণ্টা',
        descriptionBn: val.descriptionBn || '',
        features: featsArr,
        isCustom: true
      };
      this.services.update(prev => [newS, ...prev]);
      this.notificationService.success('নতুন স্যানিটারি সার্ভিসটি সফলভাবে আমাদের ডাটাবেজে যুক্ত হয়েছে!');
    }

    this.saveToStorage();
    this.closeModal();
  }
}
