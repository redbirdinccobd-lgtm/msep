import {ChangeDetectionStrategy, Component, signal, effect, computed, inject, untracked} from '@angular/core';
import {CommonModule} from '@angular/common';
import {MatIconModule} from '@angular/material/icon';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import {NotificationService} from './notification.service';
import {DataService, InventoryItem, StockStatus} from './data.service';

const STORAGE_KEY = 'shohel_enterprise_data';

interface ChecklistItem {
  id: number;
  name: string;
  englishName: string;
  brand: string;
  qty: string;
  rate: string;
  status: 'Normal' | 'Low' | 'High';
  checked: boolean;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-checklist',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  template: `
    <div class="min-h-screen bg-slate-50 py-10 px-4 print:p-0 print:bg-white font-sans text-slate-900">
      <!-- Action Buttons (Hidden on Print) -->
      <div class="max-w-[210mm] mx-auto mb-8 flex flex-col gap-6 print:hidden">
        <div class="flex flex-col md:flex-row justify-between items-center gap-4">
          <div class="flex-1 w-full max-w-md relative group">
            <label for="checklistSearch" class="sr-only">Search items</label>
            <mat-icon class="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-600 transition-colors">search</mat-icon>
            <input 
              #search
              id="checklistSearch"
              type="text" 
              [value]="searchQuery()"
              (input)="searchQuery.set(search.value)"
              placeholder="আইটেম বা ব্র্যান্ড খুঁজুন (Search items or brand...)"
              class="w-full bg-white border-2 border-slate-200 rounded-xl pl-12 pr-4 py-3 outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-50 transition-all font-medium text-slate-700"
            >
          </div>
          <div class="flex flex-wrap gap-3">
            <button 
              (click)="downloadPDF()"
              type="button"
              class="flex items-center gap-2 bg-indigo-50 text-indigo-700 px-5 py-3 rounded-xl hover:bg-indigo-100 transition-all shadow-sm active:scale-95 group cursor-pointer text-sm"
            >
              <mat-icon class="!text-sm">picture_as_pdf</mat-icon>
              <span class="font-bold tracking-wide">PDF ডাউনলোড</span>
            </button>
            <button 
              (click)="downloadCSV()"
              type="button"
              class="flex items-center gap-2 bg-amber-50 text-amber-700 px-5 py-3 rounded-xl hover:bg-amber-100 transition-all shadow-sm active:scale-95 group cursor-pointer text-sm"
            >
              <mat-icon class="!text-sm">grid_on</mat-icon>
              <span class="font-bold tracking-wide">CSV ডাউনলোড</span>
            </button>
            <button 
              (click)="downloadPNG()"
              type="button"
              class="flex items-center gap-2 bg-emerald-50 text-emerald-700 px-5 py-3 rounded-xl hover:bg-emerald-100 transition-all shadow-sm active:scale-95 group cursor-pointer text-sm"
            >
              <mat-icon class="!text-sm">image</mat-icon>
              <span class="font-bold tracking-wide">PNG ডাউনলোড</span>
            </button>
            <button 
              (click)="openAddModal()"
              type="button"
              class="flex items-center gap-2 bg-slate-800 text-white px-5 py-3 rounded-xl hover:bg-slate-900 transition-all shadow-xl active:scale-95 group cursor-pointer text-sm"
            >
              <mat-icon class="group-hover:scale-110 transition-transform">add_circle</mat-icon>
              <span class="font-bold tracking-wide">নতুন আইটেম</span>
            </button>
            <button 
              (click)="deductCheckedFromStock()"
              type="button"
              class="flex items-center gap-2 bg-rose-600 text-white px-5 py-3 rounded-xl hover:bg-rose-700 transition-all shadow-sm active:scale-95 group cursor-pointer text-sm whitespace-nowrap shrink-0"
            >
              <mat-icon class="!text-sm">inventory</mat-icon>
              <span class="font-bold tracking-wide">স্টক থেকে কাটুন</span>
            </button>
            <button 
              (click)="print()"
              type="button"
              class="flex items-center gap-2 bg-indigo-600 text-white px-6 py-3 rounded-xl hover:bg-indigo-700 transition-all shadow-xl hover:shadow-indigo-200 active:scale-95 group cursor-pointer text-sm whitespace-nowrap shrink-0"
            >
              <mat-icon class="group-hover:rotate-12 transition-transform">print</mat-icon>
              <span class="font-bold tracking-wide">প্রিন্ট করুন</span>
            </button>
          </div>
        </div>

        <!-- Filter Tabs & Low Stock Summary -->
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div class="flex flex-wrap gap-2 items-center bg-slate-100 p-1.5 rounded-2xl w-fit">
            <button 
              (click)="statusFilter.set('All')"
              type="button"
              [class]="'px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all whitespace-nowrap ' + (statusFilter() === 'All' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-800')"
            >All</button>
            <button 
              (click)="statusFilter.set('Out of Stock')"
              type="button"
              [class]="'px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all whitespace-nowrap ' + (statusFilter() === 'Out of Stock' ? 'bg-white text-rose-700 shadow-sm' : 'text-slate-500 hover:text-slate-800')"
            >Out of Stock</button>
            <button 
              (click)="statusFilter.set('Low')"
              type="button"
              [class]="'px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all whitespace-nowrap ' + (statusFilter() === 'Low' ? 'bg-white text-amber-700 shadow-sm' : 'text-slate-500 hover:text-slate-800')"
            >Low Stock</button>
            <button 
              (click)="statusFilter.set('Normal')"
              type="button"
              [class]="'px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all whitespace-nowrap ' + (statusFilter() === 'Normal' ? 'bg-white text-slate-700 shadow-sm' : 'text-slate-500 hover:text-slate-800')"
            >Normal</button>
            <button 
              (click)="statusFilter.set('High')"
              type="button"
              [class]="'px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all whitespace-nowrap ' + (statusFilter() === 'High' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-500 hover:text-slate-800')"
            >High Stock</button>
          </div>

          @if (checklistAlertCount() > 0) {
            <div class="flex items-center gap-2.5 bg-amber-50 border border-amber-200 text-amber-900 px-4 py-2.5 rounded-xl text-xs font-bold">
              <mat-icon class="!text-base text-amber-600 shrink-0">warning</mat-icon>
              <span class="tabular-nums">{{ toBengaliNumber(checklistAlertCount()) }}টি ফিনিশিং আইটেমের স্টক কম বা শেষ হয়ে গেছে</span>
            </div>
          }
        </div>
      </div>

