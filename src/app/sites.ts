import {ChangeDetectionStrategy, Component, signal, computed, inject} from '@angular/core';
import {CommonModule} from '@angular/common';
import {MatIconModule} from '@angular/material/icon';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import {DataService, SiteProfile} from './data.service';
import {NotificationService} from './notification.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-sites',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  template: `
    <div class="space-y-8 print:space-y-0">
      <!-- Dashboard UI (Hidden on Print) -->
      <div class="p-6 bg-white rounded-3xl shadow-xl border border-slate-200 print:hidden">
        <div class="flex justify-between items-center mb-8">
          <div>
            <h2 class="text-3xl font-black text-indigo-950">সাইট প্রোফাইল (Site Profiles)</h2>
            <p class="text-sm font-bold text-slate-400 uppercase tracking-widest mt-1">Manage project sites and documents</p>
          </div>
          <button 
            (click)="showAddModal.set(true)"
            type="button"
            class="bg-indigo-600 text-white px-6 py-3 rounded-xl hover:bg-indigo-700 shadow-lg flex items-center gap-2"
          >
            <mat-icon>add_business</mat-icon>
            <span class="font-bold">নতুন সাইট যোগ করুন</span>
          </button>
        </div>

        <!-- Search / Lookup by Control Number -->
        <div class="mb-8 relative max-w-md">
          <label for="siteSearch" class="sr-only">Search by Control No</label>
          <mat-icon class="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">search</mat-icon>
          <input 
            #sSearch
            id="siteSearch"
            type="text" 
            [value]="searchQuery()" 
            (input)="searchQuery.set(sSearch.value)"
            placeholder="কন্ট্রোল নম্বর দিয়ে খুঁজুন (Search by Control No...)"
            class="w-full pl-12 pr-4 py-3 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:border-indigo-600 outline-none font-bold"
          >
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          @for (site of filteredSites(); track site.id) {
            <div class="bg-slate-50 border-2 border-slate-100 rounded-3xl p-6 hover:border-indigo-200 transition-all flex flex-col">
              <div class="flex justify-between items-start mb-6">
                <div class="flex-1">
                  <div class="bg-indigo-900 text-white px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest inline-block mb-2">
                    {{ site.controlNumber }}
                  </div>
                  <h3 class="text-2xl font-black text-slate-900 leading-tight">{{ site.siteName }}</h3>
                  <p class="text-sm font-bold text-slate-500 flex items-center gap-1 mt-1">
                    <mat-icon class="!text-xs">person</mat-icon>
                    {{ site.customerName }}
                  </p>
                  <p class="text-sm font-bold text-slate-500 flex items-center gap-1 mt-0.5">
                    <mat-icon class="!text-xs">location_on</mat-icon>
                    {{ site.location }}
                  </p>
                </div>
                <div [class]="'px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ' + 
                  (site.status === 'Completed' ? 'bg-emerald-100 text-emerald-700' : 'bg-indigo-100 text-indigo-700')">
                  {{ site.status === 'Completed' ? 'সম্পন্ন' : 'চলমান' }}
                </div>
              </div>

              @if (site.imageUrl) {
                <div class="mb-6 rounded-2xl overflow-hidden h-48 border-2 border-slate-200">
                  <img [src]="site.imageUrl" alt="Site Image" class="w-full h-full object-cover">
                </div>
              }

              <div class="space-y-3 mb-8 mt-auto">
                <div class="flex justify-between items-center text-xs">
                  <span class="text-slate-400 font-bold uppercase tracking-widest">Duration / সময়কাল</span>
                  <span class="font-black text-slate-700">{{ toBengaliNumber(site.duration) }} সপ্তাহ</span>
                </div>
                <div class="flex justify-between items-center text-xs">
                  <span class="text-slate-400 font-bold uppercase tracking-widest">Start Date / শুরু</span>
                  <span class="font-black text-slate-700">{{ toBengaliNumber(site.startDate) }}</span>
                </div>
              </div>

              <div class="flex gap-2">
                <button 
                  (click)="viewSite(site)"
                  type="button"
                  class="flex-1 bg-white border-2 border-slate-200 text-slate-700 py-3 rounded-xl font-bold text-sm hover:bg-slate-900 hover:text-white transition-all flex items-center justify-center gap-2"
                >
                  <mat-icon class="!text-sm">visibility</mat-icon>
                  প্রোফাইল
                </button>
                <button 
                  (click)="shareLink(site, 'site')"
                  type="button"
                  class="bg-indigo-50 text-indigo-600 w-12 h-12 rounded-xl flex items-center justify-center hover:bg-indigo-600 hover:text-white transition-all"
                  title="Share Link (3 Days)"
                  aria-label="Share site profile link"
                >
                  <mat-icon class="!text-sm">share</mat-icon>
                </button>
                <button 
                  (click)="deleteSite(site.id)"
                  type="button"
                  class="w-12 h-12 border-2 border-slate-200 text-slate-400 rounded-xl hover:bg-red-50 hover:text-red-500 hover:border-red-200 flex items-center justify-center"
                  aria-label="Delete site profile"
                >
                  <mat-icon>delete</mat-icon>
                </button>
              </div>
            </div>
          } @empty {
            <div class="col-span-full p-20 text-center bg-slate-50 rounded-3xl border-4 border-dashed border-slate-200">
               <mat-icon class="!text-6xl text-slate-200 mb-4">domain_verification</mat-icon>
               <p class="text-slate-400 font-bold uppercase tracking-widest italic">কোন সাইট প্রোফাইল পাওয়া যায়নি</p>
            </div>
          }
        </div>
      </div>

      <!-- Add Site Modal -->
      @if (showAddModal()) {
        <div class="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm print:hidden">
          <div class="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden">
            <div class="bg-indigo-950 p-6 text-white flex justify-between items-center">
              <div>
                <h3 class="text-xl font-black tracking-tight">নতুন সাইট প্রোফাইল</h3>
                <p id="addSiteDesc" class="text-[10px] font-bold opacity-50 uppercase tracking-widest mt-0.5">Create new project record</p>
              </div>
              <button (click)="showAddModal.set(false)" type="button" class="hover:bg-white/10 p-2 rounded-full transition-colors" aria-label="Close">
                <mat-icon>close</mat-icon>
              </button>
            </div>
            
            <div class="p-8 grid grid-cols-2 gap-6">
              <div class="col-span-2 bg-indigo-50/50 p-4 rounded-2xl border-2 border-indigo-100">
                <p class="text-[10px] font-black text-indigo-400 uppercase tracking-[0.2em] mb-4">Customer Info / গ্রাহকের তথ্য</p>
                <div class="grid grid-cols-2 gap-4">
                  <div class="group">
                    <label for="cName" class="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Customer Name / গ্রাহকের নাম</label>
                    <input #cNameIn id="cName" type="text" [value]="newSite().customerName" (input)="updateNewSite('customerName', cNameIn.value)" class="w-full border-2 border-slate-100 bg-white rounded-xl px-4 py-3 outline-none focus:border-indigo-600 font-bold" placeholder="গ্রাহকের নাম">
                  </div>
                  <div class="group">
                    <label for="cMobile" class="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Mobile No / মোবাইল নং</label>
                    <input 
                      #cMobileIn 
                      id="cMobile" 
                      type="tel" 
                      [value]="newSite().mobileNumber" 
                      (input)="updateNewSite('mobileNumber', cMobileIn.value)" 
                      class="w-full border-2 border-slate-100 bg-white rounded-xl px-4 py-3 outline-none focus:border-indigo-600 font-bold" 
                      placeholder="০১XXXXXXXXX"
                      maxlength="15"
                    >
                  </div>
                </div>
              </div>

              <div class="group col-span-2">
                <label for="siteName" class="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Site Name / সাইটের নাম</label>
                <input #sNameIn id="siteName" type="text" [value]="newSite().siteName" (input)="updateNewSite('siteName', sNameIn.value)" class="w-full border-2 border-slate-100 bg-slate-50 rounded-xl px-4 py-3 outline-none focus:border-indigo-600 focus:bg-white font-bold" placeholder="উদা: হার্ডওয়্যার প্রজেক্ট">
              </div>
              <div class="group">
                <label for="siteLoc" class="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Location / এলাকা</label>
                <input #sLocIn id="siteLoc" type="text" [value]="newSite().location" (input)="updateNewSite('location', sLocIn.value)" class="w-full border-2 border-slate-100 bg-slate-50 rounded-xl px-4 py-3 outline-none focus:border-indigo-600 focus:bg-white font-bold" placeholder="ফরিদপুর, ঝিলটুলি">
              </div>
              <div class="group">
                <label for="siteDur" class="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Duration / সময়কাল (সপ্তাহ)</label>
                <input #sDurIn id="siteDur" type="text" [value]="newSite().duration" (input)="updateNewSite('duration', sDurIn.value)" class="w-full border-2 border-slate-100 bg-slate-50 rounded-xl px-4 py-3 outline-none focus:border-indigo-600 focus:bg-white font-bold" placeholder="2">
              </div>
              <div class="group col-span-2">
                <label for="siteAddr" class="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Address / ঠিকানা</label>
                <input #sAddrIn id="siteAddr" type="text" [value]="newSite().address" (input)="updateNewSite('address', sAddrIn.value)" class="w-full border-2 border-slate-100 bg-slate-50 rounded-xl px-4 py-3 outline-none focus:border-indigo-600 focus:bg-white font-bold" placeholder="বিস্তারিত ঠিকানা লিখুন">
              </div>
              <div class="group">
                <label for="siteHeight" class="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Height / উচ্চতা</label>
                <input #sHeightIn id="siteHeight" type="text" [value]="newSite().height" (input)="updateNewSite('height', sHeightIn.value)" class="w-full border-2 border-slate-100 bg-slate-50 rounded-xl px-4 py-3 outline-none focus:border-indigo-600 focus:bg-white font-bold" placeholder="10 ft">
              </div>
              <div class="group">
                <label for="siteSpan" class="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Span / স্প্যান</label>
                <input #sSpanIn id="siteSpan" type="text" [value]="newSite().span" (input)="updateNewSite('span', sSpanIn.value)" class="w-full border-2 border-slate-100 bg-slate-50 rounded-xl px-4 py-3 outline-none focus:border-indigo-600 focus:bg-white font-bold" placeholder="20 ft">
              </div>
              <div class="group col-span-2">
                <label for="sitePanel" class="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Panel Finishing / প্যানেল ফিনিশিং</label>
                <input #sPanelIn id="sitePanel" type="text" [value]="newSite().panelFinishing" (input)="updateNewSite('panelFinishing', sPanelIn.value)" class="w-full border-2 border-slate-100 bg-slate-50 rounded-xl px-4 py-3 outline-none focus:border-indigo-600 focus:bg-white font-bold" placeholder="Glossy / Matte">
              </div>

              <div class="group col-span-2">
                <div class="flex justify-between items-center mb-4">
                  <span id="matListLabel" class="text-[10px] font-black text-slate-400 uppercase tracking-widest">Materials List / মালামালের তালিকা</span>
                  <button (click)="importFromChecklist()" type="button" class="text-[10px] font-black text-indigo-600 uppercase tracking-widest hover:underline">Import from Checklist</button>
                </div>
                <div class="space-y-2" aria-labelledby="matListLabel">
                  @for (mat of newSite().materials; track $index) {
                    <div class="flex gap-2 items-center">
                      <label [for]="'matName_' + $index" class="sr-only">Material Name</label>
                      <input #mNameIn [id]="'matName_' + $index" type="text" [value]="mat.name" (input)="mat.name = mNameIn.value" class="flex-1 border-2 border-slate-100 bg-slate-50 rounded-lg px-3 py-2 text-xs font-bold" placeholder="Item">
                      <label [for]="'matQty_' + $index" class="sr-only">Material Quantity</label>
                      <input #mQtyIn [id]="'matQty_' + $index" type="text" [value]="mat.qty" (input)="mat.qty = mQtyIn.value" class="w-20 border-2 border-slate-100 bg-slate-50 rounded-lg px-3 py-2 text-xs font-bold" placeholder="Qty">
                      <button (click)="removeMaterial(newSite(), $index)" type="button" class="text-red-400 hover:text-red-600 p-2" aria-label="Remove item"><mat-icon class="!text-sm">delete</mat-icon></button>
                    </div>
                  }
                  <button (click)="addMaterial(newSite())" type="button" class="w-full py-2 border-2 border-dashed border-slate-200 rounded-xl text-slate-400 hover:bg-slate-50 transition-all text-[10px] font-bold uppercase">
                    + Add Item
                  </button>
                </div>
              </div>

              <div class="group col-span-2">
                <label for="siteImage" class="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Site Image / সাইটের ছবি</label>
                <div class="flex items-center gap-4">
                  <div 
                    (click)="imageInput.click()"
                    (keydown.enter)="imageInput.click()"
                    (keydown.space)="imageInput.click()"
                    tabindex="0"
                    role="button"
                    aria-label="Upload site image"
                    class="w-32 h-32 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 flex items-center justify-center cursor-pointer hover:bg-slate-100 focus:border-indigo-600 focus:ring-4 focus:ring-indigo-100 outline-none transition-all overflow-hidden relative"
                  >
                    @if (newSite().imageUrl) {
                      <img [src]="newSite().imageUrl" alt="Preview" class="w-full h-full object-cover">
                      <div class="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                        <mat-icon class="text-white">edit</mat-icon>
                      </div>
                    } @else {
                      <div class="text-center">
                        <mat-icon class="text-slate-300">add_a_photo</mat-icon>
                        <p class="text-[8px] font-bold text-slate-400 uppercase mt-1">Upload</p>
                      </div>
                    }
                  </div>
                  <input 
                    #imageInput
                    type="file" 
                    accept="image/*"
                    class="hidden"
                    (change)="onFileSelected($event)"
                  >
                  <div class="flex-1 text-xs text-slate-400">
                    <p class="font-bold">ছবি আপলোড করুন (Upload an image)</p>
                    <p>সাইটের বর্তমান অবস্থার ছবি রেকর্ড রাখার জন্য ব্যবহার করুন।</p>
                  </div>
                </div>
              </div>

              <div class="group col-span-2">
                <label for="siteRemarks" class="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Remarks / সংক্ষিপ্ত বিবরণ</label>
                <textarea #sRemIn id="siteRemarks" [value]="newSite().remarks" (input)="updateNewSite('remarks', sRemIn.value)" class="w-full border-2 border-slate-100 bg-slate-50 rounded-xl px-4 py-3 outline-none focus:border-indigo-600 focus:bg-white font-bold min-h-[80px]" placeholder="প্রয়োজনীয় তথ্য..."></textarea>
              </div>

              <div class="col-span-2 flex gap-3 mt-4">
                <button (click)="showAddModal.set(false)" type="button" class="flex-1 px-6 py-4 rounded-xl border-2 border-slate-100 font-bold text-slate-500">বাতিল</button>
                <button (click)="submitSite()" type="button" class="flex-1 px-6 py-4 rounded-xl bg-indigo-600 text-white font-black shadow-lg shadow-indigo-100 flex items-center justify-center gap-2">
                  <mat-icon>send</mat-icon>
                  সাবমিট করুন
                </button>
              </div>
            </div>
          </div>
        </div>
      }

      <!-- Site Print View (Full A4 Page) -->
      @if (selectedSite()) {
        <div class="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/90 backdrop-blur-md print:static print:p-0 print:bg-white overflow-y-auto">
          <div id="site-print-area" class="max-w-[210mm] w-full bg-white shadow-2xl min-h-[297mm] flex flex-col p-[20mm] relative overflow-hidden print:shadow-none print:w-full print:h-full my-8">
            
            <!-- Watermark -->
            <div class="absolute inset-0 flex items-center justify-center opacity-[0.03] pointer-events-none -rotate-12 select-none">
                <mat-icon class="!w-[500px] !h-[500px] !text-[500px]">business</mat-icon>
            </div>

            <!-- Header -->
            <header class="border-b-4 border-indigo-900 pb-8 flex justify-between items-end relative z-10">
              <div class="flex items-center gap-4">
                <div class="w-16 h-16 bg-indigo-900 rounded-xl flex items-center justify-center text-white">
                   <mat-icon class="!w-10 !h-10 !text-[40px]">plumbing</mat-icon>
                </div>
                <div>
                  <h1 class="text-3xl font-black text-indigo-950 uppercase tracking-tighter">মেসার্স সোহেল এন্টারপ্রাইজ</h1>
                  <p class="text-[10px] font-black text-indigo-600 tracking-[0.3em]">MESAS SOHEL ENTERPRISE</p>
                </div>
              </div>
              <div class="text-right">
                <div class="bg-slate-900 text-white px-4 py-2 rounded-lg font-black text-xs uppercase tracking-[0.2em]">
                  SITE PROFILE RECORD
                </div>
                <p class="text-[10px] font-bold text-slate-400 mt-2">Control No: {{ selectedSite()?.controlNumber }}</p>
              </div>
            </header>

            <!-- Card Content Body -->
            <div class="flex-1 py-10 space-y-8 relative z-10 overflow-y-auto no-scrollbar">
              <div class="flex justify-between items-start">
                <div>
                  <h2 class="text-5xl font-black text-slate-900 tracking-tighter">{{ selectedSite()?.siteName }}</h2>
                  <div class="flex items-center gap-2 text-indigo-600 mt-2 font-black text-xs uppercase tracking-widest">
                    <mat-icon class="!text-sm">person</mat-icon>
                    গ্রাহক: {{ selectedSite()?.customerName }}
                  </div>
                  <div class="flex items-center gap-2 text-indigo-600 mt-2 font-black text-xs uppercase tracking-widest">
                    <mat-icon class="!text-sm">location_on</mat-icon>
                    {{ selectedSite()?.location }}
                  </div>
                </div>
                <div class="text-right">
                   <p class="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Issue Date</p>
                   <p class="text-xl font-black text-slate-900">{{ toBengaliNumber(selectedSite()?.startDate || '') }}</p>
                   
                   <div class="mt-4 print:hidden">
                     <button 
                       (click)="editImageInput.click()"
                       class="text-[10px] font-black text-indigo-600 uppercase tracking-widest hover:bg-indigo-50 px-3 py-1.5 rounded-lg transition-all flex items-center gap-2 ml-auto"
                     >
                       <mat-icon class="!text-sm">photo_camera</mat-icon>
                       ছবি পরিবর্তন করুন
                     </button>
                     <input 
                       #editImageInput
                       type="file" 
                       accept="image/*"
                       class="hidden"
                       (change)="updateExistingImage($event)"
                     >
                   </div>
                </div>
              </div>

              @if (selectedSite()?.imageUrl) {
                <div class="w-full h-80 rounded-[2.5rem] overflow-hidden border-2 border-slate-100 shadow-lg">
                  <img [src]="selectedSite()?.imageUrl" alt="Site Site" class="w-full h-full object-cover">
                </div>
              }

              <div class="grid grid-cols-2 gap-12 bg-slate-50 p-10 rounded-[2.5rem] border border-slate-100">
                <div class="space-y-6">
                   <div class="detail-group">
                     <span class="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Control Number</span>
                     <p class="text-2xl font-black text-indigo-950">{{ selectedSite()?.controlNumber }}</p>
                   </div>
                   <div class="detail-group">
                     <span class="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Customer & Contact</span>
                     <p class="text-lg font-black text-slate-900">{{ selectedSite()?.customerName }} ({{ selectedSite()?.mobileNumber }})</p>
                   </div>
                   <div class="detail-group">
                     <span class="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Full Address</span>
                     <p class="text-sm font-bold text-slate-800 leading-relaxed">{{ selectedSite()?.address }}</p>
                   </div>
                </div>
                <div class="space-y-6">
                   <div class="detail-group">
                     <span class="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Duration</span>
                     <p class="text-2xl font-black text-indigo-950">{{ toBengaliNumber(selectedSite()?.duration || '') }} সপ্তাহ (Approx.)</p>
                   </div>
                   <div class="detail-group">
                     <span class="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Dimensions</span>
                     <p class="text-lg font-black text-slate-900">Height: {{ selectedSite()?.height || '-' }} / Span: {{ selectedSite()?.span || '-' }}</p>
                   </div>
                   <div class="detail-group">
                     <span class="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Status</span>
                     <p class="text-lg font-black text-emerald-600 uppercase tracking-widest bg-emerald-50 px-4 py-1 rounded-full inline-block">
                        {{ selectedSite()?.status === 'Completed' ? 'সম্পন্ন' : 'চলমান' }}
                     </p>
                   </div>
                </div>
              </div>

              <div class="grid grid-cols-1 gap-8">
                <div class="space-y-4">
                  <h3 class="text-[10px] font-black text-slate-400 uppercase tracking-[0.5em] border-b border-slate-200 pb-2">Technical Material List</h3>
                  <table class="w-full text-left">
                    <thead>
                      <tr class="text-[10px] font-black text-indigo-900 uppercase tracking-widest border-b-2 border-indigo-900/10">
                        <th class="py-2">Item Description</th>
                        <th class="py-2 text-center">Required Qty</th>
                        <th class="py-2 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody class="text-xs">
                      @for (mat of selectedSite()?.materials; track $index) {
                        <tr class="border-b border-slate-100">
                          <td class="py-3 font-bold text-slate-800">{{ mat.name }}</td>
                          <td class="py-3 text-center font-black text-indigo-950 tabular-nums">{{ toBengaliNumber(mat.qty) }}</td>
                          <td class="py-3 text-right">
                            <div class="inline-flex items-center gap-2 print:hidden">
                              <label [for]="'siteMatStatus_' + $index" class="sr-only">Material status</label>
                              <select
                                #matSel
                                [id]="'siteMatStatus_' + $index"
                                [value]="mat.status || 'Pending'"
                                (change)="changeMaterialStatus($index, matSel.value)"
                                class="px-2 py-1 rounded-lg border border-slate-200 bg-white text-[10px] font-bold text-slate-700 outline-none focus:border-indigo-500"
                              >
                                <option value="Pending">অপেক্ষমাণ (Pending)</option>
                                <option value="Delivered">পৌঁছেছে (Delivered)</option>
                                <option value="Used">ব্যবহৃত (Used)</option>
                                <option value="Returned">ফেরত (Returned)</option>
                              </select>
                            </div>
                            <span class="hidden print:inline px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-bold uppercase text-[9px]">
                              {{ mat.status || 'Pending' }}
                            </span>
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>

                <div class="space-y-4">
                   <h3 class="text-[10px] font-black text-slate-400 uppercase tracking-[0.5em] border-b border-slate-200 pb-2">Description & Notes</h3>
                   <p class="text-sm font-medium text-slate-700 leading-relaxed italic">
                     {{ selectedSite()?.remarks || 'কোন অতিরিক্ত তথ্য যোগ করা হয়নি।' }}
                   </p>
                </div>
              </div>
            </div>

            <!-- Footer Signatures -->
            <footer class="mt-auto border-t-2 border-slate-100 pt-12 relative z-10">
              <div class="flex justify-between items-end">
                <div class="text-center w-64">
                   <div class="w-full h-px bg-slate-900 mb-2"></div>
                   <p class="text-sm font-black text-slate-900">Authority Signature</p>
                   <p class="text-[9px] font-bold text-slate-400 uppercase tracking-widest">মেসার্স সোহেল এন্টারপ্রাইজ</p>
                </div>
                <div class="text-center w-64">
                   <div class="w-full h-px bg-slate-900 mb-2"></div>
                   <p class="text-sm font-black text-slate-900">Project Manager</p>
                   <p class="text-[9px] font-bold text-slate-400 uppercase tracking-widest">প্রজেক্ট ইনভেন্টরি</p>
                </div>
              </div>
              <div class="mt-12 text-center text-[9px] font-bold text-slate-300 uppercase tracking-[0.4em]">
                 This document is professionally generated & managed under Mesas Sohel Enterprise
              </div>
            </footer>
          </div>

          <!-- Actions overlay (Hidden on Print) -->
          <div class="fixed top-8 right-8 flex flex-col md:flex-row gap-3 print:hidden z-[110]">
            <button 
              (click)="selectedSite.set(null)"
              type="button"
              class="bg-slate-900/80 hover:bg-slate-900 text-white p-4 rounded-xl backdrop-blur-md transition-all flex items-center justify-center cursor-pointer shadow-lg"
              title="Close modal"
              aria-label="Close"
            >
              <mat-icon>close</mat-icon>
            </button>
            <button 
              (click)="downloadPDF()"
              type="button"
              class="bg-indigo-600 text-white px-6 py-4 rounded-2xl font-black shadow-2xl flex items-center gap-2 hover:bg-indigo-700 active:scale-95 transition-all cursor-pointer text-sm"
            >
              <mat-icon>picture_as_pdf</mat-icon>
              PDF ডাউনলোড
            </button>
            <button 
              (click)="downloadPNG()"
              type="button"
              class="bg-emerald-600 text-white px-6 py-4 rounded-2xl font-black shadow-2xl flex items-center gap-2 hover:bg-emerald-700 active:scale-95 transition-all cursor-pointer text-sm"
            >
              <mat-icon>image</mat-icon>
              PNG ডাউনলোড
            </button>
            <button 
              (click)="printProfile()"
              type="button"
              class="bg-slate-100 text-slate-800 px-6 py-4 rounded-2xl font-black shadow-2xl flex items-center gap-2 hover:bg-slate-200 active:scale-95 transition-all cursor-pointer text-sm"
            >
              <mat-icon>print</mat-icon>
              প্রিন্ট করুন
            </button>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    @media print {
      body * { visibility: hidden; }
      .print-visible, .print-visible * { visibility: visible; }
      .fixed { position: static !important; width: auto !important; height: auto !important; padding: 0 !important; background: none !important; }
    }
  `]
})
export class SiteProfileComponent {
  private dataService = inject(DataService);
  private notificationService = inject(NotificationService);
  sites = this.dataService.sites;
  showAddModal = signal(false);
  selectedSite = signal<SiteProfile | null>(null);
  searchQuery = signal('');

