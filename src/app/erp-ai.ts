import { ChangeDetectionStrategy, Component, inject, signal, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ErpDataService } from './erp-data.service';
import { FirebaseService } from './firebase.service';
import { NotificationService } from './notification.service';

interface ChatMessage { role: 'user' | 'assistant'; text: string; time: string; }

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  onresult: ((ev: { results: Record<number, Record<number, { transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-erp-ai',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="space-y-4 max-w-4xl mx-auto">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-xl font-extrabold text-slate-100">AI Voice &amp; ERP Assistant</h2>
          <p class="text-xs text-slate-400">Grounded strictly in your live Firestore records · Role: {{ fb.getRoleLabel(fb.currentRole()) }}</p>
        </div>
        <div class="flex items-center gap-2">
          <button type="button" (click)="lang.set('bn')" [class]="lang() === 'bn' ? 'se-btn-primary text-xs py-1.5 px-3' : 'se-btn-secondary text-xs py-1.5 px-3'">বাংলা</button>
          <button type="button" (click)="lang.set('en')" [class]="lang() === 'en' ? 'se-btn-primary text-xs py-1.5 px-3' : 'se-btn-secondary text-xs py-1.5 px-3'">English</button>
          <button type="button" (click)="autoSpeak.set(!autoSpeak())" class="se-btn-secondary text-xs py-1.5 px-3">
            <mat-icon class="!text-base" [class]="autoSpeak() ? 'text-[#e28fa6]' : 'text-slate-500'">{{ autoSpeak() ? 'volume_up' : 'volume_off' }}</mat-icon>
            <span>TTS</span>
          </button>
        </div>
      </div>

      <div class="se-card p-4 min-h-[340px] max-h-[50vh] overflow-y-auto space-y-3">
        @for (m of messages(); track $index) {
          <div class="flex" [class]="m.role === 'user' ? 'justify-end' : 'justify-start'">
            <div class="max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed"
              [class]="m.role === 'user' ? 'bg-[#8f344e]/25 border border-[#c96c86]/35 text-slate-100' : 'bg-[#0b1426] border border-slate-400/15 text-slate-200'">
              <p class="whitespace-pre-wrap">{{ m.text }}</p>
              <p class="text-[10px] text-slate-500 mt-1 font-mono">{{ m.time }}</p>
            </div>
          </div>
        }
        @if (busy()) {
          <div class="text-xs text-[#e28fa6] flex items-center gap-2"><mat-icon class="!text-base animate-spin">autorenew</mat-icon><span>Analyzing live ERP data...</span></div>
        }
      </div>

      <div class="flex flex-wrap gap-2">
        @for (q of quickPrompts; track q) {
          <button type="button" (click)="send(q)" [disabled]="busy()" class="text-[11px] px-3 py-1.5 rounded-xl bg-[#0b1426] hover:bg-[#15243c] border border-slate-400/15 text-slate-300">{{ q }}</button>
        }
      </div>

      <div class="se-card p-3 flex items-center gap-2">
        <button type="button" (click)="toggleMic()" [class]="listening() ? 'se-btn-danger py-2.5 px-3' : 'se-btn-secondary py-2.5 px-3'" [attr.aria-label]="listening() ? 'Stop voice input' : 'Start voice input'">
          <mat-icon class="!text-lg">{{ listening() ? 'mic_off' : 'mic' }}</mat-icon>
        </button>
        <label for="ai-prompt" class="sr-only">Ask AI assistant</label>
        <input id="ai-prompt" type="text" [(ngModel)]="promptText" (keyup.enter)="send()" [placeholder]="lang() === 'bn' ? 'বাংলা বা ইংরেজিতে জিজ্ঞেস করুন...' : 'Ask about projects, stock, workers, or finance...'" class="se-input flex-1" />
        <button type="button" (click)="send()" [disabled]="busy() || !promptText.trim()" class="se-btn-primary py-2.5 px-4">Send</button>
      </div>
    </div>
  `,
})
export class ErpAiComponent {
  private readonly platformId = inject(PLATFORM_ID);
  protected readonly data = inject(ErpDataService);
  protected readonly fb = inject(FirebaseService);
  private readonly notify = inject(NotificationService);

  readonly lang = signal<'bn' | 'en'>('bn');
  readonly autoSpeak = signal(true);
  readonly busy = signal(false);
  readonly listening = signal(false);
  protected promptText = '';
  private recognition: BrowserSpeechRecognition | null = null;

  readonly messages = signal<ChatMessage[]>([
    {
      role: 'assistant',
      text: 'আসসালামু আলাইকুম! আমি SOHEL ENTERPRISE-এর ERP সহকারী। আপনার লাইভ প্রজেক্ট, স্টক, কর্মচারী, হাজিরা ও হিসাবের তথ্য থেকে সাহায্য করতে পারি। কী জানতে চান?',
      time: new Date().toLocaleTimeString(),
    },
  ]);

  protected readonly quickPrompts = [
    'চলমান প্রজেক্টগুলোর অবস্থা কী?',
    'কোন মালামালের স্টক কম আছে?',
    'Summarize active workers & pending payroll',
    'Financial cashflow summary',
  ];

  private buildRoleScopedContext(): string {
    const base = {
      company: this.data.settings().companyName,
      role: this.fb.currentRole(),
      projects: this.data.projects().map((p) => ({ code: p.code, name: p.name, status: p.status, progress: p.progressPercent, location: p.location, budget: p.budget, spent: p.spentAmount })),
      lowStock: this.data.lowStockMaterials().map((m) => ({ name: m.name, qty: m.stockQty, min: m.minThreshold, unit: m.unit })),
      materialsCount: this.data.materials().length,
      stockValuation: this.data.totalStockValuation(),
    };
    if (this.fb.isStaff()) {
      Object.assign(base, {
        workersCount: this.data.workers().length,
        contractorsCount: this.data.contractors().length,
        quotationsCount: this.data.quotations().length,
        pendingServiceRequests: this.data.pendingRequestsCount(),
      });
    }
    if (this.fb.canViewFinance()) {
      Object.assign(base, {
        totalIncome: this.data.totalIncome(),
        totalExpenses: this.data.totalExpenses(),
        netCashflow: this.data.netCashflow(),
        pendingPayroll: this.data.totalPendingPayroll(),
      });
    }
    return JSON.stringify(base);
  }

  async send(preset?: string) {
    const text = (preset ?? this.promptText).trim();
    if (!text || this.busy()) return;
    this.promptText = '';
    this.messages.update((prev) => [...prev, { role: 'user', text, time: new Date().toLocaleTimeString() }]);
    this.busy.set(true);
    try {
      const resp = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: text, context: this.buildRoleScopedContext(), role: this.fb.currentRole(), language: this.lang() }),
      });
      const json = (await resp.json()) as { text?: string; error?: string };
      if (!resp.ok) throw new Error(json.error || 'AI service error');
      const reply = json.text || 'কোনো উত্তর পাওয়া যায়নি।';
      this.messages.update((prev) => [...prev, { role: 'assistant', text: reply, time: new Date().toLocaleTimeString() }]);
      if (this.autoSpeak()) this.speak(reply);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI request failed';
      this.messages.update((prev) => [...prev, { role: 'assistant', text: `Error: ${msg}`, time: new Date().toLocaleTimeString() }]);
    } finally {
      this.busy.set(false);
    }
  }

  private async speak(text: string) {
    if (!isPlatformBrowser(this.platformId)) return;
    try {
      const resp = await fetch('/api/ai/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: text.slice(0, 800), language: this.lang() }),
      });
      if (!resp.ok) return;
      const json = (await resp.json()) as { audioData?: string; mimeType?: string };
      if (json.audioData) {
        const audio = new Audio(`data:${json.mimeType || 'audio/wav'};base64,${json.audioData}`);
        await audio.play().catch(() => { /* autoplay blocked */ });
      }
    } catch { /* silent fallback */ }
  }

  toggleMic() {
    if (!isPlatformBrowser(this.platformId)) return;
    if (this.listening() && this.recognition) { this.recognition.stop(); this.listening.set(false); return; }
    const win = window as unknown as { SpeechRecognition?: new () => BrowserSpeechRecognition; webkitSpeechRecognition?: new () => BrowserSpeechRecognition };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) { this.notify.warning('Voice input is not supported in this browser.'); return; }
    const rec = new Ctor();
    rec.lang = this.lang() === 'en' ? 'en-US' : 'bn-BD';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (ev) => {
      const transcript = ev.results?.[0]?.[0]?.transcript;
      if (transcript) { this.promptText = transcript; this.send(transcript); }
    };
    rec.onerror = () => { this.listening.set(false); };
    rec.onend = () => { this.listening.set(false); };
    this.recognition = rec;
    this.listening.set(true);
    rec.start();
  }
}