      <!-- Add Item Modal -->
      @if (showAddModal()) {
        <div class="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div class="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-200 animate-in zoom-in-95 duration-200">
            <div class="bg-indigo-950 p-6 text-white flex justify-between items-center">
              <div>
                <h3 class="text-xl font-black tracking-tight">নতুন আইটেম যোগ করুন</h3>
                <p id="itemAddDesc" class="text-[10px] font-bold opacity-70 uppercase tracking-widest mt-0.5">Add New Checklist Item</p>
              </div>
              <button (click)="closeAddModal()" type="button" class="hover:bg-white/10 p-2 rounded-full transition-colors" aria-label="Close">
                <mat-icon>close</mat-icon>
              </button>
            </div>
            
            <div class="p-8 space-y-6">
              <div class="space-y-4">
                  <div class="group">
                    <label for="newItemName" class="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Item Name (Bengali) / মালামালের নাম</label>
                    <input 
                      #iname
                      id="newItemName"
                      type="text" 
                      [value]="newItem().name"
                      (input)="updateNewItem('name', iname.value)"
                      class="w-full border-2 border-slate-100 bg-slate-50 rounded-xl px-4 py-3 outline-none focus:border-indigo-600 focus:bg-white transition-all font-bold text-slate-800"
                      placeholder="উদা: বেসিন"
                    >
                  </div>
                  <div class="group">
                    <label for="newItemEnglishName" class="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">English Name / ইংরেজি নাম</label>
                    <input 
                      #iengName
                      id="newItemEnglishName"
                      type="text" 
                      [value]="newItem().englishName"
                      (input)="updateNewItem('englishName', iengName.value)"
                      class="w-full border-2 border-slate-100 bg-slate-50 rounded-xl px-4 py-3 outline-none focus:border-indigo-600 focus:bg-white transition-all font-bold text-slate-800"
                      placeholder="e.g. Basin"
                    >
                  </div>
                  <div class="grid grid-cols-2 gap-4">
                    <div class="group">
                      <label for="newItemQty" class="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Quantity / পরিমাণ</label>
                      <input 
                        #iqty
                        id="newItemQty"
                        type="text" 
                        [value]="newItem().qty"
                        (input)="updateNewItem('qty', iqty.value)"
                        class="w-full border-2 border-slate-100 bg-slate-50 rounded-xl px-4 py-3 outline-none focus:border-indigo-600 focus:bg-white transition-all font-bold text-slate-800"
                        placeholder="0"
                      >
                    </div>
                    <div class="group">
                      <label for="newItemRate" class="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Rate / দর</label>
                      <input 
                        #irate
                        id="newItemRate"
                        type="text" 
                        [value]="newItem().rate"
                        (input)="updateNewItem('rate', irate.value)"
                        class="w-full border-2 border-slate-100 bg-slate-50 rounded-xl px-4 py-3 outline-none focus:border-indigo-600 focus:bg-white transition-all font-bold text-slate-800"
                        placeholder="0.00"
                      >
                    </div>
                  </div>
              </div>

              <div class="flex gap-3 pt-4">
                <button 
                  (click)="closeAddModal()"
                  type="button"
                  class="flex-1 px-6 py-3 rounded-xl border-2 border-slate-100 font-bold text-slate-500 hover:bg-slate-50 transition-all active:scale-95"
                >
                  বাতিল (Cancel)
                </button>
                <button 
                  (click)="confirmAddItem()"
                  type="button"
                  [disabled]="!newItem().name"
                  class="flex-1 px-6 py-3 rounded-xl bg-indigo-600 text-white font-bold shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none"
                >
                  যোগ করুন (Add)
                </button>
              </div>
            </div>
          </div>
        </div>
      }

      <!-- Main Document Container (A4 Size) -->
      <div id="checklist-print-area" class="relative max-w-[210mm] mx-auto bg-white shadow-[0_20px_50px_rgba(0,0,0,0.1)] p-[18mm] min-h-[297mm] overflow-hidden print:shadow-none print:p-[15mm] border border-slate-200 print:border-none">
        
        <!-- Watermark -->
        <div class="absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.03] rotate-[-35deg] select-none">
          <div class="text-center">
            <mat-icon class="!w-96 !h-96 !text-[384px]">plumbing</mat-icon>
            <h2 class="text-8xl font-black mt-8 tracking-tighter">মেসার্স সোহেল এন্টারপ্রাইজ</h2>
            <p class="text-3xl font-bold mt-4 tracking-[0.2em] uppercase">Mesas Sohel Enterprise</p>
          </div>
        </div>

        <!-- Content Wrapper -->
        <div class="relative z-10 flex flex-col h-full">
          <!-- Header Section -->
          <header class="mb-12 border-b-4 border-double border-indigo-900 pb-10">
            <div class="flex justify-between items-center mb-10">
              <!-- Logo Placeholder -->
              <div class="flex items-center gap-4">
                <div class="w-20 h-20 bg-indigo-900 rounded-2xl flex items-center justify-center text-white shadow-lg">
                  <mat-icon class="!w-12 !h-12 !text-[48px]">plumbing</mat-icon>
                </div>
                <div class="text-left">
                  <h1 class="text-5xl font-black text-indigo-950 tracking-tighter leading-none">{{ businessInfo().name }}</h1>
                  <p class="text-sm font-bold text-indigo-600 uppercase tracking-[0.2em] mt-2">{{ businessInfo().englishName }}</p>
                </div>
              </div>

              <!-- QR Code Section -->
              <div class="flex flex-col items-center gap-1">
                <div class="p-1 bg-white border border-slate-200 rounded-lg shadow-sm">
                  <img 
                    src="https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=https://maps.google.com" 
                    alt="Google Maps Location" 
                    class="w-16 h-16"
                    referrerpolicy="no-referrer"
                  >
                </div>
                <p class="text-[8px] font-bold text-slate-400 uppercase tracking-tighter">আমাদের ম্যাপ</p>
              </div>
              
              <div class="flex flex-col gap-3">
                <div class="text-right bg-slate-50 px-4 py-2 rounded-lg border border-slate-200">
                  <p class="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Voucher / ভাউচার</p>
                  <input #voucherIn type="text" [value]="customerInfo().voucherNo" (input)="updateCustomerInfo('voucherNo', voucherIn.value)" class="bg-transparent border-none outline-none text-right font-black text-indigo-950 focus:text-indigo-600 w-24" placeholder="#0000">
                </div>
                <div class="text-right bg-slate-50 px-4 py-2 rounded-lg border border-slate-200">
                  <p class="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Date / তারিখ</p>
                  <input #dateIn type="text" [value]="customerInfo().date" (input)="updateCustomerInfo('date', dateIn.value)" class="bg-transparent border-none outline-none text-right font-black text-indigo-950 focus:text-indigo-600 w-32">
                </div>
              </div>
            </div>

