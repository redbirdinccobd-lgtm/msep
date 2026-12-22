import {ChangeDetectionStrategy, Component, signal, effect, computed, inject} from '@angular/core';
import {CommonModule} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {MatIconModule} from '@angular/material/icon';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import {NotificationService} from './notification.service';

const STORAGE_KEY = 'sohel_enterprise_expenses';

interface ExpenseItem {
  id: number;
  date: string;
  category: string;
  description: string;
  amount: number;
  attachment?: string;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-expenses',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div id="expenses-container" class="p-6 bg-white rounded-3xl shadow-xl border border-slate-200">
      <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8">
        <div>
          <h2 class="text-3xl font-black text-indigo-950">ব্যয় ট্র্যাকার (Expense Tracker)</h2>
          <p class="text-sm font-bold text-slate-400 uppercase tracking-widest mt-1">Manage daily business expenses</p>
        </div>
        <div class="flex flex-wrap gap-3">
          <button 
            (click)="downloadPDF()"
            type="button"
            class="bg-indigo-50 text-indigo-700 px-4 py-2.5 rounded-xl font-bold flex items-center gap-2 hover:bg-indigo-100 transition-all text-sm cursor-pointer"
          >
            <mat-icon class="!text-sm">picture_as_pdf</mat-icon>
            রিপোর্ট PDF
          </button>
          <button 
            (click)="downloadCSV()"
            type="button"
            class="bg-amber-50 text-amber-700 px-4 py-2.5 rounded-xl font-bold flex items-center gap-2 hover:bg-amber-100 transition-all text-sm cursor-pointer"
          >
            <mat-icon class="!text-sm">grid_on</mat-icon>
            রিপোর্ট CSV
          </button>
          <button 
            (click)="downloadPNG()"
            type="button"
            class="bg-emerald-50 text-emerald-700 px-4 py-2.5 rounded-xl font-bold flex items-center gap-2 hover:bg-emerald-100 transition-all text-sm cursor-pointer"
          >
            <mat-icon class="!text-sm">image</mat-icon>
            রিপোর্ট PNG
          </button>
          <button 
            (click)="showAddModal.set(true)"
            type="button"
            class="bg-indigo-600 text-white px-6 py-2.5 rounded-xl hover:bg-indigo-700 shadow-lg flex items-center gap-2 cursor-pointer text-sm font-bold"
          >
            <mat-icon>add_circle</mat-icon>
            নতুন খরচ যোগ করুন
          </button>
        </div>
      </div>

      <!-- Stats Grid -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div class="bg-indigo-50 p-6 rounded-3xl border-2 border-indigo-100">
          <p class="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">Total Expenses</p>
          <p class="text-xs font-black text-indigo-900 mb-2">মোট খরচ</p>
          <p class="text-4xl font-black text-indigo-950">৳ {{ toBengaliNumber(totalAmount()) }}</p>
        </div>
        <div class="bg-emerald-50 p-6 rounded-3xl border-2 border-emerald-100">
          <p class="text-[10px] font-bold text-emerald-400 uppercase tracking-widest">Today's Expense</p>
          <p class="text-xs font-black text-emerald-900 mb-2">আজকের খরচ</p>
          <p class="text-4xl font-black text-emerald-950">৳ {{ toBengaliNumber(todayAmount()) }}</p>
        </div>
        <div class="bg-slate-50 p-6 rounded-3xl border-2 border-slate-200">
          <p class="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Total Items</p>
          <p class="text-xs font-black text-slate-900 mb-2">আইটেম সংখ্যা</p>
          <p class="text-4xl font-black text-slate-950">{{ toBengaliNumber(expenses().length) }}টি</p>
        </div>
      </div>

