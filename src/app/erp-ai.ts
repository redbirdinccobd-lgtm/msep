import { ChangeDetectionStrategy, Component, inject, signal, OnDestroy, computed, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ErpDataService } from './erp-data.service';
import { FirebaseService } from './firebase.service';
import { NotificationService } from './notification.service';
import { VoiceAssistantSettings, VoiceSettingsService } from './voice-settings.service';
import { VoiceControlPanelComponent } from './voice-control-panel';

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  time: string;
  source?: 'live' | 'text';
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
    <div class="space-y-4 max-w-5xl mx-auto">
      <!-- Top Header & Sub-tab Switcher -->
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-lg sm:text-xl font-extrabold text-slate-100">{{ cfg().assistantName }} · Real-Time Live Voice AI</h2>
          <p class="text-xs text-slate-400">
            Voice: <span class="text-[#f4dc82] font-semibold">{{ cfg().voiceName }}</span> ·
            {{ cfg().tone }} · {{ Math.round(cfg().outputVolume * 100) }}% vol · {{ cfg().playbackSpeed.toFixed(2) }}x
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <div class="inline-flex rounded-xl bg-[#080e1a] border border-[#d4af37]/25 p-1">
            <button
              type="button"
              (click)="activeView.set('chat')"
              class="min-h-[36px] px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              [class]="activeView() === 'chat' ? 'bg-[#d4af37] text-[#050811]' : 'text-slate-300 hover:text-white'">
              <mat-icon class="!text-base">mic</mat-icon>
              <span>লাইভ আলাপ</span>
            </button>
            <button
              type="button"
              (click)="activeView.set('panel')"
              class="min-h-[36px] px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              [class]="activeView() === 'panel' ? 'bg-[#d4af37] text-[#050811]' : 'text-slate-300 hover:text-white'">
              <mat-icon class="!text-base">tune</mat-icon>
              <span>কন্ট্রোল প্যানেল</span>
            </button>
          </div>
        </div>
      </div>

      @if (activeView() === 'panel') {
        <app-voice-control-panel
          (saved)="onSettingsSaved($event)"
          (liveAudioChanged)="onLiveAudioPreview($event)" />
      } @else {
        <!-- Real-Time Live Voice Control Stage -->
        <div class="se-card p-5 sm:p-6 bg-gradient-to-br from-[#0c1220] via-[#0d1424] to-[#1a170e] border-[#d4af37]/30 flex flex-col sm:flex-row items-center justify-between gap-5">
          <div class="flex items-center gap-4 text-left w-full sm:w-auto">
            <div
              class="w-16 h-16 rounded-2xl border-2 flex items-center justify-center shrink-0 transition-all duration-300"
              [class]="liveStatus() === 'speaking' ? 'border-[#f4dc82] bg-[#d4af37]/25 shadow-lg shadow-[#d4af37]/20 scale-105' : liveStatus() === 'listening' ? 'border-emerald-400 bg-emerald-500/15' : liveStatus() === 'connecting' ? 'border-[#d4af37]/50 bg-[#d4af37]/10' : 'border-[#d4af37]/25 bg-[#080e1a]'">
              <mat-icon
                class="!text-3xl"
                [class]="liveStatus() === 'speaking' ? 'text-[#f4dc82]' : liveStatus() === 'listening' ? 'text-emerald-300' : 'text-[#d4af37]'"
                [class.animate-spin]="liveStatus() === 'connecting'">
                {{ liveStatus() === 'connecting' ? 'autorenew' : liveStatus() === 'speaking' ? 'graphic_eq' : liveStatus() === 'listening' ? 'mic' : 'record_voice_over' }}
              </mat-icon>
            </div>
            <div class="space-y-1 min-w-0 flex-1">
              <p class="text-sm font-extrabold text-slate-100">
                @switch (liveStatus()) {
                  @case ('connecting') { কানেক্ট হচ্ছে... (Connecting Live Audio) }
                  @case ('listening') { {{ micMuted() ? 'মাইক মিউট আছে (Muted)' : 'শুনছি... সরাসরি কথা বলুন' }} }
                  @case ('speaking') { {{ cfg().assistantName }} উত্তর দিচ্ছে... }
                  @default { রিয়েল-টাইম লাইভ আলাপ শুরু করুন }
                }
              </p>
              <p class="text-[11px] text-slate-400 leading-snug">
                @if (liveStatus() === 'idle') {
                  টাইপ না করেই ফোনের মতো সরাসরি কথা বলুন — কন্ট্রোল প্যানেল থেকে ভয়েস ও প্রম্পট পরিবর্তন করা যাবে।
                } @else {
                  Live bidirectional voice active · {{ cfg().voiceName }} · {{ cfg().language === 'bn' ? 'বাংলা' : 'English' }}
                }
              </p>
              @if (liveStatus() !== 'idle') {
                <div class="w-full max-w-[200px] h-1.5 rounded-full bg-slate-800 overflow-hidden mt-1">
                  <div
                    class="h-full rounded-full transition-all duration-100"
                    [class]="liveStatus() === 'speaking' ? 'bg-[#f4dc82]' : 'bg-emerald-400'"
                    [style.width.%]="micLevel()"></div>
                </div>
              }
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end shrink-0">
            @if (liveStatus() === 'idle') {
              <button type="button" (click)="activeView.set('panel')" class="se-btn-secondary min-h-[48px] px-3.5 text-xs" aria-label="Open voice settings">
                <mat-icon class="!text-lg text-[#f4dc82]">tune</mat-icon>
              </button>
              <button type="button" (click)="startLiveCall()" class="se-btn-primary min-h-[48px] px-5 flex-1 sm:flex-none shadow-lg">
                <mat-icon class="!text-lg">call</mat-icon>
                <span>লাইভ আলাপ করুন</span>
              </button>
            } @else {
              <button
                type="button"
                (click)="toggleMute()"
                class="min-h-[48px] px-4 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5"
                [class]="micMuted() ? 'bg-amber-500/20 border-amber-400/50 text-amber-200' : 'se-btn-secondary'">
                <mat-icon class="!text-lg">{{ micMuted() ? 'mic_off' : 'mic' }}</mat-icon>
                <span>{{ micMuted() ? 'Unmute' : 'Mute' }}</span>
              </button>
              <button type="button" (click)="stopLiveCall()" class="se-btn-danger min-h-[48px] px-5">
                <mat-icon class="!text-lg">call_end</mat-icon>
                <span>শেষ করুন</span>
              </button>
            }
          </div>
        </div>

        @if (liveError(); as err) {
          <div class="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200 flex items-center justify-between gap-2">
            <span>{{ err }}</span>
            <button type="button" (click)="liveError.set(null)" class="text-rose-200 hover:text-white" aria-label="Dismiss error"><mat-icon class="!text-sm">close</mat-icon></button>
          </div>
        }

        <!-- Transcript & Text Conversation History -->
        <div class="se-card p-4 min-h-[260px] max-h-[44vh] overflow-y-auto space-y-3">
          @for (m of messages(); track $index) {
            <div class="flex" [class]="m.role === 'user' ? 'justify-end' : 'justify-start'">
              <div
                class="max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed"
                [class]="m.role === 'user' ? 'bg-[#d4af37]/18 border border-[#d4af37]/40 text-slate-100' : 'bg-[#080e1a] border border-[#d4af37]/15 text-slate-200'">
                <p class="whitespace-pre-wrap">{{ m.text }}</p>
                <p class="text-[10px] text-slate-500 mt-1 font-mono">{{ m.source === 'live' ? 'LIVE · ' : '' }}{{ m.time }}</p>
              </div>
            </div>
          }
          @if (streamingInput()) {
            <div class="flex justify-end">
              <div class="max-w-[85%] rounded-2xl px-4 py-2 text-xs italic bg-[#d4af37]/10 border border-dashed border-[#d4af37]/30 text-slate-200">
                {{ streamingInput() }}
              </div>
            </div>
          }
          @if (streamingOutput()) {
            <div class="flex justify-start">
              <div class="max-w-[85%] rounded-2xl px-4 py-2 text-sm bg-[#080e1a] border border-[#d4af37]/35 text-slate-100">
                {{ streamingOutput() }}
              </div>
            </div>
          }
          @if (busy()) {
            <div class="text-xs text-[#f4dc82] flex items-center gap-2">
              <mat-icon class="!text-base animate-spin">autorenew</mat-icon>
              <span>লাইভ ERP তথ্য বিশ্লেষণ হচ্ছে...</span>
            </div>
          }
        </div>

        <!-- Customized Quick Voice Prompts -->
        <div class="flex flex-wrap gap-2">
          @for (qp of cfg().quickPrompts; track qp.id) {
            <button
              type="button"
              (click)="send(qp.prompt)"
              [disabled]="busy()"
              class="min-h-[38px] text-[11px] px-3 py-1.5 rounded-xl bg-[#080e1a] hover:bg-[#131c30] border border-[#d4af37]/20 text-slate-200 transition-colors flex items-center gap-1.5">
              <mat-icon class="!text-sm text-[#f4dc82]">bolt</mat-icon>
              <span>{{ qp.label }}</span>
            </button>
          }
        </div>

        <!-- Text Input Fallback (Also works during active live call!) -->
        <div class="se-card p-3 flex items-center gap-2 border-[#d4af37]/25">
          <label for="ai-prompt" class="sr-only">Ask AI assistant</label>
          <input
            id="ai-prompt"
            type="text"
            [(ngModel)]="promptText"
            (keyup.enter)="send()"
            [placeholder]="cfg().language === 'bn' ? 'বাংলা বা ইংরেজিতে লিখুন...' : 'Type a question about projects, stock, or accounts...'"
            class="se-input flex-1 min-h-[44px]" />
          <button type="button" (click)="send()" [disabled]="busy() || !promptText.trim()" class="se-btn-primary min-h-[44px] px-4">
            <mat-icon class="!text-base">send</mat-icon>
            <span class="hidden sm:inline">Send</span>
          </button>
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

  protected readonly Math = Math;
  protected readonly cfg = computed(() => this.voiceStore.settings());

  readonly activeView = signal<'chat' | 'panel'>('chat');
  readonly busy = signal(false);
  readonly liveStatus = signal<LiveStatus>('idle');
  readonly micMuted = signal(false);
  readonly micLevel = signal(0);
  readonly liveError = signal<string | null>(null);
  readonly streamingInput = signal('');
  readonly streamingOutput = signal('');

  protected promptText = '';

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
  private nextStartTime = 0;

  ngOnDestroy() {
    this.stopLiveCall();
  }

  onSettingsSaved(updated: VoiceAssistantSettings) {
    // Update greeting message if chat hasn't started yet
    if (this.messages().length === 1 && this.messages()[0].role === 'assistant') {
      this.messages.set([{ role: 'assistant', text: updated.greetingMessage, time: new Date().toLocaleTimeString() }]);
    }
    // Apply volume immediately if live call is running
    if (this.gainNode) {
      this.gainNode.gain.value = updated.outputVolume;
    }
    // Push updated system prompt & persona into active live session!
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
    if (this.gainNode) {
      this.gainNode.gain.value = ev.volume;
    }
  }

  private buildRoleScopedContext(): string {
    const base: Record<string, unknown> = {
      company: this.data.settings().companyName,
      role: this.fb.currentRole(),
      projects: this.data.projects().map((p) => ({ code: p.code, name: p.name, status: p.status, progress: p.progressPercent, location: p.location, budget: p.budget, spent: p.spentAmount })),
      lowStock: this.data.lowStockMaterials().map((m) => ({ name: m.name, qty: m.stockQty, min: m.minThreshold, unit: m.unit })),
      materialsCount: this.data.materials().length,
      stockValuation: this.data.totalStockValuation(),
    };
    if (this.fb.isStaff()) {
      base['workersCount'] = this.data.workers().length;
      base['contractorsCount'] = this.data.contractors().length;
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
    if (!isPlatformBrowser(this.platformId)) return;
    if (this.liveStatus() !== 'idle') return;
    const s = this.cfg();
    this.liveError.set(null);
    this.liveStatus.set('connecting');

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Microphone access is not available in this browser.');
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
      const ws = new WebSocket(`${proto}//${window.location.host}/api/ai/live`);
      this.ws = ws;

      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.inputCtx = new AudioCtx({ sampleRate: 16000 });
      this.outputCtx = new AudioCtx({ sampleRate: 24000 });

      // Apply selected speaker output device if browser supports setSinkId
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

      ws.onopen = () => {
        const current = this.cfg();
        ws.send(JSON.stringify({
          type: 'init',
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

      ws.onmessage = (event) => {
        let msg: { type?: string; data?: string; text?: string; message?: string };
        try {
          msg = JSON.parse(String(event.data)) as { type?: string; data?: string; text?: string; message?: string };
        } catch { return; }

        if (msg.type === 'ready') {
          this.liveStatus.set('listening');
          this.startMicCapture(stream);
          this.notify.success(`Live voice connected (${this.cfg().voiceName}).`);
        } else if (msg.type === 'audio' && msg.data) {
          this.liveStatus.set('speaking');
          this.micLevel.set(68 + Math.round(Math.random() * 25));
          this.playPcmChunk(msg.data);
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
        this.liveError.set('Unable to establish real-time voice connection. Please verify GEMINI_API_KEY and network.');
        this.stopLiveCall();
      };

      ws.onclose = () => {
        if (this.liveStatus() !== 'idle') {
          this.stopLiveCall();
        }
      };
    } catch (err) {
      this.liveError.set(err instanceof Error ? err.message : 'Microphone permission denied or voice connection failed.');
      this.stopLiveCall();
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
      const base64 = float32ToPcm16Base64(samples);
      this.ws.send(JSON.stringify({ type: 'audio', data: base64 }));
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
    if (this.outputCtx) {
      this.nextStartTime = this.outputCtx.currentTime;
    }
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

  toggleMute() {
    this.micMuted.update((m) => !m);
  }

  stopLiveCall() {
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
    if (this.inputCtx) {
      this.inputCtx.close().catch(() => { /* ignore */ });
      this.inputCtx = null;
    }
    if (this.outputCtx) {
      this.outputCtx.close().catch(() => { /* ignore */ });
      this.outputCtx = null;
    }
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
      const resp = await fetch('/api/ai/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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
      const sinkCapable = audio as HTMLAudioElement & { setSinkId?: (id: string) => Promise<void> };
      if (s.audioOutputDeviceId && typeof sinkCapable.setSinkId === 'function') {
        await sinkCapable.setSinkId(s.audioOutputDeviceId).catch(() => { /* fallback */ });
      }
      await audio.play().catch(() => { /* autoplay blocked */ });
    } catch { /* silent fallback */ }
  }

  async send(preset?: string) {
    const text = (preset ?? this.promptText).trim();
    if (!text) return;
    this.promptText = '';
    const s = this.cfg();

    // If a live voice session is active, send text directly into the live call!
    if (this.ws && this.ws.readyState === WebSocket.OPEN && this.liveStatus() !== 'idle') {
      this.messages.update((prev) => [...prev, { role: 'user', text, time: new Date().toLocaleTimeString(), source: 'live' }]);
      this.ws.send(JSON.stringify({ type: 'text', text }));
      return;
    }

    if (this.busy()) return;
    this.messages.update((prev) => [...prev, { role: 'user', text, time: new Date().toLocaleTimeString(), source: 'text' }]);
    this.busy.set(true);
    try {
      const resp = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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
      if (s.autoSpeakTextReplies) {
        this.speakTextReply(reply);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI request failed';
      this.messages.update((prev) => [...prev, { role: 'assistant', text: `Error: ${msg}`, time: new Date().toLocaleTimeString(), source: 'text' }]);
    } finally {
      this.busy.set(false);
    }
  }
}
