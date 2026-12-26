import { ChangeDetectionStrategy, Component, inject, output, signal, OnInit, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import {
  VoiceAssistantSettings,
  VoiceSettingsService,
  VOICE_OPTIONS,
  PROMPT_PRESETS,
  CustomVoicePrompt,
  VoiceName,
  VoiceTone,
  VoiceLength,
} from './voice-settings.service';
import { NotificationService } from './notification.service';
import { FirebaseService } from './firebase.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-voice-control-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="space-y-4">
      <!-- Header & Save Actions -->
      <div class="se-card p-4 sm:p-5 bg-gradient-to-br from-[#0c1220] to-[#17150f] border-[#d4af37]/30 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 class="text-sm sm:text-base font-extrabold text-slate-100 flex items-center gap-2">
            <mat-icon class="text-[#f4dc82] !text-xl">tune</mat-icon>
            <span>ভয়েস অ্যাসিস্ট্যান্ট কন্ট্রোল প্যানেল</span>
          </h3>
          <p class="text-xs text-slate-400 mt-0.5">ভয়েস প্রম্পট, চরিত্র, স্পিকার ভলিউম, গতি ও মাইক্রোফোন সেটিংস কাস্টমাইজ করুন</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button type="button" (click)="resetAll()" [disabled]="saving()" class="se-btn-secondary min-h-[40px] text-xs py-2 px-3">
            <mat-icon class="!text-base">restart_alt</mat-icon>
            <span>Reset</span>
          </button>
          <button type="button" (click)="save()" [disabled]="saving()" class="se-btn-primary min-h-[40px] text-xs py-2 px-4">
            <mat-icon class="!text-base">{{ saving() ? 'hourglass_top' : 'save' }}</mat-icon>
            <span>{{ saving() ? 'সেভ হচ্ছে...' : 'সেভ ও প্রয়োগ করুন' }}</span>
          </button>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <!-- Audio Output & Voice Profile -->
        <div class="se-card p-4 sm:p-5 space-y-4">
          <div class="flex items-center justify-between border-b border-[#d4af37]/15 pb-2.5">
            <h4 class="text-xs font-bold uppercase tracking-wider text-[#f4dc82] flex items-center gap-2">
              <mat-icon class="!text-base">volume_up</mat-icon>
              <span>Audio Output Settings</span>
            </h4>
            <button
              type="button"
              (click)="testVoice()"
              [disabled]="testingVoice()"
              class="min-h-[34px] px-3 rounded-lg bg-[#d4af37]/15 hover:bg-[#d4af37]/25 border border-[#d4af37]/35 text-[11px] font-bold text-[#f4dc82] inline-flex items-center gap-1.5">
              <mat-icon class="!text-sm" [class.animate-spin]="testingVoice()">{{ testingVoice() ? 'autorenew' : 'play_arrow' }}</mat-icon>
              <span>{{ testingVoice() ? 'Testing...' : 'ভয়েস টেস্ট' }}</span>
            </button>
          </div>

          @if (testError(); as err) {
            <div class="rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-200">{{ err }}</div>
          }

          <!-- Voice Picker Cards -->
          <div class="space-y-1.5">
            <p class="text-xs font-semibold text-slate-300">Preset Voice (কণ্ঠস্বর)</p>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              @for (v of voiceOptions; track v.id) {
                <button
                  type="button"
                  (click)="draft.voiceName = v.id"
                  class="min-h-[48px] rounded-xl border p-2.5 text-left transition-colors"
                  [class]="draft.voiceName === v.id ? 'bg-[#d4af37]/18 border-[#d4af37]/50 text-slate-100' : 'bg-[#080e1a] border-[#d4af37]/12 text-slate-300 hover:bg-[#131c30]'">
                  <p class="text-xs font-bold flex items-center justify-between">
                    <span>{{ v.label }}</span>
                    @if (draft.voiceName === v.id) {
                      <mat-icon class="!text-sm text-[#f4dc82]">check_circle</mat-icon>
                    }
                  </p>
                  <p class="text-[10px] text-slate-400 mt-0.5">{{ v.desc }}</p>
                </button>
              }
            </div>
          </div>

          <!-- Volume & Speed Sliders -->
          <div class="space-y-3 pt-1">
            <div>
              <div class="flex items-center justify-between text-xs mb-1">
                <label for="vc-volume" class="font-semibold text-slate-300">Output Volume (আউটপুট ভলিউম)</label>
                <span class="font-mono text-[#f4dc82] tabular-nums">{{ Math.round(draft.outputVolume * 100) }}%</span>
              </div>
              <input
                id="vc-volume"
                type="range"
                min="0"
                max="1.5"
                step="0.05"
                [(ngModel)]="draft.outputVolume"
                (ngModelChange)="emitLivePreview()"
                class="w-full accent-[#d4af37] h-2 cursor-pointer" />
            </div>

            <div>
              <div class="flex items-center justify-between text-xs mb-1">
                <label for="vc-speed" class="font-semibold text-slate-300">Playback Speed (কথার গতি)</label>
                <span class="font-mono text-[#f4dc82] tabular-nums">{{ draft.playbackSpeed.toFixed(2) }}x</span>
              </div>
              <input
                id="vc-speed"
                type="range"
                min="0.8"
                max="1.3"
                step="0.05"
                [(ngModel)]="draft.playbackSpeed"
                (ngModelChange)="emitLivePreview()"
                class="w-full accent-[#d4af37] h-2 cursor-pointer" />
            </div>
          </div>

          <!-- Audio Output Device -->
          @if (audioDevices().length > 0) {
            <div class="text-xs">
              <label for="vc-output-device" class="font-semibold text-slate-300 block mb-1">Speaker / Audio Output Device</label>
              <select id="vc-output-device" [(ngModel)]="draft.audioOutputDeviceId" class="se-input text-xs">
                <option value="">System Default Speaker</option>
                @for (dev of audioDevices(); track dev.deviceId) {
                  <option [value]="dev.deviceId">{{ dev.label || 'Output Device' }}</option>
                }
              </select>
            </div>
          }

          <!-- Auto-Speak & Mic Toggles -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs">
            <label for="vc-autospeak" class="flex items-center gap-2.5 rounded-xl bg-[#080e1a] border border-[#d4af37]/12 p-3 cursor-pointer min-h-[44px]">
              <input id="vc-autospeak" type="checkbox" [(ngModel)]="draft.autoSpeakTextReplies" class="accent-[#d4af37] w-4 h-4 rounded" />
              <span class="text-slate-200 font-medium">Auto-Speak Text Replies</span>
            </label>
            <label for="vc-echo" class="flex items-center gap-2.5 rounded-xl bg-[#080e1a] border border-[#d4af37]/12 p-3 cursor-pointer min-h-[44px]">
              <input id="vc-echo" type="checkbox" [(ngModel)]="draft.echoCancellation" class="accent-[#d4af37] w-4 h-4 rounded" />
              <span class="text-slate-200 font-medium">Echo Cancellation</span>
            </label>
            <label for="vc-noise" class="flex items-center gap-2.5 rounded-xl bg-[#080e1a] border border-[#d4af37]/12 p-3 cursor-pointer min-h-[44px]">
              <input id="vc-noise" type="checkbox" [(ngModel)]="draft.noiseSuppression" class="accent-[#d4af37] w-4 h-4 rounded" />
              <span class="text-slate-200 font-medium">Noise Suppression</span>
            </label>
            <label for="vc-agc" class="flex items-center gap-2.5 rounded-xl bg-[#080e1a] border border-[#d4af37]/12 p-3 cursor-pointer min-h-[44px]">
              <input id="vc-agc" type="checkbox" [(ngModel)]="draft.autoGainControl" class="accent-[#d4af37] w-4 h-4 rounded" />
              <span class="text-slate-200 font-medium">Auto Gain Control</span>
            </label>
          </div>
        </div>

        <!-- Voice Persona & System Prompt Customization -->
        <div class="se-card p-4 sm:p-5 space-y-4">
          <div class="flex items-center justify-between border-b border-[#d4af37]/15 pb-2.5">
            <h4 class="text-xs font-bold uppercase tracking-wider text-[#f4dc82] flex items-center gap-2">
              <mat-icon class="!text-base">psychology</mat-icon>
              <span>Voice Prompt &amp; Persona</span>
            </h4>
            <span class="text-[10px] text-slate-400">{{ fb.isAdmin() ? 'Admin Cloud Sync' : 'Local Preferences' }}</span>
          </div>

          <!-- Preset Chips -->
          <div class="space-y-1.5">
            <p class="text-[11px] font-semibold text-slate-400">দ্রুত টেমপ্লেট (One-Tap Presets)</p>
            <div class="flex flex-wrap gap-1.5">
              @for (p of presets; track p.id) {
                <button
                  type="button"
                  (click)="applyPreset(p.tone, p.maxLength, p.prompt)"
                  class="min-h-[34px] text-[11px] px-2.5 py-1 rounded-lg bg-[#080e1a] hover:bg-[#131c30] border border-[#d4af37]/20 text-slate-200 transition-colors">
                  {{ p.title }}
                </button>
              }
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label for="vc-name" class="font-semibold text-slate-300 block mb-1">Assistant Name</label>
              <input id="vc-name" type="text" [(ngModel)]="draft.assistantName" maxlength="60" class="se-input" />
            </div>
            <div>
              <label for="vc-lang" class="font-semibold text-slate-300 block mb-1">Default Language</label>
              <select id="vc-lang" [(ngModel)]="draft.language" class="se-input">
                <option value="bn">বাংলা (Bengali)</option>
                <option value="en">English</option>
              </select>
            </div>
            <div>
              <label for="vc-tone" class="font-semibold text-slate-300 block mb-1">Response Tone</label>
              <select id="vc-tone" [(ngModel)]="draft.tone" class="se-input">
                <option value="concise">Executive Concise</option>
                <option value="friendly">Warm &amp; Friendly</option>
                <option value="technical">Detailed Technical</option>
              </select>
            </div>
            <div>
              <label for="vc-len" class="font-semibold text-slate-300 block mb-1">Spoken Reply Length</label>
              <select id="vc-len" [(ngModel)]="draft.maxLength" class="se-input">
                <option value="brief">Brief (1–2 sentences)</option>
                <option value="balanced">Balanced (2–4 sentences)</option>
                <option value="detailed">Detailed Explanation</option>
              </select>
            </div>
          </div>

          <div class="text-xs">
            <label for="vc-greeting" class="font-semibold text-slate-300 block mb-1">Opening Greeting Message</label>
            <textarea id="vc-greeting" rows="2" [(ngModel)]="draft.greetingMessage" maxlength="500" class="se-input"></textarea>
          </div>

          <div class="text-xs">
            <label for="vc-sysprompt" class="font-semibold text-slate-300 block mb-1">Custom System Instructions (Voice Persona Prompt)</label>
            <textarea
              id="vc-sysprompt"
              rows="4"
              [(ngModel)]="draft.customSystemPrompt"
              maxlength="2000"
              placeholder="Example: Speak in polite business Bengali. Always summarize low-stock materials first..."
              class="se-input leading-relaxed"></textarea>
            <p class="text-[10px] text-slate-500 mt-1">নিরাপত্তার স্বার্থে Firestore grounding এবং irreversible action confirmation নিয়ম সর্বদা সার্ভারে সক্রিয় থাকবে।</p>
          </div>
        </div>
      </div>

      <!-- Custom Quick Voice Prompts Manager -->
      <div class="se-card p-4 sm:p-5 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#d4af37]/15 pb-2.5">
          <div>
            <h4 class="text-xs font-bold uppercase tracking-wider text-[#f4dc82] flex items-center gap-2">
              <mat-icon class="!text-base">bolt</mat-icon>
              <span>Custom Voice Quick Prompts ({{ draft.quickPrompts.length }}/20)</span>
            </h4>
            <p class="text-[11px] text-slate-400 mt-0.5">এক ট্যাপেই জিজ্ঞেস করার জন্য আপনার নিজস্ব ভয়েস প্রম্পট বাটন যোগ বা সম্পাদনা করুন</p>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          @for (qp of draft.quickPrompts; track qp.id) {
            <div class="rounded-xl bg-[#080e1a] border border-[#d4af37]/15 p-3 flex items-start justify-between gap-3">
              <div class="min-w-0 flex-1 space-y-0.5">
                <p class="text-xs font-bold text-[#f4dc82] truncate">{{ qp.label }} <span class="text-[10px] font-normal text-slate-500 uppercase ml-1">· {{ qp.category }}</span></p>
                <p class="text-xs text-slate-200 leading-snug break-words">{{ qp.prompt }}</p>
              </div>
              <button
                type="button"
                (click)="removeQuickPrompt(qp.id)"
                class="text-rose-400 hover:text-rose-300 p-1.5 shrink-0"
                [attr.aria-label]="'Remove prompt ' + qp.label">
                <mat-icon class="!text-base">delete</mat-icon>
              </button>
            </div>
          }
        </div>

        <!-- Add New Quick Prompt -->
        <div class="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-2 border-t border-[#d4af37]/12 text-xs">
          <div class="sm:col-span-3">
            <label for="vc-qp-label" class="sr-only">Prompt Label</label>
            <input id="vc-qp-label" type="text" [(ngModel)]="newPromptLabel" placeholder="বাটনের নাম (যেমন: আজকের খরচ)" maxlength="60" class="se-input" />
          </div>
          <div class="sm:col-span-2">
            <label for="vc-qp-cat" class="sr-only">Category</label>
            <select id="vc-qp-cat" [(ngModel)]="newPromptCategory" class="se-input">
              <option value="projects">Projects</option>
              <option value="stock">Stock</option>
              <option value="finance">Finance</option>
              <option value="general">General</option>
            </select>
          </div>
          <div class="sm:col-span-5">
            <label for="vc-qp-text" class="sr-only">Prompt Text</label>
            <input id="vc-qp-text" type="text" [(ngModel)]="newPromptText" (keyup.enter)="addQuickPrompt()" placeholder="প্রশ্নটি লিখুন..." maxlength="400" class="se-input" />
          </div>
          <div class="sm:col-span-2">
            <button type="button" (click)="addQuickPrompt()" class="w-full se-btn-secondary min-h-[40px] text-xs py-2">
              <mat-icon class="!text-base text-[#f4dc82]">add</mat-icon>
              <span>যোগ করুন</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class VoiceControlPanelComponent implements OnInit {
  private readonly platformId = inject(PLATFORM_ID);
  protected readonly voiceStore = inject(VoiceSettingsService);
  protected readonly fb = inject(FirebaseService);
  private readonly notify = inject(NotificationService);

  saved = output<VoiceAssistantSettings>();
  liveAudioChanged = output<{ volume: number; speed: number }>();

  protected readonly Math = Math;
  protected readonly voiceOptions = VOICE_OPTIONS;
  protected readonly presets = PROMPT_PRESETS;

  protected readonly saving = signal(false);
  protected readonly testingVoice = signal(false);
  protected readonly testError = signal<string | null>(null);
  protected readonly audioDevices = signal<MediaDeviceInfo[]>([]);

  protected draft: VoiceAssistantSettings = this.cloneSettings(this.voiceStore.settings());
  protected newPromptLabel = '';
  protected newPromptText = '';
  protected newPromptCategory: CustomVoicePrompt['category'] = 'general';

  ngOnInit() {
    this.draft = this.cloneSettings(this.voiceStore.settings());
    this.loadAudioDevices();
  }

  private cloneSettings(s: VoiceAssistantSettings): VoiceAssistantSettings {
    return { ...s, quickPrompts: s.quickPrompts.map((p) => ({ ...p })) };
  }

  private async loadAudioDevices() {
    if (!isPlatformBrowser(this.platformId) || !navigator.mediaDevices?.enumerateDevices) return;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      this.audioDevices.set(devices.filter((d) => d.kind === 'audiooutput'));
    } catch {
      this.audioDevices.set([]);
    }
  }

  emitLivePreview() {
    this.liveAudioChanged.emit({ volume: this.draft.outputVolume, speed: this.draft.playbackSpeed });
  }

  applyPreset(tone: VoiceTone, maxLength: VoiceLength, prompt: string) {
    this.draft.tone = tone;
    this.draft.maxLength = maxLength;
    this.draft.customSystemPrompt = prompt;
    this.notify.success('Preset applied. Click Save to apply globally.');
  }

  addQuickPrompt() {
    const text = this.newPromptText.trim();
    if (!text) {
      this.notify.warning('প্রশ্নটি লিখুন (Enter prompt text).');
      return;
    }
    if (this.draft.quickPrompts.length >= 20) {
      this.notify.warning('Maximum 20 quick prompts allowed.');
      return;
    }
    const label = (this.newPromptLabel.trim() || text).slice(0, 60);
    this.draft.quickPrompts = [
      ...this.draft.quickPrompts,
      { id: `qp-${Date.now().toString(36)}`, label, prompt: text.slice(0, 400), category: this.newPromptCategory },
    ];
    this.newPromptLabel = '';
    this.newPromptText = '';
  }

  removeQuickPrompt(id: string) {
    this.draft.quickPrompts = this.draft.quickPrompts.filter((p) => p.id !== id);
  }

  async save() {
    this.saving.set(true);
    try {
      const { syncedCloud } = await this.voiceStore.saveSettings(this.draft);
      const latest = this.voiceStore.settings();
      this.draft = this.cloneSettings(latest);
      this.saved.emit(latest);
      if (syncedCloud) {
        this.notify.success('Voice settings saved & synced to cloud!');
      } else {
        this.notify.success('Voice settings saved locally and applied.');
      }
    } catch {
      this.notify.error('Could not save voice settings.');
    } finally {
      this.saving.set(false);
    }
  }

  async resetAll() {
    this.saving.set(true);
    try {
      await this.voiceStore.resetDefaults();
      const latest = this.voiceStore.settings();
      this.draft = this.cloneSettings(latest);
      this.saved.emit(latest);
      this.notify.success('Voice assistant defaults restored.');
    } finally {
      this.saving.set(false);
    }
  }

  async testVoice() {
    if (!isPlatformBrowser(this.platformId)) return;
    this.testError.set(null);
    this.testingVoice.set(true);
    const chosenVoice: VoiceName = this.draft.voiceName;
    const sampleText = this.draft.language === 'en'
      ? `Hello, I am ${this.draft.assistantName}, your executive ERP voice assistant for Sohel Enterprise.`
      : `আসসালামু আলাইকুম! আমি ${this.draft.assistantName}, সোহেল এন্টারপ্রাইজের ভয়েস সহকারী। অডিও সেটিংস ঠিকমতো কাজ করছে।`;
    try {
      const headers = await this.fb.authHeaders({ 'Content-Type': 'application/json' });
      const resp = await fetch('/api/ai/tts', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          text: sampleText,
          language: this.draft.language,
          voiceName: chosenVoice,
          style: this.voiceStore.getSpeechStyleDescription(),
        }),
      });
      const json = (await resp.json()) as { audioData?: string; mimeType?: string; error?: string };
      if (!resp.ok || !json.audioData) {
        throw new Error(json.error || 'Voice test failed. Check GEMINI_API_KEY.');
      }
      const audio = new Audio(`data:${json.mimeType || 'audio/wav'};base64,${json.audioData}`);
      audio.volume = Math.min(1, Math.max(0, this.draft.outputVolume));
      audio.playbackRate = Math.min(1.3, Math.max(0.8, this.draft.playbackSpeed));
      const sinkCapable = audio as HTMLAudioElement & { setSinkId?: (id: string) => Promise<void> };
      if (this.draft.audioOutputDeviceId && typeof sinkCapable.setSinkId === 'function') {
        await sinkCapable.setSinkId(this.draft.audioOutputDeviceId).catch(() => { /* fallback to default */ });
      }
      await audio.play();
      this.notify.success(`Playing test sample (${chosenVoice}).`);
    } catch (err) {
      this.testError.set(err instanceof Error ? err.message : 'Unable to test voice output.');
    } finally {
      this.testingVoice.set(false);
    }
  }
}
