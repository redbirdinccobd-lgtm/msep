import {ChangeDetectionStrategy, Component, signal, computed, inject, OnInit} from '@angular/core';
import {CommonModule} from '@angular/common';
import {ReactiveFormsModule, FormGroup, FormControl, Validators} from '@angular/forms';
import {MatIconModule} from '@angular/material/icon';
import {NotificationService} from './notification.service';

export interface Testimonial {
  id: string;
  name: string;
  location: string;
  serviceCategory: string;
  rating: number; // 1 to 5
  date: string;
  comment: string;
  avatarBg: string;
  verified: boolean;
  highlightBadge?: string;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-testimonials',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatIconModule],
  template: `
    <section id="testimonials" class="py-20 px-6 lg:px-12 max-w-6xl mx-auto w-full">
      <!-- Section Header -->
      <div class="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
        <div class="space-y-3 max-w-2xl">
          <span class="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-widest text-amber-700 bg-amber-50 border border-amber-200/60 px-3.5 py-1.5 rounded-full">
            <mat-icon class="!text-sm text-amber-500">star</mat-icon>
            গ্রাহকের মতামত (Customer Reviews)
          </span>
          <h2 class="text-3xl lg:text-4xl font-black text-indigo-950 tracking-tight leading-tight">
            আমাদের সেবায় সন্তুষ্ট গ্রাহকদের অভিজ্ঞতা
          </h2>
          <p class="text-slate-500 text-xs lg:text-sm font-semibold leading-relaxed">
            মেসার্স সোহেল এন্টারপ্রাইজ-এর অভিজ্ঞ প্লাম্বিং টেকনিশিয়ানদের কাজে সন্তুষ্ট গ্রাহকদের সতস্ফূর্ত রিভিউ এবং বাস্তব অভিজ্ঞতা।
          </p>
        </div>

        <!-- Right Side: Overall Rating Summary Card & Action -->
        <div class="flex items-center gap-4 bg-white border border-slate-200 p-4 rounded-2xl shadow-sm shrink-0">
          <div class="w-12 h-12 bg-amber-500 text-white font-black text-lg rounded-xl flex items-center justify-center shadow-md shadow-amber-200">
            ৪.৯
          </div>
          <div>
            <div class="flex items-center text-amber-400 gap-0.5">
              @for (star of [1, 2, 3, 4, 5]; track star) {
                <mat-icon class="!text-base !w-4 !h-4">star</mat-icon>
              }
            </div>
            <p class="text-xs font-black text-indigo-950 mt-0.5">১৮০+ ভেরিফায়েড রিভিউ</p>
            <p class="text-[10px] font-bold text-slate-400 uppercase tracking-wider">৯৯.৪% সন্তুষ্টির হার</p>
          </div>

          <button 
            (click)="openReviewModal()"
            type="button"
            class="ml-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-4 py-2.5 rounded-xl text-xs flex items-center gap-1.5 transition-all shadow-md active:scale-95 border-none cursor-pointer"
          >
            <mat-icon class="!text-sm">rate_review</mat-icon>
            রিভিউ দিন
          </button>
        </div>
      </div>

      <!-- Controls Row: Category Filter + Carousel / Grid Toggle -->
      <div class="flex flex-wrap items-center justify-between gap-4 mb-8 bg-slate-100/80 p-2 rounded-2xl border border-slate-200/60">
        <!-- Category Filter Pills -->
        <div class="flex flex-wrap items-center gap-1.5">
          @for (cat of categories; track cat) {
            <button 
              (click)="selectedCategory.set(cat)"
              type="button"
              [class]="'px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border-none ' + 
                (selectedCategory() === cat ? 'bg-indigo-600 text-white shadow-sm' : 'bg-transparent text-slate-600 hover:bg-white/60')"
            >
              {{ cat }}
            </button>
          }
        </div>

        <!-- View Mode Switcher (Carousel vs Grid) -->
        <div class="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200/80">
          <button 
            (click)="viewMode.set('carousel')"
            type="button"
            [class]="'p-1.5 rounded-lg flex items-center gap-1 text-xs font-bold transition-all border-none cursor-pointer ' + 
              (viewMode() === 'carousel' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-400 hover:text-slate-600')"
            title="ক্যারোসেল স্লাইডার"
          >
            <mat-icon class="!text-sm">view_carousel</mat-icon>
            <span class="hidden sm:inline">স্লাইডার</span>
          </button>
          <button 
            (click)="viewMode.set('grid')"
            type="button"
            [class]="'p-1.5 rounded-lg flex items-center gap-1 text-xs font-bold transition-all border-none cursor-pointer ' + 
              (viewMode() === 'grid' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-400 hover:text-slate-600')"
            title="গ্রিড ভিউ"
          >
            <mat-icon class="!text-sm">grid_view</mat-icon>
            <span class="hidden sm:inline">গ্রিড</span>
          </button>
        </div>
      </div>

      <!-- CAROUSEL VIEW MODE -->
      @if (viewMode() === 'carousel') {
        <div class="relative group">
          <!-- Active Carousel Slide Grid (3 per slide on desktop, 1 on mobile) -->
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 transition-all duration-300">
            @for (t of visibleCarouselItems(); track t.id) {
              <div class="bg-white rounded-[2rem] border border-slate-200/80 p-6 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between relative text-left">
                <!-- Quote Icon Accent -->
                <mat-icon class="absolute top-6 right-6 text-slate-100 !w-12 !h-12 !text-[48px] pointer-events-none">format_quote</mat-icon>

                <div class="space-y-4 relative z-10">
                  <!-- Category & Rating Header -->
                  <div class="flex items-center justify-between gap-2">
                    <span class="bg-indigo-50 text-indigo-700 border border-indigo-100/80 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider">
                      {{ t.serviceCategory }}
                    </span>
                    <div class="flex items-center text-amber-400">
                      @for (star of [1,2,3,4,5]; track star) {
                        <mat-icon class="!text-sm !w-4 !h-4" [class.text-slate-200]="star > t.rating">star</mat-icon>
                      }
                    </div>
                  </div>

                  <!-- Comment -->
                  <p class="text-slate-700 text-xs lg:text-sm font-medium leading-relaxed italic">
                    "{{ t.comment }}"
                  </p>
                </div>

                <!-- Reviewer Info Footer -->
                <div class="flex items-center justify-between pt-6 mt-4 border-t border-slate-100 relative z-10">
                  <div class="flex items-center gap-3">
                    <div [class]="'w-10 h-10 rounded-2xl flex items-center justify-center text-white font-black text-sm shadow-md ' + t.avatarBg">
                      {{ t.name.charAt(0) }}
                    </div>
                    <div>
                      <h4 class="text-xs font-black text-slate-900 leading-tight flex items-center gap-1">
                        {{ t.name }}
                        @if (t.verified) {
                          <mat-icon class="!text-xs text-emerald-500" title="ভেরিফায়েড গ্রাহক">verified</mat-icon>
                        }
                      </h4>
                      <p class="text-[10px] font-bold text-slate-400 flex items-center gap-1 mt-0.5">
                        <mat-icon class="!text-[12px] !w-3 !h-3 text-slate-400">place</mat-icon>
                        {{ t.location }}
                      </p>
                    </div>
                  </div>
                  <span class="text-[10px] font-bold text-slate-400">{{ t.date }}</span>
                </div>
              </div>
            }
          </div>

          <!-- Carousel Controls (Previous / Next Buttons) -->
          <div class="flex items-center justify-center gap-4 mt-8">
            <button 
              (click)="prevSlide()"
              type="button"
              class="w-10 h-10 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-full flex items-center justify-center shadow-sm cursor-pointer transition-all active:scale-95 border-none"
            >
              <mat-icon>arrow_back</mat-icon>
            </button>

            <!-- Slide Dots -->
            <div class="flex items-center gap-2">
              @for (slideIndex of totalSlidesArray(); track slideIndex) {
                <button 
                  (click)="currentSlide.set(slideIndex)"
                  type="button"
                  [attr.aria-label]="'Slide ' + (slideIndex + 1)"
                  [class]="'h-2.5 rounded-full transition-all cursor-pointer border-none ' + 
                    (currentSlide() === slideIndex ? 'w-8 bg-indigo-600' : 'w-2.5 bg-slate-300 hover:bg-slate-400')"
                >
                  <span class="sr-only">Slide {{ slideIndex + 1 }}</span>
                </button>
              }
            </div>

            <button 
              (click)="nextSlide()"
              type="button"
              class="w-10 h-10 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-full flex items-center justify-center shadow-sm cursor-pointer transition-all active:scale-95 border-none"
            >
              <mat-icon>arrow_forward</mat-icon>
            </button>
          </div>
        </div>
      } @else {
        <!-- GRID VIEW MODE -->
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          @for (t of filteredTestimonials(); track t.id) {
            <div class="bg-white rounded-[2rem] border border-slate-200/80 p-6 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between relative text-left">
              <!-- Quote Icon -->
              <mat-icon class="absolute top-6 right-6 text-slate-100 !w-12 !h-12 !text-[48px] pointer-events-none">format_quote</mat-icon>

              <div class="space-y-4 relative z-10">
                <div class="flex items-center justify-between gap-2">
                  <span class="bg-indigo-50 text-indigo-700 border border-indigo-100/80 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider">
                    {{ t.serviceCategory }}
                  </span>
                  <div class="flex items-center text-amber-400">
                    @for (star of [1,2,3,4,5]; track star) {
                      <mat-icon class="!text-sm !w-4 !h-4" [class.text-slate-200]="star > t.rating">star</mat-icon>
                    }
                  </div>
                </div>

                <p class="text-slate-700 text-xs lg:text-sm font-medium leading-relaxed italic">
                  "{{ t.comment }}"
                </p>
              </div>

              <div class="flex items-center justify-between pt-6 mt-4 border-t border-slate-100 relative z-10">
                <div class="flex items-center gap-3">
                  <div [class]="'w-10 h-10 rounded-2xl flex items-center justify-center text-white font-black text-sm shadow-md ' + t.avatarBg">
                    {{ t.name.charAt(0) }}
                  </div>
                  <div>
                    <h4 class="text-xs font-black text-slate-900 leading-tight flex items-center gap-1">
                      {{ t.name }}
                      @if (t.verified) {
                        <mat-icon class="!text-xs text-emerald-500" title="ভেরিফায়েড গ্রাহক">verified</mat-icon>
                      }
                    </h4>
                    <p class="text-[10px] font-bold text-slate-400 flex items-center gap-1 mt-0.5">
                      <mat-icon class="!text-[12px] !w-3 !h-3 text-slate-400">place</mat-icon>
                      {{ t.location }}
                    </p>
                  </div>
                </div>
                <span class="text-[10px] font-bold text-slate-400">{{ t.date }}</span>
              </div>
            </div>
          }
        </div>
      }

      <!-- ADD REVIEW MODAL DIALOG -->
      @if (showReviewModal()) {
        <div class="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div class="bg-white rounded-[2.5rem] border border-slate-200 p-8 max-w-lg w-full shadow-2xl relative space-y-6 animate-in zoom-in-95 duration-200 text-left">
            <button 
              (click)="closeReviewModal()" 
              type="button" 
              class="absolute top-6 right-6 text-slate-400 hover:text-slate-600 bg-slate-100 p-2 rounded-full border-none cursor-pointer"
            >
              <mat-icon class="!text-sm">close</mat-icon>
            </button>

            <div class="space-y-1">
              <span class="text-[10px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full inline-block">আপনার মতামত</span>
              <h3 class="text-2xl font-black text-indigo-950">মেসার্স সোহেল এন্টারপ্রাইজকে রিভিউ দিন</h3>
              <p class="text-xs font-semibold text-slate-500">আমাদের কাজের অভিজ্ঞতা কেমন ছিল তা সংক্ষেপে প্রকাশ করুন।</p>
            </div>

            <form [formGroup]="reviewForm" (ngSubmit)="submitReview()" class="space-y-4">
              <!-- Name -->
              <div class="space-y-1">
                <label for="revName" class="text-xs font-black text-slate-700 block">আপনার নাম *</label>
                <input 
                  id="revName"
                  type="text" 
                  formControlName="name"
                  placeholder="যেমন: মোঃ কামরুল ইসলাম"
                  class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <!-- Location & Category -->
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div class="space-y-1">
                  <label for="revLoc" class="text-xs font-black text-slate-700 block">এলাকা / স্থান *</label>
                  <input 
                    id="revLoc"
                    type="text" 
                    formControlName="location"
                    placeholder="যেমন: বনশ্রী, ঢাকা"
                    class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div class="space-y-1">
                  <label for="revCat" class="text-xs font-black text-slate-700 block">সেবার ধরন *</label>
                  <select 
                    id="revCat"
                    formControlName="serviceCategory"
                    class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="বাথরুম ফিটিংস">বাথরুম ফিটিংস</option>
                    <option value="পাইপ মেরামত">পাইপ মেরামত</option>
                    <option value="পাম্প ও মোটর">পাম্প ও মোটর</option>
                    <option value="জরুরি সেবা">জরুরি সেবা</option>
                  </select>
                </div>
              </div>

              <!-- Rating selector -->
              <div class="space-y-1">
                <span class="text-xs font-black text-slate-700 block">রেটিং নির্বাচন করুন *</span>
                <div class="flex items-center gap-2">
                  @for (star of [1,2,3,4,5]; track star) {
                    <button 
                      (click)="setRating(star)" 
                      type="button" 
                      class="p-2 rounded-xl border border-slate-200 hover:bg-amber-50 cursor-pointer transition-all border-none"
                    >
                      <mat-icon [class.text-amber-400]="star <= selectedRating()" [class.text-slate-300]="star > selectedRating()">star</mat-icon>
                    </button>
                  }
                  <span class="text-xs font-bold text-amber-600 ml-2">{{ selectedRating() }} / ৫ স্টার</span>
                </div>
              </div>

              <!-- Comment -->
              <div class="space-y-1">
                <label for="revComment" class="text-xs font-black text-slate-700 block">আপনার মন্তব্য *</label>
                <textarea 
                  id="revComment"
                  formControlName="comment"
                  rows="3"
                  placeholder="কাজ কেমন হয়েছে এবং সোহেল ভাই ও টেকনিশিয়ানদের ব্যবহার কেমন লেগেছে বলুন..."
                  class="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                ></textarea>
              </div>

              <!-- Buttons -->
              <div class="pt-2 flex gap-3">
                <button 
                  (click)="closeReviewModal()" 
                  type="button" 
                  class="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-3.5 rounded-xl text-xs border-none cursor-pointer"
                >
                  বাতিল
                </button>
                <button 
                  type="submit" 
                  [disabled]="reviewForm.invalid" 
                  class="flex-1 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 text-white font-black py-3.5 rounded-xl text-xs border-none cursor-pointer shadow-md"
                >
                  রিভিউ জমা দিন
                </button>
              </div>
            </form>
          </div>
        </div>
      }
    </section>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
    }
  `]
})
export class TestimonialsComponent implements OnInit {
  notificationService = inject(NotificationService);