            <div class="text-center space-y-2">
              <p class="text-2xl font-black text-slate-800 tracking-tight">আপনার আস্থার স্যানিটারি ও হার্ডওয়্যার পার্টনার</p>
              <div class="flex flex-col items-center gap-2">
                <div class="flex items-center gap-2 text-slate-600 font-bold text-sm">
                  <mat-icon class="!text-sm">location_on</mat-icon>
                  <label for="headerAddress" class="uppercase tracking-widest text-[10px] text-slate-400">Address / ঠিকানা:</label>
                  <input 
                    #hAddr
                    id="headerAddress"
                    type="text" 
                    [value]="businessInfo().address"
                    (input)="updateBusinessAddress(hAddr.value)"
                    class="bg-transparent border-b border-slate-300 outline-none w-full max-w-md text-center font-medium focus:border-indigo-600 transition-all font-bold"
                    placeholder="আপনার ব্যবসার ঠিকানা এখানে লিখুন"
                  >
                </div>
                <div class="flex items-center gap-6 text-slate-500 font-bold text-sm">
                  <div class="flex items-center gap-1">
                    <mat-icon class="!text-sm">phone</mat-icon>
                    <span>মোবাইল: {{ businessInfo().mobile }}</span>
                  </div>
                </div>
              </div>
            </div>
            
            <div class="mt-10 relative">
              <div class="absolute inset-0 flex items-center" aria-hidden="true">
                <div class="w-full border-t border-slate-200"></div>
              </div>
              <div class="relative flex justify-center">
                <div class="bg-indigo-950 text-white py-3 px-12 rounded-xl shadow-lg border-4 border-white">
                  <h2 class="text-2xl font-black uppercase tracking-[0.1em]">ফিনিশিং মালামালের তালিকা</h2>
                  <p class="text-[10px] font-bold opacity-70 tracking-[0.3em] mt-0.5 text-center">FINISHING MATERIALS CHECKLIST</p>
                </div>
              </div>
            </div>
          </header>

          <!-- Customer Info Section -->
          <div class="grid grid-cols-2 gap-x-16 gap-y-6 mb-12">
            <div class="space-y-5">
              <div class="group">
                <label for="customerName" class="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 ml-1">Customer Name / গ্রাহকের নাম</label>
                <input 
                  #cName
                  id="customerName" 
                  type="text" 
                  [value]="customerInfo().name"
                  (input)="updateCustomerInfo('name', cName.value)"
                  class="w-full border-b-2 border-slate-200 outline-none px-1 py-1.5 focus:border-indigo-600 transition-all text-lg font-bold text-slate-800 placeholder:text-slate-200" 
                  placeholder="................................................"
                >
              </div>
              <div class="group">
                <label for="siteName" class="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 ml-1">Site Name / সাইটের নাম</label>
                <input 
                  #sName
                  id="siteName" 
                  type="text" 
                  [value]="customerInfo().siteName"
                  (input)="updateCustomerInfo('siteName', sName.value)"
                  class="w-full border-b-2 border-slate-200 outline-none px-1 py-1.5 focus:border-indigo-600 transition-all text-lg font-bold text-slate-800 placeholder:text-slate-200" 
                  placeholder="................................................"
                >
              </div>
            </div>
            <div class="space-y-5">
              <div class="group">
                <label for="mobileNo" class="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 ml-1">Mobile No / মোবাইল নং</label>
                <input 
                  #mNo
                  id="mobileNo" 
                  type="text" 
                  [value]="customerInfo().mobile"
                  (input)="updateCustomerInfo('mobile', mNo.value)"
                  class="w-full border-b-2 border-slate-200 outline-none px-1 py-1.5 focus:border-indigo-600 transition-all text-lg font-bold text-slate-800 placeholder:text-slate-200" 
                  placeholder="................................................"
                >
              </div>
              <div class="group">
                <label for="address" class="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 ml-1">Address / ঠিকানা</label>
                <input 
                  #addr
                  id="address" 
                  type="text" 
                  [value]="customerInfo().address"
                  (input)="updateCustomerInfo('address', addr.value)"
                  class="w-full border-b-2 border-slate-200 outline-none px-1 py-1.5 focus:border-indigo-600 transition-all text-lg font-bold text-slate-800 placeholder:text-slate-200" 
                  placeholder="[আপনার ঠিকানা এখানে লিখুন]"
                >
              </div>
            </div>
          </div>

