import {ChangeDetectionStrategy, Component, signal, inject} from '@angular/core';
import {CommonModule} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {MatIconModule} from '@angular/material/icon';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import {DataService, Quotation} from './data.service';
import {NotificationService} from './notification.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-quotations',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="space-y-8">
      <!-- Dashboard UI -->
      <div class="p-6 bg-white rounded-3xl shadow-xl border border-slate-200 print:hidden">
        <div class="flex justify-between items-center mb-8">
          <div>
            <h2 class="text-3xl font-black text-indigo-950">কোটেশন (Quotations)</h2>
            <p class="text-sm font-bold text-slate-400 uppercase tracking-widest mt-1">Generate price quotes for customers</p>
          </div>
          <button 
            (click)="createNewQuotation()"
            type="button"
            class="bg-indigo-600 text-white px-6 py-3 rounded-xl hover:bg-indigo-700 shadow-lg flex items-center gap-2"
          >
            <mat-icon>request_quote</mat-icon>
            <span class="font-bold">নতুন কোটেশন তৈরি করুন</span>
          </button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          @for (quote of quotations(); track quote.id) {
            <div class="bg-indigo-50/50 border-2 border-indigo-100 rounded-3xl p-6 hover:border-indigo-300 transition-all">
              <div class="flex justify-between items-start mb-4">
                <div>
                  <p class="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-1">Quote #{{ quote.quotationNo }}</p>
                  <h3 class="text-xl font-black text-slate-900">{{ quote.customerName }}</h3>
                </div>
                <div class="text-right">
                  <p class="text-xs font-bold text-slate-400">{{ toBengaliNumber(quote.date) }}</p>
                </div>
              </div>
              
              <div class="flex gap-2">
                <button 
                  (click)="viewQuotation(quote)"
                  type="button"
                  class="flex-1 bg-white border-2 border-slate-200 text-slate-700 py-2.5 rounded-xl font-bold text-sm hover:bg-slate-900 hover:text-white transition-all flex items-center justify-center gap-2"
                >
                  <mat-icon class="!text-sm">visibility</mat-icon>
                  প্রিন্ট ভিউ
                </button>
                <button 
                  (click)="shareLink(quote, 'quote')"
                  type="button"
                  class="bg-indigo-50 text-indigo-600 w-10 h-10 rounded-xl flex items-center justify-center hover:bg-indigo-600 hover:text-white transition-all shadow-sm"
                  title="Share Link (3 Days)"
                  aria-label="Share Link"
                >
                  <mat-icon class="!text-[18px]">share</mat-icon>
                </button>
                <button 
                  (click)="deleteQuotation(quote.id)"
                  type="button"
                  class="w-10 h-10 border-2 border-slate-200 text-slate-400 rounded-xl hover:bg-red-50 hover:text-red-500 hover:border-red-200 flex items-center justify-center"
                  aria-label="Delete Quotation"
                >
                  <mat-icon class="!text-sm">delete</mat-icon>
                </button>
              </div>
            </div>
          } @empty {
            <div class="col-span-full p-20 text-center bg-slate-50 rounded-3xl border-4 border-dashed border-slate-200">
               <mat-icon class="!text-6xl text-slate-200 mb-4">description</mat-icon>
               <p class="text-slate-400 font-bold uppercase tracking-widest italic">কোন কোটেশন পাওয়া যায়নি</p>
            </div>
          }
        </div>
      </div>

      <!-- Quotation Editor/Print View -->
      @if (selectedQuote()) {
        <div class="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/90 backdrop-blur-md print:static print:p-0 print:bg-white overflow-y-auto">
          <div id="quotation-print-area" class="max-w-[210mm] w-full bg-white shadow-2xl min-h-[297mm] flex flex-col p-[20mm] relative overflow-hidden print:shadow-none print:w-full print:p-[15mm] my-8">
            
            <!-- Security Watermark Logo (approx. 15-20% opacity, centered in digital page) -->
            <div class="absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.15] z-0 select-none">
              <svg class="w-96 h-96" viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="100" cy="100" r="80" stroke="currentColor" stroke-width="3" stroke-dasharray="6 3" class="text-indigo-900"/>
                <path d="M100 35 L145 70 L145 140 L55 140 L55 70 Z" stroke="currentColor" stroke-width="5" stroke-linejoin="round" class="text-indigo-900"/>
                <path d="M100 45 L135 72 L135 130 L65 130 L65 72 Z" fill="currentColor" class="text-indigo-50"/>
                <!-- Pipelines crossing representing plumbing/sanitary engineering -->
                <path d="M80 85 Q90 75 100 85 T120 85" stroke="currentColor" stroke-width="5" stroke-linecap="round" class="text-indigo-600"/>
                <path d="M80 105 Q90 95 100 105 T120 105" stroke="currentColor" stroke-width="5" stroke-linecap="round" class="text-indigo-600"/>
                <path d="M100 65 L100 115" stroke="currentColor" stroke-width="4" stroke-linecap="round" class="text-indigo-950"/>
                <circle cx="100" cy="85" r="4" fill="currentColor" class="text-red-500"/>
                <circle cx="100" cy="105" r="4" fill="currentColor" class="text-red-500"/>
                <text x="100" y="165" font-family="'Space Grotesk', 'Inter', sans-serif" font-weight="900" font-size="16" fill="currentColor" text-anchor="middle" class="text-indigo-950 tracking-[0.2em]">SOHEL</text>
                <text x="100" y="180" font-family="'Space Grotesk', 'Inter', sans-serif" font-weight="800" font-size="10" fill="currentColor" text-anchor="middle" class="text-indigo-600 tracking-[0.1em]">ENTERPRISE</text>
              </svg>
            </div>

            <div class="relative z-10 flex-1 flex flex-col">
              <header class="border-b-4 border-double border-indigo-950 pb-10 mb-10 flex justify-between items-start">
              <div>
                <h1 class="text-4xl font-black text-indigo-950">মেসার্স সোহেল এন্টারপ্রাইজ</h1>
                <p class="text-sm font-black text-indigo-600 uppercase tracking-[0.3em]">Mesas Sohel Enterprise</p>
                <div class="mt-4 text-xs font-bold text-slate-500 space-y-1">
                   <p>ফরিদপুর, ঝিলটুলি</p>
                   <p>মোবাইল: ০১৮XXXXXXXX</p>
                </div>
              </div>
              <div class="text-right">
                <div class="bg-indigo-950 text-white px-8 py-3 rounded-xl font-black text-2xl uppercase tracking-widest mb-4">
                  QUOTATION
                </div>
                <div class="space-y-1">
                  <p class="text-xs font-black text-slate-900">No: {{ selectedQuote()?.quotationNo }}</p>
                  <p class="text-xs font-bold text-slate-400">Date: {{ toBengaliNumber(selectedQuote()?.date || '') }}</p>
                </div>
              </div>
            </header>

            <div class="mb-10 grid grid-cols-2 gap-12">
               <div>
                 <p class="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Quotation For / গ্রাহক</p>
                 <input 
                   type="text" 
                   [(ngModel)]="selectedQuote()!.customerName" 
                   (ngModelChange)="saveData()"
                   class="w-full text-2xl font-black text-slate-900 border-b-2 border-slate-100 outline-none focus:border-indigo-600 bg-transparent"
                 >
               </div>
               <div class="text-right">
                 <p class="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Valid Until / মেয়াদ</p>
                 <input 
                   type="text" 
                   [(ngModel)]="selectedQuote()!.validUntil" 
                   (ngModelChange)="saveData()"
                   class="text-right text-lg font-black text-slate-900 border-b-2 border-slate-100 outline-none focus:border-indigo-600 bg-transparent"
                 >
               </div>
            </div>

            <div class="flex-1">
              <table class="w-full border-2 border-slate-900">
                <thead>
                  <tr class="bg-slate-900 text-white text-left font-black">
                    <th class="p-4 w-12 border-r border-slate-700">নং</th>
                    <th class="p-4 border-r border-slate-700">বিবরণ (Description)</th>
                    <th class="p-4 w-24 text-center border-r border-slate-700">পরিমাণ</th>
                    <th class="p-4 w-32 text-right border-r border-slate-700">দর (Rate)</th>
                    <th class="p-4 w-32 text-right">মোট (Total)</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-300">
                  @for (item of selectedQuote()?.items; track $index) {
                    <tr class="group">
                      <td class="p-4 text-center font-bold text-slate-400 border-r border-slate-200">{{ $index + 1 }}</td>
                      <td class="p-2 border-r border-slate-200">
                        <input type="text" [(ngModel)]="item.name" (ngModelChange)="saveData()" class="w-full bg-transparent outline-none font-bold text-slate-800 p-2">
                      </td>
                      <td class="p-2 border-r border-slate-200">
                        <input type="text" [(ngModel)]="item.qty" (ngModelChange)="saveData()" class="w-full bg-transparent outline-none text-center font-black text-slate-900 p-2">
                      </td>
                      <td class="p-2 border-r border-slate-200">
                        <input type="text" [(ngModel)]="item.rate" (ngModelChange)="saveData()" class="w-full bg-transparent outline-none text-right font-bold text-indigo-700 p-2">
                      </td>
                      <td class="p-4 text-right font-black text-slate-950">
                        {{ toBengaliNumber((parseNumber(item.qty) * parseNumber(item.rate)).toLocaleString()) }}
                      </td>
                    </tr>
                  }
                  <tr class="print:hidden">
                    <td colspan="5" class="p-4 bg-slate-50 text-center">
                       <button (click)="addItem()" type="button" class="text-indigo-600 font-black flex items-center gap-2 mx-auto hover:scale-105">
                         <mat-icon>add_circle</mat-icon>
                         আইটেম যোগ করুন
                       </button>
                    </td>
                  </tr>
                </tbody>
              </table>

              <div class="mt-12 flex justify-end">
                 <div class="w-80 space-y-4">
                    <div class="flex justify-between items-center text-slate-400 font-bold uppercase tracking-widest text-xs">
                       <span>Total Amount</span>
                       <span class="text-slate-900 font-black text-2xl">৳{{ toBengaliNumber(calculateTotal().toLocaleString()) }}</span>
                    </div>
                    <div class="p-6 bg-slate-900 text-white rounded-2xl shadow-xl border-4 border-white">
                       <p class="text-[10px] font-black opacity-40 uppercase tracking-widest mb-1">Grand Total (BDT)</p>
                       <p class="text-3xl font-black text-emerald-400">৳ {{ toBengaliNumber(calculateTotal().toLocaleString()) }}</p>
                    </div>
                 </div>
              </div>
            </div>

              <footer class="mt-20 pt-10 border-t-2 border-slate-100 flex justify-between items-end gap-6">
                 <!-- Business Contact & Location QR Code (Bottom-Left) -->
                 <div class="flex items-center gap-3 w-64 shrink-0">
                   <img 
                     src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=M%2FS%20Sohel%20Enterprise%0AJhiltuli%2C%20Faridpur%0AMobile%3A%2001800000000%0ASanitary%20%26%20Plumbing%20Solutions"
                     class="w-16 h-16 border-2 border-slate-200 p-1 rounded-xl bg-white shadow-sm" 
                     alt="Business Contact QR Code"
                     referrerpolicy="no-referrer"
                   >
                   <div class="text-[9px] text-slate-500 font-bold leading-tight">
                     <p class="font-extrabold text-indigo-950 uppercase tracking-wider text-[10px]">Contact & Location</p>
                     <p class="text-slate-700">মেসার্স সোহেল এন্টারপ্রাইজ</p>
                     <p class="text-slate-500">ঝিলটুলি, ফরিদপুর</p>
                     <p class="text-slate-500">মোবাইল: ০১৮XXXXXXXX</p>
                   </div>
                 </div>

                 <!-- Customer Signature -->
                 <div class="text-center w-40 flex flex-col justify-end">
                   <div class="h-16 w-full"></div> <!-- Adequate space for visual/physical signature -->
                   <div class="w-full border-b-2 border-slate-950 mb-2"></div>
                   <p class="font-black text-slate-950 text-xs text-center">Customer's Signature</p>
                   <p class="text-[8px] font-bold text-slate-400 text-center">গ্রাহকের স্বাক্ষর</p>
                 </div>

                 <!-- Mechanic's Signature -->
                 <div class="text-center w-40 flex flex-col justify-end">
                   <div class="h-16 w-full"></div> <!-- Adequate space for visual/physical signature -->
                   <div class="w-full border-b-2 border-slate-950 mb-2"></div>
                   <p class="font-black text-slate-950 text-xs text-center">Mechanic's Signature</p>
                   <p class="text-[8px] font-bold text-slate-400 text-center">মেকানিকের স্বাক্ষর</p>
                 </div>

                 <!-- Manager's Signature -->
                 <div class="text-center w-40 flex flex-col justify-end">
                   <div class="h-16 w-full"></div> <!-- Adequate space for visual/physical signature -->
                   <div class="w-full border-b-2 border-slate-950 mb-2"></div>
                   <p class="font-black text-slate-950 text-xs text-center">Manager's Signature</p>
                   <p class="text-[8px] font-bold text-slate-400 text-center">ম্যানেজারের স্বাক্ষর</p>
                 </div>
              </footer>
            </div>

            <!-- Print Actions Overlay -->
            <div class="fixed top-8 right-8 flex flex-col md:flex-row gap-3 print:hidden z-[110]">
              <button 
                (click)="selectedQuote.set(null)"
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
                (click)="downloadCSV()"
                type="button"
                class="bg-amber-600 text-white px-6 py-4 rounded-2xl font-black shadow-2xl flex items-center gap-2 hover:bg-amber-700 active:scale-95 transition-all cursor-pointer text-sm"
              >
                <mat-icon>grid_on</mat-icon>
                CSV ডাউনলোড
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
                (click)="printQuote()"
                type="button"
                class="bg-slate-100 text-slate-800 px-6 py-4 rounded-2xl font-black shadow-2xl flex items-center gap-2 hover:bg-slate-200 active:scale-95 transition-all cursor-pointer text-sm"
              >
                <mat-icon>print</mat-icon>
                প্রিন্ট করুন
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class QuotationComponent {
  private dataService = inject(DataService);
  private notificationService = inject(NotificationService);
  quotations = this.dataService.quotations;
  selectedQuote = signal<Quotation | null>(null);

  toBengaliNumber(val: string | number): string {
    const bengaliDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
    return val.toString().replace(/\d/g, d => bengaliDigits[parseInt(d)]);
  }

  parseNumber(val: string): number {
    if (!val) return 0;
    const bengaliToEnglish: Record<string, string> = {
      '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
      '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9'
    };
    const engVal = val.split('').map(char => bengaliToEnglish[char] || char).join('');
    return parseFloat(engVal.replace(/[^0-9.]/g, '')) || 0;
  }

  createNewQuotation() {
    const q = this.dataService.createQuotation('নতুন গ্রাহক');
    this.selectedQuote.set(q);
    this.notificationService.success('নতুন কোটেশন ড্রাফট তৈরি করা হয়েছে। (New Quotation draft created)');
  }

  viewQuotation(quote: Quotation) {
    this.selectedQuote.set(quote);
  }

  deleteQuotation(id: number) {
    if (confirm('আপনি কি এই কোটেশনটি মুছে ফেলতে চান?')) {
      this.quotations.update(prev => prev.filter(q => q.id !== id));
      this.notificationService.success('কোটেশন মুছে ফেলা হয়েছে। (Quotation deleted)');
    }
  }

  addItem() {
    const quote = this.selectedQuote();
    if (quote) {
      quote.items.push({ id: Date.now(), name: '', qty: '১', rate: '০' });
      this.quotations.update(prev => [...prev]);
    }
  }

  calculateTotal(): number {
    const quote = this.selectedQuote();
    if (!quote) return 0;
    return quote.items.reduce((sum, item) => sum + (this.parseNumber(item.qty) * this.parseNumber(item.rate)), 0);
  }

  printQuote() {
    window.print();
  }

  downloadCSV() {
    try {
      const quote = this.selectedQuote();
      if (!quote) {
        this.notificationService.error('কোনো কোটেশন সিলেক্ট করা নেই!');
        return;
      }
      
      const csvRows: string[] = [];
      
      // Header Info
      csvRows.push(`"মেসার্স সোহেল এন্টারপ্রাইজ (Messrs Sohel Enterprise)"`);
      csvRows.push(`"ঠিকানা: ফরিদপুর, ঝিলটুলি", "মোবাইল: ০১৮XXXXXXXX"`);
      csvRows.push('');
      csvRows.push(`"কোটেশন নম্বর (Quotation No)","${quote.quotationNo || ''}"`);
      csvRows.push(`"তারিখ (Date)","${quote.date || ''}"`);
      csvRows.push(`"গ্রাহক (Quotation For)","${quote.customerName || ''}"`);
      csvRows.push(`"মেয়াদ (Valid Until)","${quote.validUntil || ''}"`);
      csvRows.push('');
      
      // Table Header
      csvRows.push(`"নং (SL)","বিবরণ (Description)","পরিমাণ (Quantity)","দর (Rate)","মোট মূল্য (Total Price)"`);
      
      // Table Data
      let sl = 1;
      quote.items.forEach(item => {
        const qtyVal = this.parseNumber(item.qty);
        const rateVal = this.parseNumber(item.rate);
        const totalVal = qtyVal * rateVal;
        
        csvRows.push(`"${sl++}","${item.name || ''}","${item.qty || '0'}","${item.rate || '0'}","${totalVal}"`);
      });
      
      csvRows.push('');
      const grandTotal = this.calculateTotal();
      csvRows.push(`"","","","সর্বমোট মূল্য (Grand Total)","৳${grandTotal}"`);
      
      // Convert to CSV String with UTF-8 BOM
      const csvContent = '\uFEFF' + csvRows.join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `Quotation_${quote.quotationNo || 'Doc'}.csv`);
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
    const element = document.getElementById('quotation-print-area');
    if (!element) {
      this.notificationService.error('কোটেশন কন্টেইনার পাওয়া যায়নি!');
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

      pdf.save(`Quotation_${this.selectedQuote()?.quotationNo || 'Doc'}.pdf`);
      this.notificationService.success('PDF সফলভাবে ডাউনলোড হয়েছে!');
    } catch (err) {
      console.error(err);
      this.notificationService.error('PDF ডাউনলোডে সমস্যা হয়েছে।');
    }
  }

  async downloadPNG() {
    const element = document.getElementById('quotation-print-area');
    if (!element) {
      this.notificationService.error('কোটেশন কন্টেইনার পাওয়া যায়নি!');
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
      link.download = `Quotation_${this.selectedQuote()?.quotationNo || 'Doc'}.png`;
      link.href = dataUrl;
      link.click();
      this.notificationService.success('PNG সফলভাবে ডাউনলোড হয়েছে!');
    } catch (err) {
      console.error(err);
      this.notificationService.error('PNG ডাউনলোডে সমস্যা হয়েছে।');
    }
  }

  shareLink(data: Quotation, type: string) {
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

  saveData() {
    // This is handled by effect in DataService, but keeping for compatibility with existing ngModel bindings
    if (typeof window !== 'undefined' && localStorage) {
      localStorage.setItem('sohel_enterprise_quotations', JSON.stringify(this.quotations()));
    }
  }
}