  viewMode = signal<'carousel' | 'grid'>('carousel');
  selectedCategory = signal<string>('সব রিভিউ');
  currentSlide = signal<number>(0);
  showReviewModal = signal<boolean>(false);
  selectedRating = signal<number>(5);

  categories = ['সব রিভিউ', 'বাথরুম ফিটিংস', 'পাইপ মেরামত', 'পাম্প ও মোটর', 'জরুরি সেবা'];

  testimonials = signal<Testimonial[]>([
    {
      id: 't1',
      name: 'প্রকৌশলী রফিকুল ইসলাম',
      location: 'বনশ্রী, ব্লক-ডি, ঢাকা',
      serviceCategory: 'বাথরুম ফিটিংস',
      rating: 5,
      date: '২৮ জুলাই, ২০২৬',
      comment: 'আমাদের নতুন বাড়ির ৪টি বাথরুমের প্রিমিয়াম ফিটিং ও শাওয়ার মিক্সারের কাজ অত্যন্ত নিখুঁতভাবে করে দিয়েছেন সোহেল ভাই। সময়ের ব্যাপারে তারা খুবই সচেতন।',
      avatarBg: 'bg-indigo-600',
      verified: true
    },
    {
      id: 't2',
      name: 'সামিয়া রহমান',
      location: 'রামপুরা, ঢাকা',
      serviceCategory: 'জরুরি সেবা',
      rating: 5,
      date: '২৫ জুলাই, ২০২৬',
      comment: 'হঠাৎ মধ্যরাতে পানির মেইন পাইপ ফেটে পুরো কিচেন ভেসে যাচ্ছিল। সোহেল এন্টারপ্রাইজের হটলাইনে কল দেওয়ায় আধ ঘণ্টার মধ্যে টেকনিশিয়ান এসে সমাধান করে দেয়!',
      avatarBg: 'bg-emerald-600',
      verified: true
    },
    {
      id: 't3',
      name: 'তানভীর আহমেদ',
      location: 'উত্তরা সেক্টর-৭, ঢাকা',
      serviceCategory: 'পাম্প ও মোটর',
      rating: 5,
      date: '১৮ জুলাই, ২০২৬',
      comment: 'বিল্ডিংয়ের ওয়াটার মোটরের অটো কন্ট্রোলার ও নতুন পাম্প ইন্সটলেশনের কাজ খুব প্রফেশনালভাবে সম্পন্ন করেছেন। খরচও বাজারের অন্যান্যদের চেয়ে বেশ যুক্তিসঙ্গত।',
      avatarBg: 'bg-amber-600',
      verified: true
    },
    {
      id: 't4',
      name: 'হাজী মোঃ ইউসুফ আলী',
      location: 'ধানমন্ডি, সড়ক-৯এ, ঢাকা',
      serviceCategory: 'পাইপ মেরামত',
      rating: 5,
      date: '১২ জুলাই, ২০২৬',
      comment: 'পুরনো ভবনের গোপন পাইপলাইনের ওয়াটার ড্যাম্প বা লিক খুঁজে বের করা কঠিন ছিল। কিন্তু তাদের ক্যাটালগ ও লিক ডিটেকশন অভিজ্ঞতার কারণে কাজ সহজ হয়েছে।',
      avatarBg: 'bg-indigo-800',
      verified: true
    },
    {
      id: 't5',
      name: 'ফারহানা ইয়াসমিন',
      location: 'মিরপুর DOHS, ঢাকা',
      serviceCategory: 'বাথরুম ফিটিংস',
      rating: 5,
      date: '০৪ জুলাই, ২০২৬',
      comment: 'কমোড ও গিজার ইন্সটলেশনে টেকনিশিয়ানদের আচার ব্যবহার অত্যন্ত মার্জিত ছিল। কোনো ধরনের ময়লা না রেখে কাজ শেষে সুন্দরভাবে পরিষ্কার করে দিয়ে গেছেন।',
      avatarBg: 'bg-rose-600',
      verified: true
    },
    {
      id: 't6',
      name: 'আরিফুল হক',
      location: 'গুলশান-২, ঢাকা',
      serviceCategory: 'পাম্প ও মোটর',
      rating: 5,
      date: '২৭ জুন, ২০২৬',
      comment: 'বাণিজ্যিক স্পেসের জন্য পানির পাম্প মেরামতের দ্রুত প্রয়োজন ছিল। একদম কোটেশন অনুযায়ী সঠিক বাজেটে সময়মতো সার্ভিস পেয়েছি।',
      avatarBg: 'bg-cyan-700',
      verified: true
    }
  ]);