          <!-- Items Table -->
          <div class="border-2 border-slate-900 rounded-lg overflow-hidden mb-6 shadow-sm">
            <table class="w-full border-collapse">
              <thead>
                <tr class="bg-slate-900 text-white">
                  <th class="p-4 w-12 text-center font-black border-r border-slate-700">অবস্থা</th>
                  <th class="p-4 w-12 text-center font-black border-r border-slate-700">নং</th>
                  <th 
                    (click)="toggleSort('name')"
                    class="p-4 text-left font-black border-r border-slate-700 cursor-pointer hover:bg-slate-800 transition-colors"
                  >
                    <div class="flex items-center gap-2">
                       মালামালের বিবরণ (Item Description)
                       @if (sortColumn() === 'name') {
                         <mat-icon class="!text-xs">{{ sortDirection() === 'asc' ? 'arrow_upward' : 'arrow_downward' }}</mat-icon>
                       }
                    </div>
                  </th>
                  <th class="p-4 w-32 text-center font-black border-r border-slate-700">ব্র্যান্ড/মডেল</th>
                  <th 
                    (click)="toggleSort('qty')"
                    class="p-4 w-20 text-center font-black border-r border-slate-700 cursor-pointer hover:bg-slate-800 transition-colors"
                  >
                    <div class="flex items-center justify-center gap-1">
                      পরিমাণ
                      @if (sortColumn() === 'qty') {
                        <mat-icon class="!text-xs">{{ sortDirection() === 'asc' ? 'arrow_upward' : 'arrow_downward' }}</mat-icon>
                      }
                    </div>
                  </th>
                  <th class="p-4 w-24 text-center font-black border-r border-slate-700">স্টক অবস্থা</th>
                  <th 
                    (click)="toggleSort('rate')"
                    class="p-4 w-28 text-center font-black border-r border-slate-700 cursor-pointer hover:bg-slate-800 transition-colors"
                  >
                    <div class="flex items-center justify-center gap-1">
                      দর (Rate)
                      @if (sortColumn() === 'rate') {
                        <mat-icon class="!text-xs">{{ sortDirection() === 'asc' ? 'arrow_upward' : 'arrow_downward' }}</mat-icon>
                      }
                    </div>
                  </th>
                  <th class="p-4 w-28 text-center font-black">মোট মূল্য</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-300">
                @for (item of filteredItems(); track item.id) {
                  <tr class="hover:bg-indigo-50/50 transition-colors group">
                    <td class="p-2 text-center border-r border-slate-200">
                      <div class="flex items-center justify-center">
                        <label [for]="'itemCheck_' + item.id" class="sr-only">Check Item</label>
                        <input 
                          [id]="'itemCheck_' + item.id"
                          type="checkbox" 
                          [checked]="item.checked"
                          (change)="updateItemField(item.id, 'checked', !item.checked)"
                          class="w-5 h-5 cursor-pointer accent-indigo-700 print:accent-black transition-transform group-hover:scale-110"
                        >
                      </div>
                    </td>
                    <td class="p-3 text-center font-black text-slate-900 border-r border-slate-200 bg-slate-50/50">{{ item.id }}</td>
                    <td class="p-3 border-r border-slate-200">
                      <div class="flex flex-col">
                        <label [for]="'itemName_' + item.id" class="sr-only">Item Name</label>
                        <input 
                          #nIn
                          [id]="'itemName_' + item.id"
                          type="text" 
                          [value]="item.name" 
                          (input)="updateItemField(item.id, 'name', nIn.value)"
                          class="w-full text-left outline-none bg-transparent border-none p-0 font-black text-[15px] text-slate-900 leading-tight focus:ring-1 focus:ring-indigo-100 rounded" 
                        >
                        <label [for]="'itemEngName_' + item.id" class="sr-only">English Name</label>
                        <input 
                          #enIn
                          [id]="'itemEngName_' + item.id"
                          type="text" 
                          [value]="item.englishName" 
                          (input)="updateItemField(item.id, 'englishName', enIn.value)"
                          class="w-full text-left outline-none bg-transparent border-none p-0 text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1 focus:ring-1 focus:ring-indigo-100 rounded" 
                          placeholder="ENGLISH NAME"
                        >
                      </div>
                    </td>
                    <td class="p-2 border-r border-slate-200">
                      <label [for]="'itemBrand_' + item.id" class="sr-only">Brand</label>
                      <input 
                        #bIn
                        [id]="'itemBrand_' + item.id"
                        type="text" 
                        [value]="item.brand" 
                        (input)="updateItemField(item.id, 'brand', bIn.value)"
                        class="w-full text-center outline-none bg-transparent border-none p-1 text-xs font-bold text-indigo-900 placeholder:text-slate-200 focus:ring-1 focus:ring-indigo-100 rounded" 
                        placeholder="..."
                      >
                    </td>
                    <td class="p-2 border-r border-slate-200">
                      <label [for]="'itemQty_' + item.id" class="sr-only">Quantity</label>
                      <input 
                        #qIn
                        [id]="'itemQty_' + item.id"
                        type="text" 
                        [value]="item.qty" 
                        (input)="updateItemField(item.id, 'qty', qIn.value)"
                        class="w-full text-center font-black outline-none bg-transparent border-none p-1 text-[16px] text-slate-900 placeholder:text-slate-200 focus:ring-1 focus:ring-indigo-100 rounded" 
                        placeholder="0"
                      >
                    </td>
                    <td class="p-2 border-r border-slate-200 text-center">
                      @if (getLinkedStock(item); as inv) {
                        <div class="flex flex-col items-center gap-1">
                          <span
                            [class]="'inline-flex items-center gap-1 text-[10px] font-black rounded px-1.5 py-0.5 whitespace-nowrap ' + getStatusClasses(inv.status)"
                          >
                            <mat-icon class="!text-[11px] !w-3 !h-3">{{ getStatusIcon(inv.status) }}</mat-icon>
                            {{ getStatusLabel(inv.status) }}
                          </span>
                          <div class="flex items-center gap-1 print:hidden">
                            <button
                              type="button"
                              (click)="quickAdjustStock(inv, -1)"
                              [disabled]="inv.currentStock <= 0"
                              class="w-5 h-5 rounded border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 flex items-center justify-center text-xs font-black leading-none cursor-pointer"
                              [attr.aria-label]="'Decrease stock for ' + item.name"
                            >-</button>
                            <span class="text-[11px] font-bold text-slate-700 tabular-nums min-w-[2.5rem]">
                              মজুদ: {{ toBengaliNumber(inv.currentStock) }}
                            </span>
                            <button
                              type="button"
                              (click)="quickAdjustStock(inv, 1)"
                              class="w-5 h-5 rounded border border-slate-200 text-slate-600 hover:bg-slate-100 flex items-center justify-center text-xs font-black leading-none cursor-pointer"
                              [attr.aria-label]="'Increase stock for ' + item.name"
                            >+</button>
                          </div>
                          <span class="hidden print:inline text-[9px] font-bold text-slate-600 tabular-nums">
                            মজুদ: {{ toBengaliNumber(inv.currentStock) }}
                          </span>
                        </div>
                      } @else {
                        <label [for]="'itemStatus_' + item.id" class="sr-only">Status</label>
                        <select 
                          #sIn
                          [id]="'itemStatus_' + item.id"
                          [value]="item.status" 
                          (change)="updateItemField(item.id, 'status', sIn.value)"
                          [class]="'text-[9px] font-black uppercase tracking-tighter rounded px-1.5 py-1 outline-none ' + 
                          (item.status === 'Low' ? 'bg-red-100 text-red-700' : item.status === 'High' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500')"
                        >
                          <option value="Normal">স্বাভাবিক</option>
                          <option value="Low">অল্প স্টক</option>
                          <option value="High">বেশি স্টক</option>
                        </select>
                      }
                    </td>
                    <td class="p-2 border-r border-slate-200">
                      <label [for]="'itemRate_' + item.id" class="sr-only">Rate</label>
                      <input 
                        #rIn
                        [id]="'itemRate_' + item.id"
                        type="text" 
                        [value]="item.rate" 
                        (input)="updateItemField(item.id, 'rate', rIn.value)"
                        class="w-full text-center font-bold outline-none bg-transparent border-none p-1 text-[16px] text-indigo-700 placeholder:text-slate-200 focus:ring-1 focus:ring-indigo-100 rounded" 
                        placeholder="0"
                      >
                    </td>
                    <td class="p-2 text-center font-black text-slate-950">
                      {{ (parseNumber(item.qty) * parseNumber(item.rate)).toLocaleString() }}
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <!-- Totals Summary Section -->
          <div class="flex justify-end mb-12">
            <div class="w-full max-w-sm bg-slate-900 text-white rounded-2xl overflow-hidden shadow-xl border-4 border-white">
              <div class="px-6 py-4 border-b border-white/10 flex justify-between items-center bg-indigo-900">
                <span class="font-black uppercase tracking-widest text-[10px]">মোট হিসাব (Summary)</span>
                <mat-icon class="!text-sm opacity-50">calculate</mat-icon>
              </div>
              <div class="p-6 space-y-4">
                <div class="flex justify-between items-end border-b border-white/5 pb-2">
                  <div class="text-left">
                    <p class="text-[10px] font-bold text-white/40 uppercase tracking-widest">Total Quantity</p>
                    <p class="text-xs font-black">মোট পরিমাণ</p>
                  </div>
                  <p class="text-2xl font-black text-indigo-400">{{ toBengaliNumber(overallTotals().totalQty) }}</p>
                </div>
                <div class="flex justify-between items-end">
                  <div class="text-left">
                    <p class="text-[10px] font-bold text-white/40 uppercase tracking-widest">Grand Total Price</p>
                    <p class="text-xs font-black">সর্বমোট মূল্য</p>
                  </div>
                  <div class="text-right">
                    <p class="text-3xl font-black text-emerald-400">৳{{ toBengaliNumber(overallTotals().totalPrice) }}</p>
                    <p class="text-[9px] font-bold text-white/20 uppercase tracking-widest mt-px">Taka Only</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Footer / Signatures Section -->
          <footer class="mt-auto pt-20">
            <div class="flex justify-between items-end px-4 gap-12">
              <!-- QR Code Section -->
              <div class="flex flex-col items-center gap-2 print:opacity-100">
                <div class="p-2 bg-white border-2 border-slate-100 rounded-xl shadow-sm">
                  <img 
                    src="https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=https://maps.google.com" 
                    alt="Google Maps Location" 
                    class="w-20 h-20"
                    referrerpolicy="no-referrer"
                  >
                </div>
                <div class="text-center">
                  <p class="text-[10px] font-black text-indigo-900 uppercase tracking-widest">আমাদের খুঁজুন</p>
                  <p class="text-[8px] font-bold text-slate-400 uppercase tracking-tighter">(Find Us on Maps)</p>
                </div>
              </div>

              <div class="flex-1 text-center bg-indigo-50/40 border-2 border-indigo-100 rounded-3xl p-8 shadow-sm hover:shadow-md transition-all print:shadow-none print:bg-transparent print:border-slate-200 flex flex-col justify-end">
                <div class="h-16 w-full"></div> <!-- Adequate space for visual/physical signature -->
                <input 
                  #mSign
                  type="text" 
                  [value]="customerInfo().mechanicSignName"
                  (input)="updateCustomerInfo('mechanicSignName', mSign.value)"
                  class="w-full text-center bg-transparent border-none outline-none font-black text-slate-800 text-lg mb-1 placeholder:text-slate-200" 
                  placeholder="নাম (Name)"
                >
                <div class="w-full border-t-4 border-slate-900 mb-4"></div>
                <p class="font-black text-slate-900 text-lg">মেকানিকের স্বাক্ষর</p>
                <p class="text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em] mt-1">(Mechanic Signature)</p>
              </div>

              <div class="flex-1 text-center bg-indigo-50/40 border-2 border-indigo-100 rounded-3xl p-8 shadow-sm hover:shadow-md transition-all print:shadow-none print:bg-transparent print:border-slate-200 flex flex-col justify-end">
                <div class="h-16 w-full"></div> <!-- Adequate space for visual/physical signature -->
                <input 
                  #aSign
                  type="text" 
                  [value]="customerInfo().agentSignName"
                  (input)="updateCustomerInfo('agentSignName', aSign.value)"
                  class="w-full text-center bg-transparent border-none outline-none font-black text-slate-800 text-lg mb-1 placeholder:text-slate-200" 
                  placeholder="নাম (Name)"
                >
                <div class="w-full border-t-4 border-slate-900 mb-4"></div>
                <p class="font-black text-slate-900 text-lg">এজেন্টের স্বাক্ষর</p>
                <p class="text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em] mt-1">(Agent Signature)</p>
              </div>
              
              <div class="flex-1 text-center bg-indigo-50/40 border-2 border-indigo-100 rounded-3xl p-8 shadow-sm hover:shadow-md transition-all print:shadow-none print:bg-transparent print:border-slate-200 flex flex-col justify-end">
                <div class="h-16 w-full"></div> <!-- Adequate space for visual/physical signature -->
                <input 
                  #manSign
                  type="text" 
                  [value]="customerInfo().managerSignName"
                  (input)="updateCustomerInfo('managerSignName', manSign.value)"
                  class="w-full text-center bg-transparent border-none outline-none font-black text-slate-800 text-lg mb-1 placeholder:text-slate-200" 
                  placeholder="নাম (Name)"
                >
                <div class="w-full border-t-4 border-slate-900 mb-4"></div>
                <p class="font-black text-slate-900 text-lg">ম্যানেজারের স্বাক্ষর</p>
                <p class="text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em] mt-1">(Manager Signature)</p>
              </div>
            </div>
            
            <div class="mt-24 text-center border-t border-slate-200 pt-8">
              <div class="flex items-center justify-center gap-2 text-slate-400 mb-2">
                <mat-icon class="!text-sm">verified</mat-icon>
                <p class="text-[10px] font-bold uppercase tracking-[0.3em]">Official Document - Messrs Mesas Sohel Enterprise</p>
              </div>
              <p class="text-[9px] text-slate-300 font-medium italic tracking-widest">This document is professionally generated for Messrs Mesas Sohel Enterprise. All rights reserved. Unauthorized reproduction is prohibited.</p>
            </div>
          </footer>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
    }
    @media print {
      @page {
        size: A4;
        margin: 0;
      }
      body {
        margin: 0;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      .print-hidden {
        display: none !important;
      }
      .min-h-screen {
        min-height: 0 !important;
        padding: 0 !important;
      }
      .shadow-2xl, .shadow-xl, .shadow-lg, .shadow-md, .shadow-sm {
        shadow: none !important;
        box-shadow: none !important;
      }
      .border {
        border-color: #e2e8f0 !important;
      }
      input::placeholder {
        color: transparent !important;
      }
    }
    input::placeholder {
      color: #e2e8f0;
      font-style: italic;
      font-size: 0.75rem;
      font-weight: 400;
    }
    /* Ensure Bengali text looks crisp */
    h1, h2, p, span, input, th, td {
      text-rendering: optimizeLegibility;
    }
  `]
})
export class ChecklistComponent {
  private notificationService = inject(NotificationService);
  private dataService = inject(DataService);
  private hasSyncedInventory = false;
  customerInfo = signal({
    voucherNo: '',
    date: new Date().toLocaleDateString('bn-BD'),
    name: '',
    siteName: '',
    mobile: '',
    address: '',
    customerSignName: '',
    mechanicSignName: '',
    agentSignName: '',
    managerSignName: ''
  });

  businessInfo = signal({
    name: 'মেসার্স সোহেল এন্টারপ্রাইজ',
    englishName: 'Mesas Sohel Enterprise',
    address: 'ফরিদপুর, ঝিলটুলি',
    mobile: '০১৮XXXXXXXX'
  });
  
  // Modal state
  showAddModal = signal(false);
  newItem = signal({
    name: '',
    englishName: '',
    brand: '',
    qty: '',
    rate: '',
    status: 'Normal' as 'Normal' | 'Low' | 'High'
  });
  
  // Search, Sort and Filter state
  searchQuery = signal('');
  sortColumn = signal<'name' | 'qty' | 'rate' | null>(null);
  sortDirection = signal<'asc' | 'desc'>('asc');
  statusFilter = signal<'All' | 'Out of Stock' | 'Low' | 'Normal' | 'High'>('All');

  items = signal<ChecklistItem[]>([]);

  checklistAlertCount = computed(() => {
    const seen = new Set<number>();
    let count = 0;
    for (const item of this.items()) {
      const inv = this.getLinkedStock(item);
      if (inv && !seen.has(inv.id) && (inv.status === 'Low' || inv.status === 'Out of Stock')) {
        seen.add(inv.id);
        count++;
      }
    }
    return count;
  });

  overallTotals = computed(() => {
    let totalQty = 0;
    let totalPrice = 0;
    
    this.items().forEach(item => {
      const q = this.parseNumber(item.qty);
      const r = this.parseNumber(item.rate);
      totalQty += q;
      totalPrice += (q * r);
    });
    
    return { totalQty, totalPrice };
  });

  filteredItems = computed(() => {
    let list = [...this.items()];
    
    // Search Filter
    const query = this.searchQuery().toLowerCase().trim();
    if (query) {
      list = list.filter(item => 
        item.name.toLowerCase().includes(query) || 
        item.englishName.toLowerCase().includes(query) || 
        item.brand.toLowerCase().includes(query)
      );
    }

    // Status Filter (uses live linked inventory status when available)
    const status = this.statusFilter();
    if (status !== 'All') {
      list = list.filter(item => this.getEffectiveStatus(item) === status);
    }

    // Sorting
    const col = this.sortColumn();
    const dir = this.sortDirection();
    if (col) {
      list.sort((a, b) => {
        let valA: string | number = '';
        let valB: string | number = '';

        if (col === 'name') {
          valA = a.name.toLowerCase();
          valB = b.name.toLowerCase();
        } else if (col === 'qty') {
          valA = this.parseNumber(a.qty);
          valB = this.parseNumber(b.qty);
        } else if (col === 'rate') {
          valA = this.parseNumber(a.rate);
          valB = this.parseNumber(b.rate);
        }

        if (valA < valB) return dir === 'asc' ? -1 : 1;
        if (valA > valB) return dir === 'asc' ? 1 : -1;
        return 0;
      });
    }
    
    return list;
  });

  toggleSort(col: 'name' | 'qty' | 'rate') {
    if (this.sortColumn() === col) {
      this.sortDirection.set(this.sortDirection() === 'asc' ? 'desc' : 'asc');
    } else {
      this.sortColumn.set(col);
      this.sortDirection.set('asc');
    }
  }

  updateCustomerInfo(field: string, value: string) {
    this.customerInfo.update(prev => ({ ...prev, [field]: value }));
    this.saveData();
  }

  updateBusinessAddress(value: string) {
    this.businessInfo.update(prev => ({ ...prev, address: value }));
    this.saveData();
  }

  updateNewItem(field: string, value: string) {
    this.newItem.update(prev => ({ ...prev, [field]: value }));
  }

  updateItemField(id: number, field: string, value: string | number | boolean) {
    this.items.update(prev => prev.map(item =>
      item.id === id ? { ...item, [field]: value } : item
    ));
    if (field === 'brand' || field === 'rate' || field === 'englishName' || field === 'name') {
      const updated = this.items().find(i => i.id === id);
      if (updated) {
        this.dataService.syncChecklistCatalog([updated]);
      }
    }
    this.saveData();
  }

  getLinkedStock(item: ChecklistItem): InventoryItem | undefined {
    return this.dataService.findInventoryItem(item.name, item.id, item.englishName);
  }

  getEffectiveStatus(item: ChecklistItem): StockStatus {
    const linked = this.getLinkedStock(item);
    return linked ? linked.status : item.status;
  }

  getStatusLabel(status: StockStatus): string {
    switch (status) {
      case 'Out of Stock': return 'স্টক শেষ';
      case 'Low': return 'অল্প স্টক';
      case 'High': return 'বেশি স্টক';
      default: return 'স্বাভাবিক';
    }
  }

  getStatusIcon(status: StockStatus): string {
    switch (status) {
      case 'Out of Stock': return 'error';
      case 'Low': return 'warning';
      case 'High': return 'trending_up';
      default: return 'check_circle';
    }
  }

  getStatusClasses(status: StockStatus): string {
    switch (status) {
      case 'Out of Stock': return 'bg-rose-100 text-rose-800';
      case 'Low': return 'bg-amber-100 text-amber-800';
      case 'High': return 'bg-emerald-100 text-emerald-800';
      default: return 'bg-slate-100 text-slate-700';
    }
  }

  quickAdjustStock(inv: InventoryItem, delta: number) {
    const type = delta > 0 ? 'restock' : 'usage';
    const note = delta > 0 ? 'চেকলিস্ট থেকে দ্রুত স্টক যোগ' : 'চেকলিস্ট থেকে দ্রুত স্টক কর্তন';
    const result = this.dataService.adjustStock(inv.id, delta, type, 'ফিনিশিং চেকলিস্ট', note);
    if (!result) return;
    if (result.outOfStock) {
      this.notificationService.error(`${result.item.name}-এর স্টক শেষ হয়ে গেছে! দ্রুত রিস্টক করুন।`);
    } else if (result.crossedLow) {
      this.notificationService.warning(`${result.item.name}-এর স্টক কমে গেছে (বর্তমান: ${this.toBengaliNumber(result.item.currentStock)})।`);
    }
  }

  deductCheckedFromStock() {
    const selected = this.items().filter(i => i.checked && this.parseNumber(i.qty) > 0);
    if (selected.length === 0) {
      this.notificationService.warning('আগে টিক চিহ্ন দিয়ে আইটেম ও পরিমাণ নির্বাচন করুন।');
      return;
    }

    this.dataService.syncChecklistCatalog(selected);
    const voucherLabel = this.customerInfo().voucherNo
      ? `ভাউচার #${this.customerInfo().voucherNo}`
      : (this.customerInfo().siteName || 'ফিনিশিং চেকলিস্ট');

    const { deductedCount, flaggedItems } = this.dataService.deductStockForMaterials(
      selected.map(i => ({ name: i.name, qty: i.qty, englishName: i.englishName, checklistItemId: i.id })),
      voucherLabel,
      'usage'
    );

    if (deductedCount > 0) {
      this.notificationService.success(`${this.toBengaliNumber(deductedCount)}টি আইটেমের স্টক স্বয়ংক্রিয়ভাবে হালনাগাদ হয়েছে।`);
      if (flaggedItems.length > 0) {
        const names = flaggedItems.slice(0, 3).map(f => f.name).join(', ');
        this.notificationService.warning(`সতর্কতা: ${names} সহ ${this.toBengaliNumber(flaggedItems.length)}টি আইটেমের স্টক কম/শেষ!`);
      }
    } else {
      this.notificationService.warning('কোনো আইটেমের সাথে স্টক মিলেনি।');
    }
  }

  constructor() {
    this.loadData();

    effect(() => {
      const loaded = this.dataService.isLoaded();
      if (loaded && !this.hasSyncedInventory) {
        this.hasSyncedInventory = true;
        untracked(() => {
          this.dataService.syncChecklistCatalog(this.items());
        });
      }
    });

    // Auto-save when items signal is updated (e.g. adding new items)
    effect(() => {
      this.items();
      this.customerInfo();
      this.businessInfo();
      this.saveData();
    });
  }

  private loadData() {
    if (typeof window !== 'undefined' && window.localStorage) {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        try {
          const data = JSON.parse(saved);
          if (data.customerInfo) this.customerInfo.set(data.customerInfo);
          if (data.businessInfo) this.businessInfo.set(data.businessInfo);
          if (data.items) this.items.set(data.items);
        } catch (e) {
          console.error('Error loading data from local storage', e);
          this.setDefaultItems();
        }
      } else {
        this.setDefaultItems();
      }
    } else {
      this.setDefaultItems();
    }
  }

