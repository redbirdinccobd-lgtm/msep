import {ChangeDetectionStrategy, Component, output, inject, computed} from '@angular/core';
import {CommonModule} from '@angular/common';
import {MatIconModule} from '@angular/material/icon';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import {DataService} from './data.service';
import {NotificationService} from './notification.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  template: `
    <div id="home-dashboard-area" class="space-y-10 py-6 bg-slate-50 p-6 rounded-[3rem]">
      <!-- Welcome Section -->
      <section class="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 class="text-4xl font-black text-slate-900 tracking-tight">স্বাগতম, মেসার্স সোহেল এন্টারপ্রাইজ!</h1>
          <p class="text-slate-500 font-bold mt-1 uppercase tracking-widest text-xs">আজকের কার্যক্রমের সারাংশ</p>
        </div>
        <div class="flex flex-wrap gap-3">
          <button 
            (click)="downloadPDF()"
            type="button"
            class="bg-indigo-50 text-indigo-700 px-4 py-2.5 rounded-xl font-bold flex items-center gap-2 hover:bg-indigo-100 transition-all text-sm cursor-pointer shadow-sm"
          >
            <mat-icon class="!text-sm">picture_as_pdf</mat-icon>
            ড্যাশবোর্ড PDF
          </button>
          <button 
            (click)="downloadPNG()"
            type="button"
            class="bg-emerald-50 text-emerald-700 px-4 py-2.5 rounded-xl font-bold flex items-center gap-2 hover:bg-emerald-100 transition-all text-sm cursor-pointer shadow-sm"
          >
            <mat-icon class="!text-sm">image</mat-icon>
            ড্যাশবোর্ড PNG
          </button>
          <button 
            (click)="navigate.emit('ai')"
            type="button"
            class="flex items-center gap-3 bg-indigo-600 text-white px-6 py-2.5 rounded-xl shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-transform active:scale-95 group font-bold text-sm cursor-pointer"
          >
            <mat-icon class="group-hover:rotate-12 transition-transform">psychology</mat-icon>
            সোহেল এআই
          </button>
        </div>
      </section>

      <!-- Stats Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div class="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm hover:shadow-xl transition-all">
          <div class="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600 mb-6">
            <mat-icon>business_center</mat-icon>
          </div>
          <h3 class="text-slate-500 font-bold uppercase tracking-widest text-[10px]">মোট সাইট প্রোফাইল</h3>
          <p class="text-3xl font-black text-slate-900 mt-2">{{ sites().length }} <span class="text-sm">টি</span></p>
        </div>

        <div class="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm hover:shadow-xl transition-all">
          <div class="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600 mb-6">
            <mat-icon>request_quote</mat-icon>
          </div>
          <h3 class="text-slate-500 font-bold uppercase tracking-widest text-[10px]">মোট কোটেশন</h3>
          <p class="text-3xl font-black text-slate-900 mt-2">{{ quotients().length }} <span class="text-sm">টি</span></p>
        </div>

        <button 
          type="button"
          class="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm hover:shadow-xl transition-all cursor-pointer text-left focus:outline-none focus:ring-2 focus:ring-amber-500" 
          (click)="navigate.emit('tasks')"
        >
          <div class="w-12 h-12 bg-amber-50 rounded-2xl flex items-center justify-center text-amber-600 mb-6">
            <mat-icon>fact_check</mat-icon>
          </div>
          <h3 class="text-slate-500 font-bold uppercase tracking-widest text-[10px]">কাজের তালিকা</h3>
          <p class="text-3xl font-black text-slate-900 mt-2">{{ tasks().length }} <span class="text-sm">টি</span></p>
        </button>

        <div class="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm hover:shadow-xl transition-all">
          <div class="w-12 h-12 bg-purple-50 rounded-2xl flex items-center justify-center text-purple-600 mb-6">
            <mat-icon>people</mat-icon>
          </div>
          <h3 class="text-slate-500 font-bold uppercase tracking-widest text-[10px]">কর্মচারী সংখ্যা</h3>
          <p class="text-3xl font-black text-slate-900 mt-2">১৪ <span class="text-sm">জন</span></p>
        </div>
      </div>

      <!-- Low Stock Alert Banner (Shown only when items need restock) -->
      @if (alertStockCount() > 0) {
        <button
          type="button"
          (click)="navigate.emit('inventory')"
          class="w-full bg-amber-50 hover:bg-amber-100/70 border border-amber-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left transition-colors cursor-pointer"
        >
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 bg-amber-100 text-amber-800 rounded-xl flex items-center justify-center shrink-0">
              <mat-icon>warning</mat-icon>
            </div>
            <div>
              <p class="text-sm font-black text-amber-950">
                স্টক সতর্কতা: <span class="tabular-nums">{{ alertStockCount() }}</span>টি ফিনিশিং আইটেমের মজুদ কম বা শেষ
              </p>
              <p class="text-xs font-medium text-amber-800 mt-0.5 tabular-nums">
                অল্প স্টক: {{ lowStockCount() }}টি • স্টক শেষ: {{ outOfStockCount() }}টি
              </p>
            </div>
          </div>
          <span class="inline-flex items-center gap-1.5 text-xs font-black text-amber-900 whitespace-nowrap shrink-0">
            ইনভেন্টরি দেখুন
            <mat-icon class="!text-base !w-4 !h-4">arrow_forward</mat-icon>
          </span>
        </button>
      }

      <!-- Productivity Gauge Banner -->
      <section class="bg-white rounded-[2.5rem] border border-slate-100 p-8 shadow-sm flex flex-col md:flex-row items-center gap-8 justify-between relative overflow-hidden">
        <div class="absolute top-0 right-0 w-48 h-48 bg-indigo-50/30 rounded-full translate-x-12 -translate-y-12 blur-2xl pointer-events-none"></div>
        <div class="absolute bottom-0 left-0 w-48 h-48 bg-emerald-50/20 rounded-full -translate-x-12 translate-y-12 blur-2xl pointer-events-none"></div>
        
        <div class="flex flex-col md:flex-row items-center gap-8 relative z-10 w-full md:w-auto">
          <!-- Circular Progress SVG Chart -->
          <div class="relative flex items-center justify-center shrink-0">
            <svg class="w-36 h-36 transform -rotate-90" viewBox="0 0 120 120">
              <!-- Gradient definition for smooth modern ring -->
              <defs>
                <linearGradient id="progressGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#4f46e5" /> <!-- indigo-600 -->
                  <stop offset="100%" stop-color="#10b981" /> <!-- emerald-500 -->
                </linearGradient>
              </defs>
              <!-- Track circle -->
              <circle
                cx="60"
                cy="60"
                r="50"
                class="text-slate-100"
                stroke-width="10"
                stroke="currentColor"
                fill="transparent"
              />
              <!-- Progress circle -->
              <circle
                cx="60"
                cy="60"
                r="50"
                stroke="url(#progressGrad)"
                stroke-width="10"
                class="transition-all duration-1000 ease-out"
                stroke-dasharray="314.16"
                [attr.stroke-dashoffset]="314.16 - (314.16 * taskStats().percentage) / 100"
                stroke-linecap="round"
                fill="transparent"
              />
            </svg>
            <!-- Percentage Text Inside -->
            <div class="absolute flex flex-col items-center justify-center">
              <span class="text-3xl font-black text-slate-900 tracking-tight leading-none">
                {{ taskStats().percentage }}%
              </span>
              <span class="text-[9px] font-black uppercase text-slate-400 tracking-wider mt-1.5 leading-none">
                সম্পন্ন (Done)
              </span>
            </div>
          </div>

          <!-- Descriptive text & motivating message -->
          <div class="text-center md:text-left space-y-3 max-w-xl">
            <div class="flex flex-wrap items-center justify-center md:justify-start gap-2.5">
              <span class="bg-indigo-50 border border-indigo-100 text-indigo-700 px-3 py-1 rounded-full text-[11px] font-black flex items-center gap-1.5">
                <span class="w-1.5 h-1.5 rounded-full bg-indigo-600 animate-pulse"></span>
                আজকের কার্যাবলী ও প্রগতি
              </span>
              <span class="text-xs text-slate-400 font-bold">•</span>
              <span class="text-xs text-slate-500 font-black">Daily Workspace Performance Gauge</span>
            </div>
            <h2 class="text-2xl font-black text-indigo-950 leading-tight">
              আজকের রিয়েল-টাইম কাজের অগ্রগতি ট্র্যাকার
            </h2>
            <p class="text-slate-500 text-sm font-bold leading-relaxed">
              {{ statsMotivation() }}
            </p>
          </div>
        </div>

        <!-- Productivity Counters Detail -->
        <div class="flex md:flex-col lg:flex-row items-center gap-4 lg:gap-6 bg-slate-50 border border-slate-100/50 p-5 rounded-3xl w-full md:w-auto relative z-10 shrink-0 self-stretch justify-around md:justify-center">
          <div class="text-center md:text-left lg:text-center px-1">
            <p class="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">সম্পন্ন কাজ</p>
            <div class="flex items-center gap-1.5 mt-2 justify-center md:justify-start lg:justify-center">
              <span class="w-2.5 h-2.5 bg-emerald-500 rounded-full inline-block"></span>
              <p class="text-2xl font-black text-slate-900 leading-none">
                {{ taskStats().completed }} <span class="text-xs text-slate-400 font-bold">টি</span>
              </p>
            </div>
          </div>
          <div class="w-px h-10 bg-slate-200 md:hidden lg:block"></div>
          <div class="text-center md:text-left lg:text-center px-1">
            <p class="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">বাকি কাজ</p>
            <div class="flex items-center gap-1.5 mt-2 justify-center md:justify-start lg:justify-center">
              <span class="w-2.5 h-2.5 bg-indigo-500 rounded-full inline-block"></span>
              <p class="text-2xl font-black text-slate-900 leading-none">
                {{ taskStats().pending }} <span class="text-xs text-slate-400 font-bold">টি</span>
              </p>
            </div>
          </div>
          <div class="w-px h-10 bg-slate-200 md:hidden lg:block"></div>
          <div class="text-center md:text-left lg:text-center px-1">
            <p class="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">মোট কাজ</p>
            <div class="flex items-center gap-1.5 mt-2 justify-center md:justify-start lg:justify-center">
              <span class="w-2.5 h-2.5 bg-slate-400 rounded-full inline-block"></span>
              <p class="text-2xl font-black text-slate-900 leading-none">
                {{ taskStats().total }} <span class="text-xs text-slate-400 font-bold">টি</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      <!-- Main Action Grid -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div class="lg:col-span-2 space-y-6">
          <div class="bg-indigo-950 p-10 rounded-[3rem] text-white overflow-hidden relative group">
            <div class="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl pointer-events-none"></div>
            <div class="relative z-10 flex flex-col items-start gap-8">
              <div class="space-y-2">
                <h2 class="text-4xl font-black tracking-tight leading-tight">ডিজিটাল পদ্ধতিতে সাইট প্রোফাইল গুছিয়ে নিন</h2>
                <p class="text-white/60 font-bold uppercase tracking-widest text-xs">আপনার কাজের গতি বাড়াবে সোহেল এন্টারপ্রাইজ-এর এই সিস্টেম</p>
              </div>
              <button 
                (click)="navigate.emit('sites')"
                type="button"
                class="bg-white text-indigo-950 px-8 py-4 rounded-2xl font-black shadow-2xl hover:scale-105 active:scale-95 transition-transform cursor-pointer border-none text-xs"
              >
                সাইট প্রোফাইল শুরু করুন
              </button>
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <button type="button" class="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm hover:border-indigo-600/20 transition-all cursor-pointer group text-left w-full focus:outline-none" (click)="navigate.emit('quotations')">
              <div class="flex items-center justify-between mb-8">
                <div class="w-14 h-14 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-all">
                  <mat-icon class="!text-[28px] !w-7 !h-7">payments</mat-icon>
                </div>
                <mat-icon class="text-slate-200 group-hover:text-indigo-600 transition-all">arrow_forward</mat-icon>
              </div>
              <h3 class="text-2.5xl font-black text-slate-900">কোটেশন তৈরি</h3>
              <p class="text-slate-500 font-bold mt-2 text-sm leading-relaxed">১ মিনিটে কোটেশন তৈরি করুন এবং গ্রাহককে পাঠান।</p>
            </button>

            <button type="button" class="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm hover:border-amber-600/20 transition-all cursor-pointer group text-left w-full focus:outline-none" (click)="navigate.emit('inventory')">
              <div class="flex items-center justify-between mb-8">
                <div class="w-14 h-14 bg-amber-50 rounded-2xl flex items-center justify-center text-amber-600 group-hover:bg-amber-600 group-hover:text-white transition-all">
                  <mat-icon class="!text-[28px] !w-7 !h-7">inventory_2</mat-icon>
                </div>
                <mat-icon class="text-slate-200 group-hover:text-amber-600 transition-all">arrow_forward</mat-icon>
              </div>
              <h3 class="text-2.5xl font-black text-slate-900">স্টক ও ইনভেন্টরি</h3>
              <p class="text-slate-500 font-bold mt-2 text-sm leading-relaxed tabular-nums">
                মোট {{ inventoryCount() }}টি ফিনিশিং আইটেমের মজুদ ট্র্যাক ও রিস্টক সতর্কতা দেখুন।
              </p>
            </button>

            <button type="button" class="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm hover:border-indigo-600/20 transition-all cursor-pointer group text-left w-full focus:outline-none" (click)="navigate.emit('services')">
              <div class="flex items-center justify-between mb-8">
                <div class="w-14 h-14 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-all">
                  <mat-icon class="!text-[28px] !w-7 !h-7">engineering</mat-icon>
                </div>
                <mat-icon class="text-slate-200 group-hover:text-indigo-600 transition-all">arrow_forward</mat-icon>
              </div>
              <h3 class="text-2.5xl font-black text-slate-900">সার্ভিস রেটকার্ড</h3>
              <p class="text-slate-500 font-bold mt-2 text-sm leading-relaxed">স্ট্যান্ডার্ড স্যানিটারি রেটকার্ড ও কাস্টম প্রিসেট গাইডলাইন।</p>
            </button>

            <button type="button" class="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm hover:border-emerald-600/20 transition-all cursor-pointer group text-left w-full focus:outline-none" (click)="navigate.emit('requests')">
              <div class="flex items-center justify-between mb-8">
                <div class="w-14 h-14 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-all">
                  <mat-icon class="!text-[28px] !w-7 !h-7">contact_support</mat-icon>
                </div>
                <mat-icon class="text-slate-200 group-hover:text-emerald-600 transition-all">arrow_forward</mat-icon>
              </div>
              <h3 class="text-2.5xl font-black text-slate-900">সার্ভিস ও অভিযোগ</h3>
              <p class="text-slate-500 font-bold mt-2 text-sm leading-relaxed">১ মিনিটে কোটেশন অনুরোধ বা প্লাম্বিং সমস্যার অভিযোগ পাঠান।</p>
            </button>
          </div>
        </div>

        <!-- Sidebar / Secondary Actions -->
        <div class="space-y-6">
          <div class="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden flex flex-col">
            <h3 class="font-black text-slate-900 mb-6 flex items-center gap-2">
              <mat-icon class="text-amber-500">notifications</mat-icon>
              সাম্প্রতিক কাজ
            </h3>
            <div class="space-y-6 flex-1">
              @for (task of recentTasks(); track task.id) {
                <button type="button" class="flex gap-4 group cursor-pointer text-left w-full border-none bg-transparent focus:outline-none" (click)="navigate.emit('tasks')">
                  <div class="w-2 h-10 bg-slate-100 rounded-full group-hover:bg-amber-500 transition-colors"></div>
                  <div>
                    <p class="text-sm font-black text-slate-900">{{ task.title }}</p>
                    <p class="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">{{ task.date }}</p>
                  </div>
                </button>
              } @empty {
                 <div class="text-center py-10">
                   <mat-icon class="!text-slate-100 !w-16 !h-16 !text-[64px] mb-4">task</mat-icon>
                   <p class="text-xs font-bold text-slate-400 uppercase tracking-widest">কোনো টাস্ক নেই</p>
                 </div>
              }
            </div>
          </div>

          <button type="button" class="bg-emerald-50 p-8 rounded-[2.5rem] border border-emerald-100 flex items-center gap-6 group hover:bg-emerald-600 cursor-pointer transition-colors text-left w-full focus:outline-none font-black" (click)="navigate.emit('employees')">
            <div class="w-14 h-14 bg-white rounded-2xl flex items-center justify-center text-emerald-600 group-hover:rotate-12 transition-all">
              <mat-icon>contact_phone</mat-icon>
            </div>
            <div>
              <h3 class="font-black text-emerald-900 group-hover:text-white transition-colors">কর্মচারী প্রোফাইল</h3>
              <p class="text-[10px] font-bold text-emerald-600 group-hover:text-white/60 transition-colors uppercase tracking-widest">কর্মকর্তাদের তালিকা</p>
            </div>
          </button>
        </div>
      </div>
    </div>
  `
})
export class HomeComponent {
  navigate = output<'checklist' | 'inventory' | 'expenses' | 'employees' | 'sites' | 'quotations' | 'ai' | 'tasks' | 'services' | 'requests'>();
  private dataService = inject(DataService);
  private notificationService = inject(NotificationService);

  sites = this.dataService.sites;
  quotients = this.dataService.quotations;
  tasks = this.dataService.taskLists;
  inventoryCount = computed(() => this.dataService.inventory().length);
  lowStockCount = computed(() => this.dataService.lowStockItems().length);
  outOfStockCount = computed(() => this.dataService.outOfStockItems().length);
  alertStockCount = this.dataService.alertStockCount;

  recentTasks = computed(() => this.tasks().slice(0, 4));

  taskStats = computed(() => {
    const list = this.tasks();
    let total = 0;
    let completed = 0;
    
    list.forEach(listObj => {
      if (listObj.items) {
        listObj.items.forEach(task => {
          total++;
          if (task.completed) {
            completed++;
          }
        });
      }
    });

    const pending = total - completed;
    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

    return { total, completed, pending, percentage };
  });

  statsMotivation = computed(() => {
    const stats = this.taskStats();
    if (stats.total === 0) {
      return 'কাজের তালিকা এখনো খালি। আজকের কর্মপরিকল্পনা সাজাতে কাজের তালিকায় নতুন টাস্ক যোগ করুন!';
    }
    if (stats.percentage === 100) {
      return 'অসাধারণ! আপনি আজকের সব কাজ সম্পন্ন করেছেন। আপনার শতভাগ উৎপাদনশীলতার জন্য ধন্যবাদ! 🎉';
    }
    if (stats.percentage >= 70) {
      return 'অনবদ্য গতি! অধিকাংশ কাজই প্রায় শেষ। আজকের দিনের সেরাটা গুছিয়ে নেওয়ার খুব কাছে আছেন আপনি! 🚀';
    }
    if (stats.percentage >= 40) {
      return 'দারুণ শুরু! অর্ধেক কাজ সম্পন্ন হয়েছে। এই গতি ধরে রেখে বাকি কাজগুলোও শেষ করে ফেলুন! 👍';
    }
    if (stats.percentage > 0) {
      return 'মাঝারি অগ্রগতি! কাজ শুরু হয়েছে। প্রতিটি ছোট পদক্ষেপই উৎপাদনশীলতার নতুন মাত্রা দেবে! ✨';
    }
    return 'আজকের কার্যক্রম এখনো শুরু হয়নি। প্রথম কাজ সম্পন্ন করে আপনার আজকের গতি সচল করুন! 📝';
  });

  async downloadPDF() {
    const element = document.getElementById('home-dashboard-area');
    if (!element) {
      this.notificationService.error('ড্যাশবোর্ড এলাকা খুঁজে পাওয়া যায়নি!');
      return;
    }
    try {
      this.notificationService.success('PDF তৈরি করা হচ্ছে, অনুগ্রহ করে অপেক্ষা করুন...');
      const canvas = await html2canvas(element, {
        useCORS: true,
        scale: 2,
        logging: false,
        backgroundColor: '#f8fafc'
      });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });
      const imgWidth = 210;
      const pageHeight = 297;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      pdf.save(`Sohel_Enterprise_Dashboard.pdf`);
      this.notificationService.success('ড্যাশবোর্ড PDF সফলভাবে ডাউনলোড হয়েছে!');
    } catch (err) {
      console.error(err);
      this.notificationService.error('PDF ডাউনলোডে সমস্যা হয়েছে।');
    }
  }

  async downloadPNG() {
    const element = document.getElementById('home-dashboard-area');
    if (!element) {
      this.notificationService.error('ড্যাশবোর্ড এলাকা খুঁজে পাওয়া যায়নি!');
      return;
    }
    try {
      this.notificationService.success('PNG তৈরি করা হচ্ছে, অনুগ্রহ করে অপেক্ষা করুন...');
      const canvas = await html2canvas(element, {
        useCORS: true,
        scale: 2,
        logging: false,
        backgroundColor: '#f8fafc'
      });
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `Sohel_Enterprise_Dashboard.png`;
      link.href = dataUrl;
      link.click();
      this.notificationService.success('ড্যাশবোর্ড PNG সফলভাবে ডাউনলোড হয়েছে!');
    } catch (err) {
      console.error(err);
      this.notificationService.error('PNG ডাউনলোডে সমস্যা হয়েছে।');
    }
  }
}
