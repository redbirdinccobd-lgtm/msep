import { ChangeDetectionStrategy, Component, computed, inject, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ErpCustomer, ErpDataService } from './erp-data.service';
import { FirebaseService } from './firebase.service';
import { NotificationService } from './notification.service';
import { formatNumberBn, toBengaliDigits } from './plumbing-catalog';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-erp-customers',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="space-y-5">
      <!-- Header -->
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-xl font-extrabold text-slate-100">
            {{ isBn() ? 'গ্রাহক ও ক্লায়েন্ট ব্যবস্থাপনা (CRM)' : 'Customer CRM Directory' }}
          </h2>
          <p class="text-xs text-slate-400">
            {{ isBn()
              ? 'ভবন মালিক ও ক্লায়েন্ট প্রোফাইল, কোটেশন ইতিহাস এবং সরাসরি ১-ক্লিক কোটেশন তৈরি'
              : 'Building owner directory, synced quotation totals, and 1-click quotation creation' }}
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <div class="inline-flex rounded-xl border border-[#d4af37]/35 bg-[#080e1a] p-0.5 text-xs font-bold" role="group" aria-label="Language">
            <button
              type="button"
              (click)="lang.set('bn')"
              class="px-3 py-1.5 rounded-lg transition"
              [class]="isBn() ? 'bg-[#d4af37] text-[#050811]' : 'text-slate-300 hover:text-white'">
              শুদ্ধ বাংলা
            </button>
            <button
              type="button"
              (click)="lang.set('en')"
              class="px-3 py-1.5 rounded-lg transition"
              [class]="!isBn() ? 'bg-[#d4af37] text-[#050811]' : 'text-slate-300 hover:text-white'">
              English
            </button>
          </div>
          @if (fb.canManageQuotations()) {
            <button type="button" (click)="openForm()" class="se-btn-primary text-xs py-2.5 px-4 min-h-[42px]">
              <mat-icon class="!text-base">person_add</mat-icon>
              <span>{{ isBn() ? 'নতুন গ্রাহক যোগ' : 'Add Customer' }}</span>
            </button>
          }
        </div>
      </div>

      <!-- KPI Strip -->
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div class="se-card p-4">
          <p class="text-[11px] font-semibold text-slate-400">{{ isBn() ? 'মোট নিবন্ধিত গ্রাহক' : 'Total Customers' }}</p>
          <p class="text-2xl font-extrabold text-[#f4dc82] tabular-nums mt-1">{{ isBn() ? bnDigits(data.customers().length) : data.customers().length }}</p>
        </div>
        <div class="se-card p-4">
          <p class="text-[11px] font-semibold text-slate-400">{{ isBn() ? 'সংযুক্ত কোটেশন সংখ্যা' : 'Linked Quotations' }}</p>
          <p class="text-2xl font-extrabold text-slate-100 tabular-nums mt-1">{{ isBn() ? bnDigits(totalLinkedQuotes()) : totalLinkedQuotes() }}</p>
        </div>
        <div class="se-card p-4">
          <p class="text-[11px] font-semibold text-slate-400">{{ isBn() ? 'অনুমোদিত কোটেশন মূল্য' : 'Approved Value' }}</p>
          <p class="text-2xl font-extrabold text-emerald-300 tabular-nums mt-1">৳{{ fmtMoney(totalApprovedValue()) }}</p>
        </div>
      </div>

      <!-- Search -->
      <div class="se-card p-3 flex flex-wrap items-center gap-3">
        <div class="relative flex-1 min-w-[220px]">
          <mat-icon class="!text-base text-slate-400 absolute left-3 top-1/2 -translate-y-1/2">search</mat-icon>
          <input
            type="text"
            [(ngModel)]="search"
            (ngModelChange)="searchSig.set($event)"
            class="se-input pl-9 text-xs"
            [placeholder]="isBn() ? 'গ্রাহকের নাম, ফোন, কোম্পানি বা ঠিকানা দিয়ে খুঁজুন...' : 'Search by name, phone, company, or address...'"
            aria-label="Search customers" />
        </div>
        <span class="text-xs text-slate-400">
          {{ isBn() ? bnDigits(filteredCustomers().length) + ' জন পাওয়া গেছে' : filteredCustomers().length + ' matching' }}
        </span>
      </div>

      <!-- Customers List -->
      @if (filteredCustomers().length === 0) {
        <div class="se-card p-10 text-center space-y-2">
          <mat-icon class="text-[#f4dc82] !text-4xl">groups</mat-icon>
          <p class="text-sm font-semibold text-slate-200">{{ isBn() ? 'কোনো গ্রাহক প্রোফাইল পাওয়া যায়নি।' : 'No customer profiles found.' }}</p>
          <p class="text-xs text-slate-400">
            {{ isBn() ? 'নতুন গ্রাহক যোগ করুন অথবা কোটেশন তৈরির সময় গ্রাহক সংরক্ষণ করুন।' : 'Add a customer or save one directly while creating a quotation.' }}
          </p>
        </div>
      } @else {
        <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          @for (c of filteredCustomers(); track c.id) {
            @let stats = customerStats(c);
            <div class="se-card-hover p-4 flex flex-col justify-between space-y-3">
              <div class="space-y-2">
                <div class="flex items-start justify-between gap-2">
                  <div class="min-w-0">
                    <h3 class="text-base font-bold text-slate-100 truncate">{{ c.name }}</h3>
                    @if (c.company) {
                      <p class="text-[11px] font-semibold text-[#f4dc82] truncate">{{ c.company }}</p>
                    }
                  </div>
                  <span class="text-[10px] font-bold px-2 py-0.5 rounded bg-[#d4af37]/12 border border-[#d4af37]/30 text-[#f4dc82] shrink-0">
                    {{ isBn() ? bnDigits(stats.quoteCount) + ' টি কোটেশন' : stats.quoteCount + ' Quotes' }}
                  </span>
                </div>

                <div class="space-y-1 text-xs text-slate-300">
                  <p class="flex items-center gap-2">
                    <mat-icon class="!text-sm text-[#d4af37] shrink-0">call</mat-icon>
                    <a [href]="'tel:' + c.phone" class="font-mono hover:text-[#f4dc82]">{{ isBn() ? bnDigits(c.phone) : c.phone }}</a>
                  </p>
                  <p class="flex items-start gap-2">
                    <mat-icon class="!text-sm text-[#d4af37] shrink-0 mt-0.5">location_on</mat-icon>
                    <span class="leading-snug text-slate-300">{{ c.address }}</span>
                  </p>
                  @if (c.email) {
                    <p class="flex items-center gap-2 text-slate-400">
                      <mat-icon class="!text-sm text-slate-400 shrink-0">mail</mat-icon>
                      <span class="truncate">{{ c.email }}</span>
                    </p>
                  }
                  @if (c.notes) {
                    <p class="text-[11px] text-slate-400 italic bg-[#080e1a] border border-[#d4af37]/10 rounded-lg px-2.5 py-1.5">{{ c.notes }}</p>
                  }
                </div>

                <div class="grid grid-cols-2 gap-2 rounded-xl bg-[#080e1a] border border-[#d4af37]/12 p-2.5 text-xs">
                  <div>
                    <p class="text-[10px] text-slate-500">{{ isBn() ? 'মোট প্রস্তাবিত' : 'Quoted Total' }}</p>
                    <p class="font-bold text-slate-100 tabular-nums">৳{{ fmtMoney(stats.quotedSum) }}</p>
                  </div>
                  <div>
                    <p class="text-[10px] text-slate-500">{{ isBn() ? 'অনুমোদিত বিল' : 'Approved Value' }}</p>
                    <p class="font-bold text-emerald-300 tabular-nums">৳{{ fmtMoney(stats.approvedSum) }}</p>
                  </div>
                </div>
              </div>

              <div class="flex flex-wrap gap-2 pt-2 border-t border-[#d4af37]/12">
                @if (fb.canManageQuotations()) {
                  <button type="button" (click)="createQuote.emit(c)" class="se-btn-primary text-xs py-1.5 px-3 flex-1">
                    <mat-icon class="!text-sm">request_quote</mat-icon>
                    <span>{{ isBn() ? 'কোটেশন তৈরি' : 'New Quote' }}</span>
                  </button>
                  <button type="button" (click)="openForm(c)" class="se-btn-secondary text-xs py-1.5 px-3">
                    {{ isBn() ? 'সংশোধন' : 'Edit' }}
                  </button>
                }
                @if (fb.isAdmin()) {
                  <button type="button" (click)="confirmDelete.set(c)" class="se-btn-danger text-xs py-1.5 px-2.5" aria-label="Delete customer">
                    <mat-icon class="!text-sm">delete</mat-icon>
                  </button>
                }
              </div>
            </div>
          }
        </div>
      }

      <!-- Add / Edit Customer Modal -->
      @if (showForm()) {
        <div class="fixed inset-0 z-[400] bg-slate-950/90 backdrop-blur-sm p-4 overflow-y-auto flex items-center justify-center">
          <div class="se-card max-w-lg w-full p-5 space-y-4 border-[#d4af37]/30">
            <div class="flex items-center justify-between border-b border-[#d4af37]/15 pb-3">
              <h3 class="text-base font-bold text-slate-100">
                {{ editingId ? (isBn() ? 'গ্রাহকের তথ্য সংশোধন' : 'Edit Customer') : (isBn() ? 'নতুন গ্রাহক প্রোফাইল' : 'New Customer Profile') }}
              </h3>
              <button type="button" (click)="showForm.set(false)" class="text-slate-400 hover:text-white" aria-label="Close modal">
                <mat-icon>close</mat-icon>
              </button>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label for="cus-name" class="text-slate-300 font-semibold block mb-1">{{ isBn() ? 'পূর্ণ নাম *' : 'Customer Name *' }}</label>
                <input id="cus-name" type="text" [(ngModel)]="form.name" class="se-input" [placeholder]="isBn() ? 'যেমন: হাজী আব্দুল করিম' : 'Full name'" />
              </div>
              <div>
                <label for="cus-phone" class="text-slate-300 font-semibold block mb-1">{{ isBn() ? 'মুঠোফোন *' : 'Phone *' }}</label>
                <input id="cus-phone" type="tel" [(ngModel)]="form.phone" class="se-input font-mono" placeholder="01XXXXXXXXX" />
              </div>
              <div>
                <label for="cus-company" class="text-slate-300 font-semibold block mb-1">{{ isBn() ? 'প্রতিষ্ঠান / ভবনের নাম' : 'Company / Building' }}</label>
                <input id="cus-company" type="text" [(ngModel)]="form.company" class="se-input" [placeholder]="isBn() ? 'ঐচ্ছিক' : 'Optional'" />
              </div>
              <div>
                <label for="cus-email" class="text-slate-300 font-semibold block mb-1">{{ isBn() ? 'ইমেইল' : 'Email' }}</label>
                <input id="cus-email" type="email" [(ngModel)]="form.email" class="se-input" placeholder="name@example.com" />
              </div>
              <div class="sm:col-span-2">
                <label for="cus-addr" class="text-slate-300 font-semibold block mb-1">{{ isBn() ? 'ঠিকানা / সাইট লোকেশন *' : 'Address / Site Location *' }}</label>
                <input id="cus-addr" type="text" [(ngModel)]="form.address" class="se-input" [placeholder]="isBn() ? 'বাড়ি, রোড, থানা, জেলা' : 'House, road, area'" />
              </div>
              <div class="sm:col-span-2">
                <label for="cus-notes" class="text-slate-300 font-semibold block mb-1">{{ isBn() ? 'বিশেষ নোট' : 'Notes' }}</label>
                <textarea id="cus-notes" rows="2" [(ngModel)]="form.notes" class="se-input" [placeholder]="isBn() ? 'গ্রাহকের চাহিদা বা কাজের বিবরণ...' : 'Preferences or site notes...'"></textarea>
              </div>
            </div>

            <div class="flex justify-end gap-2 pt-2 border-t border-[#d4af37]/15">
              <button type="button" (click)="showForm.set(false)" class="se-btn-secondary text-xs">{{ isBn() ? 'বাতিল' : 'Cancel' }}</button>
              <button type="button" (click)="save()" [disabled]="saving()" class="se-btn-primary text-xs">
                <mat-icon class="!text-sm">save</mat-icon>
                <span>{{ saving() ? (isBn() ? 'সংরক্ষণ হচ্ছে...' : 'Saving...') : (isBn() ? 'সংরক্ষণ করুন' : 'Save Customer') }}</span>
              </button>
            </div>
          </div>
        </div>
      }

      @if (confirmDelete(); as target) {
        <div class="fixed inset-0 z-[450] bg-slate-950/85 flex items-center justify-center p-4">
          <div class="se-card max-w-sm w-full p-5 space-y-4">
            <h3 class="text-base font-bold text-slate-100">{{ isBn() ? 'গ্রাহক প্রোফাইল মুছবেন?' : 'Delete Customer?' }}</h3>
            <p class="text-xs text-slate-400">
              {{ isBn() ? target.name + ' স্থায়ীভাবে মুছে ফেলতে চান?' : 'Delete ' + target.name + ' permanently?' }}
            </p>
            <div class="flex justify-end gap-2">
              <button type="button" (click)="confirmDelete.set(null)" class="se-btn-secondary text-xs">{{ isBn() ? 'বাতিল' : 'Cancel' }}</button>
              <button type="button" (click)="doDelete(target.id)" class="se-btn-danger text-xs">{{ isBn() ? 'মুছুন' : 'Delete' }}</button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class ErpCustomersComponent {
  protected readonly data = inject(ErpDataService);
  protected readonly fb = inject(FirebaseService);
  private readonly notify = inject(NotificationService);

  createQuote = output<ErpCustomer>();

  protected readonly lang = signal<'bn' | 'en'>('bn');
  protected readonly isBn = computed(() => this.lang() === 'bn');
  protected readonly showForm = signal(false);
  protected readonly saving = signal(false);
  protected readonly confirmDelete = signal<ErpCustomer | null>(null);
  protected search = '';
  protected readonly searchSig = signal('');
  protected editingId = '';
  protected form: Omit<ErpCustomer, 'id' | 'createdBy'> = this.emptyForm();

  protected readonly filteredCustomers = computed(() => {
    const q = this.searchSig().trim().toLowerCase();
    const list = this.data.customers();
    if (!q) return list;
    return list.filter((c) =>
      `${c.name} ${c.phone} ${c.company} ${c.address} ${c.email}`.toLowerCase().includes(q),
    );
  });

  protected readonly totalLinkedQuotes = computed(() =>
    this.data.quotations().filter((q) => Boolean(q.customerId) || this.data.customers().some((c) => c.name === q.customerName || (c.phone && c.phone === q.customerPhone))).length,
  );

  protected readonly totalApprovedValue = computed(() =>
    this.data.quotations().filter((q) => q.status === 'Approved').reduce((sum, q) => sum + (Number(q.grandTotal) || 0), 0),
  );

  private emptyForm(): Omit<ErpCustomer, 'id' | 'createdBy'> {
    return { name: '', phone: '', email: '', address: '', company: '', notes: '' };
  }

  bnDigits(v: string | number): string {
    return toBengaliDigits(v);
  }

  fmtMoney(v: number): string {
    return this.isBn() ? formatNumberBn(v) : new Intl.NumberFormat('en-IN').format(Math.round(Number(v) || 0));
  }

  customerStats(c: ErpCustomer): { quoteCount: number; quotedSum: number; approvedSum: number } {
    const matches = this.data.quotations().filter(
      (q) =>
        (q.customerId && q.customerId === c.id) ||
        (c.phone && q.customerPhone && q.customerPhone.trim() === c.phone.trim()) ||
        q.customerName.trim().toLowerCase() === c.name.trim().toLowerCase(),
    );
    let quotedSum = 0;
    let approvedSum = 0;
    for (const q of matches) {
      const amt = Number(q.grandTotal) || 0;
      quotedSum += amt;
      if (q.status === 'Approved') approvedSum += amt;
    }
    return { quoteCount: matches.length, quotedSum, approvedSum };
  }

  openForm(c?: ErpCustomer) {
    this.editingId = c?.id || '';
    this.form = c
      ? { name: c.name, phone: c.phone, email: c.email || '', address: c.address, company: c.company || '', notes: c.notes || '' }
      : this.emptyForm();
    this.showForm.set(true);
  }

  async save() {
    if (!this.form.name.trim() || !this.form.phone.trim() || !this.form.address.trim()) {
      this.notify.warning(this.isBn() ? 'নাম, মুঠোফোন ও ঠিকানা দেওয়া আবশ্যক।' : 'Name, phone, and address are required.');
      return;
    }
    this.saving.set(true);
    try {
      await this.data.saveCustomer(this.editingId ? { ...this.form, id: this.editingId } : this.form);
      this.notify.success(this.isBn() ? 'গ্রাহকের তথ্য সংরক্ষিত হয়েছে।' : 'Customer saved.');
      this.showForm.set(false);
    } catch {
      this.notify.error(this.isBn() ? 'সংরক্ষণ করা যায়নি।' : 'Failed to save customer.');
    } finally {
      this.saving.set(false);
    }
  }

  async doDelete(id: string) {
    try {
      await this.data.deleteCustomer(id);
      this.notify.success(this.isBn() ? 'গ্রাহক মুছে ফেলা হয়েছে।' : 'Customer deleted.');
    } catch {
      this.notify.error(this.isBn() ? 'মুছে ফেলা যায়নি।' : 'Delete failed.');
    } finally {
      this.confirmDelete.set(null);
    }
  }
}
