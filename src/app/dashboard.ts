import { ChangeDetectionStrategy, Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { FirebaseService } from './firebase.service';
import { ErpCustomer, ErpDataService } from './erp-data.service';
import { NotificationService } from './notification.service';
import { BrandLogoComponent } from './brand-logo';
import { AuthComponent } from './auth';
import { A4DocumentPayload, DocumentEngineComponent } from './document-engine';
import { ErpOverviewComponent } from './erp-overview';
import { ErpProjectsComponent } from './erp-projects';
import { ErpChecklistComponent } from './erp-checklist';
import { ErpCustomersComponent } from './erp-customers';
import { ErpContractorsComponent } from './erp-contractors';
import { ErpWorkersComponent } from './erp-workers';
import { ErpAttendanceComponent } from './erp-attendance';
import { ErpQuotationsComponent } from './erp-quotations';
import { ErpMaterialsComponent } from './erp-materials';
import { ErpAccountsComponent } from './erp-accounts';
import { ErpDocumentsComponent } from './erp-documents';
import { ErpAiComponent } from './erp-ai';
import { ErpReportsComponent } from './erp-reports';
import { ErpSettingsComponent } from './erp-settings';
import { AdvancedCalculatorComponent } from './advanced-calculator';
import { PwaInstallButtonComponent } from './pwa-install';
import { PwaStatusComponent } from './pwa-status';
import { ThemeService } from './theme.service';

interface NavItem {
  id: string;
  label: string;
  bnLabel: string;
  icon: string;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule, FormsModule, MatIconModule, BrandLogoComponent, AuthComponent, DocumentEngineComponent,
    ErpOverviewComponent, ErpProjectsComponent, ErpChecklistComponent, ErpCustomersComponent, ErpContractorsComponent, ErpWorkersComponent,
    ErpAttendanceComponent, ErpQuotationsComponent, ErpMaterialsComponent, ErpAccountsComponent,
    ErpDocumentsComponent, ErpAiComponent, ErpReportsComponent, ErpSettingsComponent, AdvancedCalculatorComponent,
    PwaInstallButtonComponent, PwaStatusComponent,
  ],
  template: `
    <div class="fixed top-4 right-4 z-[700] flex flex-col gap-2 max-w-xs w-full pointer-events-none">
      @for (n of notify.notifications(); track n.id) {
        <div
          class="pointer-events-auto rounded-xl border px-3.5 py-2.5 text-xs font-semibold shadow-2xl flex items-center justify-between gap-2 backdrop-blur"
          [class]="n.type === 'error' ? 'bg-rose-950/95 border-rose-500/45 text-rose-100' : n.type === 'warning' ? 'bg-amber-950/95 border-amber-500/45 text-amber-100' : 'bg-[#0c1220]/95 border-[#d4af37]/45 text-slate-100'">
          <span>{{ n.message }}</span>
          <button type="button" (click)="notify.remove(n.id)" class="opacity-70 hover:opacity-100 p-1" aria-label="Dismiss notification">
            <mat-icon class="!text-sm">close</mat-icon>
          </button>
        </div>
      }
    </div>

    @if (!fb.authReady()) {
      <div class="min-h-screen text-slate-300 flex items-center justify-center">
        <div class="flex items-center gap-3 text-sm">
          <mat-icon class="animate-spin text-[#f4dc82]">autorenew</mat-icon>
          <span>Initializing SOHEL ENTERPRISE Admin ERP...</span>
        </div>
      </div>
    } @else if (!fb.isSignedIn() || !fb.isActive()) {
      <app-auth (authenticated)="activeTab.set('overview')" (backToPublic)="goToPublicSite()" />
    } @else {
      <div class="se-erp-shell min-h-screen text-slate-200 flex">
        <!-- Desktop Sidebar -->
        <aside class="hidden lg:flex lg:flex-col lg:w-64 shrink-0 border-r border-[#d4af37]/15 bg-[#080d18] sticky top-0 h-screen">
          <div class="p-4 border-b border-[#d4af37]/15">
            <app-brand-logo [size]="38" subtitle="Private Admin ERP" />
          </div>
          <nav class="flex-1 overflow-y-auto p-3 space-y-1" aria-label="Admin ERP navigation">
            @for (item of roleVisibleNavItems(); track item.id) {
              <button
                type="button"
                (click)="selectTab(item.id)"
                class="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap"
                [class]="activeTab() === item.id ? 'bg-[#d4af37]/15 text-[#f4dc82] border border-[#d4af37]/40 shadow-sm' : 'text-slate-400 hover:text-slate-100 hover:bg-[#131c30] border border-transparent'">
                <span class="flex items-center gap-3 min-w-0">
                  <mat-icon class="!text-lg shrink-0">{{ item.icon }}</mat-icon>
                  <span class="truncate">{{ data.isBn() ? item.bnLabel : item.label }}</span>
                </span>
                @if (navBadgeCount(item.id); as count) {
                  <span
                    class="min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-extrabold inline-flex items-center justify-center shrink-0 tabular-nums"
                    [class]="navBadgeClass(item.id)">
                    {{ count }}
                  </span>
                } @else {
                  <span class="text-[10px] opacity-65 font-normal">{{ data.isBn() ? item.label : item.bnLabel }}</span>
                }
              </button>
            }
          </nav>
          <div class="p-3 border-t border-[#d4af37]/15 space-y-2.5 bg-[#060a13]">
            <div class="px-2 py-1">
              <p class="text-xs font-bold text-slate-100 truncate">{{ fb.profile()?.displayName }}</p>
              <p class="text-[10px] text-[#f4dc82] font-semibold">{{ fb.getRoleLabel(fb.currentRole()) }}</p>
            </div>
            <div class="space-y-1.5">
              <app-pwa-install-button />
              <div class="flex gap-1.5">
                <button type="button" (click)="goToCard()" class="flex-1 se-btn-secondary text-[11px] py-2 px-2">
                  <mat-icon class="!text-sm text-[#f4dc82]">badge</mat-icon>
                  <span>Card</span>
                </button>
                <button type="button" (click)="goToPortal()" class="flex-1 se-btn-secondary text-[11px] py-2 px-2">
                  <mat-icon class="!text-sm text-sky-300">support_agent</mat-icon>
                  <span>Portal</span>
                </button>
              </div>
              <div class="flex gap-2">
                <button type="button" (click)="goToPublicSite()" class="flex-1 se-btn-secondary text-[11px] py-2 px-2">Public Site</button>
                <button type="button" (click)="fb.logout()" class="flex-1 se-btn-danger text-[11px] py-2 px-2">Sign Out</button>
              </div>
            </div>
          </div>
        </aside>

        <!-- Mobile Slide Drawer with Quick Module Search -->
        @if (drawerOpen()) {
          <div class="fixed inset-0 z-[300] lg:hidden flex">
            <button type="button" class="fixed inset-0 bg-black/80 backdrop-blur-sm" (click)="drawerOpen.set(false)" aria-label="Close navigation menu"></button>
            <div class="relative z-10 w-72 max-w-[85vw] bg-[#080d18] border-r border-[#d4af37]/25 h-full flex flex-col shadow-2xl">
              <div class="p-4 border-b border-[#d4af37]/15 flex items-center justify-between">
                <app-brand-logo [size]="34" subtitle="মেসার্স সোহেল ERP" />
                <button type="button" (click)="drawerOpen.set(false)" class="text-slate-300 hover:text-white p-2 rounded-lg" aria-label="Close menu">
                  <mat-icon>close</mat-icon>
                </button>
              </div>
              <div class="p-3 border-b border-[#d4af37]/10">
                <label for="mobile-nav-search" class="sr-only">Search modules</label>
                <input
                  id="mobile-nav-search"
                  type="text"
                  [(ngModel)]="menuSearch"
                  placeholder="মডিউল খুঁজুন (Search module)..."
                  class="se-input py-2 text-xs" />
              </div>
              <nav class="flex-1 overflow-y-auto p-3 space-y-1">
                @for (item of filteredNavItems(); track item.id) {
                  <button
                    type="button"
                    (click)="selectTab(item.id)"
                    class="w-full min-h-[44px] flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap"
                    [class]="activeTab() === item.id ? 'bg-[#d4af37]/18 text-[#f4dc82] border border-[#d4af37]/40' : 'text-slate-300 hover:bg-[#131c30] border border-transparent'">
                    <span class="flex items-center gap-3 min-w-0">
                      <mat-icon class="!text-lg shrink-0">{{ item.icon }}</mat-icon>
                      <span class="truncate">{{ data.isBn() ? item.bnLabel : item.label }}</span>
                    </span>
                    @if (navBadgeCount(item.id); as count) {
                      <span
                        class="min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-extrabold inline-flex items-center justify-center shrink-0 tabular-nums"
                        [class]="navBadgeClass(item.id)">
                        {{ count }}
                      </span>
                    } @else {
                      <span class="text-[11px] opacity-70 font-normal">{{ data.isBn() ? item.label : item.bnLabel }}</span>
                    }
                  </button>
                }
              </nav>
              <div class="p-3 border-t border-[#d4af37]/15 space-y-2 bg-[#060a13]">
                <div class="px-2">
                  <p class="text-xs font-bold text-slate-100 truncate">{{ fb.profile()?.displayName }}</p>
                  <p class="text-[10px] text-[#f4dc82]">{{ fb.getRoleLabel(fb.currentRole()) }}</p>
                </div>
                <app-pwa-install-button />
                <button type="button" (click)="goToCard()" class="w-full min-h-[42px] se-btn-secondary text-xs py-2">
                  <mat-icon class="!text-base text-[#f4dc82]">badge</mat-icon>
                  <span>ডিজিটাল বিজনেস কার্ড</span>
                </button>
                <div class="flex gap-2">
                  <button type="button" (click)="goToPublicSite()" class="flex-1 min-h-[44px] se-btn-secondary text-xs py-2">Public Site</button>
                  <button type="button" (click)="fb.logout()" class="flex-1 min-h-[44px] se-btn-danger text-xs py-2">Sign Out</button>
                </div>
              </div>
            </div>
          </div>
        }

        <!-- Main Workspace Column -->
        <div class="flex-1 min-w-0 flex flex-col min-h-screen">
          <app-pwa-status />
          <header class="sticky top-0 z-30 h-14 bg-[#080d18]/95 backdrop-blur-md border-b border-[#d4af37]/15 px-3 sm:px-6 flex items-center justify-between gap-3">
            <div class="flex items-center gap-2 min-w-0">
              <button type="button" (click)="drawerOpen.set(true)" class="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#f4dc82] hover:bg-[#131c30]" aria-label="Open menu">
                <mat-icon>menu</mat-icon>
              </button>
              <div class="min-w-0">
                <h1 class="text-sm sm:text-base font-bold text-slate-100 truncate leading-tight">{{ data.isBn() ? currentTab().bnLabel : currentTab().label }}</h1>
                <p class="text-[10px] text-[#f4dc82]/85 leading-none sm:hidden">{{ data.isBn() ? currentTab().label : currentTab().bnLabel }}</p>
              </div>
            </div>
            <div class="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                (click)="themeSvc.toggle()"
                class="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-xl border border-[#d4af37]/30 bg-[#050811] text-[#f4dc82] hover:bg-[#131c30] transition-colors"
                [attr.aria-label]="themeSvc.theme() === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'"
                [title]="themeSvc.theme() === 'dark' ? 'Light Mode' : 'Dark Mode'">
                <mat-icon class="!text-base">{{ themeSvc.theme() === 'dark' ? 'light_mode' : 'dark_mode' }}</mat-icon>
              </button>
              <div class="inline-flex rounded-xl border border-[#d4af37]/30 bg-[#050811] p-0.5 text-[11px] font-bold" role="group" aria-label="Admin language">
                <button
                  type="button"
                  (click)="data.setAdminLang('bn')"
                  class="px-2 sm:px-2.5 py-1 rounded-lg transition-colors"
                  [class]="data.isBn() ? 'bg-[#d4af37] text-[#050811]' : 'text-slate-300 hover:text-white'">
                  বাংলা
                </button>
                <button
                  type="button"
                  (click)="data.setAdminLang('en')"
                  class="px-2 sm:px-2.5 py-1 rounded-lg transition-colors"
                  [class]="!data.isBn() ? 'bg-[#d4af37] text-[#050811]' : 'text-slate-300 hover:text-white'">
                  EN
                </button>
              </div>
              <button
                type="button"
                (click)="selectTab('ai')"
                class="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl px-2.5 sm:px-3 py-1.5 text-[11px] font-bold bg-[#d4af37]/15 border border-[#d4af37]/40 text-[#f4dc82] hover:bg-[#d4af37]/25 transition-colors">
                <mat-icon class="!text-base">mic</mat-icon>
                <span class="hidden sm:inline">{{ data.isBn() ? 'আশা ভয়েস AI' : 'Asha Voice AI' }}</span>
              </button>
              <button
                type="button"
                (click)="data.refreshAll()"
                [disabled]="data.loading()"
                class="se-btn-secondary min-h-[38px] text-[11px] py-1.5 px-2.5 sm:px-3"
                aria-label="Sync Firestore data">
                <mat-icon class="!text-base" [class.animate-spin]="data.loading()">sync</mat-icon>
                <span class="hidden sm:inline">{{ data.isBn() ? 'সিঙ্ক' : 'Sync' }}</span>
              </button>
            </div>
          </header>

          <main class="flex-1 p-3 sm:p-6 pb-24 lg:pb-8 max-w-7xl w-full mx-auto">
            @switch (activeTab()) {
              @case ('overview') { <app-erp-overview (navigate)="selectTab($event)" /> }
              @case ('projects') { <app-erp-projects (openDoc)="activeDoc.set($event)" /> }
              @case ('checklist') { <app-erp-checklist (openDoc)="activeDoc.set($event)" (navigate)="selectTab($event)" /> }
              @case ('customers') { <app-erp-customers (createQuote)="startQuoteForCustomer($event)" /> }
              @case ('contractors') { <app-erp-contractors /> }
              @case ('workers') { <app-erp-workers /> }
              @case ('attendance') { <app-erp-attendance (openDoc)="activeDoc.set($event)" /> }
              @case ('quotations') {
                <app-erp-quotations
                  [preselectedCustomer]="selectedCustomerForQuote()"
                  (clearPreselected)="selectedCustomerForQuote.set(null)"
                  (openDoc)="activeDoc.set($event)" />
              }
              @case ('calculator') { <app-advanced-calculator /> }
              @case ('materials') { <app-erp-materials (openDoc)="activeDoc.set($event)" /> }
              @case ('accounts') { <app-erp-accounts (openDoc)="activeDoc.set($event)" /> }
              @case ('documents') { <app-erp-documents (openDoc)="activeDoc.set($event)" /> }
              @case ('ai') { <app-erp-ai (openDoc)="activeDoc.set($event)" /> }
              @case ('reports') { <app-erp-reports (openDoc)="activeDoc.set($event)" /> }
              @case ('settings') { <app-erp-settings /> }
              @default { <app-erp-overview (navigate)="selectTab($event)" /> }
            }
          </main>

          <!-- Thumb-Friendly Mobile Bottom Navigation Bar -->
          <nav class="lg:hidden fixed bottom-0 inset-x-0 z-30 h-[66px] bg-[#080d18]/98 backdrop-blur-md border-t border-[#d4af37]/20 grid grid-cols-5 px-1 pb-1" aria-label="Quick mobile navigation">
            @for (item of bottomNav; track item.id) {
              <button
                type="button"
                (click)="item.id === 'menu' ? drawerOpen.set(true) : selectTab(item.id)"
                class="relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold rounded-xl transition-colors"
                [class]="activeTab() === item.id ? 'text-[#f4dc82] bg-[#d4af37]/10' : 'text-slate-400 active:bg-[#131c30]'">
                <mat-icon class="!text-xl">{{ item.icon }}</mat-icon>
                @if (item.id === 'menu' && totalAlertsCount() > 0) {
                  <span class="absolute top-1.5 right-3 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-extrabold inline-flex items-center justify-center">
                    {{ totalAlertsCount() }}
                  </span>
                } @else if (navBadgeCount(item.id); as count) {
                  <span class="absolute top-1.5 right-3 min-w-[16px] h-4 px-1 rounded-full bg-[#d4af37] text-[#050811] text-[9px] font-extrabold inline-flex items-center justify-center">
                    {{ count }}
                  </span>
                }
                <span class="truncate max-w-full leading-tight">{{ data.isBn() ? item.label : item.bnLabel }}</span>
              </button>
            }
          </nav>
        </div>
      </div>
    }

    @if (activeDoc(); as docPayload) {
      <app-document-engine [doc]="docPayload" (closed)="activeDoc.set(null)" />
    }
  `,
})
export class DashboardComponent {
  private readonly router = inject(Router);
  protected readonly fb = inject(FirebaseService);
  protected readonly data = inject(ErpDataService);
  protected readonly notify = inject(NotificationService);
  protected readonly themeSvc = inject(ThemeService);

