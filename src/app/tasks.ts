import {ChangeDetectionStrategy, Component, signal, inject, computed} from '@angular/core';
import {CommonModule} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {MatIconModule} from '@angular/material/icon';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import {DataService, TaskList} from './data.service';
import {NotificationService} from './notification.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-tasks',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div id="tasks-board-area" class="space-y-8 pb-20 bg-white/50 p-6 rounded-[2.5rem]">
      <!-- Header Section -->
      <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 class="text-3xl font-black text-slate-900 tracking-tight">কাজের তালিকা (Task Lists)</h1>
          <p class="text-slate-500 font-bold mt-1 uppercase tracking-widest text-xs">আপনার প্রতিদিনের কাজের হিসাব রাখুন</p>
        </div>
        <div class="flex flex-wrap gap-3">
          <button 
            (click)="downloadPDF()"
            type="button"
            class="bg-indigo-50 text-indigo-700 px-4 py-2.5 rounded-xl font-bold flex items-center gap-2 hover:bg-indigo-100 transition-all text-sm cursor-pointer shadow-sm"
          >
            <mat-icon class="!text-sm">picture_as_pdf</mat-icon>
            কাজের লিস্ট PDF
          </button>
          <button 
            (click)="downloadPNG()"
            type="button"
            class="bg-emerald-50 text-emerald-700 px-4 py-2.5 rounded-xl font-bold flex items-center gap-2 hover:bg-emerald-100 transition-all text-sm cursor-pointer shadow-sm"
          >
            <mat-icon class="!text-sm">image</mat-icon>
            কাজের লিস্ট PNG
          </button>
          <button 
            (click)="showAddModal.set(true)"
            type="button"
            class="flex items-center gap-3 bg-indigo-600 text-white px-6 py-2.5 rounded-xl shadow-lg hover:bg-indigo-700 active:scale-95 transition-all text-sm font-bold cursor-pointer"
          >
            <mat-icon class="!text-sm">add_task</mat-icon>
            নতুন তালিকা তৈরি করুন
          </button>
        </div>
      </div>

      <!-- Stats -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div class="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
          <p class="text-slate-500 font-bold uppercase tracking-widest text-[10px]">মোট তালিকা</p>
          <p class="text-3xl font-black text-slate-900 mt-2">{{ taskLists().length }}টি</p>
        </div>
        <div class="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
          <p class="text-slate-500 font-bold uppercase tracking-widest text-[10px]">মোট কাজ</p>
          <p class="text-3xl font-black text-indigo-600 mt-2">{{ totalTasks() }}টি</p>
        </div>
        <div class="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
          <p class="text-slate-500 font-bold uppercase tracking-widest text-[10px]">সম্পন্ন হয়েছে</p>
          <p class="text-3xl font-black text-emerald-600 mt-2">{{ completedTasks() }}টি</p>
        </div>
      </div>

      <!-- Priority Filter Bar -->
      <div class="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600">
            <mat-icon>filter_list</mat-icon>
          </div>
          <div>
            <h4 class="text-sm font-black text-slate-800">কাজের গুরুত্ব অনুযায়ী ফিল্টার</h4>
            <p class="text-xs text-slate-400 font-bold">Filter tasks by priority level</p>
          </div>
        </div>
        <div class="flex flex-wrap gap-2">
          <button 
            (click)="selectedPriority.set('All')" 
            [class]="'px-4 py-2 rounded-xl font-bold text-xs transition-colors cursor-pointer ' + (selectedPriority() === 'All' ? 'bg-indigo-600 text-white shadow-md' : 'bg-slate-100 text-slate-700 hover:bg-slate-200')"
          >
            সব (All)
          </button>
          <button 
            (click)="selectedPriority.set('High')" 
            [class]="'px-4 py-2 rounded-xl font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer ' + (selectedPriority() === 'High' ? 'bg-red-600 text-white shadow-md' : 'bg-red-50 text-red-700 hover:bg-red-100')"
          >
            <span class="w-2 h-2 rounded-full" [class]="selectedPriority() === 'High' ? 'bg-white' : 'bg-red-500'"></span>
            🔴 High
          </button>
          <button 
            (click)="selectedPriority.set('Medium')" 
            [class]="'px-4 py-2 rounded-xl font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer ' + (selectedPriority() === 'Medium' ? 'bg-amber-600 text-white shadow-md' : 'bg-amber-50 text-amber-700 hover:bg-amber-100')"
          >
            <span class="w-2 h-2 rounded-full" [class]="selectedPriority() === 'Medium' ? 'bg-white' : 'bg-amber-500'"></span>
            🟡 Medium
          </button>
          <button 
            (click)="selectedPriority.set('Low')" 
            [class]="'px-4 py-2 rounded-xl font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer ' + (selectedPriority() === 'Low' ? 'bg-emerald-600 text-white shadow-md' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100')"
          >
            <span class="w-2 h-2 rounded-full" [class]="selectedPriority() === 'Low' ? 'bg-white' : 'bg-emerald-500'"></span>
            🟢 Low
          </button>
        </div>
      </div>

      <!-- Lists Grid -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
        @for (list of filteredTaskLists(); track list.id) {
          <div class="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm hover:shadow-xl transition-all overflow-hidden flex flex-col group">
            <div class="p-8 border-b border-slate-50 flex justify-between items-start">
              <div class="flex items-center gap-4">
                <div class="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-all">
                  <mat-icon>list_alt</mat-icon>
                </div>
                <div>
                  <h3 class="text-xl font-black text-slate-900 leading-tight">{{ list.title }}</h3>
                  <p class="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">{{ list.date }}</p>
                </div>
              </div>
              <button 
                (click)="deleteList(list.id)"
                class="w-10 h-10 flex items-center justify-center bg-red-50 text-red-500 rounded-xl hover:bg-red-500 hover:text-white transition-all"
              >
                <mat-icon class="!text-sm">delete</mat-icon>
              </button>
            </div>
            <div class="p-8 flex-1 space-y-3">
              @for (item of list.items; track item.text) {
                <div class="flex items-center justify-between gap-4 p-4 rounded-2xl hover:bg-slate-50 transition-all duration-300 group/item border-l-4 shadow-sm"
                  [class.border-l-red-500]="(item.priority || 'Medium') === 'High'"
                  [class.border-l-amber-500]="(item.priority || 'Medium') === 'Medium'"
                  [class.border-l-emerald-500]="(item.priority || 'Medium') === 'Low'"
                  [class.bg-red-50/10]="(item.priority || 'Medium') === 'High'"
                  [class.bg-amber-50/10]="(item.priority || 'Medium') === 'Medium'"
                  [class.bg-emerald-50/10]="(item.priority || 'Medium') === 'Low'"
                  [class.opacity-70]="item.completed"
                >
                  <div class="flex items-center gap-4 flex-1 min-w-0">
                    <button 
                      (click)="toggleTask(list.id, item.originalIndex)"
                      class="w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all duration-300 cursor-pointer active:scale-125 shrink-0"
                      [class]="item.completed ? 'bg-emerald-500 border-emerald-500 text-white shadow-sm scale-100' : 'border-slate-200 hover:border-indigo-400 focus:outline-none bg-white'"
                    >
                      @if (item.completed) {
                        <mat-icon class="!text-xs !w-3 !h-3">check</mat-icon>
                      }
                    </button>
                    <div class="flex flex-col min-w-0">
                      <span 
                        [class]="'font-bold transition-all duration-300 text-slate-700 break-words ' + (item.completed ? 'line-through text-slate-400 font-medium italic' : 'text-slate-800 font-black')"
                      >
                        {{ item.text }}
                      </span>
                      <!-- Subtitle priority text -->
                      <span class="text-[10px] font-black flex items-center gap-1 mt-0.5"
                        [class.text-red-500]="(item.priority || 'Medium') === 'High'"
                        [class.text-amber-500]="(item.priority || 'Medium') === 'Medium'"
                        [class.text-emerald-500]="(item.priority || 'Medium') === 'Low'"
                      >
                        @if ((item.priority || 'Medium') === 'High') {
                          <mat-icon class="!text-[10px] !w-2.5 !h-2.5">priority_high</mat-icon>
                          উচ্চ গুরুত্ব (High Priority)
                        } @else if ((item.priority || 'Medium') === 'Medium') {
                          <mat-icon class="!text-[10px] !w-2.5 !h-2.5">warning</mat-icon>
                          মাঝারি গুরুত্ব (Medium Priority)
                        } @else {
                          <mat-icon class="!text-[10px] !w-2.5 !h-2.5">arrow_downward</mat-icon>
                          সাধারণ গুরুত্ব (Low Priority)
                        }
                      </span>
                    </div>
                  </div>

                  <!-- Priority Badges select -->
                  <div class="flex items-center shrink-0">
                    <span class="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold border transition-all shadow-sm"
                      [class.bg-red-50]="(item.priority || 'Medium') === 'High'"
                      [class.border-red-100]="(item.priority || 'Medium') === 'High'"
                      [class.text-red-700]="(item.priority || 'Medium') === 'High'"
                      [class.bg-amber-50]="(item.priority || 'Medium') === 'Medium'"
                      [class.border-amber-100]="(item.priority || 'Medium') === 'Medium'"
                      [class.text-amber-700]="(item.priority || 'Medium') === 'Medium'"
                      [class.bg-emerald-50]="(item.priority || 'Medium') === 'Low'"
                      [class.border-emerald-100]="(item.priority || 'Medium') === 'Low'"
                      [class.text-emerald-700]="(item.priority || 'Medium') === 'Low'"
                    >
                      <mat-icon class="!text-xs !w-3.5 !h-3.5 mr-0.5">flag</mat-icon>
                      <select 
                        [ngModel]="item.priority || 'Medium'" 
                        (ngModelChange)="setPriority(list.id, item.originalIndex, $event)" 
                        class="bg-transparent border-none outline-none font-black text-[11px] cursor-pointer pr-1 focus:ring-0"
                      >
                        <option value="High" class="text-red-700 bg-white">🔴 High</option>
                        <option value="Medium" class="text-amber-700 bg-white">🟡 Medium</option>
                        <option value="Low" class="text-emerald-700 bg-white">🟢 Low</option>
                      </select>
                    </span>
                  </div>
                </div>
              }
              @if (list.items.length === 0) {
                 <div class="text-center py-10 opacity-30">
                   <mat-icon class="!w-16 !h-16 !text-[64px]">inventory_2</mat-icon>
                   <p class="font-black mt-2">কোনো কাজ নেই</p>
                 </div>
              }
            </div>
            <div class="p-6 bg-slate-50/50 border-t border-slate-50 flex items-center justify-between">
              <span class="text-[10px] font-black uppercase tracking-widest text-slate-400">
                প্রগতি: {{ getProgress(list) }}%
              </span>
              <div class="w-32 h-2 bg-slate-200 rounded-full overflow-hidden">
                <div 
                  class="h-full bg-emerald-500 transition-all duration-500"
                  [style.width.%]="getProgress(list)"
                ></div>
              </div>
            </div>
          </div>
        } @empty {
          <div class="lg:col-span-2 py-32 flex flex-col items-center justify-center text-center bg-white rounded-[3rem] border-2 border-dashed border-slate-200">
            <div class="w-24 h-24 bg-indigo-50 rounded-[2rem] flex items-center justify-center text-indigo-200 mb-8">
              <mat-icon class="!text-[48px] !w-12 !h-12">playlist_add_check</mat-icon>
            </div>
            <h2 class="text-2xl font-black text-slate-900 mb-2">কোনো কাজের তালিকা নেই</h2>
            <p class="text-slate-400 font-bold max-w-sm">আপনার কাজগুলো গুছিয়ে রাখতে একটি নতুন কাজের তালিকা তৈরি করুন।</p>
            <button 
              (click)="showAddModal.set(true)"
              class="mt-8 bg-indigo-600 text-white px-10 py-5 rounded-2xl font-black shadow-xl shadow-indigo-100 hover:scale-105 active:scale-95 transition-transform"
            >
              তৈরি করতে ক্লিক করুন
            </button>
          </div>
        }
      </div>
    </div>

    <!-- Add Modal -->
    @if (showAddModal()) {
      <div class="fixed inset-0 z-[300] flex items-center justify-center p-4">
        <button 
          type="button"
          class="absolute inset-0 bg-indigo-950/40 backdrop-blur-sm border-none w-full h-full cursor-default" 
          (click)="showAddModal.set(false)"
          aria-label="Close modal"
        ></button>
        <div class="bg-white rounded-[3rem] w-full max-w-lg relative z-10 shadow-2xl overflow-hidden animate-in zoom-in duration-300">
          <div class="p-10">
            <div class="flex justify-between items-center mb-10">
              <h2 class="text-3xl font-black text-slate-900">নতুন তালিকা</h2>
              <button (click)="showAddModal.set(false)" class="w-12 h-12 flex items-center justify-center bg-slate-50 rounded-2xl text-slate-400 hover:text-red-500 transition-all">
                <mat-icon>close</mat-icon>
              </button>
            </div>

            <div class="space-y-6">
              <div class="space-y-2">
                <label for="list-title" class="text-[10px] uppercase tracking-widest font-black text-slate-400 ml-1">তালিকার নাম (Title)</label>
                <input 
                  id="list-title"
                  type="text" 
                  [(ngModel)]="newListTitle"
                  placeholder="যেমন: আজকের জরুরি মালামাল"
                  class="w-full bg-slate-50 border-none rounded-2xl px-6 py-4 text-slate-900 font-bold placeholder:text-slate-300 focus:ring-4 focus:ring-indigo-600/5 transition-all text-lg"
                >
              </div>

              <div class="space-y-2">
                <label for="list-items" class="text-[10px] uppercase tracking-widest font-black text-slate-400 ml-1">কাজের তালিকা (এক লাইনে একটি)</label>
                <textarea 
                  id="list-items"
                  [(ngModel)]="newListItemsRaw"
                  rows="5"
                  placeholder="যেমন: ডাইনিং টাইলস চেক করা&#10;প্লাম্বিং ফিটিং অর্ডার করা&#10;৫ জন লোক কনফার্ম করা"
                  class="w-full bg-slate-50 border-none rounded-2xl px-6 py-4 text-slate-900 font-bold placeholder:text-slate-300 focus:ring-4 focus:ring-indigo-600/5 transition-all text-lg"
                ></textarea>
              </div>

              <div class="space-y-2">
                <label for="default-priority" class="text-[10px] uppercase tracking-widest font-black text-slate-400 ml-1">ডিফল্ট গুরুত্ব (Default Priority)</label>
                <select 
                  id="default-priority"
                  [(ngModel)]="newListDefaultPriority"
                  class="w-full bg-slate-50 border-none rounded-2xl px-6 py-4 text-slate-900 font-bold focus:ring-4 focus:ring-indigo-600/5 transition-all text-lg cursor-pointer outline-none"
                >
                  <option value="High">🔴 High (উচ্চ)</option>
                  <option value="Medium">🟡 Medium (মাঝারি)</option>
                  <option value="Low">🟢 Low (নিম্ন)</option>
                </select>
              </div>

              <button 
                (click)="saveNewList()"
                class="w-full bg-indigo-600 text-white py-5 rounded-2xl font-black shadow-xl shadow-indigo-100 hover:opacity-90 active:scale-95 transition-all mt-4 text-xl"
              >
                তৈরি করুন
              </button>
            </div>
          </div>
        </div>
      </div>
    }
  `
})
export class TaskListComponent {
  private dataService = inject(DataService);
  private notificationService = inject(NotificationService);

  taskLists = this.dataService.taskLists;
  showAddModal = signal(false);
  newListTitle = '';
  newListItemsRaw = '';
  newListDefaultPriority: 'High' | 'Medium' | 'Low' = 'Medium';
  selectedPriority = signal<'All' | 'High' | 'Medium' | 'Low'>('All');

  filteredTaskLists = computed(() => {
    const lists = this.taskLists();
    const filter = this.selectedPriority();
    
    return lists.map(list => {
      const itemsWithIndex = list.items.map((item, originalIndex) => ({
        ...item,
        originalIndex
      }));
      
      const filteredItems = filter === 'All' 
        ? itemsWithIndex 
        : itemsWithIndex.filter(item => (item.priority || 'Medium') === filter);
        
      return {
        ...list,
        items: filteredItems
      };
    }).filter(list => list.items.length > 0);
  });

  totalTasks() {
    return this.taskLists().reduce((sum, list) => sum + list.items.length, 0);
  }

  completedTasks() {
    return this.taskLists().reduce((sum, list) => sum + list.items.filter(i => i.completed).length, 0);
  }

  getProgress(list: TaskList) {
    const original = this.taskLists().find(l => l.id === list.id);
    if (!original || original.items.length === 0) return 0;
    const completed = original.items.filter(i => i.completed).length;
    return Math.round((completed / original.items.length) * 100);
  }

  toggleTask(listId: number, taskIndex: number) {
    this.dataService.toggleTaskStatus(listId, taskIndex);
  }

  setPriority(listId: number, taskIndex: number, priority: 'High' | 'Medium' | 'Low') {
    this.dataService.setTaskPriority(listId, taskIndex, priority);
    this.notificationService.success('কাজের গুরুত্ব আপডেট করা হয়েছে।');
  }

  deleteList(id: number) {
    if (confirm('আপনি কি এই তালিকাটি মুছে ফেলতে চান?')) {
      this.dataService.deleteTaskList(id);
      this.notificationService.success('তালিকা মুছে ফেলা হয়েছে।');
    }
  }

  saveNewList() {
    if (!this.newListTitle) {
      this.notificationService.error('তালিকার নাম দিতে হবে!');
      return;
    }

    const items = this.newListItemsRaw
      .split('\n')
      .map(i => i.trim())
      .filter(i => i.length > 0);

    if (items.length === 0) {
      this.notificationService.error('অন্তত একটি কাজ যোগ করুন!');
      return;
    }

    this.dataService.createTaskList(this.newListTitle, items, this.newListDefaultPriority);
    this.notificationService.success('নতুন কাজের তালিকা তৈরি করা হয়েছে।');
    
    // Reset
    this.newListTitle = '';
    this.newListItemsRaw = '';
    this.newListDefaultPriority = 'Medium';
    this.showAddModal.set(false);
  }

  async downloadPDF() {
    const element = document.getElementById('tasks-board-area');
    if (!element) {
      this.notificationService.error('কাজের তালিকা কন্টেইনার পাওয়া যায়নি!');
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

      pdf.save(`Task_Lists.pdf`);
      this.notificationService.success('PDF সফলভাবে ডাউনলোড হয়েছে!');
    } catch (err) {
      console.error(err);
      this.notificationService.error('PDF ডাউনলোডে সমস্যা হয়েছে।');
    }
  }

  async downloadPNG() {
    const element = document.getElementById('tasks-board-area');
    if (!element) {
      this.notificationService.error('কাজের তালিকা কন্টেইনার পাওয়া যায়নি!');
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
      link.download = `Task_Lists.png`;
      link.href = dataUrl;
      link.click();
      this.notificationService.success('PNG সফলভাবে ডাউনলোড হয়েছে!');
    } catch (err) {
      console.error(err);
      this.notificationService.error('PNG ডাউনলোডে সমস্যা হয়েছে।');
    }
  }
}
