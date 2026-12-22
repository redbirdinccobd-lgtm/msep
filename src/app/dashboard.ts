import { ChangeDetectionStrategy, Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { FirebaseService } from './firebase.service';
import { ErpDataService } from './erp-data.service';
import { NotificationService } from './notification.service';
import { BrandLogoComponent } from './brand-logo';
import { AuthComponent } from './auth';
import { A4DocumentPayload, DocumentEngineComponent } from './document-engine';
import { ErpOverviewComponent } from './erp-overview';
import { ErpProjectsComponent } from './erp-projects';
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

interface NavItem { id: string; label: string; icon: string; }

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule, MatIconModule, BrandLogoComponent, AuthComponent, DocumentEngineComponent,
    ErpOverviewComponent, ErpProjectsComponent, ErpContractorsComponent, ErpWorkersComponent,
    ErpAttendanceComponent, ErpQuotationsComponent, ErpMaterialsComponent, ErpAccountsComponent,
    ErpDocumentsComponent, ErpAiComponent, ErpReportsComponent, ErpSettingsComponent,
  ],
  template: `
    <div class="fixed top-4 right-4 z-[700] flex flex-col gap-2 max-w-xs w-full pointer-events-none">
      @for (n of notify.notifications(); track n.id) {
        <div
          class="pointer-events-auto rounded-xl border px-3.5 py-2.5 text-xs font-semibold shadow-xl flex items-center justify-between gap-2"
          [class]="n.type === 'error' ? 'bg-rose-950/95 border-rose-500/40 text-rose-100' : n.type === 'warning' ? 'bg-amber-950/95 border-amber-500/40 text-amber-100' : 'bg-[#101b2e]/95 border-[#c96c86]/45 text-slate-100'">
          <span>{{ n.message }}</span>
          <button type="button" (click)="notify.remove(n.id)" class="opacity-70 hover:opacity-100" aria-label="Dismiss notification">
            <mat-icon class="!text-sm">close</mat-icon>
          </button>
        </div>
      }
    </div>

    @if (!fb.authReady()) {
      <div class="min-h-screen text-slate-300 flex items-center justify-center">
        <div class="flex items-center gap-3 text-sm">
          <mat-icon class="animate-spin text-[#e28fa6]">autorenew</mat-icon>
          <span>Initializing SOHEL ENTERPRISE Admin ERP...</span>
        </div>
      </div>
    } @else if (!fb.isSignedIn() || !fb.isActive()) {
      <app-auth (authenticated)="activeTab.set('overview')" (backToPublic)="goToPublicSite()" />
    } @else {
      <div class="min-h-screen text-slate-200 flex">
        <aside class="hidden lg:flex lg:flex-col lg:w-64 shrink-0 border-r border-slate-400/12 bg-[#0c1627] sticky top-0 h-screen">
          <div class="p-4 border-b border-slate-400/12">
            <app-brand-logo [size]="38" subtitle="Private Admin ERP" />
          </div>
          <nav class="flex-1 overflow-y-auto p-3 space-y-1" aria-label="Admin ERP navigation">
            @for (item of navItems; track item.id) {
              <button
                type="button"
                (click)="selectTab(item.id)"
                class="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap"
                [class]="activeTab() === item.id ? 'bg-[#8f344e]/25 text-[#f2b3c4] border border-[#c96c86]/40' : 'text-slate-400 hover:text-slate-100 hover:bg-[#15243c] border border-transparent'">
                <mat-icon class="!text-lg">{{ item.icon }}</mat-icon>
                <span>{{ item.label }}</span>
              </button>
            }
          </nav>
          <div class="p-3 border-t border-slate-400/12 space-y-2">
            <div class="px-2 py-1">
              <p class="text-xs font-bold text-slate-200 truncate">{{ fb.profile()?.displayName }}</p>
              <p class="text-[10px] text-[#e28fa6] font-semibold">{{ fb.getRoleLabel(fb.currentRole()) }}</p>
            </div>
            <div class="flex gap-2">
              <button type="button" (click)="goToPublicSite()" class="flex-1 se-btn-secondary text-[11px] py-1.5 px-2">Public Site</button>
              <button type="button" (click)="fb.logout()" class="flex-1 se-btn-danger text-[11px] py-1.5 px-2">Sign Out</button>
            </div>
          </div>
        </aside>

        @if (drawerOpen()) {
          <div class="fixed inset-0 z-[300] lg:hidden flex">
            <button type="button" class="fixed inset-0 bg-slate-950/80" (click)="drawerOpen.set(false)" aria-label="Close navigation menu"></button>
            <div class="relative z-10 w-64 max-w-[82vw] bg-[#0c1627] border-r border-slate-400/15 h-full flex flex-col">
              <div class="p-4 border-b border-slate-400/12 flex items-center justify-between">
                <app-brand-logo [size]="32" subtitle="Admin ERP" />
                <button type="button" (click)="drawerOpen.set(false)" class="text-slate-400" aria-label="Close menu"><mat-icon>close</mat-icon></button>
              </div>
              <nav class="flex-1 overflow-y-auto p-3 space-y-1">
                @for (item of navItems; track item.id) {
                  <button
                    type="button"
                    (click)="selectTab(item.id)"
                    class="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap"
                    [class]="activeTab() === item.id ? 'bg-[#8f344e]/25 text-[#f2b3c4] border border-[#c96c86]/40' : 'text-slate-300 hover:bg-[#15243c] border border-transparent'">
                    <mat-icon class="!text-lg">{{ item.icon }}</mat-icon>
                    <span>{{ item.label }}</span>
                  </button>
                }
              </nav>
              <div class="p-3 border-t border-slate-400/12 flex gap-2">
                <button type="button" (click)="goToPublicSite()" class="flex-1 se-btn-secondary text-xs py-2">Public Site</button>
                <button type="button" (click)="fb.logout()" class="flex-1 se-btn-danger text-xs py-2">Sign Out</button>
              </div>
            </div>
          </div>
        }

        <div class="flex-1 min-w-0 flex flex-col min-h-screen">
          <header class="sticky top-0 z-30 h-14 bg-[#0c1627]/95 backdrop-blur border-b border-slate-400/12 px-3 sm:px-6 flex items-center justify-between gap-3">
            <div class="flex items-center gap-2.5 min-w-0">
              <button type="button" (click)="drawerOpen.set(true)" class="lg:hidden p-1.5 rounded-lg text-slate-300 hover:bg-[#15243c]" aria-label="Open menu">
                <mat-icon>menu</mat-icon>
              </button>
              <h1 class="text-sm sm:text-base font-bold text-slate-100 truncate">{{ currentTabLabel() }}</h1>
            </div>
            <div class="flex items-center gap-2">
              <button type="button" (click)="data.refreshAll()" [disabled]="data.loading()" class="se-btn-secondary text-[11px] py-1.5 px-3">
                <mat-icon class="!text-base" [class.animate-spin]="data.loading()">sync</mat-icon>
                <span class="hidden sm:inline">Sync</span>
              </button>
            </div>
          </header>

          <main class="flex-1 p-3 sm:p-6 pb-24 lg:pb-8 max-w-7xl w-full mx-auto">
            @switch (activeTab()) {
              @case ('overview') { <app-erp-overview (navigate)="selectTab($event)" /> }
              @case ('projects') { <app-erp-projects (openDoc)="activeDoc.set($event)" /> }
              @case ('contractors') { <app-erp-contractors /> }
              @case ('workers') { <app-erp-workers /> }
              @case ('attendance') { <app-erp-attendance (openDoc)="activeDoc.set($event)" /> }
              @case ('quotations') { <app-erp-quotations (openDoc)="activeDoc.set($event)" /> }
              @case ('materials') { <app-erp-materials (openDoc)="activeDoc.set($event)" /> }
              @case ('accounts') { <app-erp-accounts (openDoc)="activeDoc.set($event)" /> }
              @case ('documents') { <app-erp-documents (openDoc)="activeDoc.set($event)" /> }
              @case ('ai') { <app-erp-ai /> }
              @case ('reports') { <app-erp-reports /> }
              @case ('settings') { <app-erp-settings /> }
              @default { <app-erp-overview (navigate)="selectTab($event)" /> }
            }
          </main>

          <nav class="lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-[#0c1627]/95 backdrop-blur border-t border-slate-400/15 grid grid-cols-5 px-1" aria-label="Quick mobile navigation">
            @for (item of bottomNav; track item.id) {
              <button
                type="button"
                (click)="selectTab(item.id)"
                class="flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold"
                [class]="activeTab() === item.id ? 'text-[#e28fa6]' : 'text-slate-400'">
                <mat-icon class="!text-xl">{{ item.icon }}</mat-icon>
                <span class="truncate max-w-full">{{ item.label }}</span>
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

  readonly activeTab = signal<string>('overview');
  readonly drawerOpen = signal<boolean>(false);
  readonly activeDoc = signal<A4DocumentPayload | null>(null);

  protected readonly navItems: NavItem[] = [
    { id: 'overview', label: 'Overview', icon: 'dashboard' },
    { id: 'projects', label: 'Projects', icon: 'engineering' },
    { id: 'contractors', label: 'Contractors', icon: 'handshake' },
    { id: 'workers', label: 'Workers', icon: 'badge' },
    { id: 'attendance', label: 'Attendance', icon: 'fact_check' },
    { id: 'quotations', label: 'Quotations', icon: 'request_quote' },
    { id: 'materials', label: 'Materials', icon: 'inventory_2' },
    { id: 'accounts', label: 'Accounts', icon: 'account_balance_wallet' },
    { id: 'documents', label: 'Documents', icon: 'description' },
    { id: 'ai', label: 'AI Assistant', icon: 'mic' },
    { id: 'reports', label: 'Reports', icon: 'assessment' },
    { id: 'settings', label: 'Settings', icon: 'settings' },
  ];

  protected readonly bottomNav: NavItem[] = [
    { id: 'overview', label: 'Home', icon: 'dashboard' },
    { id: 'projects', label: 'Sites', icon: 'engineering' },
    { id: 'quotations', label: 'Quotes', icon: 'request_quote' },
    { id: 'materials', label: 'Stock', icon: 'inventory_2' },
    { id: 'ai', label: 'AI', icon: 'mic' },
  ];

  protected readonly currentTabLabel = computed(() => this.navItems.find((i) => i.id === this.activeTab())?.label || 'Overview');

  selectTab(id: string) {
    this.activeTab.set(id);
    this.drawerOpen.set(false);
  }

  goToPublicSite() {
    this.drawerOpen.set(false);
    this.router.navigateByUrl('/');
  }
}