  readonly activeTab = signal<string>('overview');
  readonly drawerOpen = signal<boolean>(false);
  readonly activeDoc = signal<A4DocumentPayload | null>(null);
  readonly selectedCustomerForQuote = signal<ErpCustomer | null>(null);
  protected menuSearch = '';

  protected readonly navItems: NavItem[] = [
    { id: 'overview', label: 'Overview', bnLabel: 'ড্যাশবোর্ড', icon: 'dashboard' },
    { id: 'projects', label: 'Projects', bnLabel: 'সাইটসমূহ', icon: 'engineering' },
    { id: 'checklist', label: 'Sanitary Checklist', bnLabel: 'চেকলিস্ট', icon: 'checklist' },
    { id: 'customers', label: 'Customers CRM', bnLabel: 'গ্রাহক তালিকা', icon: 'groups' },
    { id: 'quotations', label: 'Quotations', bnLabel: 'কোটেশন', icon: 'request_quote' },
    { id: 'calculator', label: 'Cost Calculator', bnLabel: 'খরচ ক্যালকুলেটর', icon: 'calculate' },
    { id: 'attendance', label: 'Attendance', bnLabel: 'হাজিরা', icon: 'fact_check' },
    { id: 'workers', label: 'Workers', bnLabel: 'কর্মচারী', icon: 'badge' },
    { id: 'contractors', label: 'Contractors', bnLabel: 'ঠিকাদার', icon: 'handshake' },
    { id: 'materials', label: 'Materials', bnLabel: 'মালামাল', icon: 'inventory_2' },
    { id: 'accounts', label: 'Accounts', bnLabel: 'হিসাব', icon: 'account_balance_wallet' },
    { id: 'documents', label: 'A4 Documents', bnLabel: 'ডকুমেন্ট', icon: 'description' },
    { id: 'ai', label: 'Asha Voice AI', bnLabel: 'আশা ভয়েস AI', icon: 'mic' },
    { id: 'reports', label: 'Reports', bnLabel: 'রিপোর্ট', icon: 'assessment' },
    { id: 'settings', label: 'Settings', bnLabel: 'সেটিংস', icon: 'settings' },
  ];

