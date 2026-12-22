import {ChangeDetectionStrategy, Component, signal, inject, computed, OnInit} from '@angular/core';
import {CommonModule} from '@angular/common';
import {ReactiveFormsModule, FormGroup, FormControl, Validators} from '@angular/forms';
import {MatIconModule} from '@angular/material/icon';
import {DataService, ServiceRequest} from './data.service';
import {NotificationService} from './notification.service';

interface LocalEmployee {
  id: number;
  name: string;
  phone: string;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-requests',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatIconModule],
  template: `
    <div class="space-y-8">
      <!-- Title Header -->
      <div class="p-6 bg-white rounded-3xl shadow-xl border border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 class="text-3xl font-black text-indigo-950 flex items-center gap-3">
            <mat-icon class="!w-8 !h-8 !text-[32px] text-indigo-600">contact_support</mat-icon>
            কন্টাক্ট ও সার্ভিস রিকোয়েস্ট (Contact & Requests)
          </h2>
          <p class="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1.5">
            অনলাইনে নতুন সার্ভিসের ড্রাফট ও কোটেশন অনুরোধ অথবা প্লাম্বিং সমস্যার অভিযোগ জমা করুন এবং ট্র্যাক করুন
          </p>
        </div>

        <!-- Navigation Tabs inside header -->
        <div class="flex bg-slate-100 p-1.5 rounded-2xl border border-slate-200/50 w-full md:w-auto">
          <button 
            (click)="activeTab.set('form')"
            type="button"
            [class]="'flex-1 md:flex-none flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-bold transition-all text-xs cursor-pointer ' + 
              (activeTab() === 'form' ? 'bg-white text-indigo-950 shadow-md scale-105' : 'text-slate-500 hover:text-slate-900 bg-transparent')"
          >
            <mat-icon class="!text-[18px] !w-4.5 !h-4.5">assignment</mat-icon>
            নতুন অনুরোধ জমা দিন
          </button>
          <button 
            (click)="activeTab.set('list')"
            type="button"
            [class]="'flex-1 md:flex-none flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-bold transition-all text-xs cursor-pointer ' + 
              (activeTab() === 'list' ? 'bg-white text-indigo-950 shadow-md scale-105' : 'text-slate-500 hover:text-slate-900 bg-transparent')"
          >
            <mat-icon class="!text-[18px] !w-4.5 !h-4.5">assignment_turned_in</mat-icon>
            অনুরোধের তালিকা 
            <span class="ml-1 bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full text-[10px] font-black">
              {{ dataService.serviceRequests().length }}
            </span>
          </button>
        </div>
      </div>

      <!-- MAIN ROUTE TABS -->
      @if (activeTab() === 'form') {
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          <!-- Request Form Section -->
          <div class="lg:col-span-7 bg-white rounded-[2.5rem] shadow-xl border border-slate-200 p-8 lg:p-10 space-y-6">
            <div class="border-b border-slate-100 pb-5">
              <span class="bg-indigo-50 text-indigo-700 border border-indigo-100 px-3 py-1 rounded-full text-xs font-black inline-flex items-center gap-1.5 mb-2">
                <span class="w-1.5 h-1.5 rounded-full bg-indigo-600 animate-pulse"></span>
                ব্যবস্থাপনা ফর্ম
              </span>
              <h3 class="text-2xl font-black text-slate-800">সার্ভিস অর্ডার ও অভিযোগ রিপোর্ট ফর্ম</h3>
              <p class="text-xs font-bold text-slate-400 mt-1">সবগুলো তারকা চিহ্নিত (*) তথ্য নির্ভুলভাবে প্রদান করুন।</p>
            </div>

            <!-- Angular Reactive Form -->
            <form [formGroup]="requestForm" (ngSubmit)="onSubmit()" class="space-y-6">
              
              <!-- Segment toggle for Request Type -->
              <div class="space-y-2">
                <span class="text-xs font-bold text-slate-500 uppercase tracking-wider block">অনুরোধের টাইপ/ধারণ *</span>
                <div class="grid grid-cols-2 gap-3 bg-slate-50 p-1.5 rounded-2xl border border-slate-200">
                  <label 
                    class="flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl font-bold text-xs cursor-pointer transition-all border border-transparent select-none"
                    [class.bg-white]="requestForm.get('requestType')?.value === 'quote'"
                    [class.text-indigo-900]="requestForm.get('requestType')?.value === 'quote'"
                    [class.shadow-sm]="requestForm.get('requestType')?.value === 'quote'"
                    [class.border-slate-200]="requestForm.get('requestType')?.value === 'quote'"
                    [class.text-slate-400]="requestForm.get('requestType')?.value !== 'quote'"
                  >
                    <input 
                      type="radio" 
                      name="requestType" 
                      value="quote" 
                      formControlName="requestType" 
                      class="hidden"
                    />
                    <mat-icon [class.text-indigo-600]="requestForm.get('requestType')?.value === 'quote'">request_quote</mat-icon>
                    সার্ভিস কোটেশন অনুরোধ
                  </label>
                  <label 
                    class="flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl font-bold text-xs cursor-pointer transition-all border border-transparent select-none"
                    [class.bg-white]="requestForm.get('requestType')?.value === 'issue'"
                    [class.text-red-900]="requestForm.get('requestType')?.value === 'issue'"
                    [class.shadow-sm]="requestForm.get('requestType')?.value === 'issue'"
                    [class.border-slate-200]="requestForm.get('requestType')?.value === 'issue'"
                    [class.text-slate-400]="requestForm.get('requestType')?.value !== 'issue'"
                  >
                    <input 
                      type="radio" 
                      name="requestType" 
                      value="issue" 
                      formControlName="requestType" 
                      class="hidden"
                    />
                    <mat-icon [class.text-red-500]="requestForm.get('requestType')?.value === 'issue'">report_problem</mat-icon>
                    প্লাম্বিং সমস্যা নিরাময়
                  </label>
                </div>
              </div>

              <!-- Customer Name & Phone Number -->
              <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <!-- Name Field -->
                <div class="space-y-2">
                  <label for="customerName" class="text-xs font-bold text-slate-600 block">গ্রাহকের নাম (Customer Name) *</label>
                  <div class="relative">
                    <span class="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-400 pointer-events-none">
                      <mat-icon class="!text-lg">person</mat-icon>
                    </span>
                    <input 
                      id="customerName"
                      type="text" 
                      formControlName="customerName"
                      placeholder="যেমন: সায়মন চৌধুরী"
                      class="w-full pl-11 pr-4 py-3 bg-slate-50 hover:bg-slate-100/50 focus:bg-white border-2 border-slate-200 focus:border-indigo-600 rounded-2xl outline-none text-slate-700 text-sm font-semibold transition-all shadow-sm"
                    />
                  </div>
                  @if (isFieldInvalid('customerName')) {
                    <p class="text-[11px] text-red-500 font-bold flex items-center gap-1 mt-1">
                      <mat-icon class="!w-4 !h-4 !text-[14px]">error</mat-icon>
                      দয়া করে গ্রাহকের পুরো নাম লিখুন (কমপক্ষে ৩ অক্ষরের)
                    </p>
                  }
                </div>

                <!-- BD Phone Validation Field -->
                <div class="space-y-2">
                  <label for="mobileNumber" class="text-xs font-bold text-slate-600 block">মোবাইল নম্বর (BD Mobile No.) *</label>
                  <div class="relative">
                    <span class="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-400 pointer-events-none">
                      <mat-icon class="!text-lg font-mono">phone_iphone</mat-icon>
                    </span>
                    <input 
                      id="mobileNumber"
                      type="tel" 
                      formControlName="mobileNumber"
                      placeholder="যেমন: ০১৭********"
                      class="w-full pl-11 pr-4 py-3 bg-slate-50 hover:bg-slate-100/50 focus:bg-white border-2 border-slate-200 focus:border-indigo-600 rounded-2xl outline-none text-slate-700 text-sm font-semibold transition-all shadow-sm"
                    />
                  </div>
                  @if (isFieldInvalid('mobileNumber')) {
                    <p class="text-[11px] text-red-500 font-bold flex items-center gap-1 mt-1">
                      <mat-icon class="!w-4 !h-4 !text-[14px]">error</mat-icon>
                      সঠিক ১১-ডিজিটের মোবাইল নম্বর দিন (যেমন: ০১৭১২৩৪৫৬৭৮)
                    </p>
                  } @else {
                    <p class="text-[10px] text-slate-400 font-semibold italic">যেমন: ০১৭১২৩৪৫৬৭৮</p>
                  }
                </div>
              </div>

              <!-- Address/Location & Service Category -->
              <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <!-- Location -->
                <div class="space-y-2">
                  <label for="address" class="text-xs font-bold text-slate-600 block">ঠিকানা / এলাকা (Address & Location) *</label>
                  <div class="relative">
                    <span class="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-400 pointer-events-none">
                      <mat-icon class="!text-lg">room</mat-icon>
                    </span>
                    <input 
                      id="address"
                      type="text" 
                      formControlName="address"
                      placeholder="যেমন: ব্লক-বি, রোড-৫, বনশ্রী, ঢাকা"
                      class="w-full pl-11 pr-4 py-3 bg-slate-50 hover:bg-slate-100/50 focus:bg-white border-2 border-slate-200 focus:border-indigo-600 rounded-2xl outline-none text-slate-700 text-sm font-semibold transition-all shadow-sm"
                    />
                  </div>
                  @if (isFieldInvalid('address')) {
                    <p class="text-[11px] text-red-500 font-bold flex items-center gap-1 mt-1">
                      <mat-icon class="!w-4 !h-4 !text-[14px]">error</mat-icon>
                      অনুকুল ঠিকানা উল্লেখ করুন। (কমপক্ষে ৫ অক্ষরের)
                    </p>
                  }
                </div>

                <!-- Service Category Selection dropdown -->
                <div class="space-y-2">
                  <label for="serviceCategory" class="text-xs font-bold text-slate-600 block">সার্ভিসের ধরণ (Service Category) *</label>
                  <div class="relative">
                    <span class="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-400 pointer-events-none">
                      <mat-icon class="!text-lg">handyman</mat-icon>
                    </span>
                    <select 
                      id="serviceCategory"
                      formControlName="serviceCategory"
                      class="w-full pl-11 pr-4 py-3 bg-slate-50 hover:bg-slate-100/55 border-2 border-slate-200 focus:border-indigo-600 rounded-2xl outline-none text-slate-700 text-sm font-semibold transition-all shadow-sm appearance-none cursor-pointer"
                    >
                      <option value="লিক ও লিক রিপেয়ার">লিক ও ফুটো মেরামত (Leakage Repair)</option>
                      <option value="পাইপলাইন ও ড্রেনেজ">পাইপলাইন ও ড্রেনেজ ফিটিংস (Drainage & Pipe)</option>
                      <option value="স্যানিটারি কমোড ও বেসিন">স্যানিটারি কমোড ও বেসিন স্থাপন (Basin & Sanitaries)</option>
                      <option value="ট্যাঙ্ক স্থাপন ও ওয়াটার মেইন">ট্যাঙ্ক স্থাপন ও গভীর নলকূপ (Water Tanks)</option>
                      <option value="পাম্প ও ওয়াটার হিটার">পাম্প ও ওয়াটার হিটার (Pump & Geyser Repair)</option>
                      <option value="অন্যান্য বিষয়">অন্যান্য জেনারেল প্লাম্বিং কাজ (Others)</option>
                    </select>
                    <span class="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 pointer-events-none">
                      <mat-icon class="!text-lg">keyboard_arrow_down</mat-icon>
                    </span>
                  </div>
                </div>
              </div>

              <!-- Urgency Level & Work Expected Date -->
              <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <!-- Urgency Level -->
                <div class="space-y-2">
                  <span class="text-xs font-bold text-slate-600 block">কাজের প্রয়োজনীয়তা / জরুরি অবস্থা *</span>
                  <div class="flex gap-2">
                    <button 
                      (click)="setUrgency('normal')"
                      type="button"
                      [class]="'flex-1 flex flex-col items-center justify-center p-3 border-2 rounded-2xl transition-all cursor-pointer select-none text-center ' + 
                        (requestForm.get('urgency')?.value === 'normal' ? 'bg-indigo-50 border-indigo-600 text-indigo-900 shadow-sm' : 'bg-slate-50 hover:bg-slate-100/30 border-slate-200 text-slate-500')"
                    >
                      <mat-icon class="text-indigo-600 mb-1">sentiment_satisfied</mat-icon>
                      <span class="text-xs font-bold font-sans">সাধারণ</span>
                      <span class="text-[8px] opacity-60">Normal (1-2 days)</span>
                    </button>
                    
                    <button 
                      (click)="setUrgency('urgent')"
                      type="button"
                      [class]="'flex-1 flex flex-col items-center justify-center p-3 border-2 rounded-2xl transition-all cursor-pointer select-none text-center ' + 
                        (requestForm.get('urgency')?.value === 'urgent' ? 'bg-orange-50 border-orange-600 text-orange-900 shadow-sm' : 'bg-slate-50 hover:bg-slate-100/30 border-slate-200 text-slate-500')"
                    >
                      <mat-icon class="text-orange-600 mb-1">warning</mat-icon>
                      <span class="text-xs font-bold font-sans">জরুরি</span>
                      <span class="text-[8px] opacity-60">Urgent (Today)</span>
                    </button>

                    <button 
                      (click)="setUrgency('emergency')"
                      type="button"
                      [class]="'flex-1 flex flex-col items-center justify-center p-3 border-2 rounded-2xl transition-all cursor-pointer select-none text-center ' + 
                        (requestForm.get('urgency')?.value === 'emergency' ? 'bg-red-50 border-red-600 text-red-900 shadow-sm' : 'bg-slate-50 hover:bg-slate-100/30 border-slate-200 text-slate-500')"
                    >
                      <mat-icon class="text-red-600 mb-1">error</mat-icon>
                      <span class="text-xs font-bold font-sans">শতভাগ জরুরি</span>
                      <span class="text-[8px] opacity-60">Emergency</span>
                    </button>
                  </div>
                </div>

                <!-- Expected Date -->
                <div class="space-y-2">
                  <label for="expectedDate" class="text-xs font-bold text-slate-600 block">সম্ভাব্য পরিদর্শনের তারিখ (Expected Date)</label>
                  <div class="relative">
                    <span class="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-400 pointer-events-none">
                      <mat-icon class="!text-lg">today</mat-icon>
                    </span>
                    <input 
                      id="expectedDate"
                      type="date" 
                      formControlName="expectedDate"
                      class="w-full pl-11 pr-4 py-3 bg-slate-50 hover:bg-slate-100/50 focus:bg-white border-2 border-slate-200 focus:border-indigo-600 rounded-2xl outline-none text-slate-700 text-sm font-semibold transition-all shadow-sm"
                    />
                  </div>
                </div>
              </div>

              <!-- Description -->
              <div class="space-y-2">
                <label for="description" class="text-xs font-bold text-slate-600 block">সমস্যা বা কাজের বিবরণ (Description Of Need) *</label>
                <textarea 
                  id="description"
                  formControlName="description"
                  rows="4"
                  placeholder="যেমন: ৩য় তলার কিচেনের সিঙ্ক পাইপে লিক হচ্ছে এবং পানি চুইয়ে দেয়াল ভিজছে। দ্রুত মেরামত এবং পাইপ চেঞ্জ করা প্রয়োজন।"
                  class="w-full px-5 py-4 bg-slate-50 hover:bg-slate-100/50 focus:bg-white border-2 border-slate-200 focus:border-indigo-600 rounded-2xl outline-none text-slate-700 text-sm font-semibold transition-all shadow-sm resize-none"
                ></textarea>
                @if (isFieldInvalid('description')) {
                  <p class="text-[11px] text-red-500 font-bold flex items-center gap-1 mt-1">
                    <mat-icon class="!w-4 !h-4 !text-[14px]">error</mat-icon>
                    অনুরোধের বিবরণ লিখুন (কমপক্ষে ১০টি অক্ষর লিখুন যাতে আমাদের কর্মীরা সঠিকভাবে বুঝতে পারেন)
                  </p>
                }
              </div>

              <!-- Action button details -->
              <div class="flex items-center gap-4 border-t border-slate-100 pt-6">
                <!-- Reset Form -->
                <button 
                  (click)="resetForm()"
                  type="button"
                  class="bg-slate-100 text-slate-600 px-6 py-4 rounded-2xl font-bold hover:bg-slate-200 hover:text-slate-800 transition-all text-xs flex items-center gap-2 cursor-pointer shadow-sm active:scale-95"
                >
                  <mat-icon class="!text-[16px] !w-4 !h-4">restart_alt</mat-icon>
                  ফর্ম সাফ করুন
                </button>
                <!-- Submit Request -->
                <button 
                  type="submit"
                  [disabled]="isFormSubmitting() || requestForm.invalid"
                  class="flex-1 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-black py-4 px-8 rounded-2xl shadow-xl hover:shadow-indigo-100 hover:scale-[1.02] active:scale-95 transition-all text-xs flex items-center justify-center gap-2 cursor-pointer border-none"
                >
                  @if (isFormSubmitting()) {
                    <span class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    প্রসেস হচ্ছে, অনুগ্রহ করে অপেক্ষা করুন...
                  } @else {
                    <mat-icon>send</mat-icon>
                    অনুরোধ বা অভিযোগ জমা দিন (Submit Request)
                  }
                </button>
              </div>
            </form>
          </div>

          <!-- Static Guidelines Box & Info Panel -->
          <div class="lg:col-span-5 space-y-6">
            <!-- Urgent Helplines -->
            <div class="bg-gradient-to-br from-indigo-950 to-slate-900 rounded-[2.5rem] p-8 text-white relative overflow-hidden shadow-2xl border border-indigo-900">
              <div class="absolute -top-10 -right-10 w-40 h-40 bg-zinc-50 opacity-5 rounded-full blur-2xl"></div>
              
              <div class="relative z-10 space-y-6">
                <div class="w-12 h-12 bg-white/10 border border-white/10 rounded-2xl flex items-center justify-center text-indigo-400 shadow-inner">
                  <mat-icon class="!text-[24px]">support_agent</mat-icon>
                </div>
                <div>
                  <h3 class="text-xl font-black">সরাসরি জরুরি হটলাইন সহায়তা</h3>
                  <p class="text-indigo-200/70 text-xs mt-1.5 leading-relaxed">
                    প্লাম্বিং জনিত অত্যন্ত জরুরি সমস্যায় অথবা সরাসরি সাইট পরিদর্শনের জন্য ফোনে আমাদের সাথে যোগাযোগ করুন।
                  </p>
                </div>
                <div class="border-t border-white/10 pt-5 space-y-4">
                  <div class="flex items-center gap-3.5">
                    <div class="w-10 h-10 bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 rounded-xl flex items-center justify-center">
                      <mat-icon class="!text-[18px]">phone_forwarded</mat-icon>
                    </div>
                    <div>
                      <p class="text-[9px] font-bold text-indigo-300 uppercase tracking-widest leading-none">সোহেল ভাই (মালিক)</p>
                      <p class="text-base font-black font-mono text-emerald-400 mt-1">০১৮******** (018xx-xxxxxx)</p>
                    </div>
                  </div>

                  <div class="flex items-center gap-3.5">
                    <div class="w-10 h-10 bg-indigo-500/20 border border-idigo-500/30 text-indigo-400 rounded-xl flex items-center justify-center">
                      <mat-icon class="!text-[18px]">contact_phone</mat-icon>
                    </div>
                    <div>
                      <p class="text-[9px] font-bold text-indigo-300 uppercase tracking-widest leading-none">হেড অফিস ও শোরুম</p>
                      <p class="text-base font-black font-mono text-indigo-300 mt-1">০১৭******** (017xx-xxxxxx)</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- FAQ / Helpful Tips Box -->
            <div class="bg-white rounded-[2.5rem] border border-slate-200 p-8 shadow-xl space-y-6">
              <h4 class="font-black text-slate-800 text-lg flex items-center gap-2">
                <mat-icon class="text-amber-500">lightbulb</mat-icon>
                জরুরি গাইডলাইন ও করনীয় কাজ
              </h4>
              <div class="space-y-4 text-xs font-semibold text-slate-600 leading-relaxed">
                <div class="flex gap-3 bg-red-50/50 p-4 rounded-2xl border border-red-100">
                  <mat-icon class="text-red-500 shrink-0">block</mat-icon>
                  <div>
                    <strong class="text-red-800">পানির মেইন লাইনের ভাল্ব বন্ধ করুন:</strong>
                    <p class="text-slate-500 mt-1">যদি আপনার ওয়াশরুম বা কিচেনে তীব্র লিক হয়, তবে আমাদের কর্মী আসার পূর্বে দ্রুত মূল মেইন বাটার ভাল্ব টি বন্ধ করে রাখুন।</p>
                  </div>
                </div>
                
                <div class="flex gap-3 bg-indigo-50/40 p-4 rounded-2xl border border-indigo-100">
                  <mat-icon class="text-indigo-600 shrink-0">task_alt</mat-icon>
                  <div>
                    <strong class="text-indigo-800">কোটেশনের ফ্রি আলোচনা:</strong>
                    <p class="text-slate-500 mt-1">নতুন সাইটের ড্রয়িং মাফিক স্যানিটারী কাজের সম্ভাব্য বাজেট ও খরচের কোটেশন একদম বিনামূল্যে প্রদান করা হয়।</p>
                  </div>
                </div>

                <div class="flex gap-3 bg-emerald-50/40 p-4 rounded-2xl border border-emerald-100">
                  <mat-icon class="text-emerald-600 shrink-0">shield</mat-icon>
                  <div>
                    <strong class="text-emerald-800">দক্ষ ও অভিজ্ঞ টেকনিশিয়ান:</strong>
                    <p class="text-slate-500 mt-1">মেসার্স সোহেল এন্টারপ্রাইজ-এর তালিকাভুক্ত অভিজ্ঞ লাইসেন্সধারী কর্মচারীদের দ্বারাই শুধু মানসম্মত সার্ভিস নিশ্চিত করা হয়।</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      }

      <!-- SUBMITTED REQUESTS DASHBOARD FOR WORKERS/ADMINS -->
      @if (activeTab() === 'list') {
        <div class="bg-white rounded-[2.5rem] shadow-xl border border-slate-200 p-6 md:p-8 space-y-6">
          
          <!-- Filters & Header Row -->
          <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-100 pb-5">
            <div>
              <h3 class="text-2xl font-black text-slate-800 flex items-center gap-2">
                রিকোয়েস্ট ডাটাবেজ
                <span class="text-sm bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full font-black">
                  {{ filteredRequests().length }} টি রেকর্ডেড
                </span>
              </h3>
              <p class="text-[11px] font-bold text-slate-400 mt-1 uppercase tracking-wider">
                অনুরোধসমূহের অবস্থা ট্র্যাকিং করুন, টেকনিশিয়ান এসাইন করুন এবং স্ট্যাটাস পরিবর্তন করুন
              </p>
            </div>

            <!-- Interactive Filters -->
            <div class="flex flex-wrap items-center gap-3 w-full md:w-auto">
              <!-- Search bar -->
              <div class="relative w-full sm:w-60">
                <span class="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 pointer-events-none">
                  <mat-icon class="!text-sm">search</mat-icon>
                </span>
                <input 
                  type="text" 
                  [formControl]="searchControl"
                  placeholder="গ্রাহক বা মোবাইল খুঁজুন..."
                  class="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:border-indigo-600 focus:bg-white transition-all shadow-sm"
                />
              </div>

              <!-- Filter Request Type dropdown -->
              <div>
                <select 
                  [formControl]="filterTypeControl"
                  class="px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:border-indigo-600 transition-all shadow-sm cursor-pointer"
                >
                  <option value="all">সব টাইপ (All Types)</option>
                  <option value="quote">সার্ভিস কোটেশন অনুরোধ</option>
                  <option value="issue">প্লাম্বিং সমস্যা</option>
                </select>
              </div>

              <!-- Filter Status dropdown -->
              <div>
                <select 
                  [formControl]="filterStatusControl"
                  class="px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:border-indigo-600 transition-all shadow-sm cursor-pointer"
                >
                  <option value="all">সব স্ট্যাটাস</option>
                  <option value="Pending">Pending (অপেক্ষমান)</option>
                  <option value="Contacted">Contacted (যোগাযোগকৃত)</option>
                  <option value="In Progress">In Progress (চলমান)</option>
                  <option value="Resolved">Resolved (সমাধানকৃত)</option>
                  <option value="Cancelled">Cancelled (বাতিলকৃত)</option>
                </select>
              </div>
            </div>
          </div>

          <!-- Submitted Requests Table/List -->
          <div class="overflow-x-auto">
            @for (req of filteredRequests(); track req.id) {
              <div class="bg-slate-50 hover:bg-slate-100/50 rounded-3xl border-2 border-slate-100/80 p-5 md:p-6 mb-4 relative hover:border-indigo-200 hover:shadow-md transition-all">
                <div class="flex flex-col lg:flex-row justify-between lg:items-center gap-6">
                  
                  <!-- Left: Core Information details -->
                  <div class="space-y-3.5 flex-1">
                    <!-- Badges details -->
                    <div class="flex flex-wrap items-center gap-2">
                      <span class="text-[10px] font-black text-slate-400 uppercase tracking-widest bg-slate-200 border border-slate-300/40 px-2.5 py-0.5 rounded-full">
                        {{ req.trackingNumber }}
                      </span>
                      
                      @if (req.requestType === 'quote') {
                        <span class="bg-indigo-100 text-indigo-700 px-3 py-0.5 rounded-full text-[10px] font-black flex items-center gap-1">
                          <mat-icon class="!text-[12px] !w-3 !h-3">request_quote</mat-icon>
                          সার্ভিস কোটেশন
                        </span>
                      } @else {
                        <span class="bg-red-100 text-red-700 px-3 py-0.5 rounded-full text-[10px] font-black flex items-center gap-1">
                          <mat-icon class="!text-[12px] !w-3 !h-3">report_problem</mat-icon>
                          প্লাম্বিং সমস্যা
                        </span>
                      }

                      <span class="bg-slate-100 border border-slate-200 text-slate-700 px-2.5 py-0.5 rounded-full text-[10px] font-bold">
                        {{ req.serviceCategory }}
                      </span>

                      <!-- Status Badge -->
                      <span [class]="'px-3 py-0.5 rounded-full text-[10px] font-black flex items-center gap-1 ' + 
                        (req.status === 'Pending' ? 'bg-amber-100 text-amber-700' : 
                         req.status === 'Contacted' ? 'bg-indigo-100 text-indigo-700' : 
                         req.status === 'In Progress' ? 'bg-blue-100 text-blue-700' : 
                         req.status === 'Resolved' ? 'bg-emerald-100 text-emerald-700' : 
                         'bg-red-100 text-red-700')"
                      >
                        <span class="w-1.5 h-1.5 rounded-full bg-current"></span>
                        {{ getStatusLabel(req.status) }}
                      </span>

                      <!-- Urgency details -->
                      @if (req.urgency !== 'normal') {
                        <span [class]="'px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider flex items-center gap-1 ' + 
                          (req.urgency === 'emergency' ? 'bg-red-600 text-white animate-pulse' : 'bg-orange-100 text-orange-700')"
                        >
                          <mat-icon class="!text-[11px] !w-3 !h-3">warning</mat-icon>
                          {{ req.urgency === 'emergency' ? 'ক্ষুদে ইমার্জেন্সি' : 'জরুরি অবস্থা' }}
                        </span>
                      }
                    </div>

                    <!-- Client Profile detail -->
                    <div>
                      <h4 class="text-lg font-black text-slate-800 inline-flex items-center gap-2">
                        {{ req.customerName }}
                        <a href="tel:{{ req.mobileNumber }}" class="text-sm font-black font-mono text-indigo-600 hover:underline inline-flex items-center gap-0.5">
                          <mat-icon class="!text-sm select-none pointer-events-none">phone</mat-icon>
                          {{ req.mobileNumber }}
                        </a>
                      </h4>
                      <p class="text-xs font-bold text-slate-500 flex items-center gap-1 mt-1">
                        <mat-icon class="!text-sm text-slate-400">room</mat-icon>
                        এলাকা ও ঠিকানা: <span class="text-slate-800 font-semibold">{{ req.address }}</span>
                      </p>
                    </div>

                    <!-- Description -->
                    <div class="bg-white/80 p-3.5 rounded-2xl border border-slate-200/50 text-xs text-slate-700 font-semibold leading-relaxed">
                      {{ req.description }}
                    </div>

                    <!-- Footer line dates -->
                    <div class="flex flex-wrap items-center gap-x-5 gap-y-2 text-[10px] text-slate-400 font-bold">
                      <span class="flex items-center gap-1">
                        <mat-icon class="!text-xs">calendar_today</mat-icon>
                        জমা দেওয়ার তারিখ: <span class="text-slate-600 font-semibold">{{ req.date }}</span>
                      </span>

                      @if (req.expectedDate) {
                        <span class="flex items-center gap-1">
                          <mat-icon class="!text-xs">today</mat-icon>
                          ভিজিটের সম্ভাব্য তারিখ: <span class="text-indigo-600 font-black">{{ req.expectedDate | date:'dd.MM.yyyy' }}</span>
                        </span>
                      }
                    </div>
                  </div>

                  <!-- Right: Admin Action Controller Box -->
                  <div class="flex flex-wrap lg:flex-col lg:items-end justify-between items-center gap-4 bg-white/40 xl:bg-white/60 p-4 rounded-2xl border border-slate-200/70 xl:min-w-[240px] shrink-0 self-stretch justify-around lg:justify-center">
                    <!-- Change Status Menu dropdown -->
                    <div class="w-full text-left lg:text-right space-y-1">
                      <span class="text-[10px] font-black text-slate-400 uppercase tracking-widest block">স্ট্যাটাস পরিবর্তন</span>
                      <select 
                        (change)="onStatusChange(req.id, $event)"
                        [value]="req.status"
                        class="w-full lg:w-auto px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold shadow-sm outline-none cursor-pointer focus:border-indigo-600"
                      >
                        <option value="Pending">Pending (অপেক্ষমান)</option>
                        <option value="Contacted">Contacted (যোগাযোগকৃত)</option>
                        <option value="In Progress">In Progress (চলমান)</option>
                        <option value="Resolved">Resolved (মিমাংসিত/সম্পন্ন)</option>
                        <option value="Cancelled">Cancelled (বাতিলকৃত)</option>
                      </select>
                    </div>

                    <!-- Employee Assignment Dropdown -->
                    <div class="w-full text-left lg:text-right space-y-1">
                      <span class="text-[10px] font-black text-slate-400 uppercase tracking-widest block">কর্মচারী এসাইন করুন</span>
                      <select 
                        (change)="onEmployeeAssign(req.id, $event)"
                        [value]="req.assignedEmployeeName || 'অনির্ধারিত'"
                        class="w-full lg:w-auto px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold shadow-sm outline-none cursor-pointer focus:border-indigo-600"
                      >
                        <option value="অনির্ধারিত">অনির্ধারিত (Unassigned)</option>
                        @for (emp of localEmployees(); track emp.id) {
                          <option [value]="emp.name">{{ emp.name }}</option>
                        }
                      </select>
                    </div>

                    <!-- Delete Single Request option -->
                    <div class="w-full flex justify-end">
                      <button 
                        (click)="deleteRequest(req.id)"
                        type="button"
                        class="px-4 py-2 border border-red-200 text-red-600 bg-red-50/50 hover:bg-red-600 hover:text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1 cursor-pointer w-full justify-center lg:w-auto active:scale-95"
                      >
                        <mat-icon class="!text-[14px] !w-3.5 !h-3.5">delete_forever</mat-icon>
                        মুছে ফেলুন
                      </button>
                    </div>
                  </div>

                </div>
              </div>
            } @empty {
              <div class="text-center py-20 bg-slate-50 border-2 border-dashed border-slate-200 rounded-3xl">
                <mat-icon class="!text-slate-200 !w-20 !h-20 !text-[80px] mb-4 select-none">assignment</mat-icon>
                <h4 class="text-lg font-black text-slate-800">কোনো অনুরোধপত্র বা রিপোর্ট পাওয়া যায়নি</h4>
                <p class="text-slate-400 font-bold text-xs mt-1">সবগুলো ফিল্টার রিসেট করুন অথবা একটি নতুন কন্টাক্ট অনুরোধ জমা দিয়ে সচল করুন।</p>
                @if (searchControl.value || filterTypeControl.value !== 'all' || filterStatusControl.value !== 'all') {
                  <button 
                    (click)="clearFilters()"
                    type="button" 
                    class="mt-6 bg-indigo-600 text-white font-bold py-2 px-5 px-6 rounded-xl hover:bg-indigo-700 shadow-lg text-xs transition-transform cursor-pointer border-none"
                  >
                    সার্চ ফিল্টার রিসেট করুন
                  </button>
                }
              </div>
            }
          </div>

        </div>
      }
    </div>
  `,
  styles: [`
    select {
      background-position: right 0.75rem center;
    }
  `]
})
export class ContactRequestComponent implements OnInit {
  dataService = inject(DataService);
  notificationService = inject(NotificationService);