  newSite = signal<Partial<SiteProfile>>({
    siteName: '',
    customerName: '',
    mobileNumber: '',
    location: '',
    address: '',
    duration: '',
    remarks: '',
    height: '',
    span: '',
    panelFinishing: '',
    imageUrl: '',
    materials: [],
    status: 'In Progress',
    startDate: new Date().toLocaleDateString('bn-BD')
  });

  filteredSites = computed(() => {
    const query = this.searchQuery().toLowerCase().trim();
    if (!query) return this.sites();
    return this.sites().filter(s => 
      s.controlNumber.toLowerCase().includes(query) || 
      s.siteName.toLowerCase().includes(query) || 
      s.customerName.toLowerCase().includes(query)
    );
  });

  toBengaliNumber(val: string): string {
    if (!val) return '';
    const bengaliDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
    return val.toString().replace(/\d/g, d => bengaliDigits[parseInt(d)]);
  }

  updateNewSite(field: string, value: string) {
    this.newSite.update(prev => ({ ...prev, [field]: value }));
  }

  onFileSelected(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        this.notificationService.warning('ছবিটি অনেক বড়! ২ মেগাবাইট-এর কম বা সমান ছবি দিন। (Image too large, max 2MB)');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        this.newSite.update(prev => ({ ...prev, imageUrl: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  }

  updateExistingImage(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    const site = this.selectedSite();
    if (file && site) {
      if (file.size > 2 * 1024 * 1024) {
        this.notificationService.warning('ছবিটি অনেক বড়! ২ মেগাবাইট-এর কম বা সমান ছবি দিন। (Image too large, max 2MB)');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const imageUrl = reader.result as string;
        this.dataService.updateSiteImage(site.id, imageUrl);
        // Update local selected site to reflect change immediately
        this.selectedSite.set({ ...site, imageUrl });
      };
      reader.readAsDataURL(file);
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  addMaterial(obj: any) {
    if (!obj.materials) obj.materials = [];
    obj.materials.push({ name: '', qty: '', status: 'Pending' });
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  removeMaterial(obj: any, index: number) {
    obj.materials.splice(index, 1);
  }

  importFromChecklist() {
    const rawPrimary = localStorage.getItem('shohel_enterprise_data');
    const rawLegacy = localStorage.getItem('sohel_enterprise_checklist');
    let parsedItems: { name?: string; qty?: string; checked?: boolean }[] = [];

    try {
      if (rawPrimary) {
        const parsed = JSON.parse(rawPrimary);
        if (Array.isArray(parsed?.items)) parsedItems = parsed.items;
      } else if (rawLegacy) {
        const parsed = JSON.parse(rawLegacy);
        if (Array.isArray(parsed)) parsedItems = parsed;
      }
    } catch (err) {
      console.error('Failed to parse checklist data:', err);
    }

    const siteMaterials = parsedItems
      .filter(i => i.checked && i.name)
      .map(i => ({
        name: i.name || '',
        qty: i.qty || '1',
        status: 'Pending',
        stockDeducted: false
      }));

    if (siteMaterials.length > 0) {
      this.newSite.update(prev => ({
        ...prev,
        materials: [...(prev.materials || []), ...siteMaterials]
      }));
      this.notificationService.success(`${this.toBengaliNumber(siteMaterials.length.toString())}টি মালামাল চেকলিস্ট থেকে ইমপোর্ট করা হয়েছে।`);
    } else {
      this.notificationService.warning('আগে চেকলিস্ট থেকে আইটেম টিক চিহ্ন দিয়ে সিলেক্ট করুন!');
    }
  }

  changeMaterialStatus(materialIndex: number, newStatus: string) {
    const site = this.selectedSite();
    if (!site) return;
    const result = this.dataService.updateSiteMaterialStatus(site.id, materialIndex, newStatus);
    const updatedSite = this.dataService.sites().find(s => s.id === site.id) || null;
    this.selectedSite.set(updatedSite);

    if (result) {
      if (result.outOfStock) {
        this.notificationService.error(`${result.item.name}-এর স্টক শেষ হয়ে গেছে! দ্রুত রিস্টক করুন।`);
      } else if (result.crossedLow) {
        this.notificationService.warning(`${result.item.name}-এর স্টক কমে গেছে (বর্তমান: ${result.item.currentStock})।`);
      } else {
        this.notificationService.success(`${result.item.name}-এর স্টক স্বয়ংক্রিয়ভাবে আপডেট হয়েছে (বর্তমান: ${result.item.currentStock})।`);
      }
    }
  }

  submitSite() {
    const data = this.newSite();
    if (!data.siteName) {
      this.notificationService.error('সাইটের নাম অবশ্যই দিতে হবে! (Site Name is required)');
      return;
    }

    if (!data.customerName) {
      this.notificationService.error('গ্রাহকের নাম অবশ্যই দিতে হবে! (Customer Name is required)');
      return;
    }

    if (data.mobileNumber) {
      const phoneRegex = /^[0-9]+$/;
      if (!phoneRegex.test(data.mobileNumber)) {
        this.notificationService.error('মোবাইল নম্বর শুধুমাত্র সংখ্যা হতে হবে! (Mobile number must contain only digits)');
        return;
      }
      if (data.mobileNumber.length < 10 || data.mobileNumber.length > 15) {
        this.notificationService.error('সঠিক মোবাইল নম্বর দিন (১০-১৫ ডিজিট)! (Please enter a valid mobile number, 10-15 digits)');
        return;
      }
    }

    const materials = (data.materials || []).filter(m => m.name?.trim());
    const preparedMaterials = materials.map(m => ({
      ...m,
      status: m.status || 'Delivered',
      stockDeducted: Boolean(this.dataService.findInventoryItem(m.name))
    }));

    this.dataService.createSite({ ...data, materials: preparedMaterials });

    if (preparedMaterials.length > 0) {
      const { deductedCount, flaggedItems } = this.dataService.deductStockForMaterials(
        preparedMaterials,
        data.siteName,
        'site_deduction'
      );
      if (deductedCount > 0) {
        this.notificationService.success(`নতুন সাইট যোগ হয়েছে ও ${this.toBengaliNumber(deductedCount.toString())}টি মালামাল স্টক থেকে কাটা হয়েছে।`);
      } else {
        this.notificationService.success('নতুন সাইট প্রোফাইল সফলভাবে যোগ করা হয়েছে।');
      }
      if (flaggedItems.length > 0) {
        const names = flaggedItems.slice(0, 3).map(f => f.name).join(', ');
        this.notificationService.warning(`সতর্কতা: ${names} সহ ${this.toBengaliNumber(flaggedItems.length.toString())}টি আইটেমের স্টক কম/শেষ!`);
      }
    } else {
      this.notificationService.success('নতুন সাইট প্রোফাইল সফলভাবে যোগ করা হয়েছে। (Site Profile added successfully)');
    }

    this.newSite.set({
      siteName: '',
      customerName: '',
      mobileNumber: '',
      location: '',
      address: '',
      duration: '',
      remarks: '',
      height: '',
      span: '',
      panelFinishing: '',
      imageUrl: '',
      materials: [],
      status: 'In Progress',
      startDate: new Date().toLocaleDateString('bn-BD')
    });
    this.showAddModal.set(false);
  }

  viewSite(site: SiteProfile) {
    this.selectedSite.set(site);
  }

  deleteSite(id: number) {
    if (confirm('আপনি কি এই সাইট প্রোফাইলটি মুছে ফেলতে চান?')) {
      this.sites.update(prev => prev.filter(s => s.id !== id));
      this.notificationService.success('সাইট প্রোফাইল মুছে ফেলা হয়েছে। (Site Profile deleted)');
    }
  }

  printProfile() {
    window.print();
  }

  async downloadPDF() {
    const element = document.getElementById('site-print-area');
    if (!element) {
      this.notificationService.error('সাইট কন্টেইনার পাওয়া যায়নি!');
      return;
    }
    try {
      this.notificationService.success('PDF তৈরি করা হচ্ছে, অনুগ্রহ করে অপেক্ষা করুন...');
      const canvas = await html2canvas(element, {
        useCORS: true,
        scale: 2,
        logging: false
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

      pdf.save(`Site_Profile_${this.selectedSite()?.location || 'Doc'}.pdf`);
      this.notificationService.success('PDF সফলভাবে ডাউনলোড হয়েছে!');
    } catch (err) {
      console.error(err);
      this.notificationService.error('PDF ডাউনলোডে সমস্যা হয়েছে।');
    }
  }

  async downloadPNG() {
    const element = document.getElementById('site-print-area');
    if (!element) {
      this.notificationService.error('সাইট কন্টেইনার পাওয়া যায়নি!');
      return;
    }
    try {
      this.notificationService.success('PNG তৈরি করা হচ্ছে, অনুগ্রহ করে অপেক্ষা করুন...');
      const canvas = await html2canvas(element, {
        useCORS: true,
        scale: 2,
        logging: false
      });
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `Site_Profile_${this.selectedSite()?.location || 'Doc'}.png`;
      link.href = dataUrl;
      link.click();
      this.notificationService.success('PNG সফলভাবে ডাউনলোড হয়েছে!');
    } catch (err) {
      console.error(err);
      this.notificationService.error('PNG ডাউনলোডে সমস্যা হয়েছে।');
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  shareLink(data: any, type: string) {
    const expiry = Date.now() + (3 * 24 * 60 * 60 * 1000); // 3 days
    const payload = {
      type,
      exp: expiry,
      data
    };
    const encoded = btoa(JSON.stringify(payload));
    const url = `${window.location.origin}/share?p=${encoded}`;
    
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (navigator as any).clipboard.writeText(url).then(() => {
      this.notificationService.success('৩ দিনের শেয়ারিং লিংক কপি করা হয়েছে! (Share link for 3 days copied to clipboard)');
    });
  }
}