  protected readonly bottomNav: NavItem[] = [
    { id: 'overview', label: 'হোম', bnLabel: 'Home', icon: 'dashboard' },
    { id: 'projects', label: 'সাইট', bnLabel: 'Sites', icon: 'engineering' },
    { id: 'quotations', label: 'কোটেশন', bnLabel: 'Quotes', icon: 'request_quote' },
    { id: 'ai', label: 'আশা AI', bnLabel: 'Asha AI', icon: 'mic' },
    { id: 'menu', label: 'মেনু', bnLabel: 'Menu', icon: 'apps' },
  ];

  protected readonly roleVisibleNavItems = computed(() => {
    if (this.fb.isAdmin() || this.fb.currentRole() === 'manager') return this.navItems;
    const role = this.fb.currentRole();
    if (role === 'worker') {
      return this.navItems.filter((i) => ['overview', 'projects', 'checklist', 'materials', 'ai', 'settings'].includes(i.id));
    }
    if (role === 'supervisor') {
      return this.navItems.filter((i) => !['accounts', 'reports'].includes(i.id));
    }
    return this.navItems;
  });

  protected readonly filteredNavItems = computed(() => {
    const base = this.roleVisibleNavItems();
    const q = this.menuSearch.trim().toLowerCase();
    if (!q) return base;
    return base.filter((i) => `${i.label} ${i.bnLabel}`.toLowerCase().includes(q));
  });

