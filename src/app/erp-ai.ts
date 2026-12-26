import { ChangeDetectionStrategy, Component, inject, output, signal, OnDestroy, computed, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { calculateQuotationTotals, ErpDataService, ErpQuotation, QuotationLineItem } from './erp-data.service';
import { FirebaseService } from './firebase.service';
import { NotificationService } from './notification.service';
import { VoiceAssistantSettings, VoiceSettingsService } from './voice-settings.service';
import { VoiceControlPanelComponent } from './voice-control-panel';
import { A4DocumentPayload } from './document-engine';
import { PLUMBING_MASTER_CATALOG, CatalogItem } from './plumbing-catalog';

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  time: string;
  source?: 'live' | 'text';
}

interface LiveTaskItem {
  id: string;
  title: string;
  priority: 'normal' | 'urgent';
  done: boolean;
}

interface LiveToolCall {
  id: string;
  name: string;
  args: Record<string, unknown>;
}

type LiveStatus = 'idle' | 'connecting' | 'listening' | 'speaking';

function float32ToPcm16Base64(input: Float32Array): string {
  const pcm = new Int16Array(input.length);
  for (let i = 0; i < input.length; i++) {
    const s = Math.max(-1, Math.min(1, input[i]));
    pcm[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  const bytes = new Uint8Array(pcm.buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64Pcm16ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const count = Math.floor(bytes.byteLength / 2);
  const out = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    out[i] = view.getInt16(i * 2, true) / 32768;
  }
  return out;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-erp-ai',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, VoiceControlPanelComponent],
  template: `
    <div class="space-y-4 max-w-7xl mx-auto">
      <!-- Top Header & Sub-tab Switcher -->
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-lg sm:text-xl font-extrabold text-slate-50 flex items-center gap-2">
            <span class="se-gold-text">{{ cfg().assistantName }}</span>
            <span class="text-slate-300 font-semibold text-sm sm:text-base">· লাইভ কলিং ভয়েস এজেন্ট</span>
          </h2>
          <p class="text-xs text-slate-400">
            সোহেল ভাইয়ের স্মার্ট সহকারী · রিয়েল-টাইম কথা বলেই কোটেশন, ইনভয়েস ও কাজের লিস্ট তৈরি করুন
          </p>
        </div>
        <div class="inline-flex rounded-xl bg-[#060d1e] border border-[#eab93f]/30 p-1">
          <button
            type="button"
            (click)="activeView.set('call')"
            class="min-h-[36px] px-3.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
            [class]="activeView() === 'call' ? 'bg-[#eab93f] text-[#040814]' : 'text-slate-300 hover:text-white'">
            <mat-icon class="!text-base">call</mat-icon>
            <span>কলিং ও চার্ট</span>
          </button>
          <button
            type="button"
            (click)="activeView.set('panel')"
            class="min-h-[36px] px-3.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
            [class]="activeView() === 'panel' ? 'bg-[#eab93f] text-[#040814]' : 'text-slate-300 hover:text-white'">
            <mat-icon class="!text-base">tune</mat-icon>
            <span>কন্ট্রোল প্যানেল</span>
          </button>
        </div>
      </div>

      @if (activeView() === 'panel') {
        <app-voice-control-panel
          (saved)="onSettingsSaved($event)"
          (liveAudioChanged)="onLiveAudioPreview($event)" />
      } @else {
        <!-- Split ChatGPT-Style Voice Calling Orb + Live Interactive Tick-Mark Chart -->
        <div class="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          <!-- LEFT COLUMN: ChatGPT Voice Mode Calling Stage -->
          <div class="xl:col-span-5 se-card p-5 sm:p-6 bg-gradient-to-b from-[#0b1833] via-[#071024] to-[#050a18] border-[#eab93f]/35 space-y-5 relative overflow-hidden">
            <div class="absolute -top-24 -left-24 w-64 h-64 rounded-full bg-blue-600/15 blur-3xl pointer-events-none"></div>
            <div class="absolute -bottom-24 -right-24 w-64 h-64 rounded-full bg-amber-400/12 blur-3xl pointer-events-none"></div>

            <!-- Live Status & Timer -->
            <div class="relative z-10 flex items-center justify-between text-xs">
              <span class="font-bold text-[#fde588] flex items-center gap-1.5">
                <mat-icon class="!text-base text-[#eab93f]">auto_awesome</mat-icon>
                <span>{{ cfg().assistantName }} AI Voice</span>
              </span>
              @if (liveStatus() !== 'idle') {
                <span class="font-mono font-bold text-emerald-300 tabular-nums px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/35">
                  {{ callTimerLabel() }}
                </span>
              } @else {
                <span class="text-[11px] text-slate-400">{{ cfg().voiceName }} · বাংলা</span>
              }
            </div>

            <!-- Glowing Liquid Orb (ChatGPT Voice Mode Style) -->
            <div class="relative z-10 flex flex-col items-center justify-center py-4">
              <div
                class="relative w-44 h-44 sm:w-48 sm:h-48 rounded-full flex items-center justify-center transition-transform duration-150"
                [style.transform]="'scale(' + orbScale() + ')'">
                <!-- Soft Outer Glow -->
                <div
                  class="absolute inset-0 rounded-full blur-2xl opacity-55 transition-opacity duration-300 se-orb-shell"
                  [class]="liveStatus() === 'speaking' ? 'se-orb-spin opacity-80' : liveStatus() === 'listening' ? 'se-orb-spin opacity-65' : 'opacity-30'">
                </div>
                <!-- Rotating Iridescent Rim -->
                <div
                  class="relative w-36 h-36 sm:w-40 sm:h-40 rounded-full p-[3px] shadow-2xl se-orb-shell"
                  [class]="liveStatus() === 'connecting' || liveStatus() === 'speaking' ? 'se-orb-spin' : liveStatus() === 'listening' ? 'se-orb-spin' : 'se-orb-breathe'">
                  <div class="w-full h-full rounded-full bg-gradient-to-br from-[#0e1f44] via-[#071229] to-[#040814] flex flex-col items-center justify-center p-3 text-center">
                    @if (liveStatus() === 'speaking') {
                      <div class="flex items-center justify-center gap-1 h-10" aria-hidden="true">
                        <span class="w-1.5 h-8 rounded-full bg-[#fde588] se-orb-wave" style="animation-delay: 0s;"></span>
                        <span class="w-1.5 h-10 rounded-full bg-amber-300 se-orb-wave" style="animation-delay: 0.12s;"></span>
                        <span class="w-1.5 h-9 rounded-full bg-teal-300 se-orb-wave" style="animation-delay: 0.24s;"></span>
                        <span class="w-1.5 h-10 rounded-full bg-[#fde588] se-orb-wave" style="animation-delay: 0.36s;"></span>
                        <span class="w-1.5 h-7 rounded-full bg-sky-300 se-orb-wave" style="animation-delay: 0.48s;"></span>
                      </div>
                    } @else if (liveStatus() === 'connecting') {
                      <mat-icon class="!text-5xl text-[#fde588] animate-spin">autorenew</mat-icon>
                    } @else if (liveStatus() === 'listening') {
                      <mat-icon class="!text-5xl" [class]="micMuted() ? 'text-amber-300' : 'text-emerald-300'">{{ micMuted() ? 'mic_off' : 'mic' }}</mat-icon>
                    } @else {
                      <mat-icon class="!text-5xl text-[#fde588]">record_voice_over</mat-icon>
                    }
                    <span class="text-[11px] font-bold text-slate-200 mt-1">{{ cfg().assistantName }}</span>
                  </div>
                </div>
              </div>

              <div class="text-center mt-4 space-y-1">
                <p class="text-sm sm:text-base font-extrabold text-slate-50">
                  @switch (liveStatus()) {
                    @case ('connecting') { আশা কল রিসিভ করছে... }
                    @case ('listening') { {{ micMuted() ? 'মাইক মিউট আছে' : 'সোহেল ভাই, বলুন শুনছি...' }} }
                    @case ('speaking') { আশা উত্তর দিচ্ছে... }
                    @default { আশার সাথে সরাসরি কল শুরু করুন }
                  }
                </p>
                <p class="text-[11px] text-slate-400 max-w-xs mx-auto">
                  @if (liveStatus() === 'idle') {
                    ফোনের মতো সরাসরি কথা বলেই কোটেশন, ইনভয়েস ও কাজের লিস্ট তৈরি করুন।
                  } @else {
                    অন-স্ক্রিন টুল সক্রিয় · বললেই চার্টে টিক ও দাম আপডেট হবে
                  }
                </p>
              </div>
            </div>

            <!-- Phone-Style Circular Action Controls -->
            <div class="relative z-10 flex items-center justify-center gap-4">
              @if (liveStatus() === 'idle') {
                <button
                  type="button"
                  (click)="activeView.set('panel')"
                  class="w-12 h-12 rounded-full bg-[#101e3c] border border-[#eab93f]/30 text-[#fde588] hover:bg-[#192f5c] flex items-center justify-center transition-colors"
                  aria-label="Voice settings">
                  <mat-icon>tune</mat-icon>
                </button>
                <button
                  type="button"
                  (click)="startLiveCall()"
                  class="h-14 px-7 rounded-full bg-gradient-to-r from-[#fde588] via-[#eab93f] to-[#c99214] text-[#040814] font-extrabold text-sm shadow-2xl shadow-[#eab93f]/35 hover:brightness-105 inline-flex items-center gap-2 transition-transform hover:scale-105">
                  <mat-icon class="!text-2xl">call</mat-icon>
                  <span>কল শুরু করুন</span>
                </button>
              } @else {
                <button
                  type="button"
                  (click)="toggleMute()"
                  class="w-13 h-13 rounded-full border flex items-center justify-center transition-colors"
                  [class]="micMuted() ? 'bg-amber-500/25 border-amber-400/60 text-amber-200' : 'bg-[#101e3c] border-[#eab93f]/30 text-slate-100 hover:bg-[#192f5c]'"
                  [attr.aria-label]="micMuted() ? 'Unmute microphone' : 'Mute microphone'">
                  <mat-icon class="!text-2xl">{{ micMuted() ? 'mic_off' : 'mic' }}</mat-icon>
                </button>
                <button
                  type="button"
                  (click)="stopLiveCall()"
                  class="w-16 h-16 rounded-full bg-rose-600 hover:bg-rose-500 text-white shadow-2xl shadow-rose-600/40 flex items-center justify-center transition-transform hover:scale-105"
                  aria-label="End live call">
                  <mat-icon class="!text-3xl">call_end</mat-icon>
                </button>
                <button
                  type="button"
                  (click)="showTranscript.set(!showTranscript())"
                  class="w-13 h-13 rounded-full bg-[#101e3c] border border-[#eab93f]/30 text-[#fde588] hover:bg-[#192f5c] flex items-center justify-center transition-colors"
                  aria-label="Toggle transcript">
                  <mat-icon class="!text-2xl">chat</mat-icon>
                </button>
              }
            </div>

            @if (liveError(); as err) {
              <div class="relative z-10 rounded-xl border border-rose-500/45 bg-rose-500/12 px-3.5 py-2 text-xs text-rose-200 flex items-center justify-between gap-2">
                <span>{{ err }}</span>
                <button type="button" (click)="liveError.set(null)" class="text-rose-200 hover:text-white" aria-label="Dismiss error"><mat-icon class="!text-sm">close</mat-icon></button>
              </div>
            }

            @if (lastActionNotice(); as notice) {
              <div class="relative z-10 rounded-xl border border-emerald-400/40 bg-emerald-500/12 px-3.5 py-2 text-xs text-emerald-200 flex items-center gap-2">
                <mat-icon class="!text-base text-emerald-300 shrink-0">check_circle</mat-icon>
                <span>{{ notice }}</span>
              </div>
            }

            <!-- Live Transcript Box -->
            @if (showTranscript()) {
              <div class="relative z-10 space-y-2.5 pt-2 border-t border-[#eab93f]/15">
                <div class="max-h-52 overflow-y-auto space-y-2 pr-1">
                  @for (m of messages(); track $index) {
                    <div class="flex" [class]="m.role === 'user' ? 'justify-end' : 'justify-start'">
                      <div
                        class="max-w-[90%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed"
                        [class]="m.role === 'user' ? 'bg-[#eab93f]/20 border border-[#eab93f]/40 text-slate-50' : 'bg-[#060d1e] border border-[#eab93f]/18 text-slate-200'">
                        <p class="whitespace-pre-wrap">{{ m.text }}</p>
                      </div>
                    </div>
                  }
                  @if (streamingInput()) {
                    <div class="flex justify-end">
                      <div class="max-w-[90%] rounded-2xl px-3 py-1.5 text-[11px] italic bg-[#eab93f]/10 border border-dashed border-[#eab93f]/35 text-slate-200">
                        {{ streamingInput() }}
                      </div>
                    </div>
                  }
                  @if (streamingOutput()) {
                    <div class="flex justify-start">
                      <div class="max-w-[90%] rounded-2xl px-3 py-1.5 text-xs bg-[#060d1e] border border-[#eab93f]/40 text-slate-100">
                        {{ streamingOutput() }}
                      </div>
                    </div>
                  }
                </div>

                <!-- Quick Banter / Command Chips -->
                <div class="flex flex-wrap gap-1.5">
                  @for (qp of cfg().quickPrompts; track qp.id) {
                    <button
                      type="button"
                      (click)="send(qp.prompt)"
                      [disabled]="busy()"
                      class="text-[11px] px-2.5 py-1 rounded-lg bg-[#0c1a36] hover:bg-[#152a54] border border-[#eab93f]/25 text-slate-200 transition-colors">
                      {{ qp.label }}
                    </button>
                  }
                </div>

                <div class="flex items-center gap-2">
                  <label for="ai-prompt" class="sr-only">Write to Asha</label>
                  <input
                    id="ai-prompt"
                    type="text"
                    [(ngModel)]="promptText"
                    (keyup.enter)="send()"
                    placeholder="আশাকে বাংলায় লিখুন..."
                    class="se-input flex-1 text-xs py-2" />
                  <button type="button" (click)="send()" [disabled]="busy() || !promptText.trim()" class="se-btn-primary text-xs py-2 px-3">
                    <mat-icon class="!text-base">send</mat-icon>
                  </button>
                </div>
              </div>
            }
          </div>

          <!-- RIGHT COLUMN: Live Interactive Tick-Mark Chart (Quotation / Invoice / Work List) -->
          <div class="xl:col-span-7 se-card p-4 sm:p-5 space-y-4 border-[#eab93f]/30">
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#eab93f]/18 pb-3">
              <div class="inline-flex rounded-xl bg-[#050b1a] border border-[#eab93f]/25 p-1">
                <button
                  type="button"
                  (click)="chartMode.set('Quotation')"
                  class="px-3 py-1.5 rounded-lg text-xs font-bold transition-colors"
                  [class]="chartMode() === 'Quotation' ? 'bg-[#eab93f] text-[#040814]' : 'text-slate-300 hover:text-white'">
                  কোটেশন চার্ট
                </button>
                <button
                  type="button"
                  (click)="chartMode.set('Invoice')"
                  class="px-3 py-1.5 rounded-lg text-xs font-bold transition-colors"
                  [class]="chartMode() === 'Invoice' ? 'bg-[#eab93f] text-[#040814]' : 'text-slate-300 hover:text-white'">
                  ইনভয়েস চার্ট
                </button>
                <button
                  type="button"
                  (click)="chartMode.set('WorkList')"
                  class="px-3 py-1.5 rounded-lg text-xs font-bold transition-colors"
                  [class]="chartMode() === 'WorkList' ? 'bg-[#eab93f] text-[#040814]' : 'text-slate-300 hover:text-white'">
                  কাজের তালিকা ({{ workTasks().length }})
                </button>
              </div>
              @if (chartMode() !== 'WorkList') {
                <div class="flex flex-wrap gap-2">
                  <button
                    type="button"
                    (click)="submitForAdminApproval()"
                    [disabled]="savingDraft() || draftItems().length === 0"
                    class="se-btn-secondary text-xs py-2 px-3 border-amber-400/35 text-amber-200">
                    <mat-icon class="!text-base">verified_user</mat-icon>
                    <span>অ্যাডমিন অনুমোদন</span>
                  </button>
                  <button
                    type="button"
                    (click)="saveAndOpenDraft()"
                    [disabled]="savingDraft() || draftItems().length === 0"
                    class="se-btn-primary text-xs py-2 px-4">
                    <mat-icon class="!text-base">description</mat-icon>
                    <span>{{ savingDraft() ? 'তৈরি হচ্ছে...' : 'সেভ ও A4 প্রিভিউ' }}</span>
                  </button>
                </div>
              }
            </div>

            @if (chartMode() !== 'WorkList') {
              <!-- Customer & Document Metadata -->
              <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                <div>
                  <label for="draft-cust" class="text-[11px] font-semibold text-slate-300 block mb-1">গ্রাহকের নাম *</label>
                  <input id="draft-cust" type="text" [(ngModel)]="draftMeta.customerName" placeholder="যেমন: মোঃ রহিম উদ্দিন" class="se-input text-xs py-2" />
                </div>
                <div>
                  <label for="draft-phone" class="text-[11px] font-semibold text-slate-300 block mb-1">মোবাইল নম্বর *</label>
                  <input id="draft-phone" type="tel" [(ngModel)]="draftMeta.customerPhone" placeholder="01XXXXXXXXX" class="se-input font-mono text-xs py-2" />
                </div>
                <div>
                  <label for="draft-title" class="text-[11px] font-semibold text-slate-300 block mb-1">কাজের শিরোনাম</label>
                  <input id="draft-title" type="text" [(ngModel)]="draftMeta.title" placeholder="বাথরুম ও স্যানিটারি ফিটিংস" class="se-input text-xs py-2" />
                </div>
                <div>
                  <label for="draft-addr" class="text-[11px] font-semibold text-slate-300 block mb-1">ঠিকানা / সাইট</label>
                  <input id="draft-addr" type="text" [(ngModel)]="draftMeta.customerAddress" placeholder="ফরিদপুর সদর" class="se-input text-xs py-2" />
                </div>
              </div>

              <!-- Tick-Mark Sanitary Catalog Chart -->
              <div class="rounded-xl bg-[#060d1e] border border-[#eab93f]/20 p-3 space-y-2.5">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <p class="text-xs font-bold text-[#fde588] flex items-center gap-1.5">
                    <mat-icon class="!text-base">checklist</mat-icon>
                    <span>টিক মার্ক দিয়ে প্রয়োজনীয় আইটেম যোগ করুন (অথবা আশাকে বলুন)</span>
                  </p>
                  <input
                    type="text"
                    [(ngModel)]="catalogSearch"
                    placeholder="বেসিন, কমোড, পাইপ খুঁজুন..."
                    class="se-input text-xs py-1.5 sm:w-52"
                    aria-label="Search plumbing catalog" />
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-44 overflow-y-auto pr-1">
                  @for (cat of filteredCatalog(); track cat.id) {
                    <label
                      class="flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-[11px] cursor-pointer transition-colors"
                      [class]="isCatalogItemTicked(cat) ? 'bg-[#eab93f]/15 border-[#eab93f]/55 text-slate-50' : 'bg-[#0a1428] border-[#eab93f]/12 text-slate-300 hover:border-[#eab93f]/35'">
                      <span class="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          [checked]="isCatalogItemTicked(cat)"
                          (change)="toggleCatalogItem(cat)"
                          class="accent-[#eab93f] w-4 h-4 shrink-0" />
                        <span class="truncate">{{ cat.nameBn }}</span>
                      </span>
                      <span class="font-mono text-[#fde588] shrink-0">৳{{ cat.defaultRate | number:'1.0-0' }}</span>
                    </label>
                  }
                </div>
              </div>

              <!-- Selected Items Custom Price & Quantity Table -->
              <div class="rounded-xl bg-[#060d1e] border border-[#eab93f]/22 overflow-x-auto">
                @if (draftItems().length === 0) {
                  <p class="p-5 text-center text-xs text-slate-400">উপরের চার্টে টিক মার্ক দিন অথবা আশাকে বলুন: "২টা ক্যাবিনেট বেসিন আর ১টা কমোড অ্যাড করো"</p>
                } @else {
                  <table class="w-full text-left text-xs min-w-[520px]">
                    <thead>
                      <tr class="border-b border-[#eab93f]/18 text-[11px] text-[#fde588] bg-[#0a1428]">
                        <th class="py-2 px-3">আইটেম</th>
                        <th class="py-2 px-2 w-20 text-center">পরিমাণ</th>
                        <th class="py-2 px-2 w-28 text-right">দর (৳)</th>
                        <th class="py-2 px-3 w-28 text-right">মোট (৳)</th>
                        <th class="py-2 px-2 w-10"></th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (it of draftItems(); track $index; let i = $index) {
                        <tr class="border-b border-[#eab93f]/10">
                          <td class="py-2 px-3 font-semibold text-slate-100">{{ it.description }} <span class="text-[10px] text-slate-400">({{ it.unit }})</span></td>
                          <td class="py-1.5 px-2">
                            <input type="number" min="1" [ngModel]="it.quantity" (ngModelChange)="updateItemField(i, 'quantity', $event)" class="se-input text-xs py-1 px-2 text-center font-mono" aria-label="Quantity" />
                          </td>
                          <td class="py-1.5 px-2">
                            <input type="number" min="0" [ngModel]="it.unitRate" (ngModelChange)="updateItemField(i, 'unitRate', $event)" class="se-input text-xs py-1 px-2 text-right font-mono" aria-label="Custom unit rate" />
                          </td>
                          <td class="py-2 px-3 text-right font-mono font-bold text-[#fde588] tabular-nums">
                            ৳{{ (it.quantity * it.unitRate) | number:'1.0-0' }}
                          </td>
                          <td class="py-2 px-2 text-center">
                            <button type="button" (click)="removeDraftItem(i)" class="text-rose-300 hover:text-rose-200 p-0.5" aria-label="Remove item">
                              <mat-icon class="!text-sm">close</mat-icon>
                            </button>
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                }
              </div>

              <!-- Live Totals & Charges Customizer -->
              <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                <div>
                  <label for="draft-labor" class="text-[10px] text-slate-400 block mb-1">মজুরি / লেবার (৳)</label>
                  <input id="draft-labor" type="number" min="0" [(ngModel)]="draftMeta.laborCharge" class="se-input font-mono text-xs py-1.5" />
                </div>
                <div>
                  <label for="draft-disc" class="text-[10px] text-slate-400 block mb-1">ডিসকাউন্ট (৳)</label>
                  <input id="draft-disc" type="number" min="0" [(ngModel)]="draftMeta.discount" class="se-input font-mono text-xs py-1.5" />
                </div>
                <div>
                  <label for="draft-vat" class="text-[10px] text-slate-400 block mb-1">ভ্যাট (%)</label>
                  <input id="draft-vat" type="number" min="0" [(ngModel)]="draftMeta.vatPercent" class="se-input font-mono text-xs py-1.5" />
                </div>
                <div>
                  <label for="draft-adv" class="text-[10px] text-slate-400 block mb-1">অগ্রিম জমা (৳)</label>
                  <input id="draft-adv" type="number" min="0" [(ngModel)]="draftMeta.advanceAmount" class="se-input font-mono text-xs py-1.5" />
                </div>
              </div>

              <div class="rounded-xl bg-gradient-to-r from-[#0e1e40] to-[#1a180d] border border-[#eab93f]/35 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div class="flex flex-wrap gap-4">
                  <div><span class="text-slate-400">মালামাল:</span> <strong class="font-mono text-slate-100 ml-1">৳{{ liveTotals().materialsSubtotal | number:'1.0-0' }}</strong></div>
                  <div><span class="text-slate-400">সর্বমোট:</span> <strong class="font-mono text-[#fde588] text-sm ml-1">৳{{ liveTotals().grandTotal | number:'1.0-0' }}</strong></div>
                  <div><span class="text-slate-400">বাকি:</span> <strong class="font-mono text-emerald-300 ml-1">৳{{ liveTotals().balanceDue | number:'1.0-0' }}</strong></div>
                </div>
                <span class="text-[10px] text-slate-300">আশাকে "সেভ করে দাও" বললেই A4 তৈরি হবে</span>
              </div>
            } @else {
              <!-- Interactive Tick-Mark Work List -->
              <div class="space-y-3">
                <div class="flex flex-wrap gap-2">
                  <input
                    type="text"
                    [(ngModel)]="newTaskTitle"
                    (keyup.enter)="addManualTask()"
                    placeholder="নতুন কাজের নাম লিখুন (যেমন: ২য় তলার কনসিল্ড প্রেশার টেস্ট)..."
                    class="se-input text-xs flex-1 min-w-[200px]" />
                  <select [(ngModel)]="newTaskPriority" class="se-input text-xs w-auto">
                    <option value="normal">সাধারণ</option>
                    <option value="urgent">জরুরি</option>
                  </select>
                  <button type="button" (click)="addManualTask()" class="se-btn-primary text-xs py-2 px-4">যোগ করুন</button>
                </div>

                <div class="space-y-2 max-h-80 overflow-y-auto">
                  @for (t of workTasks(); track t.id) {
                    <div class="rounded-xl bg-[#060d1e] border border-[#eab93f]/18 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                      <label class="flex items-center gap-2.5 flex-1 min-w-0 cursor-pointer">
                        <input type="checkbox" [checked]="t.done" (change)="toggleTask(t.id)" class="accent-emerald-400 w-4 h-4 shrink-0" />
                        <span class="truncate" [class]="t.done ? 'line-through text-slate-500' : 'text-slate-100 font-semibold'">{{ t.title }}</span>
                      </label>
                      <div class="flex items-center gap-2 shrink-0">
                        @if (t.priority === 'urgent') {
                          <span class="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-500/20 border border-rose-400/40 text-rose-200">জরুরি</span>
                        }
                        <button type="button" (click)="removeTask(t.id)" class="text-slate-400 hover:text-rose-300" aria-label="Delete task">
                          <mat-icon class="!text-sm">delete</mat-icon>
                        </button>
                      </div>
                    </div>
                  }
                </div>
              </div>
            }
          </div>
        </div>
      }
    </div>
  `,
})
export class ErpAiComponent implements OnDestroy {
  private readonly platformId = inject(PLATFORM_ID);
  protected readonly data = inject(ErpDataService);
  protected readonly fb = inject(FirebaseService);
  protected readonly voiceStore = inject(VoiceSettingsService);
  private readonly notify = inject(NotificationService);

  openDoc = output<A4DocumentPayload>();

  protected readonly Math = Math;
  protected readonly cfg = computed(() => this.voiceStore.settings());

  readonly activeView = signal<'call' | 'panel'>('call');
  readonly chartMode = signal<'Quotation' | 'Invoice' | 'WorkList'>('Quotation');
  readonly showTranscript = signal(true);
  readonly busy = signal(false);
  readonly savingDraft = signal(false);
  readonly liveStatus = signal<LiveStatus>('idle');
  readonly micMuted = signal(false);
  readonly micLevel = signal(0);
  readonly callSeconds = signal(0);
  readonly liveError = signal<string | null>(null);
  readonly lastActionNotice = signal<string | null>(null);
  readonly streamingInput = signal('');
  readonly streamingOutput = signal('');

  protected promptText = '';
  protected catalogSearch = '';
  protected newTaskTitle = '';
  protected newTaskPriority: 'normal' | 'urgent' = 'normal';

  protected draftMeta = {
    title: 'প্লাম্বিং ও স্যানিটারি ফিটিংস',
    customerName: '',
    customerPhone: '',
    customerAddress: 'ফরিদপুর সদর',
    laborCharge: 0,
    discount: 0,
    vatPercent: 0,
    advanceAmount: 0,
  };

  readonly draftItems = signal<QuotationLineItem[]>([]);
  readonly workTasks = signal<LiveTaskItem[]>([
    { id: 'WT-1', title: 'ওয়াশরুম কনসিল্ড পাইপলাইন প্রেশার টেস্ট সম্পন্ন করা', priority: 'urgent', done: false },
    { id: 'WT-2', title: 'বেসিন ও কমোড ফিটিংস তালিকা যাচাই', priority: 'normal', done: false },
  ]);

  protected readonly filteredCatalog = computed(() => {
    const q = this.catalogSearch.trim().toLowerCase();
    return PLUMBING_MASTER_CATALOG.filter(
      (it) => !q || `${it.nameBn} ${it.nameEn} ${it.id} ${it.categoryId}`.toLowerCase().includes(q),
    ).slice(0, 28);
  });

  protected readonly liveTotals = computed(() =>
    calculateQuotationTotals({
      items: this.draftItems(),
      laborCharge: Number(this.draftMeta.laborCharge) || 0,
      transportCharge: 0,
      additionalExpense: 0,
      discount: Number(this.draftMeta.discount) || 0,
      vatPercent: Number(this.draftMeta.vatPercent) || 0,
      advanceAmount: Number(this.draftMeta.advanceAmount) || 0,
    }),
  );

  protected readonly orbScale = computed(() => {
    if (this.liveStatus() === 'idle') return 1;
    const boost = Math.min(0.14, (this.micLevel() / 100) * 0.14);
    return Number((1 + boost).toFixed(3));
  });

  protected readonly callTimerLabel = computed(() => {
    const total = this.callSeconds();
    const mm = String(Math.floor(total / 60)).padStart(2, '0');
    const ss = String(total % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  });

  readonly messages = signal<ChatMessage[]>([
    {
      role: 'assistant',
      text: this.voiceStore.settings().greetingMessage,
      time: new Date().toLocaleTimeString(),
    },
  ]);

  // Live audio refs
  private ws: WebSocket | null = null;
  private micStream: MediaStream | null = null;
  private inputCtx: AudioContext | null = null;
  private outputCtx: AudioContext | null = null;
  private gainNode: GainNode | null = null;
  private processor: ScriptProcessorNode | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private activeSources: AudioBufferSourceNode[] = [];
  private callTimer: ReturnType<typeof setInterval> | null = null;
  private nextStartTime = 0;

  ngOnDestroy() {
    this.stopLiveCall();
  }

  isCatalogItemTicked(item: CatalogItem): boolean {
    return this.draftItems().some((d) => d.description === item.nameBn || d.description === item.nameEn);
  }

  toggleCatalogItem(item: CatalogItem) {
    if (this.isCatalogItemTicked(item)) {
      this.draftItems.update((list) => list.filter((d) => d.description !== item.nameBn && d.description !== item.nameEn));
    } else {
      this.draftItems.update((list) => [
        ...list,
        { description: item.nameBn, category: item.categoryId, unit: item.unitBn, quantity: 1, unitRate: item.defaultRate },
      ]);
    }
  }

  updateItemField(index: number, field: 'quantity' | 'unitRate', value: unknown) {
    const num = Math.max(field === 'quantity' ? 1 : 0, Number(value) || 0);
    this.draftItems.update((list) => list.map((it, idx) => (idx === index ? { ...it, [field]: num } : it)));
  }

  removeDraftItem(index: number) {
    this.draftItems.update((list) => list.filter((_, idx) => idx !== index));
  }

  addManualTask() {
    const title = this.newTaskTitle.trim();
    if (!title) return;
    this.workTasks.update((list) => [{ id: `WT-${Date.now().toString(36)}`, title, priority: this.newTaskPriority, done: false }, ...list]);
    this.newTaskTitle = '';
  }

  toggleTask(id: string) {
    this.workTasks.update((list) => list.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  }

  removeTask(id: string) {
    this.workTasks.update((list) => list.filter((t) => t.id !== id));
  }

  async submitForAdminApproval(): Promise<{ ok: boolean; id?: string; message: string }> {
    if (this.draftItems().length === 0) {
      this.notify.warning('অন্তত একটি আইটেমে টিক মার্ক দিন।');
      return { ok: false, message: 'No items selected yet.' };
    }
    const mode = this.chartMode() === 'Invoice' ? 'payment_draft' : 'quotation_draft';
    const totals = this.liveTotals();
    this.savingDraft.set(true);
    try {
      const id = await this.data.submitAiApproval({
        kind: mode,
        title: `${this.chartMode()} Draft — ${this.draftMeta.customerName || 'Walk-in Client'}`,
        summary: `${this.draftItems().length} items · Grand Total ৳${totals.grandTotal}`,
        payload: {
          docType: this.chartMode(),
          meta: { ...this.draftMeta },
          items: this.draftItems().map((it) => ({ ...it })),
          totals,
        },
      });
      this.flashAction(`অ্যাডমিন অনুমোদনের জন্য পাঠানো হয়েছে (${id})`);
      this.notify.success('অ্যাডমিন অনুমোদনের কিউতে যুক্ত হয়েছে!');
      return { ok: true, id, message: 'Queued for admin approval before final posting.' };
    } catch {
      this.notify.error('অনুমোদন কিউতে পাঠানো যায়নি।');
      return { ok: false, message: 'Failed to queue approval request.' };
    } finally {
      this.savingDraft.set(false);
    }
  }

  async saveAndOpenDraft(): Promise<{ ok: boolean; refNo?: string; message: string }> {
    if (this.draftItems().length === 0) {
      this.notify.warning('অন্তত একটি আইটেমে টিক মার্ক দিন।');
      return { ok: false, message: 'No items selected yet.' };
    }
    if (!this.draftMeta.customerName.trim()) {
      this.notify.warning('গ্রাহকের নাম লিখুন (বা আশাকে বলুন)।');
      return { ok: false, message: 'Customer name is missing. Please ask Sohel Bhai for customer name and phone.' };
    }
    const mode = this.chartMode() === 'Invoice' ? 'Invoice' : 'Quotation';
    const totals = this.liveTotals();
    const refNo = `${mode === 'Invoice' ? 'SE-INV' : 'SE-Q'}-${Date.now().toString().slice(-5)}`;
    this.savingDraft.set(true);
    try {
      const qPayload: Omit<ErpQuotation, 'id' | 'createdBy'> = {
        refNo,
        revision: 1,
        title: this.draftMeta.title.trim() || `${mode} - ${this.draftMeta.customerName}`,
        customerName: this.draftMeta.customerName.trim(),
        customerPhone: this.draftMeta.customerPhone.trim(),
        customerAddress: this.draftMeta.customerAddress.trim(),
        projectId: '',
        projectName: '',
        items: this.draftItems(),
        laborCharge: Number(this.draftMeta.laborCharge) || 0,
        transportCharge: 0,
        additionalExpense: 0,
        discount: totals.discount,
        vatPercent: Number(this.draftMeta.vatPercent) || 0,
        grandTotal: totals.grandTotal,
        advanceAmount: totals.advance,
        paymentTerms: '50% advance, 50% on handover',
        validUntil: new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10),
        status: 'Draft',
        notes: 'Created via Asha Live Voice Agent',
      };
      await this.data.saveQuotation(qPayload);
      const issued = await this.data.issueOfficialDocument({
        refNo,
        docType: mode,
        title: qPayload.title,
        partyName: qPayload.customerName,
        projectName: qPayload.projectName,
        amount: totals.grandTotal,
        status: 'Issued',
      });
      const s = this.data.settings();
      this.openDoc.emit({
        refNo: issued.refNo,
        docType: mode,
        language: 'bn',
        title: qPayload.title,
        issuedAt: issued.issuedAt,
        status: issued.status,
        checksum: issued.checksum,
        partyName: qPayload.customerName,
        partyPhone: qPayload.customerPhone,
        partyAddress: qPayload.customerAddress,
        rows: qPayload.items.map((it) => ({
          label: it.description,
          category: it.category,
          qty: it.quantity,
          unit: it.unit,
          rate: it.unitRate,
          total: Math.round(it.quantity * it.unitRate),
        })),
        subtotal: totals.materialsSubtotal,
        laborCharge: qPayload.laborCharge,
        discount: totals.discount,
        vatPercent: qPayload.vatPercent,
        vatAmount: totals.vatAmount,
        grandTotal: totals.grandTotal,
        advanceAmount: totals.advance,
        balanceDue: totals.balanceDue,
        companyName: s.companyName,
        companyAddress: s.address,
        companyPhone: s.phone,
        companyEmail: s.email,
      });
      this.notify.success(`${mode === 'Invoice' ? 'ইনভয়েস' : 'কোটেশন'} ${refNo} সেভ ও প্রিভিউ খোলা হয়েছে!`);
      return { ok: true, refNo, message: `${mode} ${refNo} saved for ${qPayload.customerName}, total ৳${totals.grandTotal}.` };
    } catch {
      this.notify.error('নথি সেভ করা যায়নি।');
      return { ok: false, message: 'Failed to save document to Firestore.' };
    } finally {
      this.savingDraft.set(false);
    }
  }

  private async executeToolCall(call: LiveToolCall): Promise<{ id: string; name: string; response: Record<string, unknown> }> {
    const args = call.args || {};
    if (call.name === 'toggle_checklist_item') {
      const itemName = String(args['itemName'] || '').trim();
      const checked = Boolean(args['checked']);
      const qty = Math.max(1, Number(args['quantity']) || 1);
      const customRate = args['unitRate'] !== undefined ? Math.max(0, Number(args['unitRate']) || 0) : null;
      const customUnit = typeof args['unit'] === 'string' && args['unit'].trim() ? args['unit'].trim() : '';

      const low = itemName.toLowerCase();
      const matched = PLUMBING_MASTER_CATALOG.find(
        (c) => c.nameBn.includes(itemName) || c.nameEn.toLowerCase().includes(low) || low.includes(c.nameEn.toLowerCase()),
      );
      const label = matched ? matched.nameBn : itemName;
      const unit = customUnit || (matched ? matched.unitBn : 'টি');
      const rate = customRate !== null ? customRate : (matched ? matched.defaultRate : 0);

      if (!checked) {
        this.draftItems.update((list) => list.filter((it) => !it.description.toLowerCase().includes(low) && it.description !== label));
        this.flashAction(`বাদ দেওয়া হয়েছে: ${label}`);
        return { id: call.id, name: call.name, response: { ok: true, removed: label, totalItems: this.draftItems().length } };
      }

      this.draftItems.update((list) => {
        const idx = list.findIndex((it) => it.description === label || it.description.toLowerCase().includes(low));
        if (idx >= 0) {
          return list.map((it, i) => (i === idx ? { ...it, quantity: qty, unitRate: customRate !== null ? customRate : it.unitRate } : it));
        }
        return [...list, { description: label, category: matched?.categoryId || 'sanitary', unit, quantity: qty, unitRate: rate }];
      });
      if (this.chartMode() === 'WorkList') this.chartMode.set('Quotation');
      this.flashAction(`যোগ হয়েছে: ${label} (${qty} ${unit} · ৳${rate})`);
      return { id: call.id, name: call.name, response: { ok: true, item: label, quantity: qty, unitRate: rate, grandTotal: this.liveTotals().grandTotal } };
    }

    if (call.name === 'update_draft_meta') {
      if (args['docType'] === 'Invoice' || args['docType'] === 'Quotation') {
        this.chartMode.set(args['docType']);
      }
      if (typeof args['title'] === 'string') this.draftMeta.title = args['title'];
      if (typeof args['customerName'] === 'string') this.draftMeta.customerName = args['customerName'];
      if (typeof args['customerPhone'] === 'string') this.draftMeta.customerPhone = args['customerPhone'];
      if (typeof args['customerAddress'] === 'string') this.draftMeta.customerAddress = args['customerAddress'];
      if (args['laborCharge'] !== undefined) this.draftMeta.laborCharge = Math.max(0, Number(args['laborCharge']) || 0);
      if (args['discount'] !== undefined) this.draftMeta.discount = Math.max(0, Number(args['discount']) || 0);
      if (args['vatPercent'] !== undefined) this.draftMeta.vatPercent = Math.max(0, Number(args['vatPercent']) || 0);
      if (args['advanceAmount'] !== undefined) this.draftMeta.advanceAmount = Math.max(0, Number(args['advanceAmount']) || 0);
      this.flashAction(`চার্টের তথ্য আপডেট করা হয়েছে`);
      return { id: call.id, name: call.name, response: { ok: true, meta: this.draftMeta, grandTotal: this.liveTotals().grandTotal } };
    }

    if (call.name === 'add_work_task') {
      const title = String(args['title'] || '').trim();
      const priority = args['priority'] === 'urgent' ? 'urgent' : 'normal';
      if (title) {
        this.workTasks.update((list) => [{ id: `WT-${Date.now().toString(36)}`, title, priority, done: false }, ...list]);
        this.chartMode.set('WorkList');
        this.flashAction(`নতুন কাজ যোগ: ${title}`);
      }
      return { id: call.id, name: call.name, response: { ok: Boolean(title), totalTasks: this.workTasks().length } };
    }

    if (call.name === 'save_and_open_document') {
      if (!args['confirmedByUser']) {
        return { id: call.id, name: call.name, response: { ok: false, message: 'User has not confirmed yet. Ask Sohel Bhai carefully first.' } };
      }
      if (!this.fb.isAdmin()) {
        const queued = await this.submitForAdminApproval();
        return { id: call.id, name: call.name, response: queued };
      }
      const res = await this.saveAndOpenDraft();
      return { id: call.id, name: call.name, response: res };
    }

    return { id: call.id, name: call.name, response: { ok: false, message: 'Unknown tool' } };
  }

  private flashAction(msg: string) {
    this.lastActionNotice.set(msg);
    setTimeout(() => {
      if (this.lastActionNotice() === msg) this.lastActionNotice.set(null);
    }, 5000);
  }

  onSettingsSaved(updated: VoiceAssistantSettings) {
    if (this.messages().length === 1 && this.messages()[0].role === 'assistant') {
      this.messages.set([{ role: 'assistant', text: updated.greetingMessage, time: new Date().toLocaleTimeString() }]);
    }
    if (this.gainNode) this.gainNode.gain.value = updated.outputVolume;
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({
        type: 'context',
        context: this.buildRoleScopedContext(),
        role: this.fb.currentRole(),
        language: updated.language,
        assistantName: updated.assistantName,
        tone: updated.tone,
        maxLength: updated.maxLength,
        customPrompt: updated.customSystemPrompt,
      }));
    }
  }

  onLiveAudioPreview(ev: { volume: number; speed: number }) {
    if (this.gainNode) this.gainNode.gain.value = ev.volume;
  }

  private buildRoleScopedContext(): string {
    const base: Record<string, unknown> = {
      company: this.data.settings().companyName,
      role: this.fb.currentRole(),
      projects: this.data.projects().map((p) => ({ code: p.code, name: p.name, status: p.status, progress: p.progressPercent, location: p.location, budget: p.budget, spent: p.spentAmount })),
      lowStock: this.data.lowStockMaterials().map((m) => ({ name: m.name, qty: m.stockQty, min: m.minThreshold, unit: m.unit })),
      materialsCount: this.data.materials().length,
      currentOnScreenDraft: {
        mode: this.chartMode(),
        meta: this.draftMeta,
        itemsCount: this.draftItems().length,
        grandTotal: this.liveTotals().grandTotal,
      },
    };
    if (this.fb.isStaff()) {
      base['workersCount'] = this.data.workers().length;
      base['quotationsCount'] = this.data.quotations().length;
      base['pendingServiceRequests'] = this.data.pendingRequestsCount();
    }
    if (this.fb.canViewFinance()) {
      base['totalIncome'] = this.data.totalIncome();
      base['totalExpenses'] = this.data.totalExpenses();
      base['netCashflow'] = this.data.netCashflow();
      base['pendingPayroll'] = this.data.totalPendingPayroll();
    }
    return JSON.stringify(base);
  }

  async startLiveCall() {
    if (!isPlatformBrowser(this.platformId) || this.liveStatus() !== 'idle') return;
    const s = this.cfg();
    this.liveError.set(null);
    this.liveStatus.set('connecting');
    this.callSeconds.set(0);

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('মাইক্রোফোন এই ব্রাউজারে সাপোর্ট করছে না। Google Chrome ব্যবহার করুন।');
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: s.echoCancellation,
          noiseSuppression: s.noiseSuppression,
          autoGainControl: s.autoGainControl,
        },
      });
      this.micStream = stream;

      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      let wsUrl = `${proto}//${window.location.host}/api/ai/live`;
      const host = window.location.hostname;
      if (host !== 'localhost' && host !== '127.0.0.1' && !host.endsWith('.run.app')) {
        try {
          const healthRes = await fetch('/api/health', { cache: 'no-store' });
          if (healthRes.ok) {
            const health = (await healthRes.json()) as { liveWsOrigin?: unknown };
            if (typeof health.liveWsOrigin === 'string' && /^wss?:\/\//i.test(health.liveWsOrigin.trim())) {
              wsUrl = `${health.liveWsOrigin.trim().replace(/\/+$/, '')}/api/ai/live`;
            }
          }
        } catch {
          /* fall back to same-origin WebSocket URL */
        }
      }
      const ws = new WebSocket(wsUrl);
      this.ws = ws;

      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.inputCtx = new AudioCtx({ sampleRate: 16000 });
      this.outputCtx = new AudioCtx({ sampleRate: 24000 });

      const sinkCtx = this.outputCtx as AudioContext & { setSinkId?: (id: string) => Promise<void> };
      if (s.audioOutputDeviceId && typeof sinkCtx.setSinkId === 'function') {
        await sinkCtx.setSinkId(s.audioOutputDeviceId).catch(() => { /* fallback default */ });
      }

      const gain = this.outputCtx.createGain();
      gain.gain.value = s.outputVolume;
      gain.connect(this.outputCtx.destination);
      this.gainNode = gain;
      this.nextStartTime = this.outputCtx.currentTime;

      if (this.inputCtx.state === 'suspended') await this.inputCtx.resume();
      if (this.outputCtx.state === 'suspended') await this.outputCtx.resume();

      ws.onopen = async () => {
        const current = this.cfg();
        const authToken = await this.fb.getIdToken();
        if (ws.readyState !== WebSocket.OPEN) return;
        ws.send(JSON.stringify({
          type: 'init',
          authToken: authToken || undefined,
          context: this.buildRoleScopedContext(),
          role: this.fb.currentRole(),
          language: current.language,
          voiceName: current.voiceName,
          assistantName: current.assistantName,
          tone: current.tone,
          maxLength: current.maxLength,
          customPrompt: current.customSystemPrompt,
        }));
      };

      ws.onmessage = async (event) => {
        let msg: { type?: string; data?: string; text?: string; message?: string; calls?: LiveToolCall[] };
        try {
          msg = JSON.parse(String(event.data));
        } catch { return; }

        if (msg.type === 'ready') {
          this.liveStatus.set('listening');
          this.startMicCapture(stream);
          this.startCallTimer();
          this.notify.success(`${this.cfg().assistantName}-এর সাথে লাইভ কল সংযুক্ত হয়েছে!`);
          // Prompt Asha to open with her playful signature greeting immediately
          ws.send(JSON.stringify({
            type: 'text',
            text: 'কলটি মাত্র শুরু হলো। এখনই মজা করে শুরু করো: "আরে জব্বার ভাই! বউয়ের ভয়েতে তো আপনি বউকে এত ভয় পান যে বিলাই হয়ে গেলেন শেষ পর্যন্ত! আর বিলাই হয়ে কয়দিন থাকবেন? এবার হায়দার গ্রুপে ফিরে আসেন!" তারপর হেসে বলো "মজা করলাম সোহেল ভাই! বলুন আজ কোন কোটেশন, ইনভয়েস বা কাজের লিস্ট বানিয়ে দেব?"',
          }));
        } else if (msg.type === 'audio' && msg.data) {
          this.liveStatus.set('speaking');
          this.micLevel.set(62 + Math.round(Math.random() * 32));
          this.playPcmChunk(msg.data);
        } else if (msg.type === 'toolCall' && Array.isArray(msg.calls)) {
          const responses = [];
          for (const call of msg.calls) {
            responses.push(await this.executeToolCall(call));
          }
          if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify({ type: 'toolResponse', responses }));
          }
        } else if (msg.type === 'inputTranscript' && msg.text) {
          this.streamingInput.update((prev) => `${prev}${msg.text}`);
        } else if (msg.type === 'outputTranscript' && msg.text) {
          this.streamingOutput.update((prev) => `${prev}${msg.text}`);
        } else if (msg.type === 'interrupted') {
          this.clearPlaybackQueue();
          this.flushStreams();
          this.liveStatus.set('listening');
        } else if (msg.type === 'turnComplete') {
          this.flushStreams();
          if (this.liveStatus() !== 'idle') this.liveStatus.set('listening');
        } else if (msg.type === 'error') {
          this.liveError.set(msg.message || 'Live voice connection error');
          this.stopLiveCall();
        } else if (msg.type === 'closed') {
          this.stopLiveCall();
        }
      };

      ws.onerror = () => {
        this.liveError.set('কল সংযুক্ত করা যায়নি। ইন্টারনেট ও GEMINI_API_KEY যাচাই করুন।');
        this.stopLiveCall();
      };

      ws.onclose = () => {
        if (this.liveStatus() !== 'idle') this.stopLiveCall();
      };
    } catch (err) {
      this.liveError.set(err instanceof Error ? err.message : 'মাইক্রোফোন পারমিশন পাওয়া যায়নি।');
      this.stopLiveCall();
    }
  }

  private startCallTimer() {
    this.stopCallTimer();
    this.callTimer = setInterval(() => this.callSeconds.update((s) => s + 1), 1000);
  }

  private stopCallTimer() {
    if (this.callTimer) {
      clearInterval(this.callTimer);
      this.callTimer = null;
    }
  }

  private startMicCapture(stream: MediaStream) {
    if (!this.inputCtx || !this.ws) return;
    const source = this.inputCtx.createMediaStreamSource(stream);
    const processor = this.inputCtx.createScriptProcessor(4096, 1, 1);
    source.connect(processor);
    processor.connect(this.inputCtx.destination);

    processor.onaudioprocess = (e) => {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
      const samples = e.inputBuffer.getChannelData(0);
      if (this.micMuted()) {
        this.micLevel.set(0);
        return;
      }
      let sum = 0;
      for (const sample of samples) sum += sample * sample;
      const rms = Math.sqrt(sum / samples.length);
      if (this.liveStatus() === 'listening') {
        this.micLevel.set(Math.min(100, Math.round(rms * 420)));
      }
      this.ws.send(JSON.stringify({ type: 'audio', data: float32ToPcm16Base64(samples) }));
    };

    this.sourceNode = source;
    this.processor = processor;
  }

  private playPcmChunk(base64: string) {
    if (!this.outputCtx) return;
    const float32 = base64Pcm16ToFloat32(base64);
    const buffer = this.outputCtx.createBuffer(1, float32.length, 24000);
    buffer.getChannelData(0).set(float32);

    const src = this.outputCtx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = this.cfg().playbackSpeed;
    src.connect(this.gainNode || this.outputCtx.destination);

    const now = this.outputCtx.currentTime;
    const startAt = Math.max(now + 0.02, this.nextStartTime);
    src.start(startAt);
    this.nextStartTime = startAt + buffer.duration / this.cfg().playbackSpeed;
    this.activeSources.push(src);

    src.onended = () => {
      this.activeSources = this.activeSources.filter((s) => s !== src);
      if (this.activeSources.length === 0 && this.liveStatus() === 'speaking') {
        this.liveStatus.set('listening');
        this.micLevel.set(0);
      }
    };
  }

  private clearPlaybackQueue() {
    for (const src of this.activeSources) {
      try { src.stop(); } catch { /* ignore */ }
    }
    this.activeSources = [];
    if (this.outputCtx) this.nextStartTime = this.outputCtx.currentTime;
  }

  private flushStreams() {
    const inp = this.streamingInput().trim();
    const out = this.streamingOutput().trim();
    const now = new Date().toLocaleTimeString();
    if (inp || out) {
      this.messages.update((prev) => {
        const additions: ChatMessage[] = [];
        if (inp) additions.push({ role: 'user', text: inp, time: now, source: 'live' });
        if (out) additions.push({ role: 'assistant', text: out, time: now, source: 'live' });
        return [...prev, ...additions];
      });
    }
    this.streamingInput.set('');
    this.streamingOutput.set('');
  }

  toggleMute() { this.micMuted.update((m) => !m); }

  stopLiveCall() {
    this.stopCallTimer();
    this.flushStreams();
    this.clearPlaybackQueue();
    if (this.processor) {
      this.processor.disconnect();
      this.processor.onaudioprocess = null;
      this.processor = null;
    }
    if (this.sourceNode) {
      this.sourceNode.disconnect();
      this.sourceNode = null;
    }
    if (this.micStream) {
      this.micStream.getTracks().forEach((t) => t.stop());
      this.micStream = null;
    }
    this.gainNode = null;
    if (this.inputCtx) { this.inputCtx.close().catch(() => { /* ignore */ }); this.inputCtx = null; }
    if (this.outputCtx) { this.outputCtx.close().catch(() => { /* ignore */ }); this.outputCtx = null; }
    if (this.ws) {
      try {
        if (this.ws.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify({ type: 'end' }));
        this.ws.close();
      } catch { /* ignore */ }
      this.ws = null;
    }
    this.micMuted.set(false);
    this.micLevel.set(0);
    this.liveStatus.set('idle');
  }

  private async speakTextReply(text: string) {
    if (!isPlatformBrowser(this.platformId)) return;
    const s = this.cfg();
    try {
      const headers = await this.fb.authHeaders({ 'Content-Type': 'application/json' });
      const resp = await fetch('/api/ai/tts', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          text: text.slice(0, 800),
          language: s.language,
          voiceName: s.voiceName,
          style: this.voiceStore.getSpeechStyleDescription(),
        }),
      });
      if (!resp.ok) return;
      const json = (await resp.json()) as { audioData?: string; mimeType?: string };
      if (!json.audioData) return;
      const audio = new Audio(`data:${json.mimeType || 'audio/wav'};base64,${json.audioData}`);
      audio.volume = Math.min(1, Math.max(0, s.outputVolume));
      audio.playbackRate = Math.min(1.3, Math.max(0.8, s.playbackSpeed));
      await audio.play().catch(() => { /* autoplay blocked */ });
    } catch { /* silent fallback */ }
  }

  async send(preset?: string) {
    const text = (preset ?? this.promptText).trim();
    if (!text) return;
    this.promptText = '';
    const s = this.cfg();

    if (this.ws && this.ws.readyState === WebSocket.OPEN && this.liveStatus() !== 'idle') {
      this.messages.update((prev) => [...prev, { role: 'user', text, time: new Date().toLocaleTimeString(), source: 'live' }]);
      this.ws.send(JSON.stringify({ type: 'text', text }));
      return;
    }

    if (this.busy()) return;
    this.messages.update((prev) => [...prev, { role: 'user', text, time: new Date().toLocaleTimeString(), source: 'text' }]);
    this.busy.set(true);
    try {
      const headers = await this.fb.authHeaders({ 'Content-Type': 'application/json' });
      const resp = await fetch('/api/ai/chat', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          prompt: text,
          context: this.buildRoleScopedContext(),
          role: this.fb.currentRole(),
          language: s.language,
          assistantName: s.assistantName,
          tone: s.tone,
          maxLength: s.maxLength,
          customPrompt: s.customSystemPrompt,
        }),
      });
      const json = (await resp.json()) as { text?: string; error?: string };
      if (!resp.ok) throw new Error(json.error || 'AI service error');
      const reply = json.text || 'কোনো উত্তর পাওয়া যায়নি।';
      this.messages.update((prev) => [...prev, { role: 'assistant', text: reply, time: new Date().toLocaleTimeString(), source: 'text' }]);
      if (s.autoSpeakTextReplies) this.speakTextReply(reply);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI request failed';
      this.messages.update((prev) => [...prev, { role: 'assistant', text: `Error: ${msg}`, time: new Date().toLocaleTimeString(), source: 'text' }]);
    } finally {
      this.busy.set(false);
    }
  }
}
