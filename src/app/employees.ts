import {ChangeDetectionStrategy, Component, signal, effect, inject} from '@angular/core';
import {CommonModule} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {MatIconModule} from '@angular/material/icon';
import * as QRCode from 'qrcode';
import JsBarcode from 'jsbarcode';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import {NotificationService} from './notification.service';

const STORAGE_KEY = 'sohel_enterprise_employees';

interface Employee {
  id: number;
  name: string;
  phone: string;
  address: string;
  nid: string;
  type: 'Permanent' | 'Temporary';
  joinDate: string;
  salary: string;
  photo?: string;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-employees',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="space-y-6">
      <div class="p-6 bg-white rounded-3xl shadow-xl border border-slate-200">
        <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8">
          <div>
            <h2 class="text-3xl font-black text-indigo-950">কর্মচারী ব্যবস্থাপনা (Employee Management)</h2>
            <p class="text-sm font-bold text-slate-400 uppercase tracking-widest mt-1">Manage staff records and ID cards</p>
          </div>
          <div class="flex flex-wrap gap-3">
            <button 
              (click)="downloadListPdf()"
              type="button"
              class="bg-indigo-50 text-indigo-700 px-4 py-2.5 rounded-xl font-bold flex items-center gap-2 hover:bg-indigo-100 transition-all text-sm cursor-pointer"
            >
              <mat-icon class="!text-sm">picture_as_pdf</mat-icon>
              লিস্ট PDF
            </button>
            <button 
              (click)="downloadListPng()"
              type="button"
              class="bg-emerald-50 text-emerald-700 px-4 py-2.5 rounded-xl font-bold flex items-center gap-2 hover:bg-emerald-100 transition-all text-sm cursor-pointer"
            >
              <mat-icon class="!text-sm">image</mat-icon>
              লিস্ট PNG
            </button>
            <button 
              (click)="showAddModal.set(true)"
              type="button"
              class="bg-indigo-600 text-white px-6 py-2.5 rounded-xl hover:bg-indigo-700 shadow-lg flex items-center gap-2 cursor-pointer"
            >
              <mat-icon>person_add</mat-icon>
              <span class="font-bold">নতুন কর্মচারী যোগ করুন</span>
            </button>
          </div>
        </div>