  activeTab = signal<'form' | 'list'>('form');
  isFormSubmitting = signal(false);
  
  // Controls for listing and searching
  searchControl = new FormControl('');
  filterTypeControl = new FormControl('all');
  filterStatusControl = new FormControl('all');

  // Employee details from local storage key "sohel_enterprise_employees"
  localEmployees = signal<LocalEmployee[]>([]);

  // The main contact/quote reactive form
  requestForm!: FormGroup;

  ngOnInit() {
    this.initForm();
    this.loadLocalEmployees();
  }

  initForm() {
    this.requestForm = new FormGroup({
      requestType: new FormControl('issue', [Validators.required]),
      customerName: new FormControl('', [Validators.required, Validators.minLength(3)]),
      // BD Mobile Pattern: 11 digits, starts with 013-019 (01 followed by 3-9, then 8 digits)
      mobileNumber: new FormControl('', [
        Validators.required, 
        Validators.pattern(/^01[3-9]\d{8}$/)
      ]),
      address: new FormControl('', [Validators.required, Validators.minLength(5)]),
      serviceCategory: new FormControl('লিক ও লিক রিপেয়ার', [Validators.required]),
      urgency: new FormControl('normal', [Validators.required]),
      expectedDate: new FormControl(''),
      description: new FormControl('', [Validators.required, Validators.minLength(10)])
    });
  }