  protected readonly currentTab = computed(() => this.navItems.find((i) => i.id === this.activeTab()) || this.navItems[0]);
  protected readonly totalAlertsCount = computed(() => this.data.pendingRequestsCount() + this.data.lowStockMaterials().length);

  navBadgeCount(tabId: string): number {
    if (tabId === 'settings') return this.data.pendingRequestsCount();
    if (tabId === 'materials') return this.data.lowStockMaterials().length;
    if (tabId === 'quotations') return this.data.draftQuotationsCount();
    return 0;
  }

  navBadgeClass(tabId: string): string {
    if (tabId === 'settings') return 'bg-rose-500/90 text-white';
    if (tabId === 'materials') return 'bg-amber-400 text-[#050811]';
    return 'bg-[#d4af37]/25 border border-[#d4af37]/50 text-[#f4dc82]';
  }

  selectTab(id: string) {
    this.activeTab.set(id);
    this.drawerOpen.set(false);
    this.menuSearch = '';
  }

  startQuoteForCustomer(cust: ErpCustomer) {
    this.selectedCustomerForQuote.set(cust);
    this.selectTab('quotations');
  }

  goToPublicSite() {
    this.drawerOpen.set(false);
    this.router.navigateByUrl('/');
  }

  goToCard() {
    this.drawerOpen.set(false);
    this.router.navigateByUrl('/card');
  }

  goToPortal() {
    this.drawerOpen.set(false);
    this.router.navigateByUrl('/portal');
  }
}