        <div id="employee-list-area" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 bg-white p-4 rounded-3xl">
          @for (emp of employees(); track emp.id) {
            <div class="bg-slate-50 border-2 border-slate-100 rounded-3xl p-6 relative group hover:border-indigo-200 transition-all flex flex-col items-center text-center">
              <div class="flex justify-between items-start w-full mb-4">
                <span 
                  [class]="'px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ' + 
                  (emp.type === 'Permanent' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700')"
                >
                  {{ emp.type === 'Permanent' ? 'স্থায়ী' : 'অস্থায়ী' }}
                </span>
                <button 
                  (click)="deleteEmployee(emp.id)"
                  class="p-2 text-slate-300 hover:text-red-500 transition-colors"
                >
                  <mat-icon class="!text-lg">delete</mat-icon>
                </button>
              </div>

            <div class="relative group/photo">
              <div class="bg-indigo-900 w-32 h-32 rounded-[2.5rem] flex items-center justify-center text-white text-3xl font-black mb-4 group-hover:rotate-6 transition-transform overflow-hidden border-4 border-white shadow-lg">
                @if (emp.photo) {
                  <img [src]="emp.photo" class="w-full h-full object-cover" alt="{{ emp.name }}">
                } @else {
                  {{ emp.name[0] }}
                }
              </div>
              <label 
                class="absolute inset-0 flex items-center justify-center bg-black/40 text-white rounded-[2.5rem] opacity-0 group-hover/photo:opacity-100 transition-opacity cursor-pointer mb-4"
                title="Update Photo"
              >
                <mat-icon>photo_camera</mat-icon>
                <input 
                  type="file" 
                  (change)="onUpdatePhoto(emp.id, $event)" 
                  class="hidden" 
                  accept="image/*"
                >
              </label>
            </div>
              
              <h3 class="text-xl font-black text-slate-900 mb-1 line-clamp-1">{{ emp.name }}</h3>
              <p class="text-[10px] font-bold text-slate-400 mb-4 uppercase tracking-[0.2em] italic">#{{ emp.id.toString().slice(-6) }}</p>

              <div class="space-y-2 mb-6 text-sm w-full">
                <div class="flex justify-between text-slate-400 font-bold uppercase text-[9px] tracking-widest">
                  <span>Phone</span>
                  <span class="text-slate-900">{{ toBengaliNumber(emp.phone) }}</span>
                </div>
                <div class="flex justify-between text-slate-400 font-bold uppercase text-[9px] tracking-widest">
                  <span>Voter ID</span>
                  <span class="text-slate-900">{{ toBengaliNumber(emp.nid) }}</span>
                </div>
              </div>

              <button 
                (click)="viewIDCard(emp)"
                class="w-full bg-indigo-600 text-white py-3 rounded-2xl font-bold text-sm hover:bg-indigo-700 transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-100"
              >
                <mat-icon class="!text-sm">badge</mat-icon>
                আইডি কার্ড জেনারেট করুন
              </button>
            </div>
          } @empty {
            <div class="col-span-full p-20 text-center bg-slate-50 rounded-3xl border-4 border-dashed border-slate-200">
              <mat-icon class="!text-6xl text-slate-200 mb-4">people_outline</mat-icon>
              <p class="text-slate-400 font-bold uppercase tracking-widest italic">কোন কর্মচারীর তথ্য পাওয়া যায়নি</p>
            </div>
          }
        </div>
      </div>
    </div>

    <!-- ID Card Modal -->
    @if (showIDCard() && selectedEmployee()) {
      <div class="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-indigo-950/90 backdrop-blur-md">
        <div class="max-w-md w-full">
          <!-- The ID Card (Premium Quality) -->
          <div id="print-area" class="bg-white rounded-[3rem] overflow-hidden shadow-[0_40px_100px_-20px_rgba(0,0,0,0.6)] border-[12px] border-indigo-900 relative">
            <!-- Background Patterns -->
            <div class="absolute inset-0 opacity-[0.03] pointer-events-none">
              <div class="w-full h-full bg-[radial-gradient(#4f46e5_1px,transparent_1px)] [background-size:20px_20px]"></div>
            </div>

            <!-- Card Header -->
            <div class="bg-indigo-900 p-8 text-white relative overflow-hidden text-center">
               <div class="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-3xl"></div>
               <div class="absolute -bottom-10 -left-10 w-40 h-40 bg-indigo-400/20 rounded-full blur-2xl"></div>
               
               <div class="relative z-10">
                 <div class="w-16 h-16 bg-white/10 rounded-2xl mx-auto flex items-center justify-center mb-3 backdrop-blur-sm border border-white/20">
                   <mat-icon class="!w-10 !h-10 !text-[40px]">plumbing</mat-icon>
                 </div>
                 <h2 class="text-3xl font-black tracking-tighter leading-none mb-1">সোহেল এন্টারপ্রাইজ</h2>
                 <p class="text-[10px] font-black uppercase tracking-[0.3em] opacity-60">MESAS SOHEL ENTERPRISE</p>
               </div>
            </div>

            <!-- Card Body -->
            <div class="p-10 text-center relative z-10">
              <!-- Photo Container -->
              <div class="relative w-40 h-40 mx-auto mb-6">
                <div class="absolute inset-0 bg-indigo-900 rounded-[2.5rem] rotate-3 -z-10 opacity-20"></div>
                  <div class="bg-indigo-50 border-4 border-indigo-900 rounded-[2.5rem] flex items-center justify-center text-5xl font-black text-indigo-900 shadow-2xl overflow-hidden bg-white">
                    @if (selectedEmployee()?.photo) {
                      <img [src]="selectedEmployee()?.photo" class="w-full h-full object-cover" [alt]="selectedEmployee()?.name">
                    } @else {
                      {{ selectedEmployee()?.name?.[0] }}
                    }
                  </div>
              </div>
              
              <div class="mb-8">
                <h3 class="text-3xl font-black text-slate-900 leading-tight mb-2 tracking-tight">{{ selectedEmployee()?.name }}</h3>
                <div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo-950 text-white text-[10px] font-black uppercase tracking-[0.2em] shadow-lg">
                  <div class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></div>
                  {{ selectedEmployee()?.type === 'Permanent' ? 'Permanent Staff' : 'Temporary Staff' }}
                </div>
              </div>

              <div class="bg-slate-50 p-6 rounded-[2rem] border border-slate-100 grid grid-cols-2 gap-y-6 text-left mb-8">
                <div class="col-span-2 flex justify-between items-end border-b border-slate-200 pb-2">
                  <div>
                    <span class="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Employee ID</span>
                    <p class="text-lg font-black text-indigo-950 tracking-tighter">#{{ (selectedEmployee()?.id ?? '').toString().slice(-6) }}</p>
                  </div>
                  <div class="text-right">
                    <span class="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Joined Date</span>
                    <p class="text-sm font-black text-slate-700">{{ selectedEmployee()?.joinDate }}</p>
                  </div>
                </div>
                
                <div class="space-y-4 col-span-2">
                  <div class="flex items-start gap-3">
                    <div class="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-indigo-600">
                      <mat-icon class="!text-sm">phone</mat-icon>
                    </div>
                    <div>
                      <span class="block text-[8px] font-black text-slate-400 uppercase tracking-widest">Phone</span>
                      <p class="text-xs font-black text-slate-900">{{ selectedEmployee()?.phone }}</p>
                    </div>
                  </div>
                  <div class="flex items-start gap-3">
                    <div class="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-indigo-600">
                      <mat-icon class="!text-sm">location_on</mat-icon>
                    </div>
                    <div>
                      <span class="block text-[8px] font-black text-slate-400 uppercase tracking-widest">Address</span>
                      <p class="text-xs font-bold text-slate-600 line-clamp-1 leading-tight">{{ selectedEmployee()?.address }}</p>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Codes Section -->
              <div class="grid grid-cols-2 gap-4 items-center">
                <div class="bg-white p-3 rounded-2xl border border-slate-100 flex flex-col items-center">
                  <canvas id="barcode" class="w-full max-h-12"></canvas>
                  <p class="text-[8px] font-bold text-slate-400 mt-1 uppercase tracking-widest">Security Barcode</p>
                </div>
                <div class="bg-white p-3 rounded-2xl border border-slate-100 flex flex-col items-center">
                  <canvas id="qrcode" class="w-16 h-16"></canvas>
                  <p class="text-[8px] font-bold text-slate-400 mt-1 uppercase tracking-widest">Scan Me</p>
                </div>
              </div>

              <!-- Signature -->
              <div class="mt-8 pt-8 border-t border-slate-100 relative">
                <div class="w-24 h-px bg-indigo-950 mx-auto absolute top-0 left-1/2 -translate-x-1/2"></div>
                <p class="text-[10px] font-black text-indigo-950 uppercase tracking-[0.3em]">Authority Signature</p>
                <p class="text-[8px] font-bold text-slate-400 mt-1">Verified Personnel of MESAS SOHEL ENTERPRISE</p>
              </div>
            </div>
            
            <!-- Side strip -->
             <div class="absolute top-0 right-0 h-full w-4 bg-indigo-950/10"></div>
          </div>

          <div class="grid grid-cols-2 gap-4 mt-8 print:hidden">
            <button 
              (click)="showIDCard.set(false)"
              type="button"
              class="col-span-2 bg-white/10 hover:bg-white/20 text-white font-black py-3 rounded-2xl transition-all border border-white/20 cursor-pointer"
            >
              বন্ধ করুন
            </button>
            <button 
              (click)="downloadIdCardPdf()"
              type="button"
              class="bg-indigo-600 text-white font-black py-3.5 rounded-2xl transition-all flex items-center justify-center gap-2 hover:bg-indigo-700 cursor-pointer text-sm shadow-md"
            >
              <mat-icon class="!text-sm">picture_as_pdf</mat-icon>
              PDF ডাউনলোড
            </button>
            <button 
              (click)="downloadIdCardPng()"
              type="button"
              class="bg-emerald-600 text-white font-black py-3.5 rounded-2xl transition-all flex items-center justify-center gap-2 hover:bg-emerald-700 cursor-pointer text-sm shadow-md"
            >
              <mat-icon class="!text-sm">image</mat-icon>
              PNG ডাউনলোড
            </button>
            <button 
              (click)="printCard()"
              type="button"
              class="col-span-2 bg-slate-900 text-white font-black py-3.5 rounded-2xl transition-all shadow-xl flex items-center justify-center gap-2 hover:bg-slate-800 cursor-pointer text-sm"
            >
              <mat-icon class="!text-sm">print</mat-icon>
              প্রিন্ট আইডি কার্ড
            </button>
          </div>
        </div>
      </div>
    }

    <!-- Add Employee Modal -->
    @if (showAddModal()) {
      <div class="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
        <div class="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden">
          <div class="bg-indigo-950 p-6 text-white flex justify-between items-center">
            <div>
              <h3 class="text-xl font-black tracking-tight">নতুন কর্মচারী যোগ করুন</h3>
              <p id="staffModalDesc" class="text-[10px] font-bold opacity-50 uppercase tracking-widest mt-0.5">Register staff member</p>
            </div>
            <button (click)="showAddModal.set(false)" type="button" aria-label="Close modal" class="hover:bg-white/10 p-2 rounded-full transition-colors">
              <mat-icon>close</mat-icon>
            </button>
          </div>
          
          <div class="p-8 space-y-4">
            <div class="flex justify-center mb-8">
              <div class="relative w-32 h-32 group">
                <div class="w-full h-full bg-slate-100 rounded-[2.5rem] border-4 border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-400 overflow-hidden">
                  @if (newEmp().photo) {
                    <img [src]="newEmp().photo" class="w-full h-full object-cover" [alt]="newEmp().name">
                  } @else {
                    <mat-icon class="!text-[40px] !w-10 !h-10">add_a_photo</mat-icon>
                    <span class="text-[8px] font-black uppercase tracking-widest mt-2">Upload Photo</span>
                  }
                </div>
                <input 
                  id="staffPhotoInput"
                  type="file" 
                  (change)="onPhotoSelected($event)" 
                  class="absolute inset-0 opacity-0 cursor-pointer"
                  accept="image/*"
                  aria-label="Upload Employee Photo"
                >
                @if (newEmp().photo) {
                  <button (click)="newEmp().photo = undefined" type="button" class="absolute -top-2 -right-2 bg-red-500 text-white p-1 rounded-full shadow-lg" aria-label="Remove photo">
                    <mat-icon class="!text-sm">close</mat-icon>
                  </button>
                }
              </div>
            </div>

            <div class="grid grid-cols-2 gap-4">
              <div class="group col-span-2">
                <label for="empName" class="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Employee Name / নাম</label>
                <input id="empName" type="text" [(ngModel)]="newEmp().name" class="w-full border-2 border-slate-100 bg-slate-50 rounded-xl px-4 py-3 outline-none focus:border-indigo-600 focus:bg-white font-bold">
              </div>
              <div class="group">
                <label for="empPhone" class="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Phone / ফোন নং</label>
                <input 
                  id="empPhone" 
                  type="tel" 
                  [(ngModel)]="newEmp().phone" 
                  class="w-full border-2 border-slate-100 bg-slate-50 rounded-xl px-4 py-3 outline-none focus:border-indigo-600 focus:bg-white font-bold"
                  placeholder="01XXXXXXXXX"
                  maxlength="15"
                >
              </div>
              <div class="group">
                <label for="empNid" class="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Voter ID / ভোটার আইডি</label>
                <input id="empNid" type="text" [(ngModel)]="newEmp().nid" class="w-full border-2 border-slate-100 bg-slate-50 rounded-xl px-4 py-3 outline-none focus:border-indigo-600 focus:bg-white font-bold">
              </div>
              <div class="group">
                <label for="empSalary" class="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Salary / বেতন (৳)</label>
                <input id="empSalary" type="text" [(ngModel)]="newEmp().salary" class="w-full border-2 border-slate-100 bg-slate-50 rounded-xl px-4 py-3 outline-none focus:border-indigo-600 focus:bg-white font-bold" placeholder="0">
              </div>
              <div class="group col-span-2">
                <span class="sr-only">Employee Type</span>
                <div class="flex gap-4">
                  <button 
                    (click)="newEmp().type = 'Permanent'" 
                    type="button"
                    [class]="'flex-1 py-3 rounded-xl border-2 font-black ' + (newEmp().type === 'Permanent' ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-slate-100 text-slate-400')"
                  >স্থায়ী</button>
                  <button 
                    (click)="newEmp().type = 'Temporary'" 
                    type="button"
                    [class]="'flex-1 py-3 rounded-xl border-2 font-black ' + (newEmp().type === 'Temporary' ? 'border-amber-500 bg-amber-50 text-amber-700' : 'border-slate-100 text-slate-400')"
                  >অস্থায়ী</button>
                </div>
              </div>
              <div class="group col-span-2">
                <label for="empAddress" class="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Address / ঠিকানা</label>
                <textarea id="empAddress" [(ngModel)]="newEmp().address" class="w-full border-2 border-slate-100 bg-slate-50 rounded-xl px-4 py-3 outline-none focus:border-indigo-600 focus:bg-white font-bold min-h-[100px]"></textarea>
              </div>
            </div>

            <div class="flex gap-3 pt-4">
              <button (click)="showAddModal.set(false)" type="button" class="flex-1 px-6 py-3 rounded-xl border-2 border-slate-100 font-bold text-slate-500">বাতিল</button>
              <button (click)="addEmployee()" type="button" class="flex-1 px-6 py-3 rounded-xl bg-indigo-600 text-white font-bold shadow-lg">সংরক্ষণ করুন</button>
            </div>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    @media print {
      body * { visibility: hidden; }
      #print-area, #print-area * { visibility: visible; }
      #print-area { position: absolute; left: 0; top: 0; }
    }
  `]
})
export class EmployeeComponent {
  private notificationService = inject(NotificationService);
  employees = signal<Employee[]>([]);
  showAddModal = signal(false);
  showIDCard = signal(false);
  selectedEmployee = signal<Employee | null>(null);
  
  newEmp = signal<Partial<Employee>>({
    name: '',
    phone: '',
    address: '',
    nid: '',
    type: 'Permanent',
    joinDate: new Date().toISOString().split('T')[0],
    salary: '',
    photo: undefined
  });

  constructor() {
    this.loadData();
    effect(() => this.saveData());
  }

  toBengaliNumber(val: string): string {
    const bengaliDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
    return val.replace(/\d/g, d => bengaliDigits[parseInt(d)]);
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onUpdatePhoto(id: number, event: any) {
    const file = event.target.files[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        this.notificationService.warning('ছবিটি অনেক বড়! ২ মেগাবাইটের কম ছবি দিন। (Max 2MB)');
        return;
      }
      const reader = new FileReader();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      reader.onload = (e: any) => {
        this.employees.update(prev => prev.map(emp => 
          emp.id === id ? { ...emp, photo: e.target.result } : emp
        ));
        this.notificationService.success('ছবি সফলভাবে আপডেট হয়েছে। (Photo updated successfully)');
      };
      reader.readAsDataURL(file);
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onPhotoSelected(event: any) {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      reader.onload = (e: any) => {
        this.newEmp.update(current => ({ ...current, photo: e.target.result }));
      };
      reader.readAsDataURL(file);
    }
  }

  async viewIDCard(emp: Employee) {
    this.selectedEmployee.set(emp);
    this.showIDCard.set(true);
    
    // Allow for UI to render
    setTimeout(async () => {
      const qrCanvas = document.getElementById('qrcode') as HTMLCanvasElement;
      const barCanvas = document.getElementById('barcode') as HTMLCanvasElement;
      
      if (qrCanvas) {
        await QRCode.toCanvas(qrCanvas, `SOHEL-${emp.id}-${emp.nid}`, {
          width: 64,
          margin: 1,
          color: { dark: '#1e1b4b', light: '#ffffff' }
        });
      }
      
      if (barCanvas) {
        JsBarcode(barCanvas, emp.id.toString().slice(-8), {
          format: "CODE128",
          width: 1,
          height: 30,
          displayValue: false,
          lineColor: "#1e1b4b"
        });
      }
    }, 100);
  }

  addEmployee() {
    const data = this.newEmp();
    
    // Name Validation
    const nameTrimmed = data.name?.trim() || '';
    if (!nameTrimmed) {
      this.notificationService.error('নাম অবশ্যই দিতে হবে! (Name is required)');
      return;
    }
    if (nameTrimmed.length < 3) {
      this.notificationService.error('নাম অত্যন্ত ছোট! কমপক্ষে ৩ অক্ষর হতে হবে। (Name is too short! Minimum 3 characters)');
      return;
    }
    const nameRegex = /^[\u0980-\u09FFa-zA-Z\s.]+$/;
    if (!nameRegex.test(nameTrimmed)) {
      this.notificationService.error('নামে শুধুমাত্র অক্ষর (বাংলা বা ইংরেজি) এবং ডট ব্যবহার করা যাবে! (Name must contain only letters and dots)');
      return;
    }
    
    // Phone Validation
    const phoneTrimmed = data.phone?.trim() || '';
    if (!phoneTrimmed) {
      this.notificationService.error('ফোন নম্বর অবশ্যই দিতে হবে! (Phone Number is required)');
      return;
    }
    const phoneRegex = /^[0-9]+$/;
    if (!phoneRegex.test(phoneTrimmed)) {
      this.notificationService.error('ফোন নম্বর শুধুমাত্র সংখ্যা হতে হবে! (Phone number must contain only digits)');
      return;
    }
    if (phoneTrimmed.length < 10 || phoneTrimmed.length > 15) {
      this.notificationService.error('সঠিক ফোন নম্বর দিন (১০-১৫ ডিজিট)! (Please enter a valid phone number, 10-15 digits)');
      return;
    }

    // NID Validation
    const nidTrimmed = data.nid?.trim() || '';
    if (!nidTrimmed) {
      this.notificationService.error('ভোটার আইডি অবশ্যই দিতে হবে! (NID is required)');
      return;
    }
    const nidRegex = /^[0-9]+$/;
    if (!nidRegex.test(nidTrimmed)) {
      this.notificationService.error('ভোটার আইডি শুধুমাত্র সংখ্যা হতে হবে! (NID must contain only digits)');
      return;
    }
    if (nidTrimmed.length < 10 || nidTrimmed.length > 17) {
      this.notificationService.error('সঠিক ভোটার আইডি দিন (১০-১৭ ডিজিট)! (NID must be 10-17 digits)');
      return;
    }

    // Salary Validation
    const salaryTrimmed = data.salary?.toString().trim() || '';
    if (!salaryTrimmed) {
      this.notificationService.error('বেতন অবশ্যই দিতে হবে! (Salary is required)');
      return;
    }
    const salaryRegex = /^[0-9]+(?:\.[0-9]+)?$/;
    if (!salaryRegex.test(salaryTrimmed)) {
      this.notificationService.error('বেতন শুধুমাত্র বৈধ সংখ্যা হতে হবে! (Salary must be a valid number)');
      return;
    }
    const salaryNum = parseFloat(salaryTrimmed);
    if (isNaN(salaryNum) || salaryNum <= 0) {
      this.notificationService.error('বেতন অবশ্যই ০ থেকে বড় হতে হবে! (Salary must be greater than 0)');
      return;
    }

    // Address Validation
    const addressTrimmed = data.address?.trim() || '';
    if (!addressTrimmed) {
      this.notificationService.error('ঠিকানা অবশ্যই দিতে হবে! (Address is required)');
      return;
    }
    if (addressTrimmed.length < 5) {
      this.notificationService.error('ঠিকানা অত্যন্ত ছোট! বিস্তারিত বর্ণনা দিন। (Address must be at least 5 characters)');
      return;
    }

    // Create normalized clean employee object
    const cleanEmployee: Employee = {
      id: Date.now(),
      name: nameTrimmed,
      phone: phoneTrimmed,
      address: addressTrimmed,
      nid: nidTrimmed,
      type: data.type || 'Permanent',
      joinDate: data.joinDate || new Date().toISOString().split('T')[0],
      salary: salaryTrimmed,
      photo: data.photo
    };

    this.employees.update(prev => [
      cleanEmployee,
      ...prev
    ]);
    
    this.notificationService.success('কর্মচারীর তথ্য সফলভাবে সংরক্ষণ করা হয়েছে। (Employee info saved successfully)');
    this.newEmp.set({
      name: '',
      phone: '',
      address: '',
      nid: '',
      type: 'Permanent',
      salary: '',
      joinDate: new Date().toISOString().split('T')[0],
      photo: undefined
    });
    this.showAddModal.set(false);
  }

  deleteEmployee(id: number) {
    if (confirm('আপনি কি এই কর্মচারীর তথ্য মুছে ফেলতে চান?')) {
      this.employees.update(prev => prev.filter(e => e.id !== id));
      this.notificationService.success('কর্মচারীর তথ্য মুছে ফেলা হয়েছে। (Employee info deleted)');
    }
  }

  async downloadIdCardPdf() {
    const element = document.getElementById('print-area');
    if (!element) {
      this.notificationService.error('আইডি কার্ড কন্টেইনার পাওয়া যায়নি!');
      return;
    }
    try {
      this.notificationService.success('PDF তৈরি করা হচ্ছে, অনুগ্রহ করে অপেক্ষা করুন...');
      const canvas = await html2canvas(element, {
        useCORS: true,
        scale: 3,
        logging: false
      });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [95, 137] // Scaled according to premium ID card aspect ratio
      });
      pdf.addImage(imgData, 'PNG', 0, 0, 95, 137);
      pdf.save(`ID_Card_${this.selectedEmployee()?.name || 'employee'}.pdf`);
      this.notificationService.success('PDF সফলভাবে ডাউনলোড হয়েছে!');
    } catch (err) {
      console.error(err);
      this.notificationService.error('PDF ডাউনলোডে সমস্যা হয়েছে।');
    }
  }

  async downloadIdCardPng() {
    const element = document.getElementById('print-area');
    if (!element) {
      this.notificationService.error('আইডি কার্ড কন্টেইনার পাওয়া যায়নি!');
      return;
    }
    try {
      this.notificationService.success('PNG তৈরি করা হচ্ছে, অনুগ্রহ করে অপেক্ষা করুন...');
      const canvas = await html2canvas(element, {
        useCORS: true,
        scale: 3,
        logging: false
      });
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `ID_Card_${this.selectedEmployee()?.name || 'employee'}.png`;
      link.href = dataUrl;
      link.click();
      this.notificationService.success('PNG সফলভাবে ডাউনলোড হয়েছে!');
    } catch (err) {
      console.error(err);
      this.notificationService.error('PNG ডাউনলোডে সমস্যা হয়েছে।');
    }
  }

  async downloadListPdf() {
    const element = document.getElementById('employee-list-area');
    if (!element) {
      this.notificationService.error('কর্মচারী তালিকা কন্টেইনার পাওয়া যায়নি!');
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

      pdf.save(`Employee_List.pdf`);
      this.notificationService.success('PDF সফলভাবে ডাউনলোড হয়েছে!');
    } catch (err) {
      console.error(err);
      this.notificationService.error('PDF ডাউনলোডে সমস্যা হয়েছে।');
    }
  }

  async downloadListPng() {
    const element = document.getElementById('employee-list-area');
    if (!element) {
      this.notificationService.error('কর্মচারী তালিকা কন্টেইনার পাওয়া যায়নি!');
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
      link.download = `Employee_List.png`;
      link.href = dataUrl;
      link.click();
      this.notificationService.success('PNG সফলভাবে ডাউনলোড হয়েছে!');
    } catch (err) {
      console.error(err);
      this.notificationService.error('PNG ডাউনলোডে সমস্যা হয়েছে।');
    }
  }

  printCard() {
    window.print();
  }

  private loadData() {
    if (typeof window !== 'undefined' && localStorage) {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) this.employees.set(JSON.parse(saved));
    }
  }

  private saveData() {
    if (typeof window !== 'undefined' && localStorage) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.employees()));
    }
  }
}
