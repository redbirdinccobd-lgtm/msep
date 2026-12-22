import {ChangeDetectionStrategy, Component, signal, inject, OnInit} from '@angular/core';
import {CommonModule} from '@angular/common';
import {ReactiveFormsModule, FormGroup, FormControl, Validators} from '@angular/forms';
import {MatIconModule} from '@angular/material/icon';
import {DataService} from './data.service';
import {NotificationService} from './notification.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-contact-us',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatIconModule],
  template: `
    <section id="contact-us-section" class="py-16 lg:py-24 px-6 lg:px-12 max-w-6xl mx-auto w-full">
      <div class="text-center max-w-2xl mx-auto space-y-4 mb-12">
        <span class="text-xs font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 border border-indigo-100/60 px-3.5 py-1.5 rounded-full inline-flex items-center gap-1.5">
          <mat-icon class="!text-sm text-indigo-600">mail_outline</mat-icon>
          যোগাযোগ করুন (Contact Us)
        </span>
        <h2 class="text-3xl lg:text-4xl font-black text-indigo-950 tracking-tight leading-tight">
          আপনার যেকোনো প্রশ্ন বা মতামতের জন্য বার্তা পাঠান
        </h2>
        <p class="text-slate-500 text-xs lg:text-sm font-semibold leading-relaxed">
          মেসার্স সোহেল এন্টারপ্রাইজ-এর কাস্টমার কেয়ার টিম সবসময় আপনার সহায়তায় নিয়োজিত। নিচে আপনার নাম, ফোন নম্বর ও বার্তা লিখে সাবমিট করুন।
        </p>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <!-- Contact Form (Left) -->
        <div class="lg:col-span-7 bg-white rounded-[2.5rem] border border-slate-200/80 p-8 lg:p-10 shadow-xl shadow-slate-200/50 space-y-6">
          <div class="border-b border-slate-100 pb-4">
            <h3 class="text-xl font-black text-slate-800 flex items-center gap-2">
              <mat-icon class="text-indigo-600">edit_note</mat-icon>
              বার্তা পাঠান (Send a Message)
            </h3>
            <p class="text-xs font-bold text-slate-400 mt-1">
              সবগুলো তথ্য সঠিকভাবে পূরণ করে বার্তা পাঠান বাটনে চাপুন।
            </p>
          </div>

          @if (submittedMessage(); as msg) {
            <!-- Success Confirmation Screen -->
            <div class="p-8 bg-emerald-50/80 border-2 border-emerald-100 rounded-3xl text-center space-y-5 animate-in zoom-in-95 duration-300">
              <div class="w-14 h-14 bg-emerald-500 text-white rounded-2xl flex items-center justify-center mx-auto shadow-lg shadow-emerald-200">
                <mat-icon class="!w-8 !h-8 !text-[32px]">mark_email_read</mat-icon>
              </div>
              <div class="space-y-2">
                <h4 class="text-2xl font-black text-emerald-950">ধন্যবাদ! আপনার বার্তাটি সফলভাবে পাঠানো হয়েছে।</h4>
                <p class="text-xs font-semibold text-slate-600">
                  আমাদের প্রতিনিধি অতি শীঘ্রই আপনার প্রদানকৃত মোবাইল নম্বরে যোগাযোগ করবেন।
                </p>
              </div>

              <div class="bg-white border border-emerald-200 p-4 rounded-2xl text-left max-w-md mx-auto space-y-1.5 text-xs text-slate-700">
                <p><strong>প্রেরকের নাম:</strong> {{ msg.name }}</p>
                <p><strong>মোবাইল নম্বর:</strong> {{ msg.phone }}</p>
                <p><strong>বার্তা:</strong> {{ msg.message }}</p>
              </div>

              <button 
                (click)="resetForm()" 
                type="button"
                class="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-6 py-3 rounded-xl text-xs transition-all cursor-pointer shadow-md border-none"
              >
                আরেকটি বার্তা পাঠান
              </button>
            </div>
          } @else {
            <!-- Contact Form -->
            <form [formGroup]="contactForm" (ngSubmit)="onSubmit()" class="space-y-5">
              
              <!-- User Name Field -->
              <div class="space-y-1.5">
                <label for="contactName" class="text-xs font-black text-slate-700 block">আপনার নাম (Full Name) *</label>
                <div class="relative">
                  <span class="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-400 pointer-events-none">
                    <mat-icon class="!text-lg">person</mat-icon>
                  </span>
                  <input 
                    id="contactName"
                    type="text" 
                    formControlName="name"
                    placeholder="যেমন: মোঃ জহিরুল ইসলাম"
                    class="w-full pl-11 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all"
                  />
                </div>
                @if (isInvalid('name')) {
                  <p class="text-[10px] text-red-500 font-bold flex items-center gap-1 mt-1">
                    <mat-icon class="!text-xs">error</mat-icon>
                    অনুগ্রহ করে আপনার নাম লিখুন (কমপক্ষে ৩ অক্ষর)
                  </p>
                }
              </div>

              <!-- Phone Number Field -->
              <div class="space-y-1.5">
                <label for="contactPhone" class="text-xs font-black text-slate-700 block">মোবাইল নম্বর (Phone Number) *</label>
                <div class="relative">
                  <span class="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-400 pointer-events-none">
                    <mat-icon class="!text-lg">phone</mat-icon>
                  </span>
                  <input 
                    id="contactPhone"
                    type="tel" 
                    formControlName="phone"
                    placeholder="যেমন: ০১৭১২৩৪৫৬৭৮"
                    class="w-full pl-11 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all"
                  />
                </div>
                @if (isInvalid('phone')) {
                  <p class="text-[10px] text-red-500 font-bold flex items-center gap-1 mt-1">
                    <mat-icon class="!text-xs">error</mat-icon>
                    সঠিক ১১-ডিজিটের মোবাইল নম্বর দিন (যেমন: 01712345678)
                  </p>
                }
              </div>

              <!-- Message Box Field -->
              <div class="space-y-1.5">
                <label for="contactMessage" class="text-xs font-black text-slate-700 block">আপনার বার্তা / মন্তব্য (Message) *</label>
                <div class="relative">
                  <textarea 
                    id="contactMessage"
                    formControlName="message"
                    rows="4"
                    placeholder="আপনার প্রশ্ন, কাজের বিবরণ বা মন্তব্য স্পষ্টভাবে লিখুন..."
                    class="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white resize-none transition-all"
                  ></textarea>
                </div>
                @if (isInvalid('message')) {
                  <p class="text-[10px] text-red-500 font-bold flex items-center gap-1 mt-1">
                    <mat-icon class="!text-xs">error</mat-icon>
                    বার্তা বক্সে কমপক্ষে ১০টি অক্ষরে আপনার মন্তব্য লিখুন
                  </p>
                }
              </div>

              <!-- Submit Button -->
              <div class="pt-2">
                <button 
                  type="submit"
                  [disabled]="isSubmitting() || contactForm.invalid"
                  class="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-black py-4 rounded-2xl shadow-xl hover:shadow-indigo-200 transition-all text-xs flex items-center justify-center gap-2 cursor-pointer border-none"
                >
                  @if (isSubmitting()) {
                    <span class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    বার্তা পাঠানো হচ্ছে...
                  } @else {
                    <mat-icon>send</mat-icon>
                    বার্তা পাঠান (Send Message)
                  }
                </button>
              </div>

            </form>
          }
        </div>

        <!-- Contact Info & Helpline Cards (Right) -->
        <div class="lg:col-span-5 space-y-6">
          
          <!-- Office Info Box -->
          <div class="bg-gradient-to-br from-indigo-950 via-indigo-900 to-slate-900 text-white rounded-[2.5rem] p-8 shadow-xl border border-indigo-900 space-y-6">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 bg-indigo-600/40 border border-indigo-400/30 rounded-xl flex items-center justify-center text-emerald-400">
                <mat-icon class="!text-xl">business</mat-icon>
              </div>
              <div>
                <h4 class="text-base font-black leading-none">অফিস ও শোরুমের ঠিকানা</h4>
                <p class="text-[10px] text-indigo-300 uppercase tracking-widest mt-1">Mesas Sohel Enterprise</p>
              </div>
            </div>

            <div class="space-y-4 text-xs font-semibold text-slate-300 border-t border-white/10 pt-5">
              <div class="flex items-start gap-3">
                <mat-icon class="text-emerald-400 shrink-0 !text-lg">location_on</mat-icon>
                <div>
                  <strong class="text-white block font-bold">হেড অফিস:</strong>
                  <span>হাতিঝিল মোড় সংলগ্ন, রামপুরা প্রধান সড়ক, ঢাকা-১২১৯</span>
                </div>
              </div>

              <div class="flex items-start gap-3">
                <mat-icon class="text-emerald-400 shrink-0 !text-lg">call</mat-icon>
                <div>
                  <strong class="text-white block font-bold">ফোন ও হেল্পলাইন:</strong>
                  <span class="font-mono text-emerald-300">০১৮******** / ০১৭********</span>
                </div>
              </div>

              <div class="flex items-start gap-3">
                <mat-icon class="text-emerald-400 shrink-0 !text-lg">email</mat-icon>
                <div>
                  <strong class="text-white block font-bold">ইমেইল:</strong>
                  <span>info&#64;sohelenterprise.com</span>
                </div>
              </div>

              <div class="flex items-start gap-3">
                <mat-icon class="text-emerald-400 shrink-0 !text-lg">schedule</mat-icon>
                <div>
                  <strong class="text-white block font-bold">খোলা থাকার সময়সূচী:</strong>
                  <span>শনিবার - বৃহস্পতিবার: সকাল ৯:০০ - রাত ৯:০০ (শুক্রবার বন্ধ)</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Quick Assistance Card -->
          <div class="bg-indigo-50/70 rounded-[2.5rem] border border-indigo-100 p-8 space-y-4 text-left">
            <div class="flex items-center gap-2 text-indigo-900 font-black text-sm">
              <mat-icon class="text-indigo-600">headset_mic</mat-icon>
              তাত্ক্ষণিক জরুরি সার্ভিস সাপোর্ট
            </div>
            <p class="text-xs font-medium text-slate-600 leading-relaxed">
              জরুরি পানি লিক, পাইপ ফাটা বা মোটর নষ্ট হলে সাথে সাথে আমাদের সরাসরি হেল্পলাইনে ফোন দিতে পারেন। আমাদের টেকনিশিয়ান সর্বোচ্চ দ্রুততার সাথে উপস্থিত হবে।
            </p>
            <div class="pt-1">
              <a 
                href="tel:01800000000" 
                class="inline-flex items-center gap-2 bg-indigo-950 hover:bg-indigo-900 text-white px-5 py-3 rounded-xl text-xs font-bold transition-all shadow-md"
              >
                <mat-icon class="!text-sm text-emerald-400">phone_in_talk</mat-icon>
                জরুরি হেল্পলাইনে কল করুন
              </a>
            </div>
          </div>

        </div>
      </div>
    </section>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
    }
  `]
})
export class ContactUsComponent implements OnInit {
  dataService = inject(DataService);
  notificationService = inject(NotificationService);

