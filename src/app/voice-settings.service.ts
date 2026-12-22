import { Injectable, inject, signal, effect, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { FirebaseService } from './firebase.service';

export type VoiceName = 'Kore' | 'Zephyr' | 'Puck' | 'Charon' | 'Fenrir';
export type VoiceLanguage = 'bn' | 'en';
export type VoiceTone = 'concise' | 'friendly' | 'technical';
export type VoiceLength = 'brief' | 'balanced' | 'detailed';

export interface CustomVoicePrompt {
  id: string;
  label: string;
  prompt: string;
  category: 'projects' | 'stock' | 'finance' | 'general';
}

export interface VoiceAssistantSettings {
  assistantName: string;
  voiceName: VoiceName;
  language: VoiceLanguage;
  tone: VoiceTone;
  maxLength: VoiceLength;
  greetingMessage: string;
  customSystemPrompt: string;
  outputVolume: number;      // 0.0 to 1.5 (150% via GainNode)
  playbackSpeed: number;     // 0.8 to 1.3
  autoSpeakTextReplies: boolean;
  echoCancellation: boolean;
  noiseSuppression: boolean;
  autoGainControl: boolean;
  audioOutputDeviceId: string;
  quickPrompts: CustomVoicePrompt[];
}

export const VOICE_OPTIONS: { id: VoiceName; label: string; desc: string }[] = [
  { id: 'Kore', label: 'Kore', desc: 'Warm & balanced (বাংলা-বান্ধব)' },
  { id: 'Zephyr', label: 'Zephyr', desc: 'Clear & crisp executive tone' },
  { id: 'Puck', label: 'Puck', desc: 'Energetic & conversational' },
  { id: 'Charon', label: 'Charon', desc: 'Deep & authoritative' },
  { id: 'Fenrir', label: 'Fenrir', desc: 'Steady & calm technical guide' },
];

export const PROMPT_PRESETS: { id: string; title: string; tone: VoiceTone; maxLength: VoiceLength; prompt: string }[] = [
  {
    id: 'supervisor',
    title: 'সাইট সুপারভাইজার মোড',
    tone: 'concise',
    maxLength: 'brief',
    prompt: 'Focus on active construction site progress, worker attendance, and urgent low-stock warnings. Keep answers action-oriented and easy to hear on a busy jobsite.',
  },
  {
    id: 'quotation',
    title: 'ক্লায়েন্ট কোটেশন হেল্পার',
    tone: 'friendly',
    maxLength: 'balanced',
    prompt: 'Speak politely and clearly about material rates, plumbing categories, and quotation readiness. Mention VAT or advance terms accurately when asked.',
  },
  {
    id: 'auditor',
    title: 'হিসাব ও স্টক অডিটর',
    tone: 'technical',
    maxLength: 'detailed',
    prompt: 'Prioritize exact numbers in BDT (৳), cashflow breakdowns, pending payroll, and inventory thresholds. Flag any negative or low-stock risks clearly.',
  },
  {
    id: 'executive_en',
    title: 'Executive Briefing (EN)',
    tone: 'concise',
    maxLength: 'brief',
    prompt: 'Deliver crisp executive status briefings highlighting risks, totals, and recommended next module actions.',
  },
];

export const DEFAULT_QUICK_PROMPTS: CustomVoicePrompt[] = [
  { id: 'qp-1', label: 'চলমান সাইট', prompt: 'চলমান প্রজেক্টগুলোর অবস্থা কী?', category: 'projects' },
  { id: 'qp-2', label: 'কম স্টক সতর্কতা', prompt: 'কোন মালামালের স্টক কম আছে?', category: 'stock' },
  { id: 'qp-3', label: 'ক্যাশফ্লো ও বেতন', prompt: 'আজকের ক্যাশফ্লো ও বকেয়া বেতন বলো', category: 'finance' },
  { id: 'qp-4', label: 'Workforce Summary', prompt: 'Summarize active workers, contractors, and pending leads', category: 'general' },
];

export const DEFAULT_VOICE_SETTINGS: VoiceAssistantSettings = {
  assistantName: 'হায়দার এজেন্ট',
  voiceName: 'Kore',
  language: 'bn',
  tone: 'friendly',
  maxLength: 'brief',
  greetingMessage: 'আসসালামু আলাইকুম! আমি হায়দার এজেন্ট, SOHEL ENTERPRISE-এর রিয়েল-টাইম AI ভয়েস সহকারী। উপরের "লাইভ আলাপ করুন" বাটনে চাপ দিয়ে সরাসরি বাংলায় কথা বলতে পারেন, অথবা নিচে লিখে জানতে পারেন।',
  customSystemPrompt: 'Always prioritize SOHEL ENTERPRISE operational clarity. Mention amounts in Bangladeshi Taka (৳) and clearly flag any low stock or pending payroll items.',
  outputVolume: 1.0,
  playbackSpeed: 1.0,
  autoSpeakTextReplies: false,
  echoCancellation: true,
  noiseSuppression: true,
  autoGainControl: true,
  audioOutputDeviceId: '',
  quickPrompts: DEFAULT_QUICK_PROMPTS.map((p) => ({ ...p })),
};

const STORAGE_KEY = 'se_voice_assistant_settings_v1';
const VALID_VOICES = new Set<string>(['Kore', 'Zephyr', 'Puck', 'Charon', 'Fenrir']);
const VALID_TONES = new Set<string>(['concise', 'friendly', 'technical']);
const VALID_LENGTHS = new Set<string>(['brief', 'balanced', 'detailed']);

function sanitizeSettings(raw: Partial<VoiceAssistantSettings>): VoiceAssistantSettings {
  const voiceName = VALID_VOICES.has(String(raw.voiceName)) ? (raw.voiceName as VoiceName) : DEFAULT_VOICE_SETTINGS.voiceName;
  const language: VoiceLanguage = raw.language === 'en' ? 'en' : 'bn';
  const tone = VALID_TONES.has(String(raw.tone)) ? (raw.tone as VoiceTone) : DEFAULT_VOICE_SETTINGS.tone;
  const maxLength = VALID_LENGTHS.has(String(raw.maxLength)) ? (raw.maxLength as VoiceLength) : DEFAULT_VOICE_SETTINGS.maxLength;

  const vol = Number(raw.outputVolume);
  const spd = Number(raw.playbackSpeed);

  const prompts = Array.isArray(raw.quickPrompts)
    ? raw.quickPrompts
        .filter((p): p is CustomVoicePrompt => Boolean(p && typeof p.prompt === 'string' && p.prompt.trim()))
        .slice(0, 20)
        .map((p, idx) => ({
          id: typeof p.id === 'string' && p.id ? p.id.slice(0, 60) : `qp-${idx + 1}`,
          label: (typeof p.label === 'string' && p.label.trim() ? p.label.trim() : p.prompt.trim()).slice(0, 60),
          prompt: p.prompt.trim().slice(0, 400),
          category: (['projects', 'stock', 'finance', 'general'].includes(p.category) ? p.category : 'general') as CustomVoicePrompt['category'],
        }))
    : DEFAULT_QUICK_PROMPTS.map((p) => ({ ...p }));

  return {
    assistantName: (typeof raw.assistantName === 'string' && raw.assistantName.trim() ? raw.assistantName.trim() : DEFAULT_VOICE_SETTINGS.assistantName).slice(0, 60),
    voiceName,
    language,
    tone,
    maxLength,
    greetingMessage: (typeof raw.greetingMessage === 'string' && raw.greetingMessage.trim() ? raw.greetingMessage.trim() : DEFAULT_VOICE_SETTINGS.greetingMessage).slice(0, 500),
    customSystemPrompt: (typeof raw.customSystemPrompt === 'string' ? raw.customSystemPrompt.trim() : DEFAULT_VOICE_SETTINGS.customSystemPrompt).slice(0, 2000),
    outputVolume: Number.isFinite(vol) ? Math.min(1.5, Math.max(0, vol)) : 1.0,
    playbackSpeed: Number.isFinite(spd) ? Math.min(1.3, Math.max(0.8, spd)) : 1.0,
    autoSpeakTextReplies: Boolean(raw.autoSpeakTextReplies),
    echoCancellation: raw.echoCancellation !== false,
    noiseSuppression: raw.noiseSuppression !== false,
    autoGainControl: raw.autoGainControl !== false,
    audioOutputDeviceId: typeof raw.audioOutputDeviceId === 'string' ? raw.audioOutputDeviceId.slice(0, 200) : '',
    quickPrompts: prompts.length > 0 ? prompts : DEFAULT_QUICK_PROMPTS.map((p) => ({ ...p })),
  };
}

@Injectable({ providedIn: 'root' })
export class VoiceSettingsService {
  private readonly fb = inject(FirebaseService);
  private readonly platformId = inject(PLATFORM_ID);

  readonly settings = signal<VoiceAssistantSettings>(this.loadLocal());
  readonly syncing = signal(false);
  readonly lastSavedToCloud = signal(false);

  constructor() {
    effect(() => {
      if (this.fb.authReady() && this.fb.isSignedIn() && this.fb.isActive()) {
        this.loadFromCloud();
      }
    });
  }

  private loadLocal(): VoiceAssistantSettings {
    if (!isPlatformBrowser(this.platformId)) {
      return { ...DEFAULT_VOICE_SETTINGS, quickPrompts: DEFAULT_QUICK_PROMPTS.map((p) => ({ ...p })) };
    }
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return sanitizeSettings(JSON.parse(saved) as Partial<VoiceAssistantSettings>);
      }
    } catch { /* ignore corrupted cache */ }
    return { ...DEFAULT_VOICE_SETTINGS, quickPrompts: DEFAULT_QUICK_PROMPTS.map((p) => ({ ...p })) };
  }

  private saveLocal(next: VoiceAssistantSettings) {
    if (!isPlatformBrowser(this.platformId)) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch { /* ignore storage quota */ }
  }

  async loadFromCloud(): Promise<void> {
    const db = this.fb.db;
    if (!db || !this.fb.isActive()) return;
    try {
      const snap = await getDoc(doc(db, 'settings', 'voiceAssistant'));
      if (snap.exists()) {
        const merged = sanitizeSettings(snap.data() as Partial<VoiceAssistantSettings>);
        this.settings.set(merged);
        this.saveLocal(merged);
      }
    } catch {
      // Keep local settings gracefully if cloud doc doesn't exist yet or rules aren't deployed
    }
  }

  async saveSettings(nextInput: VoiceAssistantSettings): Promise<{ syncedCloud: boolean }> {
    const clean = sanitizeSettings(nextInput);
    this.settings.set(clean);
    this.saveLocal(clean);

    let syncedCloud = false;
    const db = this.fb.db;
    const uid = this.fb.profile()?.uid;
    if (db && uid && this.fb.isAdmin()) {
      this.syncing.set(true);
      try {
        await setDoc(doc(db, 'settings', 'voiceAssistant'), {
          ...clean,
          updatedBy: uid,
          updatedAt: serverTimestamp(),
        });
        syncedCloud = true;
      } catch {
        // Saved locally; Firestore rules can be deployed separately if needed
      } finally {
        this.syncing.set(false);
      }
    }
    this.lastSavedToCloud.set(syncedCloud);
    return { syncedCloud };
  }

  async resetDefaults(): Promise<{ syncedCloud: boolean }> {
    const fresh: VoiceAssistantSettings = {
      ...DEFAULT_VOICE_SETTINGS,
      quickPrompts: DEFAULT_QUICK_PROMPTS.map((p) => ({ ...p })),
    };
    return this.saveSettings(fresh);
  }

  getSpeechStyleDescription(): string {
    const s = this.settings();
    if (s.tone === 'concise') return 'Crisp, direct, professional executive assistant';
    if (s.tone === 'technical') return 'Clear, methodical, calm technical engineering advisor';
    return 'Warm, natural, friendly conversational assistant';
  }
}