  private setDefaultItems() {
    this.items.set([
      { id: 1, name: 'বেসিন', englishName: 'Basin', brand: '', qty: '', rate: '', status: 'Normal', checked: false },
      { id: 2, name: 'বেসিনের স্ট্যান্ড', englishName: 'Basin Stand', brand: '', qty: '', rate: '', status: 'Normal', checked: false },
      { id: 3, name: 'বেসিন মিক্সার', englishName: 'Basin Mixer', brand: '', qty: '', rate: '', status: 'Normal', checked: false },
      { id: 4, name: 'বেসিন কল', englishName: 'Basin Tap', brand: '', qty: '', rate: '', status: 'Normal', checked: false },
      { id: 5, name: 'ম্যাজিক পাইপ', englishName: 'Magic Pipe', brand: '', qty: '', rate: '', status: 'Normal', checked: false },
      { id: 6, name: 'কানেকশন পাইপ', englishName: 'Connection Pipe', brand: '', qty: '', rate: '', status: 'Normal', checked: false },
      { id: 7, name: 'টি-কক', englishName: 'T-Cock', brand: '', qty: '', rate: '', status: 'Normal', checked: false },
      { id: 8, name: 'বেসিনের পুটিং', englishName: 'Basin Putty', brand: '', qty: '', rate: '', status: 'Normal', checked: false },
      { id: 9, name: 'সাবান দানি', englishName: 'Soap Case', brand: '', qty: '', rate: '', status: 'Normal', checked: false },
      { id: 10, name: 'আয়না', englishName: 'Mirror', brand: '', qty: '', rate: '', status: 'Normal', checked: false },
      { id: 11, name: 'গ্লাস সেলফ', englishName: 'Glass Shelf', brand: '', qty: '', rate: '', status: 'Normal', checked: false },
      { id: 12, name: 'টাওয়াল রেল', englishName: 'Towel Rail', brand: '', qty: '', rate: '', status: 'Normal', checked: false },
      { id: 13, name: 'বিব কক', englishName: 'Bib Cock', brand: '', qty: '', rate: '', status: 'Normal', checked: false },
      { id: 14, name: 'প্লাস্টিক ম্যাজিক পাইপ', englishName: 'Plastic Magic Pipe', brand: '', qty: '', rate: '', status: 'Normal', checked: false },
      { id: 15, name: 'প্যান এর ফিনিক্স', englishName: 'Pan Fittings', brand: '', qty: '', rate: '', status: 'Normal', checked: false },
      { id: 16, name: 'কমোড', englishName: 'Commode', brand: '', qty: '', rate: '', status: 'Normal', checked: false },
      { id: 17, name: 'কমোড এক্সেসরিজ', englishName: 'Commode Accessories', brand: '', qty: '', rate: '', status: 'Normal', checked: false },
      { id: 18, name: 'কমোড এর লাট', englishName: 'Commode Seat', brand: '', qty: '', rate: '', status: 'Normal', checked: false },
      { id: 19, name: 'বিব লং কক', englishName: 'Bib Long Cock', brand: '', qty: '', rate: '', status: 'Normal', checked: false },
      { id: 20, name: 'টিস্যু বক্স', englishName: 'Tissue Box', brand: '', qty: '', rate: '', status: 'Normal', checked: false },
      { id: 21, name: 'হাই প্যান', englishName: 'High Pan', brand: '', qty: '', rate: '', status: 'Normal', checked: false },
      { id: 22, name: 'প্যান এর ফিনিক্স', englishName: 'Pan Fittings', brand: '', qty: '', rate: '', status: 'Normal', checked: false },
      { id: 23, name: 'সাবান দানি', englishName: 'Soap Case', brand: '', qty: '', rate: '', status: 'Normal', checked: false },
      { id: 24, name: 'বেসিন', englishName: 'Basin', brand: '', qty: '', rate: '', status: 'Normal', checked: false },
      { id: 25, name: 'বেসিন মিক্সার', englishName: 'Basin Mixer', brand: '', qty: '', rate: '', status: 'Normal', checked: false },
      { id: 26, name: 'বেসিন মিক্সার', englishName: 'Basin Mixer', brand: '', qty: '', rate: '', status: 'Normal', checked: false },
      { id: 27, name: 'বেসিন মিক্সার', englishName: 'Basin Mixer', brand: '', qty: '', rate: '', status: 'Normal', checked: false },
      { id: 28, name: 'বেসিন মিক্সার', englishName: 'Basin Mixer', brand: '', qty: '', rate: '', status: 'Normal', checked: false },
      { id: 29, name: 'বেসিন মিক্সার', englishName: 'Basin Mixer', brand: '', qty: '', rate: '', status: 'Normal', checked: false },
      { id: 30, name: 'বেসিন মিক্সার', englishName: 'Basin Mixer', brand: '', qty: '', rate: '', status: 'Normal', checked: false },
      { id: 31, name: 'বেসিন মিক্সার', englishName: 'Basin Mixer', brand: '', qty: '', rate: '', status: 'Normal', checked: false },
      { id: 32, name: 'সাদা সিমেন্ট', englishName: 'White Cement', brand: '', qty: '', rate: '', status: 'Normal', checked: false },
    ]);
  }