  filteredTestimonials = computed(() => {
    const cat = this.selectedCategory();
    const list = this.testimonials();
    if (cat === 'সব রিভিউ') return list;
    return list.filter(t => t.serviceCategory === cat);
  });

  totalSlidesArray = computed(() => {
    const total = Math.ceil(this.filteredTestimonials().length / 3);
    return Array.from({ length: total }, (_, i) => i);
  });

  visibleCarouselItems = computed(() => {
    const list = this.filteredTestimonials();
    const slide = this.currentSlide();
    const start = slide * 3;
    const items = list.slice(start, start + 3);
    if (items.length === 0 && list.length > 0) {
      return list.slice(0, 3);
    }
    return items;
  });

  reviewForm!: FormGroup;

  ngOnInit() {
    this.reviewForm = new FormGroup({
      name: new FormControl('', [Validators.required, Validators.minLength(3)]),
      location: new FormControl('', [Validators.required]),
      serviceCategory: new FormControl('বাথরুম ফিটিংস', [Validators.required]),
      comment: new FormControl('', [Validators.required, Validators.minLength(5)])
    });
  }

  nextSlide() {
    const total = this.totalSlidesArray().length;
    if (total === 0) return;
    this.currentSlide.update(c => (c + 1) % total);
  }

  prevSlide() {
    const total = this.totalSlidesArray().length;
    if (total === 0) return;
    this.currentSlide.update(c => (c - 1 + total) % total);
  }

  openReviewModal() {
    this.showReviewModal.set(true);
  }

  closeReviewModal() {
    this.showReviewModal.set(false);
  }

  setRating(rating: number) {
    this.selectedRating.set(rating);
  }

  submitReview() {
    if (this.reviewForm.invalid) return;

    const val = this.reviewForm.value;
    const colors = ['bg-indigo-600', 'bg-emerald-600', 'bg-amber-600', 'bg-rose-600', 'bg-violet-600'];
    const randomBg = colors[Math.floor(Math.random() * colors.length)];

    const newRev: Testimonial = {
      id: 'rev_' + Date.now(),
      name: val.name,
      location: val.location,
      serviceCategory: val.serviceCategory,
      rating: this.selectedRating(),
      date: 'আজকে',
      comment: val.comment,
      avatarBg: randomBg,
      verified: true
    };

    this.testimonials.update(list => [newRev, ...list]);
    this.notificationService.success('ধন্যবাদ! আপনার রিভিউটি সফলভাবে প্রকাশিত হয়েছে।');
    this.closeReviewModal();
    this.reviewForm.reset({
      name: '',
      location: '',
      serviceCategory: 'বাথরুম ফিটিংস',
      comment: ''
    });
    this.selectedRating.set(5);
  }
}