  contactForm!: FormGroup;
  isSubmitting = signal(false);
  submittedMessage = signal<{ name: string; phone: string; message: string } | null>(null);

  ngOnInit() {
    this.contactForm = new FormGroup({
      name: new FormControl('', [Validators.required, Validators.minLength(3)]),
      phone: new FormControl('', [
        Validators.required,
        Validators.pattern(/^01[3-9]\d{8}$/)
      ]),
      message: new FormControl('', [Validators.required, Validators.minLength(10)])
    });
  }

  isInvalid(fieldName: string): boolean {
    const field = this.contactForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  onSubmit() {
    if (this.contactForm.invalid) {
      this.contactForm.markAllAsTouched();
      this.notificationService.error('অনুগ্রহ করে ফর্মে প্রদত্ত তথ্যগুলো সঠিকভাবে পূরণ করুন।');
      return;
    }

    this.isSubmitting.set(true);

    setTimeout(() => {
      try {
        const val = this.contactForm.value;
        
        // Record as service request / inquiry in DataService so admin/manager can view it in dashboard
        this.dataService.createServiceRequest({
          customerName: val.name,
          mobileNumber: val.phone,
          address: 'ওয়েবসাইট কন্টাক্ট ইউজার মিডিয়া',
          requestType: 'issue',
          serviceCategory: 'অন্যান্য',
          urgency: 'normal',
          expectedDate: new Date().toISOString().split('T')[0],
          description: val.message
        });

        this.submittedMessage.set({
          name: val.name,
          phone: val.phone,
          message: val.message
        });

        this.notificationService.success('আপনার কন্টাক্ট বার্তাটি সফলভাবে পাঠানো হয়েছে!');
      } catch (err) {
        console.error(err);
        this.notificationService.error('বার্তা সংরক্ষণে ত্রুটি দেখা দিয়েছে। আবার চেষ্টা করুন।');
      } finally {
        this.isSubmitting.set(false);
      }
    }, 600);
  }

  resetForm() {
    this.submittedMessage.set(null);
    this.contactForm.reset({
      name: '',
      phone: '',
      message: ''
    });
  }
}