  parseNumber(val: string): number {
    if (!val) return 0;
    // Map Bengali digits to English digits for calculation
    const bengaliToEnglish: Record<string, string> = {
      '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
      '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9'
    };
    const engVal = val.split('').map(char => bengaliToEnglish[char] || char).join('');
    return parseFloat(engVal.replace(/[^0-9.]/g, '')) || 0;
  }

  toBengaliNumber(num: number | string): string {
    const bengaliDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
    return num.toString().replace(/\d/g, d => bengaliDigits[parseInt(d)]);
  }

  saveData() {
    if (typeof window !== 'undefined' && window.localStorage) {
      const data = {
        customerInfo: this.customerInfo(),
        businessInfo: this.businessInfo(),
        items: this.items()
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }
  }

  openAddModal() {
    this.newItem.set({ name: '', englishName: '', brand: '', qty: '', rate: '', status: 'Normal' });
    this.showAddModal.set(true);
  }

  closeAddModal() {
    this.showAddModal.set(false);
  }

  confirmAddItem() {
    const data = this.newItem();
    if (!data.name) {
      this.notificationService.error('মালামালের নাম অবশ্যই দিতে হবে! (Item Name is required)');
      return;
    }

    const newId = this.items().length + 1;
    const addedItem: ChecklistItem = {
      id: newId,
      name: data.name,
      englishName: data.englishName,
      brand: data.brand,
      qty: data.qty,
      rate: data.rate,
      status: data.status || 'Normal',
      checked: false
    };
    this.items.update(prev => [...prev, addedItem]);
    this.dataService.syncChecklistCatalog([addedItem]);
    this.notificationService.success('আইটেম সফলভাবে যোগ ও ইনভেন্টরির সাথে যুক্ত করা হয়েছে।');
    this.closeAddModal();
  }

  downloadCSV() {
    try {
      const cust = this.customerInfo();
      const itemsList = this.items();
      
      const csvRows: string[] = [];
      
      // Header Info
      csvRows.push(`"মেসার্স সোহেল এন্টারপ্রাইজ (Messrs Sohel Enterprise)"`);
      csvRows.push(`"ঠিকানা: ফরিদপুর, ঝিলটুলি", "মোবাইল: ০১৮XXXXXXXX"`);
      csvRows.push('');
      csvRows.push(`"ভাউচার নং (Voucher No)","${cust.voucherNo || ''}"`);
      csvRows.push(`"তারিখ (Date)","${cust.date || ''}"`);
      csvRows.push(`"গ্রাহকের নাম (Customer Name)","${cust.name || ''}"`);
      csvRows.push(`"সাইটের নাম (Site Name)","${cust.siteName || ''}"`);
      csvRows.push(`"মোবাইল (Mobile)","${cust.mobile || ''}"`);
      csvRows.push(`"ঠিকানা (Address)","${cust.address || ''}"`);
      csvRows.push('');
      
      // Table Header
      csvRows.push(`"নং (SL)","মালামালের নাম (Item Name)","ইংরেজি নাম (English Name)","ব্র্যান্ড (Brand)","পরিমাণ (Quantity)","দর (Rate)","মোট মূল্য (Total Price)","বর্তমান মজুদ (Stock)","স্টক অবস্থা (Stock Status)"`);
      
      // Table Data
      let sl = 1;
      itemsList.forEach(item => {
        const qtyVal = this.parseNumber(item.qty);
        const rateVal = this.parseNumber(item.rate);
        const totalVal = qtyVal * rateVal;
        const inv = this.getLinkedStock(item);
        const stockCount = inv ? inv.currentStock : 0;
        const effectiveStatus = inv ? inv.status : (item.status || 'Normal');
        
        csvRows.push(`"${sl++}","${item.name || ''}","${item.englishName || ''}","${item.brand || ''}","${item.qty || '0'}","${item.rate || '0'}","${totalVal}","${stockCount}","${effectiveStatus}"`);
      });
      
      csvRows.push('');
      const totalsObj = this.overallTotals();
      csvRows.push(`"","","","","মোট পরিমাণ (Total Qty)","${totalsObj.totalQty}","সর্বমোট মূল্য (Grand Total)","৳${totalsObj.totalPrice}"`);
      
      // Convert to CSV String with UTF-8 BOM
      const csvContent = '\uFEFF' + csvRows.join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `Checklist_Voucher_${cust.voucherNo || 'Doc'}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      this.notificationService.success('CSV সফলভাবে ডাউনলোড হয়েছে! (CSV Downloaded Successfully)');
    } catch (err) {
      console.error(err);
      this.notificationService.error('CSV ডাউনলোডে সমস্যা হয়েছে।');
    }
  }

  async downloadPDF() {
    const element = document.getElementById('checklist-print-area');
    if (!element) {
      this.notificationService.error('ক্লিন প্রিন্ট কন্টেইনার পাওয়া যায়নি!');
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

      pdf.save(`Checklist_Voucher_${this.customerInfo().voucherNo || 'Doc'}.pdf`);
      this.notificationService.success('PDF সফলভাবে ডাউনলোড হয়েছে!');
    } catch (err) {
      console.error(err);
      this.notificationService.error('PDF ডাউনলোডে সমস্যা হয়েছে।');
    }
  }

  async downloadPNG() {
    const element = document.getElementById('checklist-print-area');
    if (!element) {
      this.notificationService.error('ক্লিন প্রিন্ট কন্টেইনার পাওয়া যায়নি!');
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
      link.download = `Checklist_Voucher_${this.customerInfo().voucherNo || 'Doc'}.png`;
      link.href = dataUrl;
      link.click();
      this.notificationService.success('PNG সফলভাবে ডাউনলোড হয়েছে!');
    } catch (err) {
      console.error(err);
      this.notificationService.error('PNG ডাউনলোডে সমস্যা হয়েছে।');
    }
  }

  print() {
    window.print();
  }
}