  loadLocalEmployees() {
    try {
      const dataStr = localStorage.getItem('sohel_enterprise_employees');
      if (dataStr) {
        const parsed = JSON.parse(dataStr);
        if (parsed && Array.isArray(parsed)) {
          this.localEmployees.set(parsed.map((item: { id: string | number; name: string; phone?: string }) => ({
            id: typeof item.id === 'number' ? item.id : parseInt(String(item.id), 10) || 0,
            name: item.name,
            phone: item.phone || ''
          })));
        }
      }
    } catch (e) {
      console.warn('Failed to read local employee cache', e);
    }
  }

  isFieldInvalid(fieldName: string): boolean {
    const field = this.requestForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  setUrgency(level: 'normal' | 'urgent' | 'emergency') {
    this.requestForm.get('urgency')?.setValue(level);
  }

  // Submitted requests selectors based on active search controls and selects
  filteredRequests = computed(() => {
    const list = this.dataService.serviceRequests();
    const searchVal = (this.searchControl.value || '').toLowerCase().trim();
    const typeVal = this.filterTypeControl.value || 'all';
    const statusVal = this.filterStatusControl.value || 'all';

    return list.filter(item => {
      // Search matches
      const matchesSearch = !searchVal || 
        item.customerName.toLowerCase().includes(searchVal) || 
        item.mobileNumber.toLowerCase().includes(searchVal) || 
        item.trackingNumber.toLowerCase().includes(searchVal) || 
        item.address.toLowerCase().includes(searchVal);

      // Type matcher
      const matchesType = typeVal === 'all' || item.requestType === typeVal;

      // Status matcher
      const matchesStatus = statusVal === 'all' || item.status === statusVal;

      return matchesSearch && matchesType && matchesStatus;
    });
  });

  resetForm() {
    this.requestForm.reset({
      requestType: 'issue',
      customerName: '',
      mobileNumber: '',
      address: '',
      serviceCategory: 'লিক ও লিক রিপেয়ার',
      urgency: 'normal',
      expectedDate: '',
      description: ''
    });
    this.notificationService.warning('ফর্মের সমস্ত ডাটা রিসেট হয়েছে!');
  }

  onSubmit() {
    if (this.requestForm.invalid) {
      // Mark all as touched to show errors
      this.requestForm.markAllAsTouched();
      this.notificationService.error('দয়া করে সব ফিল্ডে সঠিক ও ভ্যালিড তথ্য প্রদান করুন!');
      return;
    }

    this.isFormSubmitting.set(true);

    // Simulate small latency block for pristine production UX
    setTimeout(() => {
      try {
        const rawValues = this.requestForm.value;
        const newReq = this.dataService.createServiceRequest(rawValues);
        
        // Success notification message with tracking number
        this.notificationService.success(`সাফল্যের সাথে অনুরোধ জমা নেওয়া হয়েছে! ট্র্যাকিং নম্বর: ${newReq.trackingNumber}`);
        this.activeTab.set('list');
        this.isFormSubmitting.set(false);
        this.initForm(); // re-init blank form
      } catch (err) {
        console.error(err);
        this.notificationService.error('অনুরোধ প্রসেস করার সময় একটি রহস্যময় সমস্যা হয়েছে!');
        this.isFormSubmitting.set(false);
      }
    }, 900);
  }

  onStatusChange(id: number, event: Event) {
    const selectEl = event.target as HTMLSelectElement;
    const newStatus = selectEl.value as ServiceRequest['status'];
    this.dataService.updateServiceRequestStatus(id, newStatus);
    this.notificationService.success(`রিকোয়েস্টের স্ট্যাটাস পরিবর্তন করে "${this.getStatusLabel(newStatus)}" করা হয়েছে।`);
  }

  onEmployeeAssign(id: number, event: Event) {
    const selectEl = event.target as HTMLSelectElement;
    const empName = selectEl.value;
    this.dataService.updateServiceRequestEmployee(id, empName);
    this.notificationService.success(`রিকোয়েস্টে কর্মচারী "${empName}" কে নিযুক্ত করা হয়েছে।`);
  }

  deleteRequest(id: number) {
    if (confirm('আপনি কি নিশ্চিত যে আপনি এই অনুরোধটি রেকর্ড থেকে ডিলিট করে দিতে চান?')) {
      this.dataService.deleteServiceRequest(id);
      this.notificationService.warning('অনুরোধটি স্থায়ীভাবে মুছে ফেলা হয়েছে।');
    }
  }

  clearFilters() {
    this.searchControl.setValue('');
    this.filterTypeControl.setValue('all');
    this.filterStatusControl.setValue('all');
    this.notificationService.success('ফিল্টারসমূহ রিসেট করা হয়েছে!');
  }

  getStatusLabel(status: ServiceRequest['status']): string {
    switch (status) {
      case 'Pending': return 'অপেক্ষমান (Pending)';
      case 'Contacted': return 'যোগাযোগকৃত (Contacted)';
      case 'In Progress': return 'চলমান (In Progress)';
      case 'Resolved': return 'মিমাংসিত (Resolved)';
      case 'Cancelled': return 'বাতিল (Cancelled)';
      default: return status;
    }
  }
}
