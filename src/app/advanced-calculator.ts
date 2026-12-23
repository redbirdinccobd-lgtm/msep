import { ChangeDetectionStrategy, Component, inject, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ErpDataService } from './erp-data.service';
import { NotificationService } from './notification.service';
import { formatNumberBn } from './plumbing-catalog';
import { exportChecklistSheetToA4Pdf } from './a4-pdf-exporter';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-advanced-calculator',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="space-y-6">
      <!-- Header -->
      <div class="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-[#0c1628] to-[#12223c] p-5 rounded-2xl border border-[#d4af37]/30 shadow-xl">
        <div class="space-y-1">
          <div class="flex items-center gap-2">
            <span class="w-8 h-8 rounded-xl bg-[#d4af37]/20 border border-[#d4af37]/40 flex items-center justify-center text-[#f4dc82]">
              <mat-icon class="!text-lg">calculate</mat-icon>
            </span>
            <h2 class="text-xl font-extrabold text-slate-100">উন্নত মালামাল ও প্রাক্কলন ক্যালকুলেটর</h2>
          </div>
          <p class="text-xs text-slate-300">
            ভবনের সাইজ, তলা সংখ্যা, বাথরুম ও রান্নাঘরের সংখ্যা অনুযায়ী ইউপিভিসি পাইপ, ফিটিংস, স্যানিটারি ওয়্যার ও মিস্ত্রি মজুরির সঠিক প্রাক্কলন।
          </p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button type="button" (click)="resetCalculator()" class="se-btn-secondary text-xs py-2 px-3.5 whitespace-nowrap">
            <mat-icon class="!text-base">refresh</mat-icon>
            <span>রিসেট</span>
          </button>
          <button type="button" (click)="exportAutoPdf()" [disabled]="exportingPdf()" class="se-btn-secondary text-xs py-2 px-3.5 whitespace-nowrap">
            <mat-icon class="!text-base text-[#f4dc82]">{{ exportingPdf() ? 'hourglass_top' : 'picture_as_pdf' }}</mat-icon>
            <span>{{ exportingPdf() ? 'PDF তৈরি হচ্ছে...' : 'Export A4 PDF' }}</span>
          </button>
          <button type="button" (click)="applyToQuotation()" class="se-btn-primary text-xs py-2 px-4 whitespace-nowrap">
            <mat-icon class="!text-base">playlist_add</mat-icon>
            <span>কোটেশনে যুক্ত করুন</span>
          </button>
        </div>
      </div>

      <!-- Main Grid: Input Parameters & Real-time Breakdown -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <!-- Left Column: Building & Scope Parameters -->
        <div class="lg:col-span-5 space-y-4">
          <div class="se-card p-5 space-y-4">
            <h3 class="text-sm font-bold text-[#f4dc82] uppercase tracking-wider border-b border-[#d4af37]/20 pb-2">
              ১. ভবনের বিবরণ ও পরিমাপ (Building Specs)
            </h3>

            <div class="space-y-3 text-xs">
              <div>
                <label for="calc-btype" class="text-slate-300 font-semibold block mb-1">ভবনের ধরণ (Building Type)</label>
                <select id="calc-btype" [(ngModel)]="buildingType" class="se-input">
                  <option value="residential">আবাসিক বিল্ডিং (Residential Duplex / Apartment)</option>
                  <option value="commercial">বাণিজ্যিক ভবন / মার্কেট (Commercial / Office)</option>
                  <option value="industrial">ইন্ডাস্ট্রিয়াল / কারখানা (Industrial Facility)</option>
                  <option value="duplex">একক ডুপ্লেক্স বাড়ি (Luxury Duplex Villa)</option>
                </select>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label for="calc-floors" class="text-slate-300 font-semibold block mb-1">তলার সংখ্যা (Floors)</label>
                  <input id="calc-floors" type="number" min="1" max="20" [(ngModel)]="floors" class="se-input font-mono text-right" />
                </div>
                <div>
                  <label for="calc-baths" class="text-slate-300 font-semibold block mb-1">বাথরুম সংখ্যা (Bathrooms)</label>
                  <input id="calc-baths" type="number" min="1" max="50" [(ngModel)]="bathrooms" class="se-input font-mono text-right" />
                </div>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label for="calc-kitchens" class="text-slate-300 font-semibold block mb-1">রান্নাঘর সংখ্যা (Kitchens)</label>
                  <input id="calc-kitchens" type="number" min="1" max="20" [(ngModel)]="kitchens" class="se-input font-mono text-right" />
                </div>
                <div>
                  <label for="calc-grade" class="text-slate-300 font-semibold block mb-1">ফিটিংস মান (Quality Grade)</label>
                  <select id="calc-grade" [(ngModel)]="qualityGrade" class="se-input">
                    <option value="standard">স্ট্যান্ডার্ড (Standard)</option>
                    <option value="premium">প্রিমিয়াম (Branded / Heavy)</option>
                    <option value="luxury">আমদানিকৃত / লাক্সারি (Luxury)</option>
                  </select>
                </div>
              </div>

              <div>
                <label for="calc-tanksize" class="text-slate-300 font-semibold block mb-1">ওভারহেড পানির ট্যাংক (Water Tank Size)</label>
                <select id="calc-tanksize" [(ngModel)]="tankSizeLiters" class="se-input font-mono">
                  <option [value]="500">৫০০ লিটার (500L Poly Tank)</option>
                  <option [value]="1000">১০০০ লিটার (1000L Poly Tank)</option>
                  <option [value]="2000">২০০০ লিটার (2000L Heavy Tank)</option>
                  <option [value]="5000">৫০০০ লিটার+ (Commercial Tank)</option>
                </select>
              </div>

              <div class="pt-2 border-t border-slate-700/60 space-y-2">
                <div class="flex items-center justify-between">
                  <span class="text-slate-300">বুস্টার পাম্প ও মোটর (Booster Pump)</span>
                  <input type="checkbox" [(ngModel)]="includePump" class="accent-[#d4af37] w-4 h-4 rounded" />
                </div>
                <div class="flex items-center justify-between">
                  <span class="text-slate-300">ওয়াটার লেভেল কন্ট্রোলার (Auto Controller)</span>
                  <input type="checkbox" [(ngModel)]="includeController" class="accent-[#d4af37] w-4 h-4 rounded" />
                </div>
                <div class="flex items-center justify-between">
                  <span class="text-slate-300">প্রেশার টেস্টিং ও কমিশনিং (Pressure Test)</span>
                  <input type="checkbox" [(ngModel)]="includePressureTest" class="accent-[#d4af37] w-4 h-4 rounded" />
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Right Column: Calculated Cost Summary & Itemized Breakdown -->
        <div class="lg:col-span-7 space-y-4">
          <!-- Summary Header Box -->
          <div class="se-card p-5 border-[#d4af37]/40 bg-gradient-to-br from-[#0c1424] via-[#09101d] to-[#040811] space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[#d4af37]/25 pb-3">
              <div>
                <p class="text-[10px] uppercase font-bold tracking-wider text-slate-400">প্রাক্কলিত মোট বাজেট (Estimated Total)</p>
                <p class="text-2xl sm:text-3xl font-mono font-extrabold text-emerald-400 tabular-nums">
                  ৳{{ grandTotalCost() | number:'1.0-0' }}
                </p>
              </div>
              <div class="text-right">
                <p class="text-[10px] uppercase font-bold tracking-wider text-slate-400">বাংলা কথায় মোট</p>
                <p class="text-xs font-semibold text-[#f4dc82] max-w-[240px] truncate">
                  {{ estimateSummaryText() }}
                </p>
              </div>
            </div>

            <!-- Category Cost Breakdown Cards -->
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div class="bg-[#070d17] border border-slate-800 p-2.5 rounded-xl">
                <p class="text-[10px] text-slate-400">পাইপলাইন ও ফিটিংস</p>
                <p class="text-sm font-mono font-bold text-slate-100 mt-0.5">৳{{ pipesCost() | number:'1.0-0' }}</p>
              </div>
              <div class="bg-[#070d17] border border-slate-800 p-2.5 rounded-xl">
                <p class="text-[10px] text-slate-400">স্যানিটারি ওয়্যার</p>
                <p class="text-sm font-mono font-bold text-slate-100 mt-0.5">৳{{ sanitaryCost() | number:'1.0-0' }}</p>
              </div>
              <div class="bg-[#070d17] border border-slate-800 p-2.5 rounded-xl">
                <p class="text-[10px] text-slate-400">পাম্প ও ট্যাংক</p>
                <p class="text-sm font-mono font-bold text-slate-100 mt-0.5">৳{{ pumpCost() | number:'1.0-0' }}</p>
              </div>
              <div class="bg-[#070d17] border border-[#d4af37]/30 p-2.5 rounded-xl bg-[#121929]">
                <p class="text-[10px] text-[#f4dc82]">মিস্ত্রি ও মজুরি</p>
                <p class="text-sm font-mono font-bold text-emerald-300 mt-0.5">৳{{ laborCost() | number:'1.0-0' }}</p>
              </div>
            </div>
          </div>

          <!-- Itemized Breakdown Table -->
          <div class="se-card overflow-hidden">
            <div class="px-4 py-3 bg-[#080e1a] border-b border-slate-800 flex items-center justify-between">
              <h4 class="text-xs font-bold text-slate-200 uppercase tracking-wider">অটো-জেনারেটেড আইটেম তালিকা (Auto-Calculated Items)</h4>
              <span class="text-[11px] font-mono text-[#f4dc82]">{{ calculatedItems().length }} items</span>
            </div>
            <div class="overflow-x-auto max-h-[380px] overflow-y-auto">
              <table class="w-full text-left text-xs">
                <thead class="sticky top-0 bg-[#0c1220] text-[10.5px] uppercase text-slate-400 border-b border-slate-800 z-10">
                  <tr>
                    <th class="py-2.5 px-3">মালামাল / কাজের বিবরণ</th>
                    <th class="py-2.5 px-2">ক্যাটাগরি</th>
                    <th class="py-2.5 px-2 text-right">পরিমাণ</th>
                    <th class="py-2.5 px-2 text-center">একক</th>
                    <th class="py-2.5 px-2 text-right">দর (৳)</th>
                    <th class="py-2.5 px-3 text-right">মোট (৳)</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-800/60">
                  @for (item of calculatedItems(); track item.name) {
                    <tr class="hover:bg-[#131d32]/50 transition-colors">
                      <td class="py-2 px-3 font-medium text-slate-100">{{ item.name }}</td>
                      <td class="py-2 px-2 text-slate-400">{{ item.category }}</td>
                      <td class="py-2 px-2 text-right font-mono tabular-nums">{{ item.qty }}</td>
                      <td class="py-2 px-2 text-center text-slate-400">{{ item.unit }}</td>
                      <td class="py-2 px-2 text-right font-mono tabular-nums">৳{{ item.unitRate | number:'1.0-0' }}</td>
                      <td class="py-2 px-3 text-right font-mono font-bold text-emerald-300 tabular-nums">৳{{ (item.qty * item.unitRate) | number:'1.0-0' }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class AdvancedCalculatorComponent {
  private readonly data = inject(ErpDataService);
  private readonly notify = inject(NotificationService);

  protected readonly exportingPdf = signal(false);
  protected buildingType: 'residential' | 'commercial' | 'industrial' | 'duplex' = 'residential';
  protected floors = 3;
  protected bathrooms = 4;
  protected kitchens = 2;
  protected qualityGrade: 'standard' | 'premium' | 'luxury' = 'standard';
  protected tankSizeLiters = 1000;
  protected includePump = true;
  protected includeController = true;
  protected includePressureTest = true;

  // Multipliers based on grade
  private get gradeMultiplier(): number {
    if (this.qualityGrade === 'luxury') return 1.45;
    if (this.qualityGrade === 'premium') return 1.22;
    return 1.0;
  }

  protected readonly calculatedItems = computed(() => {
    const f = Math.max(1, Number(this.floors) || 1);
    const b = Math.max(1, Number(this.bathrooms) || 1);
    const k = Math.max(1, Number(this.kitchens) || 1);
    const gm = this.gradeMultiplier;

    const items: { name: string; category: string; qty: number; unit: string; unitRate: number }[] = [];

    // 1. Water Supply uPVC & CPVC Pipes
    const upvcQty = Math.round(f * b * 45 * (this.buildingType === 'commercial' ? 1.3 : 1.0));
    items.push({
      name: 'uPVC Pressure Pipe 1/2 inch & 3/4 inch',
      category: 'Water Supply',
      qty: upvcQty,
      unit: 'ft',
      unitRate: Math.round(75 * gm),
    });

    const cpvcQty = Math.round(f * b * 35);
    items.push({
      name: 'CPVC Hot & Cold Water Pipe 3/4 inch',
      category: 'Water Supply',
      qty: cpvcQty,
      unit: 'ft',
      unitRate: Math.round(115 * gm),
    });

    // 2. Drainage SWR Pipes
    const swr4Qty = Math.round(f * (b + k) * 30);
    items.push({
      name: 'SWR Heavy Drainage Pipe 4 inch',
      category: 'Drainage',
      qty: swr4Qty,
      unit: 'ft',
      unitRate: Math.round(225 * gm),
    });

    const swr2Qty = Math.round(f * b * 20);
    items.push({
      name: 'SWR Drainage Pipe 2 inch',
      category: 'Drainage',
      qty: swr2Qty,
      unit: 'ft',
      unitRate: Math.round(120 * gm),
    });

    // 3. Fittings & Valves
    const fittingsQty = Math.round((b + k) * f * 18);
    items.push({
      name: 'Elbow, Tee, Socket & Brass Connectors Package',
      category: 'Pipes & Fittings',
      qty: fittingsQty,
      unit: 'pcs',
      unitRate: Math.round(65 * gm),
    });

    const valvesQty = Math.round(f * 2 + b);
    items.push({
      name: 'Brass Ball Valve & Concealed Stop Cock',
      category: 'Valves',
      qty: valvesQty,
      unit: 'pcs',
      unitRate: Math.round(520 * gm),
    });

    // 4. Sanitary Fixtures (Commodes, Basins, Showers)
    items.push({
      name: 'Ceramic Commode & Cistern Set',
      category: 'Sanitary Fixtures',
      qty: b,
      unit: 'set',
      unitRate: Math.round((this.qualityGrade === 'luxury' ? 18500 : this.qualityGrade === 'premium' ? 12500 : 9500)),
    });

    items.push({
      name: 'Wall-Hung / Pedestal Basin with Pillar Tap',
      category: 'Sanitary Fixtures',
      qty: b + (k > 1 ? 1 : 0),
      unit: 'set',
      unitRate: Math.round((this.qualityGrade === 'luxury' ? 6800 : this.qualityGrade === 'premium' ? 4500 : 3200)),
    });

    items.push({
      name: 'Concealed Shower Mixer & Floor Grating Trap',
      category: 'Sanitary Fixtures',
      qty: b,
      unit: 'set',
      unitRate: Math.round((this.qualityGrade === 'luxury' ? 8500 : this.qualityGrade === 'premium' ? 5800 : 3900)),
    });

    items.push({
      name: 'Kitchen Sink with Waste Coupling & Tap',
      category: 'Kitchen',
      qty: k,
      unit: 'set',
      unitRate: Math.round((this.qualityGrade === 'luxury' ? 9200 : this.qualityGrade === 'premium' ? 6500 : 4500)),
    });

    // 5. Pumps & Tanks
    items.push({
      name: `Overhead Poly Water Tank (${this.tankSizeLiters}L)`,
      category: 'Pumps & Tanks',
      qty: f >= 4 ? 2 : 1,
      unit: 'pcs',
      unitRate: Math.round(this.tankSizeLiters * 9.2),
    });

    if (this.includePump) {
      items.push({
        name: 'Multi-stage Booster Water Pump (1.5 - 2.0 HP)',
        category: 'Pumps & Tanks',
        qty: 1,
        unit: 'pcs',
        unitRate: Math.round(19500 * gm),
      });
    }

    if (this.includeController) {
      items.push({
        name: 'Automatic Water Level Controller & Sensor',
        category: 'Pumps & Tanks',
        qty: 1,
        unit: 'set',
        unitRate: 2800,
      });
    }

    // 6. Labor & Installation
    const laborRatePerBath = this.qualityGrade === 'luxury' ? 11000 : this.qualityGrade === 'premium' ? 9500 : 8000;
    const totalLabor = Math.round((b * laborRatePerBath) + (k * 4500) + (upvcQty * 15));
    items.push({
      name: 'Complete Plumbing Installation & Pipe Laying Labor',
      category: 'Labor & Services',
      qty: 1,
      unit: 'job',
      unitRate: totalLabor,
    });

    if (this.includePressureTest) {
      items.push({
        name: 'Hydrostatic Pipeline Pressure Testing & Commissioning',
        category: 'Testing',
        qty: 1,
        unit: 'job',
        unitRate: 3500,
      });
    }

    return items;
  });

  protected readonly pipesCost = computed(() =>
    this.calculatedItems()
      .filter((i) => ['Water Supply', 'Drainage', 'Pipes & Fittings', 'Valves'].includes(i.category))
      .reduce((sum, i) => sum + i.qty * i.unitRate, 0),
  );

  protected readonly sanitaryCost = computed(() =>
    this.calculatedItems()
      .filter((i) => ['Sanitary Fixtures', 'Kitchen'].includes(i.category))
      .reduce((sum, i) => sum + i.qty * i.unitRate, 0),
  );

  protected readonly pumpCost = computed(() =>
    this.calculatedItems()
      .filter((i) => i.category === 'Pumps & Tanks')
      .reduce((sum, i) => sum + i.qty * i.unitRate, 0),
  );

  protected readonly laborCost = computed(() =>
    this.calculatedItems()
      .filter((i) => ['Labor & Services', 'Testing'].includes(i.category))
      .reduce((sum, i) => sum + i.qty * i.unitRate, 0),
  );

  protected readonly grandTotalCost = computed(() =>
    this.calculatedItems().reduce((sum, i) => sum + i.qty * i.unitRate, 0),
  );

  protected readonly estimateSummaryText = computed(() => {
    const total = this.grandTotalCost();
    return `মোট আনুমানিক খরচ ৳${formatNumberBn(total)} টাকা মাত্র।`;
  });

  resetCalculator() {
    this.buildingType = 'residential';
    this.floors = 3;
    this.bathrooms = 4;
    this.kitchens = 2;
    this.qualityGrade = 'standard';
    this.tankSizeLiters = 1000;
    this.includePump = true;
    this.includeController = true;
    this.includePressureTest = true;
    this.notify.success('Calculator reset to default parameters.');
  }

  async applyToQuotation() {
    try {
      const items = this.calculatedItems().map((i) => ({
        description: `${i.name} (${i.category})`,
        category: i.category,
        unit: i.unit,
        quantity: i.qty,
        unitRate: i.unitRate,
      }));
      const subtotal = items.reduce((sum, i) => sum + i.quantity * i.unitRate, 0);
      const validDate = new Date();
      validDate.setDate(validDate.getDate() + 15);

      await this.data.saveQuotation({
        refNo: `SE-Q-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`,
        revision: 1,
        title: `Advanced Calculator Estimate (${this.floors} Floors, ${this.bathrooms} Baths)`,
        customerName: 'Valued Client',
        customerPhone: '',
        customerAddress: '',
        projectId: '',
        projectName: '',
        items,
        laborCharge: 0,
        transportCharge: 2500,
        additionalExpense: 0,
        discount: 0,
        vatPercent: 5,
        grandTotal: subtotal + 2500,
        advanceAmount: 0,
        paymentTerms: '50% advance with work order, 50% upon handover & pressure test certification.',
        validUntil: validDate.toISOString().slice(0, 10),
        status: 'Draft',
        notes: 'Generated via Advanced Material Cost Calculator for PVC, CPVC, Sanitaryware & Labor.',
      });
      this.notify.success('Quotation draft successfully created from calculator! Opening Quotations...');
    } catch {
      this.notify.error('Could not create quotation draft.');
    }
  }

  async exportAutoPdf() {
    this.exportingPdf.set(true);
    try {
      const items = this.calculatedItems();
      const total = this.grandTotalCost();
      const refNo = `SE-CALC-${Date.now().toString().slice(-6)}`;
      const issued = await this.data.issueOfficialDocument({
        refNo,
        docType: 'Quotation',
        title: `উন্নত মালামাল ও মজুরি প্রাক্কলন (${this.floors} তলা, ${this.bathrooms} বাথরুম)`,
        partyName: 'সম্মানিত গ্রাহক ও প্রজেক্ট কর্তৃপক্ষ',
        amount: total,
        status: 'Issued',
      });
      const s = this.data.settings();
      await exportChecklistSheetToA4Pdf(
        {
          refNo: issued.refNo,
          docType: 'Quotation',
          title: issued.title,
          issuedAt: issued.issuedAt,
          status: issued.status,
          checksum: issued.checksum,
          language: 'bn',
          isChecklist: true,
          partyName: 'সম্মানিত গ্রাহক ও প্রজেক্ট কর্তৃপক্ষ',
          partyAddress: `${this.floors} তলা · ${this.bathrooms} বাথরুম · ${this.kitchens} রান্নাঘর`,
          ownerName: 'মোঃ সোহেল রানা',
          ownerTitle: 'প্রোপাইটার · Proprietor',
          notes: `ভবনের ধরন: ${this.buildingType} | ফিটিংস মান: ${this.qualityGrade} | ওভারহেড ট্যাংক: ${this.tankSizeLiters}L`,
          rows: items.map((i) => ({
            label: i.name,
            category: i.category,
            qty: i.qty,
            unit: i.unit,
            rate: i.unitRate,
            total: i.qty * i.unitRate,
            checkStatus: 'Selected',
            remarks: i.category,
          })),
          subtotal: total,
          grandTotal: total,
          companyName: s.companyName || 'মেসার্স সোহেল এন্টারপ্রাইজ',
          companyAddress: s.address || 'ফরিদপুর সদর উপজেলা, ফরিদপুর, বাংলাদেশ',
          companyPhone: s.phone || '+880 1721-645608',
          companyEmail: s.email || 'connect.info@gmail.com',
        },
        { language: 'bn', filename: `${issued.refNo}-প্রাক্কলন.pdf` },
      );
      this.notify.success(`উচ্চ-রেজল্যুশন A4 PDF (${issued.refNo}) ওয়াটারমার্ক ও QR কোডসহ ডাউনলোড হয়েছে।`);
    } catch {
      this.notify.error('A4 PDF তৈরি করা যায়নি।');
    } finally {
      this.exportingPdf.set(false);
    }
  }
}