      <!-- Expense Table -->
      <div class="border-2 border-slate-900 rounded-2xl overflow-hidden shadow-sm overflow-x-auto">
        <table class="w-full border-collapse min-w-[800px]">
          <thead>
            <tr class="bg-slate-900 text-white text-left">
              <th class="p-4 font-black border-r border-slate-700">তারিখ</th>
              <th class="p-4 font-black border-r border-slate-700">রশিদ/ডকুমেন্ট</th>
              <th class="p-4 font-black border-r border-slate-700">ক্যাটেগরি</th>
              <th class="p-4 font-black border-r border-slate-700">বিবরণ</th>
              <th class="p-4 font-black text-right">পরিমাণ (৳)</th>
              <th class="p-4 w-16 text-center">মুছে দিন</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-200 uppercase text-sm font-bold">
            @for (exp of expenses(); track exp.id) {
              <tr class="hover:bg-slate-50 transition-colors">
                <td class="p-4 border-r border-slate-200">{{ exp.date }}</td>
                <td class="p-4 border-r border-slate-200">
                  @if (exp.attachment) {
                    <button 
                      (click)="selectedViewingImage.set(exp.attachment)"
                      class="relative group block w-14 h-14 rounded-lg overflow-hidden border-2 border-slate-100 hover:border-indigo-600 transition-all"
                    >
                      <img [src]="exp.attachment" class="w-full h-full object-cover" alt="Receipt">
                      <div class="absolute inset-0 bg-indigo-900/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                        <mat-icon class="text-white">visibility</mat-icon>
                      </div>
                    </button>
                  } @else {
                    <div class="w-14 h-14 rounded-lg bg-slate-100 flex items-center justify-center text-slate-300">
                      <mat-icon>image_not_supported</mat-icon>
                    </div>
                  }
                </td>
                <td class="p-4 border-r border-slate-200">
                  <span class="bg-indigo-100 text-indigo-800 px-3 py-1 rounded-full text-[10px] uppercase tracking-wider">
                    {{ exp.category }}
                  </span>
                </td>
                <td class="p-4 border-r border-slate-200 text-slate-600">{{ exp.description }}</td>
                <td class="p-4 text-right font-black text-indigo-950">৳ {{ toBengaliNumber(exp.amount) }}</td>
                <td class="p-4 text-center">
                  <button (click)="deleteExpense(exp.id)" class="text-rose-400 hover:text-rose-600 transition-colors p-2">
                    <mat-icon>delete</mat-icon>
                  </button>
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="6" class="p-12 text-center text-slate-400 font-bold italic uppercase tracking-widest">
                  No expenses recorded yet.
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      <!-- Total Row -->
      <div class="mt-6 flex justify-end">
        <div class="bg-slate-900 text-white p-6 rounded-2xl w-full max-w-xs shadow-xl border-4 border-white">
          <div class="flex justify-between items-center mb-2">
            <span class="text-[10px] font-bold opacity-50 uppercase tracking-[0.2em]">Grand Total</span>
            <span class="text-[10px] font-bold opacity-50">মোট হিসাব</span>
          </div>
          <p class="text-3xl font-black text-emerald-400">৳ {{ toBengaliNumber(totalAmount()) }}</p>
        </div>
      </div>
    </div>

    <!-- Image Lightbox -->
    @if (selectedViewingImage()) {
      <div 
        (click)="selectedViewingImage.set(null)"
        (keydown.escape)="selectedViewingImage.set(null)"
        tabindex="0"
        role="button"
        aria-label="Close lightbox"
        class="fixed inset-0 z-[200] bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4 cursor-pointer outline-none"
      >
        <button class="absolute top-6 right-6 text-white bg-white/10 hover:bg-white/20 p-4 rounded-full transition-all">
          <mat-icon class="!text-3xl">close</mat-icon>
        </button>
        <div class="relative max-w-5xl max-h-[90vh] flex items-center justify-center" (click)="$event.stopPropagation()" (keydown)="$event.stopPropagation()" tabindex="-1">
          <img 
            [src]="selectedViewingImage()" 
            class="max-w-full max-h-full rounded-2xl shadow-2xl border-4 border-white/10 object-contain"
            alt="Full size receipt"
          >
        </div>
      </div>
    }

    <!-- Add Expense Modal -->
    @if (showAddModal()) {
      <div class="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
        <div class="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-200">
          <div class="bg-indigo-950 p-6 text-white flex justify-between items-center">
            <div>
              <h3 class="text-xl font-black tracking-tight">নতুন খরচ যোগ করুন</h3>
              <p id="expenseModalDesc" class="text-[10px] font-bold opacity-50 uppercase tracking-widest mt-0.5">Add New Expense Item</p>
            </div>
            <button (click)="closeAddModal()" type="button" aria-label="Close modal" class="hover:bg-white/10 p-2 rounded-full transition-colors">
              <mat-icon>close</mat-icon>
            </button>
          </div>
          
          <div class="p-8 space-y-4 max-h-[70vh] overflow-y-auto custom-scrollbar">
            <div class="group">
              <label for="expImage" class="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Receipt / রশিদ আপলোড করুন</label>
              <div 
                [class]="'relative border-2 border-dashed rounded-2xl p-4 transition-all flex flex-col items-center justify-center overflow-hidden ' + 
                (newItem().attachment ? 'border-emerald-200 bg-emerald-50' : 'border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:border-indigo-300')"
              >
                @if (newItem().attachment) {
                  <img [src]="newItem().attachment" class="w-full h-32 object-contain rounded-lg shadow-sm mb-2" alt="Selected receipt">
                  <button 
                    (click)="removeAttachment()" 
                    class="absolute top-2 right-2 bg-rose-500 text-white rounded-full p-1 shadow-lg hover:bg-rose-600 transition-colors"
                  >
                    <mat-icon class="!text-sm">close</mat-icon>
                  </button>
                  <p class="text-[10px] font-black text-emerald-600 uppercase">রশিদ সিলেক্ট করা হয়েছে ✅</p>
                } @else {
                  <mat-icon class="text-slate-300 !text-4xl mb-2">cloud_upload</mat-icon>
                  <p class="text-[10px] font-black text-slate-400 uppercase">ক্লিক করুন অথবা ফটো ড্র্যাগ করুন</p>
                  <input 
                    type="file" 
                    accept="image/*"
                    (change)="handleFileSelect($event)"
                    class="absolute inset-0 opacity-0 cursor-pointer"
                  >
                }
              </div>
            </div>

            <div class="group">
              <label for="expDate" class="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Date / তারিখ</label>
              <input 
                id="expDate"
                type="date" 
                [(ngModel)]="newItem().date"
                class="w-full border-2 border-slate-100 bg-slate-50 rounded-xl px-4 py-3 outline-none focus:border-indigo-600 focus:bg-white font-bold"
              >
            </div>
            <div class="group">
              <label for="expCat" class="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Category / ক্যাটেগরি</label>
              <select 
                id="expCat"
                [(ngModel)]="newItem().category"
                class="w-full border-2 border-slate-100 bg-slate-50 rounded-xl px-4 py-3 outline-none focus:border-indigo-600 focus:bg-white font-bold"
              >
                <option value="Salary">বেতন</option>
                <option value="Supplies">মালামাল ক্রয়</option>
                <option value="Bills">ইউটিলিটি বিল</option>
                <option value="Rent">ভাড়া</option>
                <option value="Others">অন্যান্য</option>
              </select>
            </div>
            <div class="group">
              <label for="expDesc" class="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Description / বিবরণ</label>
              <input 
                id="expDesc"
                type="text" 
                [(ngModel)]="newItem().description"
                class="w-full border-2 border-slate-100 bg-slate-50 rounded-xl px-4 py-3 outline-none focus:border-indigo-600 focus:bg-white font-bold"
                placeholder="মশলার বিল / গাড়ি ভাড়া ইত্যাদি"
              >
            </div>
            <div class="group">
              <label for="expAmt" class="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Amount / টাকার পরিমাণ (৳)</label>
              <input 
                id="expAmt"
                type="number" 
                [(ngModel)]="newItem().amount"
                class="w-full border-2 border-slate-100 bg-slate-50 rounded-xl px-4 py-3 outline-none focus:border-indigo-600 focus:bg-white font-black text-xl text-indigo-900"
                placeholder="0"
              >
            </div>

            <div class="flex gap-3 pt-4 sticky bottom-0 bg-white">
              <button 
                (click)="closeAddModal()"
                type="button"
                class="flex-1 px-6 py-3 rounded-xl border-2 border-slate-100 font-bold text-slate-500 hover:bg-slate-50"
              >
                বাতিল
              </button>
              <button 
                (click)="addExpense()"
                type="button"
                class="flex-1 px-6 py-3 rounded-xl bg-indigo-600 text-white font-bold shadow-lg hover:bg-indigo-700"
              >
                সংরক্ষণ করুন
              </button>
            </div>
          </div>
        </div>
      </div>
    }

    <style>
      .custom-scrollbar::-webkit-scrollbar {
        width: 6px;
      }
      .custom-scrollbar::-webkit-scrollbar-track {
        background: transparent;
      }
      .custom-scrollbar::-webkit-scrollbar-thumb {
        background: #e2e8f0;
        border-radius: 10px;
      }
      .custom-scrollbar::-webkit-scrollbar-thumb:hover {
        background: #cbd5e1;
      }
    </style>
  `
})
export class ExpenseComponent {
  private notificationService = inject(NotificationService);
  expenses = signal<ExpenseItem[]>([]);
  showAddModal = signal(false);
  selectedViewingImage = signal<string | null>(null);
  newItem = signal<Partial<ExpenseItem>>({
    date: new Date().toISOString().split('T')[0],
    category: 'Others',
    description: '',
    amount: 0,
    attachment: ''
  });

  totalAmount = computed(() => this.expenses().reduce((sum, item) => sum + (item.amount || 0), 0));
  
  todayAmount = computed(() => {
    const today = new Date().toISOString().split('T')[0];
    return this.expenses()
      .filter(exp => exp.date === today)
      .reduce((sum, exp) => sum + (exp.amount || 0), 0);
  });

  constructor() {
    this.loadData();
    effect(() => this.saveData());
  }

  toBengaliNumber(num: number): string {
    const bengaliDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
    return num.toString().replace(/\d/g, d => bengaliDigits[parseInt(d)]);
  }

  handleFileSelect(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      
      // Limit file size to ~1MB for localStorage safety
      if (file.size > 1.5 * 1024 * 1024) {
        this.notificationService.error('ফাইলটি অনেক বড়! দয়া করে ২ এমবির ছোট ছবি ব্যবহার করুন। (File too large, max 1.5MB)');
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        this.newItem.update(prev => ({ ...prev, attachment: e.target?.result as string }));
      };
      reader.readAsDataURL(file);
    }
  }

  removeAttachment() {
    this.newItem.update(prev => ({ ...prev, attachment: '' }));
  }

  addExpense() {
    const item = this.newItem();
    
    if (!item.amount || item.amount <= 0) {
      this.notificationService.error('খরচের পরিমাণ নির্দিষ্ট করুন! (Amount must be greater than 0)');
      return;
    }
    
    if (!item.description) {
      this.notificationService.error('খরচের বিবরণ অবশ্যই দিতে হবে! (Description is required)');
      return;
    }

    this.expenses.update(prev => [
      { ...item as ExpenseItem, id: Date.now() },
      ...prev
    ]);
    
    this.notificationService.success('খরচের তথ্য সফলভাবে সংরক্ষণ করা হয়েছে। (Expense saved successfully)');
    this.closeAddModal();
  }

  closeAddModal() {
    this.newItem.set({
      date: new Date().toISOString().split('T')[0],
      category: 'Others',
      description: '',
      amount: 0,
      attachment: ''
    });
    this.showAddModal.set(false);
  }

  deleteExpense(id: number) {
    if (confirm('আপনি কি এই খরচের তথ্যটি মুছে ফেলতে চান? (Delete expense?)')) {
      this.expenses.update(prev => prev.filter(e => e.id !== id));
      this.notificationService.success('তথ্য মুছে ফেলা হয়েছে। (Deleted)');
    }
  }

  downloadCSV() {
    try {
      const itemsList = this.expenses();
      const csvRows: string[] = [];
      
      // Header Info
      csvRows.push(`"মেসার্স সোহেল এন্টারপ্রাইজ (Messrs Sohel Enterprise)"`);
      csvRows.push(`"ব্যয় ট্র্যাকার রিপোর্ট (Expense Tracker Report)"`);
      csvRows.push('');
      
      // Stats summary
      csvRows.push(`"মোট খরচ (Total Expenses)","৳ ${this.totalAmount()}"`);
      csvRows.push(`"আজকের খরচ (Today's Expenses)","৳ ${this.todayAmount()}"`);
      csvRows.push(`"আইটেম সংখ্যা (Total Items)","${itemsList.length}"`);
      csvRows.push('');
      
      // Table Header
      csvRows.push(`"তারিখ (Date)","ক্যাটেগরি (Category)","বিবরণ (Description)","পরিমাণ (Amount ৳)"`);
      
      // Table Data
      itemsList.forEach(item => {
        csvRows.push(`"${item.date || ''}","${item.category || ''}","${item.description || ''}","${item.amount || 0}"`);
      });
      
      // Convert to CSV String with UTF-8 BOM
      const csvContent = '\uFEFF' + csvRows.join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `Expense_Tracker_Report.csv`);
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
    const element = document.getElementById('expenses-container');
    if (!element) {
      this.notificationService.error('ব্যয় ট্র্যাকার কন্টেইনার পাওয়া যায়নি!');
      return;
    }
    try {
      this.notificationService.success('PDF তৈরি করা হচ্ছে, অনুগ্রহ করে অপেক্ষা করুন...');
      const canvas = await html2canvas(element, {
        useCORS: true,
        scale: 2,
        logging: false,
        backgroundColor: '#ffffff'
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

      pdf.save(`Expense_Tracker_Report.pdf`);
      this.notificationService.success('PDF সফলভাবে ডাউনলোড হয়েছে!');
    } catch (err) {
      console.error(err);
      this.notificationService.error('PDF ডাউনলোডে সমস্যা হয়েছে।');
    }
  }

  async downloadPNG() {
    const element = document.getElementById('expenses-container');
    if (!element) {
      this.notificationService.error('ব্যয় ট্র্যাকার কন্টেইনার পাওয়া যায়নি!');
      return;
    }
    try {
      this.notificationService.success('PNG তৈরি করা হচ্ছে, অনুগ্রহ করে অপেক্ষা করুন...');
      const canvas = await html2canvas(element, {
        useCORS: true,
        scale: 2,
        logging: false,
        backgroundColor: '#ffffff'
      });
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `Expense_Tracker_Report.png`;
      link.href = dataUrl;
      link.click();
      this.notificationService.success('PNG সফলভাবে ডাউনলোড হয়েছে!');
    } catch (err) {
      console.error(err);
      this.notificationService.error('PNG ডাউনলোডে সমস্যা হয়েছে।');
    }
  }

  private loadData() {
    if (typeof window !== 'undefined' && localStorage) {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        try {
          this.expenses.set(JSON.parse(saved));
        } catch (e) {
          console.error('Failed to parse expenses data', e);
          this.expenses.set([]);
        }
      }
    }
  }

  private saveData() {
    if (typeof window !== 'undefined' && localStorage) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.expenses()));
    }
  }
}

