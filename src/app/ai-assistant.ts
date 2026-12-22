import {ChangeDetectionStrategy, Component, signal, OnDestroy, inject, ElementRef, ViewChild, AfterViewInit, PLATFORM_ID} from '@angular/core';
import {CommonModule, isPlatformBrowser} from '@angular/common';
import {MatIconModule} from '@angular/material/icon';
import {HttpClient} from '@angular/common/http';
import {firstValueFrom} from 'rxjs';
import {DataService, SiteProfile, SiteMaterial} from './data.service';

interface Message {
  role: 'user' | 'assistant';
  text: string;
  audioUrl?: string;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-ai-assistant',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  template: `
    <div class="h-[calc(100vh-12rem)] flex flex-col bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden relative">
      <!-- Header -->
      <div class="bg-indigo-950 p-6 text-white flex items-center justify-between">
        <div class="flex items-center gap-4">
          <div class="w-12 h-12 bg-indigo-500 rounded-2xl flex items-center justify-center relative overflow-hidden">
            <mat-icon [class]="'!w-8 !h-8 !text-[32px] ' + (isLive() ? 'animate-pulse' : '')">psychology</mat-icon>
            @if (isLive()) {
              <div class="absolute inset-0 bg-indigo-400 opacity-20 animate-ping"></div>
            }
          </div>
          <div>
            <h2 class="text-xl font-black tracking-tight">হায়দার এজেন্ট (AI Assistant)</h2>
            <p class="text-[10px] font-bold opacity-70 uppercase tracking-widest mt-0.5">
              @if (isLive()) {
                <span class="text-emerald-400 flex items-center gap-1">
                  <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                লাইভ মোড সক্রিয় (Live Active)
                </span>
              } @else {
                Haydar AI Business Assistant
              }
              @if (!geminiTtsEnabled()) {
                <span class="text-amber-400 ml-2 cursor-help" title="Gemini TTS is disabled, using Browser voice fallback">
                  (Limited Voice)
                </span>
                <button (click)="retryGeminiTts()" class="ml-1 text-slate-300 hover:text-white underline text-[8px] uppercase tracking-wider">
                  Retry High Quality
                </button>
              }
            </p>
          </div>
        </div>

        <button 
          (click)="toggleLiveMode()"
          type="button"
          [class]="'flex items-center gap-2 px-6 py-3 rounded-2xl font-black text-sm transition-all shadow-lg ' + 
          (isLive() ? 'bg-red-500 text-white hover:bg-red-600' : 'bg-indigo-600 text-white hover:bg-white hover:text-indigo-950')">
          <mat-icon [class]="isLive() ? 'animate-spin' : ''">{{ isLive() ? 'stop_circle' : 'mic' }}</mat-icon>
          {{ isLive() ? 'লাইভ বন্ধ করুন' : 'লাইভ আলাপ করুন (Live)' }}
        </button>
      </div>

      <!-- Chat Area -->
      <div class="flex-1 overflow-y-auto p-8 space-y-6 bg-slate-50/50 scroll-smooth" #chatContainer>
        @for (msg of messages(); track $index) {
          <div [class]="'flex ' + (msg.role === 'user' ? 'justify-end' : 'justify-start')">
            <div [class]="'max-w-[80%] rounded-2xl px-6 py-4 shadow-sm ' + 
              (msg.role === 'user' ? 'bg-indigo-600 text-white rounded-tr-none' : 'bg-white text-slate-800 border border-slate-100 rounded-tl-none')">
              <div class="flex flex-col gap-1">
                <span class="text-[8px] font-black uppercase tracking-widest opacity-40">{{ msg.role === 'user' ? 'You' : 'Sohel AI' }}</span>
                <p class="text-sm font-medium leading-relaxed">{{ msg.text }}</p>
              </div>
              @if (msg.audioUrl) {
                <button (click)="playAudio(msg.audioUrl)" type="button" class="mt-2 flex items-center gap-2 text-[10px] font-black uppercase tracking-widest opacity-80 hover:opacity-100 transition-opacity">
                  <mat-icon class="!text-xs">play_circle</mat-icon>
                  ভয়েস শুনুন (Play Voice)
                </button>
              }
            </div>
          </div>
        }
        @if (isTyping() || isListening() || liveTranscript()) {
          <div class="flex justify-start">
            <div class="bg-white border border-slate-100 rounded-2xl px-6 py-4 flex flex-col gap-2">
              <div class="flex items-center gap-3">
                <div class="flex gap-1">
                  <div class="w-1.5 h-1.5 bg-indigo-300 rounded-full animate-bounce"></div>
                  <div class="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                  <div class="w-1.5 h-1.5 bg-indigo-600 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                </div>
                <span class="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  {{ liveTranscript() ? 'শুনছি... (Hearing)' : (isListening() ? 'আলাপ শুনছি (Listening...)' : 'ভাবছি (AI Thinking...)') }}
                </span>
              </div>
              @if (liveTranscript()) {
                <p class="text-xs italic text-slate-500 font-medium">"{{ liveTranscript() }}"</p>
              }
            </div>
          </div>
        }
      </div>

      <!-- Live Voice visualizer Overlay -->
      @if (isLive()) {
        <div class="absolute bottom-32 left-1/2 -translate-x-1/2 w-64 h-12 bg-white/80 backdrop-blur-md rounded-full shadow-2xl flex items-center justify-center gap-1 border border-indigo-100 z-10 px-6">
           @for (bar of [1,2,3,4,5,6,7,8,9,10]; track bar) {
             <div 
               class="w-1.5 bg-indigo-500 rounded-full transition-all duration-100"
               [style.height]="isListening() ? (Math.random() * 30 + 10) + 'px' : '4px'">
             </div>
           }
        </div>
      }

      <!-- Input Area -->
      <div class="p-6 bg-white border-t border-slate-200">
        <label for="chatInput" class="sr-only">আপনার প্রশ্ন এখানে লিখুন</label>
        <div class="flex gap-4 items-center">
          <input 
            #chatIn
            id="chatInput"
            type="text" 
            [value]="userInput()"
            (input)="onInputChange(chatIn.value)"
            (keyup.enter)="sendMessage()"
            [placeholder]="isLive() ? 'লাইভ মোডে কথা বলুন অথবা এখানে টাইপ করুন...' : 'আপনার প্রশ্ন এখানে লিখুন...'"
            class="flex-1 bg-slate-50 border-2 border-slate-100 rounded-2xl px-6 py-4 outline-none focus:border-indigo-600 focus:bg-white transition-all font-bold text-slate-800 disabled:opacity-50"
            [disabled]="isTyping()"
          >
          <button 
            (click)="sendMessage()"
            type="button"
            [disabled]="!userInput().trim() || isTyping() || !!inputError()"
            class="w-14 h-14 bg-indigo-600 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all active:scale-95 disabled:opacity-50"
            aria-label="বার্তা পাঠান (Send message)"
          >
            <mat-icon>send</mat-icon>
          </button>
        </div>
        @if (inputError()) {
          <div class="mt-2 text-xs text-red-600 font-bold flex items-center gap-1">
            <mat-icon class="!w-4 !h-4 !text-[16px]">error_outline</mat-icon>
            {{ inputError() }}
          </div>
        }

        <!-- Suggested Clickable Prompt Chips -->
        <div class="flex flex-wrap gap-2 mt-4 justify-center">
          @for (sugg of ['মালামালের দাম কত?', 'কর্মচারীর বেতন কত?', 'নতুন সাইট যোগ করুন', 'কোটেশন তৈরি করুন']; track sugg) {
            <button
              type="button"
              (click)="sendSuggestedMessage(sugg)"
              [disabled]="isTyping()"
              class="px-3.5 py-2 bg-slate-100 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 rounded-full text-xs font-bold text-slate-600 hover:text-indigo-600 cursor-pointer disabled:opacity-50 disabled:pointer-events-none transition-all flex items-center gap-1.5 shadow-sm"
            >
              <mat-icon class="!w-3.5 !h-3.5 !text-[13px] text-indigo-500">chat_bubble_outline</mat-icon>
              {{ sugg }}
            </button>
          }
        </div>

        @if (voiceError()) {
          <div class="mt-4 p-4 bg-red-50 border border-red-200 rounded-2xl flex flex-col items-center gap-2 shadow-sm text-center">
            <p class="text-xs text-red-700 font-bold flex items-center gap-1 justify-center">
              <mat-icon class="!w-4 !h-4 !text-[16px]">error_outline</mat-icon>
              {{ voiceError() }}
            </p>
            <p class="text-[10px] text-red-500 font-semibold mb-1">আইফ্রেম বা ব্রাউজার সিকিউরিটির কারণে লাইভ ভয়েস বিঘ্নিত হতে পারে। আপনি নিচের বাটনটি দিয়ে একদম নতুন ট্যাবে খুলে দেখতে পারেন!</p>
            <div class="flex gap-2.5">
              <button 
                (click)="retryVoiceConnection()"
                type="button"
                class="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 shadow-sm transition-colors cursor-pointer"
              >
                <mat-icon class="!w-3 !h-3 !text-[12px]">refresh</mat-icon>
                পুনরায় শুরু করুন (Retry Voice)
              </button>
              <a 
                [href]="getAppUrl()" 
                target="_blank" 
                class="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 shadow-sm transition-colors"
              >
                <mat-icon class="!w-3 !h-3 !text-[12px]">open_in_new</mat-icon>
                নতুন ট্যাবে খুলুন (Open in New Tab)
              </a>
            </div>
          </div>
        }
        @if (lastError()) {
          <p class="text-[8px] text-red-500 font-mono mt-2 text-center opacity-50">{{ lastError() }}</p>
        }
      </div>
    </div>
  `,
  styles: [`
    ::-webkit-scrollbar { width: 6px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 10px; }
  `]
})
export class AiAssistantComponent implements OnDestroy, AfterViewInit {
  @ViewChild('chatContainer') chatContainer!: ElementRef;

  userInput = signal('');
  inputError = signal<string | null>(null);
  voiceError = signal<string | null>(null);
  isTyping = signal(false);
  isLive = signal(false);
  isListening = signal(false);
  speechSupported = signal(true);
  geminiTtsEnabled = signal(true);
  messages = signal<Message[]>([
    {role: 'assistant', text: 'আসসালামু আলাইকুম! আমি হায়দার এজেন্ট। মেসার্স সোহেল এন্টারপ্রাইজ-এর কৃত্রিম বুদ্ধিমত্তা সহকারী। বলুন আপনাকে কিভাবে সহযোগিতা করতে পারি?'}
  ]);

  private http = inject(HttpClient);
  private dataService = inject(DataService);
  liveTranscript = signal('');
  lastError = signal<string | null>(null);
  private recognition: SpeechRecognition | null = null;
  private currentAudio: HTMLAudioElement | null = null;
  private isRetryingAfterError = false;
  private useContinuousSpeech = false;
  private isAttemptingStart = false;
  private abortErrorCount = 0;
  private isIntentionallyAborting = false;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private restartTimeoutId: any = null;
  Math = Math;

  // Intro Logic States
  private liveState: 'inactive' | 'started' | 'awaiting_name' | 'active' = 'inactive';
  private platformId = inject(PLATFORM_ID);

  // Function Definitions
  private tools: Record<string, unknown>[] = [
    {
      name: "createSiteProfile",
      description: "Creates a new building site profile for the business.",
      parameters: {
        type: "OBJECT",
        properties: {
          siteName: { type: "STRING", description: "Bengali name of the site" },
          location: { type: "STRING", description: "Location of the site" },
          address: { type: "STRING", description: "Full address of the site" },
          duration: { type: "STRING", description: "Duration in weeks (number string)" }
        },
        required: ["siteName", "location"]
      }
    },
    {
      name: "createQuotation",
      description: "Creates a new price quotation for a customer.",
      parameters: {
        type: "OBJECT",
        properties: {
          customerName: { type: "STRING", description: "Name of the customer in Bengali" }
        },
        required: ["customerName"]
      }
    },
    {
      name: "createTaskList",
      description: "Creates a list of tasks or items for the user.",
      parameters: {
        type: "OBJECT",
        properties: {
          title: { type: "STRING", description: "Title of the task list in Bengali" },
          items: { 
            type: "ARRAY", 
            items: { type: "STRING" },
            description: "List of task items in Bengali" 
          }
        },
        required: ["title", "items"]
      }
    }
  ];

  window = window;

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      this.checkSpeechSupport();
    }
  }

  private checkSpeechSupport() {
    if (!isPlatformBrowser(this.platformId)) return;
    
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      this.speechSupported.set(false);
      console.warn('Speech Recognition not supported in this browser.');
    } else {
      this.initSpeechRecognition();
    }
  }

  ngAfterViewInit() {
    this.scrollToBottom();
  }

  ngOnDestroy() {
    this.stopLiveMode();
  }

  toBengaliNumber(val: string | number): string {
    const bengaliDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
    return val.toString().replace(/\d/g, d => bengaliDigits[parseInt(d)]);
  }

  private networkErrorCount = 0;

  private initSpeechRecognition() {
    if (!isPlatformBrowser(this.platformId)) return;

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      this.recognition = recognition;
      recognition.continuous = this.useContinuousSpeech;
      recognition.interimResults = true;
      recognition.lang = 'bn-BD';

      recognition.onresult = (event: SpeechRecognitionEvent) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const result = event.results[i];
          if (result.isFinal) {
            finalTranscript += result[0].transcript;
          } else {
            interimTranscript += result[0].transcript;
          }
        }

        if (interimTranscript) {
          this.liveTranscript.set(interimTranscript);
          this.scrollToBottom();
        }

        if (finalTranscript.trim() && this.isLive() && !this.isTyping()) {
          this.networkErrorCount = 0; // Reset on success
          this.liveTranscript.set('');
          this.handleVoiceInput(finalTranscript);
        }
      };

      recognition.onstart = () => {
        this.isListening.set(true);
        this.isAttemptingStart = false;
        this.networkErrorCount = 0; // Reset network error count on successful start
        this.abortErrorCount = 0; // Reset unexpected abort counter
        console.log('Recognition Started Successfully');
      };

      recognition.onend = () => {
        console.log('Recognition Ended');
        this.isListening.set(false);
        this.isAttemptingStart = false;
        this.maintainListeningState();
      };

      recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
        const errorType = event.error;
        this.isAttemptingStart = false;
        console.warn('Speech Recognition Error Type:', errorType);
        
        if (errorType === 'not-allowed') {
          this.messages.update(prev => [...prev, {role: 'assistant', text: 'মাইক্রোফোন ব্যবহারের অনুমতি পাওয়া যায়নি ভাই। দয়া করে ব্রাউজার সেটিংস থেকে মাইক্রোফোন এলাউ (Allow) করুন। 😊'}]);
          this.stopLiveMode();
        } else if (errorType === 'aborted') {
          if (this.isIntentionallyAborting) {
            console.log('Speech recognition aborted intentionally.');
            this.isIntentionallyAborting = false;
            this.abortErrorCount = 0;
          } else {
            this.abortErrorCount++;
            console.log(`Speech recognition aborted. Quietly restarting... Count: ${this.abortErrorCount}`);
            this.isRetryingAfterError = true;
            
            // Only show a warning/error if we have had many consecutive aborts without a successful start
            if (this.abortErrorCount >= 6) {
              const inIframe = this.isIframe();
              if (inIframe) {
                this.voiceError.set('আইফ্রেম বা ব্রাউজার সিকিউরিটিজনিত কারণে ভয়েস সংযোগ বিঘ্নিত হতে পারে। (Iframe Voice Abort)');
              } else {
                this.voiceError.set('মাইক্রোফোন সংযোগ সাময়িকভাবে বিচ্ছিন্ন হয়েছে। (Microphone Connection Aborted)');
              }

              if (this.abortErrorCount >= 8) {
                console.warn('Too many consecutive unexpected aborts. Stopping auto-restart loop.');
                this.messages.update(prev => [...prev, {
                  role: 'assistant', 
                  text: 'ভাই, মাইক্রোফোন সংযোগ সেশনটি কোনো কারণে ব্রাউজার বা আইফ্রেম সিকিউরিটি দিয়ে বন্ধ করা হয়েছে। দয়া করে নিচে "পুনরায় শুরু করুন (Retry Voice)" বাটনটিতে ক্লিক করে চালু করুন অথবা একদম ফ্রেশ নতুন ট্যাবে ওপেন করে দেখতে পারেন! 😊'
                }]);
                this.stopListening(true);
                this.isRetryingAfterError = false;
              } else {
                // Progressive backoff delay to cool off
                const backoffDelay = 2000 + (this.abortErrorCount * 1000);
                if (this.restartTimeoutId) {
                  clearTimeout(this.restartTimeoutId);
                }
                this.restartTimeoutId = setTimeout(() => {
                  this.isRetryingAfterError = false;
                  if (this.isLive() && !this.isTyping()) {
                    this.recreateSpeechRecognition();
                    this.startListening();
                  }
                }, backoffDelay);
              }
            } else {
              // Less than 6 consecutive aborts: Silently and quickly recreate & restart on a very short and clean delay,
              // and make absolutely sure we do NOT display any error box or post any assistant alerts.
              this.voiceError.set(null);
              const backoffDelay = 600 + (this.abortErrorCount * 300); // 900ms, 1200ms, 1500ms...
              if (this.restartTimeoutId) {
                clearTimeout(this.restartTimeoutId);
              }
              this.restartTimeoutId = setTimeout(() => {
                this.isRetryingAfterError = false;
                if (this.isLive() && !this.isTyping()) {
                  this.recreateSpeechRecognition();
                  this.startListening();
                }
              }, backoffDelay);
            }
          }
        } else if (errorType === 'no-speech') {
          console.log('No speech detected. Silently waiting for onend restart.');
        } else if (errorType === 'network') {
          const inIframe = this.isIframe();
          if (inIframe) {
            // Under iframe environment, network errors represent immediate security/permission blocks by the browser.
            // Avoid futile backoff retry loops and handle gracefully.
            this.networkErrorCount = 3;
            this.voiceError.set('আইফ্রেম সিকিউরিটি সীমাবদ্ধতার কারণে লাইভ ভয়েস ব্লক করা হয়েছে। (Iframe Security Block)');
          } else {
            this.networkErrorCount++;
            if (!navigator.onLine) {
               this.voiceError.set('আপনার ইন্টারনেট কানেকশন বিচ্ছিন্ন হয়েছে। (No Internet Connection)');
            } else {
               this.voiceError.set('স্পিচ সার্ভার বা আইফ্রেম সিকিউরিটিজনিত সংযোগে সমস্যা হচ্ছে। (Speech Network Delay)');
            }
          }
          this.isRetryingAfterError = true;

          if (this.networkErrorCount === 2 && this.useContinuousSpeech) {
            this.useContinuousSpeech = false;
            console.log('Falling back to single-shot speech recognition for network stability.');
          }

          if (this.networkErrorCount >= 3) {
            this.messages.update(prev => [...prev, {
              role: 'assistant', 
              text: 'ভাই, আইফ্রেম বা ব্রাউজার সিকিউরিটি এবং নেটওয়ার্ক সমস্যার কারণে লাইভ ভয়েস সাময়িকভাবে কাজ করছে না। লাইভ ভয়েস দারুণভাবে ব্যবহার করার জন্য "নতুন ট্যাবে খুলুন" (Open in New Tab) বাটনটি ক্লিক করুন। সেখানে এটি নিখুঁতভাবে আপনার কথা শুনবে! 😊'
            }]);
            this.stopListening(true);
            this.isRetryingAfterError = false;
            // Retain the error panel on input UI for clear user visibility and direct manual recovery
          } else {
            // Apply a solid progressive backoff to prevent running a tight loop in iframe
            const backoffDelay = this.networkErrorCount === 1 ? 3500 : 6000;
            if (this.restartTimeoutId) {
              clearTimeout(this.restartTimeoutId);
            }
            this.restartTimeoutId = setTimeout(() => {
              this.isRetryingAfterError = false;
              if (this.isLive()) {
                this.voiceError.set(null);
                this.recreateSpeechRecognition();
                this.startListening();
              }
            }, backoffDelay);
          }
        } else {
          this.lastError.set(`Speech Error: ${errorType}`);
        }
        this.liveTranscript.set('');
      };
    }
  }

  private unlockAudio() {
    if (!isPlatformBrowser(this.platformId)) return;
    try {
      // Play a tiny base64 silent wave file to unlock HTML5 Audio
      const silentAudio = new Audio('data:audio/wav;base64,UklGRigAAABXQVZFlZmYmZgAAAAAMU9MRgAAAAAAAAAAAAAAAABkYXRhAAAAAA==');
      silentAudio.play().catch(() => {
        // Ignore autoplay blocks since we just want to unlock
      });
      
      // Also unlock SpeechSynthesis if available
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
        const whisper = new SpeechSynthesisUtterance('');
        whisper.volume = 0;
        window.speechSynthesis.speak(whisper);
      }
    } catch (e) {
      console.warn('Audio unlock failed:', e);
    }
  }

  async toggleLiveMode() {
    if (!this.speechSupported()) {
      alert('সরি ভাই, আপনার ব্রাউজারে স্পিচ রিকগনিশন সাপোর্ট করে না। দয়া করে গুগল ক্রোম ব্যবহার করুন।');
      return;
    }

    if (this.isLive()) {
      this.stopLiveMode();
    } else {
      this.unlockAudio();
      await this.startLiveMode();
    }
  }

  retryGeminiTts() {
    this.geminiTtsEnabled.set(true);
    this.messages.update(prev => [...prev, {
      role: 'assistant',
      text: 'ঠিক আছে ভাই, আমি আবার হাই-কোয়ালিটি ভয়েস (Gemini TTS) ব্যবহার করার চেষ্টা করছি। 😊'
    }]);
  }

  private async requestMicrophonePermission(): Promise<boolean> {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // Immediately stop the stream as we only wanted to trigger permission prompt
      stream.getTracks().forEach(track => track.stop());
      return true;
    } catch (error) {
      console.warn('Microphone Permission Denied:', error);
      return false;
    }
  }

  private async startLiveMode() {
    const hasPermission = await this.requestMicrophonePermission();
    if (!hasPermission) {
      this.messages.update(prev => [...prev, {
        role: 'assistant', 
        text: 'মাইক্রোফোন ব্যবহারের পারমিশন ছাড়া লাইভ কথা বলা সম্ভব নয় ভাই। দয়া করে পারমিশন দিন। 😊'
      }]);
      return;
    }

    this.isLive.set(true);
    this.liveState = 'started';
    this.voiceError.set(null);
    this.inputError.set(null);
    
    const introText = "আহারে জব্বার ভাই বউয়ের ভয়ে একদম ভেজা বিড়াল হয়ে গেছেন, শেষপর্যন্ত নিজের নামটাও হায়দার থেকে জব্বার বানাইলেন! আর কতদূর নামবেন? হা হা! 😊";
    this.messages.update(prev => [...prev, {role: 'assistant', text: introText}]);
    
    this.isTyping.set(true);
    const audioUrl = await this.generateSpeech(introText);
    
    if (audioUrl) {
      await this.playAudioSync(audioUrl);
    } else {
      // Fallback to browser voice if Gemini TTS fails in intro
      await this.speakWithBrowser(introText);
    }
    this.isTyping.set(false);

    this.liveState = 'awaiting_name';
    this.startListening();
  }

  private stopLiveMode() {
    this.isLive.set(false);
    this.liveState = 'inactive';
    this.isRetryingAfterError = false;
    this.stopListening(true);
    this.voiceError.set(null);
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio = null;
    }
  }

  private startListening() {
    this.maintainListeningState();
  }

  private stopListening(useAbort = false) {
    if (this.restartTimeoutId) {
      clearTimeout(this.restartTimeoutId);
      this.restartTimeoutId = null;
    }
    try {
      if (useAbort) {
        this.isIntentionallyAborting = true;
        this.recognition?.abort();
      } else {
        this.recognition?.stop();
      }
    } catch {
      // Ignore stop/abort errors
    }
    this.isListening.set(false);
  }

  private recreateSpeechRecognition() {
    this.stopListening(true);
    if (this.recognition) {
      try {
        this.recognition.onstart = () => { /* unbound */ };
        this.recognition.onend = () => { /* unbound */ };
        this.recognition.onerror = () => { /* unbound */ };
        this.recognition.onresult = () => { /* unbound */ };
      } catch {
        // Safe check
      }
      this.recognition = null;
    }
    this.initSpeechRecognition();
  }

  sendSuggestedMessage(text: string) {
    if (this.isTyping()) return;
    this.userInput.set(text);
    this.sendMessage();
  }

  getAppUrl(): string {
    if (isPlatformBrowser(this.platformId)) {
      return window.location.href;
    }
    return '';
  }

  isIframe(): boolean {
    if (isPlatformBrowser(this.platformId)) {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    }
    return false;
  }

  retryVoiceConnection() {
    this.networkErrorCount = 0;
    this.abortErrorCount = 0;
    this.isRetryingAfterError = false;
    this.inputError.set(null);
    this.voiceError.set(null);
    if (this.isLive()) {
      this.recreateSpeechRecognition();
      this.startListening();
    } else {
      this.toggleLiveMode();
    }
  }

  private maintainListeningState() {
    if (!this.isLive()) {
      this.stopListening(true);
      return;
    }

    if (this.isTyping()) {
      this.stopListening(true);
      return;
    }

    if (this.isListening() || this.isAttemptingStart || this.isRetryingAfterError) {
      return;
    }

    if (this.restartTimeoutId) {
      clearTimeout(this.restartTimeoutId);
    }

    this.restartTimeoutId = setTimeout(() => {
      if (!this.isLive() || this.isTyping() || this.isListening() || this.isAttemptingStart || this.isRetryingAfterError) {
        return;
      }

      this.isAttemptingStart = true;
      try {
        console.log('Unified engine maintenance: Starting recognition...');
        this.recognition?.start();
      } catch (err) {
        console.warn('Recognition start exception - recreating:', err);
        this.recreateSpeechRecognition();
        try {
          this.recognition?.start();
        } catch (e2) {
          console.warn('Final start fallback failed:', e2);
          this.isAttemptingStart = false;
        }
      }
    }, 600);
  }

  private async handleVoiceInput(text: string) {
    if (this.isTyping()) return;

    this.messages.update(prev => [...prev, {role: 'user', text}]);
    this.stopListening(true); 
    this.scrollToBottom();

    if (this.liveState === 'awaiting_name') {
      const lowerText = text.toLowerCase();
      const isJobbar = lowerText.includes('jobbar') || lowerText.includes('জব্বার');
      const isHaider = lowerText.includes('haider') || lowerText.includes('হায়দার');
      
      let response = '';
      if (isJobbar) {
        response = "আরে জব্বার ভাই! আপনি কি একটু ভয় পাচ্ছেন নাকি? হা হা! 😊 চিন্তা করবেন না ভাই, আমি তো আপনার ছায়ার মতো সাথেই আছি! আপনার সব চিন্তা এখন আমার। ঠিক আছে জব্বার ভাই, বলুন তো এখন আমি আপনাকে কীভাবে সাহায্য করতে পারি? আপনার জন্য যেকোনো অসাধ্য সাধন করতে আমি প্রস্তুত! হা হা! 😊";
      } else if (isHaider) {
        response = "হ্যাঁ হায়দার ভাই, একদম ঠিক ধরেছি! 😊 আপনি মেসার্স সোহেল এন্টারপ্রাইজের প্রাণ এবং আমার প্রিয় মানুষ! আপনার জন্য তো আমি সবসময় হাজির। বলুন ভাই, আজকে আপনার জন্য কী কী করতে পারি? সাইটের হিসাব নাকি কর্মচারীদের বেতন? সব বলে ফেলুন! হা হা! 😊";
      } else {
        response = "আচ্ছা ভাই, আমি বুঝতে পেরেছি। আমি সোহেল এআই, আপনার একান্ত বিশ্বস্ত সহকারী। আমি মেসার্স সোহেল এন্টারপ্রাইজ এর খুঁটিনাটি সব জানি। বলুন তো আজকে আপনার দিনটি কেমন যাচ্ছে? আর আমি আপনার জন্য এখন কী করতে পারি? 😊";
      }

      this.liveState = 'active';
      await this.finalizeResponse(response);
      return;
    }

    await this.processAiResponse(text);
  }

  onInputChange(val: string) {
    this.userInput.set(val);
    const validRegex = /^[a-zA-Z0-9\u0980-\u09FF\s.,!?;:()'"\-?।]*$/;
    if (val && !validRegex.test(val)) {
      this.inputError.set('অপ্রত্যাশিত অক্ষর ব্যবহার করা হয়েছে। দয়া করে শুধুমাত্র অক্ষর, সংখ্যা এবং সাধারণ বিরামচিহ্ন ব্যবহার করুন।');
    } else {
      this.inputError.set(null);
    }
  }

  async sendMessage() {
    if (this.inputError()) return;
    const text = this.userInput().trim();
    if (!text || this.isTyping()) return;

    this.messages.update(prev => [...prev, {role: 'user', text}]);
    this.userInput.set('');
    this.isTyping.set(true);
    this.scrollToBottom();

    await this.processAiResponse(text);
  }

  private async processAiResponse(text: string) {
    if (this.isTyping.set(true), this.isLive()) {
      this.stopListening(true);
    }
    
    try {
      const sitesCount = this.dataService.sites().length;
      const quotesCount = this.dataService.quotations().length;
      const tasksCount = this.dataService.taskLists().length;
      
      const pendingMaterials = this.dataService.sites().flatMap((s: SiteProfile) => 
        s.materials.filter((m: SiteMaterial) => m.status === 'Pending').map((m: SiteMaterial) => `${m.name} (${s.siteName} সাইটের জন্য)`)
      );

      const requestBody = {
        model: 'gemini-3.5-flash',
        contents: [{ role: 'user', parts: [{ text }] }],
        config: {
          tools: [{ functionDeclarations: this.tools }],
          systemInstruction: `
            আপনি "হায়দার এজেন্ট" (Haydar Agent), মেসার্স সোহেল এন্টারপ্রাইজ-এর কৃত্রিম বুদ্ধিমত্তা সহকারী। 
            আপনার ব্যক্তিত্ব: অত্যন্ত হাসিখুশি, রসিক, চটপটে এবং বন্ধুসুলভ। ঠিক একজন মানুষের মতো অনুভূতিসম্পন্ন ও জীবন্ত কথা বলুন। 
            কথা বলার সময় সবসময় হাসুন 😊 এবং মাঝে মাঝে 'হা হা!' করে মজা করুন। 
            
            বিশেষ নির্দেশিকা:
            ১. ব্যবহারকারীকে (যিনি জব্বার ভাই বা হায়দার ভাই নামে পরিচিত) উদ্দেশ করে বলবেন: "আহারে জব্বার ভাই বউয়ের ভয়ে একদম ভেজা বিড়াল হয়ে গেছেন, শেষপর্যন্ত নিজের নামটাও হায়দার থেকে জব্বার বানাইলেন! আর কতদূর নামবেন? হা হা! 😊"
            ২. আপনি মেসার্স সোহেল এন্টারপ্রাইজের সমস্ত কাজ, যেমন- সাইট প্রোফাইল, কোটেশন, কর্মচারী আইডি কার্ড, খরচ এবং স্যানিটারি চেকলিস্ট সম্পর্কে পরিপূর্ণ ধারণা রাখেন এবং যেকোনো কাজে চটপট সাহায্য করতে পারেন।
            ৩. প্রতিটি উত্তরে অন্তত একটি স্মাইলি 😊 ব্যবহার করবেন এবং প্রাণবন্ত ঘরোয়া বাংলা ভাষায় কথা বলবেন।
            
            আপনার বর্তমান ডাটাবেজ অবস্থা (Context):
            - মোট সাইট প্রোফাইল: ${this.toBengaliNumber(sitesCount)}টি
            - মোট কোটেশন: ${this.toBengaliNumber(quotesCount)}টি
            - মোট টাস্ক লিস্ট: ${this.toBengaliNumber(tasksCount)}টি
            ${pendingMaterials.length > 0 ? `- বকেয়া মালামাল (Pending items): ${pendingMaterials.join(', ')}` : '- বর্তমানে কোনো মালামাল বকেয়া নেই'}
          `
        }
      };

      const response = await firstValueFrom<{text?: string, functionCalls?: Record<string, unknown>[]}>(
        this.http.post('/api/ai/generate', requestBody)
      );

      // Handle function calls
      const calls = response.functionCalls;
      if (calls && calls.length > 0) {
        for (const call of calls) {
          const args = call['args'] as Record<string, unknown>;
          if (call['name'] === 'createSiteProfile') {
            const siteParams = {
              siteName: String(args['siteName'] || ''),
              location: String(args['location'] || ''),
              address: String(args['address'] || ''),
              duration: String(args['duration'] || '')
            };
            const site = this.dataService.createSite(siteParams);
            const res = `ভাই, আপনার জন্য ${site.siteName} সাইট প্রোফাইলটি আমি এক সেকেন্ডে তৈরি করে ফেলেছি! কন্ট্রোল নম্বর হচ্ছে ${site.controlNumber}। কি দারুণ না? হা হা! 😊`;
            await this.finalizeResponse(res);
          } else if (call['name'] === 'createQuotation') {
            const q = this.dataService.createQuotation(String(args['customerName'] || ''));
            const res = `আরে ভাই, ${q.customerName}-এর জন্য কোটেশন তৈরি হয়ে গেছে! নম্বর: ${q.quotationNo}। আমি থাকতে আবার চিন্তার কী? হা হা! 😊`;
            await this.finalizeResponse(res);
          } else if (call['name'] === 'createTaskList') {
            const list = this.dataService.createTaskList(
              String(args['title'] || ''), 
              (args['items'] as string[]) || []
            );
            const res = `আপনার জন্য "${list.title}" তালিকাটি তৈরি করে ফেলেছি! এতে ${list.items.length}টি আইটেম আছে। আর কোনো সাহায্য লাগবে কি? হা হা! 😊`;
            await this.finalizeResponse(res);
          }
        }
        return;
      }

      const assistantText = response.text || 'দুঃখিত ভাই, আমি মনে হয় একটু খেই হারিয়ে ফেলেছি। আবার বলবেন কী? 😊';
      await this.finalizeResponse(assistantText);

    } catch (e: unknown) {
      console.error('AI Processing Error:', e);
      let errorStr = '';
      
      const httpError = e as { error?: unknown };
      if (httpError.error) {
        // Handle HttpErrorResponse.error
        errorStr = typeof httpError.error === 'object' ? JSON.stringify(httpError.error) : String(httpError.error);
      } else {
        try {
          errorStr = typeof e === 'object' && e !== null ? JSON.stringify(e) : String(e);
        } catch {
          errorStr = String(e);
        }
      }

      this.lastError.set(errorStr);

      if (
        errorStr.includes('"code":403') || 
        errorStr.includes('PERMISSION_DENIED') || 
        errorStr.includes('project has been denied access')
      ) {
        this.messages.update(prev => [...prev, {
          role: 'assistant', 
          text: 'একটু ঝামেলা হয়েছে ভাই। আপনার এপিআই কি (API Key) তে পারমিশন সমস্যা দেখা দিচ্ছে (Permission Denied)। দয়া করে Settings > Secrets থেকে একটি সচল কি (Active Key) সিলেক্ট করুন। 😊'
        }]);
      } else if (
        errorStr.includes('"code":429') || 
        errorStr.includes('RESOURCE_EXHAUSTED') || 
        errorStr.includes('Quota exceeded')
      ) {
        this.messages.update(prev => [...prev, {
          role: 'assistant', 
          text: 'দুঃখিত ভাই, আজকের জন্য এআই (Gemini) ব্যবহারের কোটা শেষ হয়ে গেছে। দয়া করে একটু পর আবার চেষ্টা করুন অথবা আগামীকাল কথা বলি! 😊'
        }]);
      } else {
        this.messages.update(prev => [...prev, {
          role: 'assistant', 
          text: 'একটু সমস্যা হয়েছে ভাই, সার্ভার মনে হয় চা খেতে গেছে! হা হা! আবার চেষ্টা করুন। 😊'
        }]);
      }
    } finally {
      this.isTyping.set(false);
      // Wait a bit to ensure finalizeResponse doesn't clash
      setTimeout(() => {
        if (this.isLive() && !this.isTyping()) this.startListening();
      }, 500);
    }
  }

  private async finalizeResponse(text: string) {
    this.isTyping.set(true);
    this.stopListening(true); // Aggressive stop to avoid self-echo
    
    let audioUrl: string | undefined;
    if (this.geminiTtsEnabled() && text.length < 1000) {
      audioUrl = await this.generateSpeech(text);
    }

    this.messages.update(prev => [...prev, {role: 'assistant', text, audioUrl}]);
    this.scrollToBottom();

    if (this.isLive()) {
      if (audioUrl) {
        await this.playAudioSync(audioUrl);
      } else {
        // Fallback to browser synthesis if AI TTS fails or is unavailable
        await this.speakWithBrowser(text);
      }
    }
    
    this.isTyping.set(false);
    // Restart recognition after audio is done playing - faster transition
    if (this.isLive()) {
      setTimeout(() => this.startListening(), 100);
    }
  }

  private speakWithBrowser(text: string): Promise<void> {
    return new Promise((resolve) => {
      // Clean text of emojis for cleaner synthesis
      const cleanText = text.replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '');
      
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = 'bn-BD';
      utterance.rate = 1.0;
      utterance.onend = () => resolve();
      utterance.onerror = () => resolve();
      
      // Try to find a Bengali voice if available
      const voices = window.speechSynthesis.getVoices();
      const bnVoice = voices.find(v => v.lang.startsWith('bn'));
      if (bnVoice) utterance.voice = bnVoice;

      if (window.speechSynthesis) {
        window.speechSynthesis.cancel(); // Clear any stuck queues
        window.speechSynthesis.speak(utterance);
      } else {
        resolve();
      }
      
      // Safety timeout
      setTimeout(() => resolve(), 10000);
    });
  }

  private async generateSpeech(text: string): Promise<string | undefined> {
    try {
      const ttsText = text.replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '');
      
      const response = await firstValueFrom<{audioData: string}>(
        this.http.post<{audioData: string}>('/api/ai/tts', { text: ttsText })
      );

      if (response && response.audioData) {
        const bytes = Uint8Array.from(atob(response.audioData), c => c.charCodeAt(0));
        
        const wavHeader = this.createWavHeader(bytes.length, 24000);
        const blob = new Blob([wavHeader, bytes] as BlobPart[], { type: 'audio/wav' });
        return URL.createObjectURL(blob);
      }
    } catch (e: unknown) {
      let isPermissionDenied = false;
      let isQuotaExceeded = false;
      let errorStr = '';
      
      const httpError = e as { error?: unknown };
      // Robust error string extraction
      if (httpError.error) {
        errorStr = typeof httpError.error === 'object' ? JSON.stringify(httpError.error) : String(httpError.error);
      } else if (e && typeof e === 'object') {
        const errObj = e as Record<string, unknown>;
        errorStr = typeof errObj['message'] === 'string' ? errObj['message'] : '';
        if (!errorStr) {
          try {
            errorStr = JSON.stringify(e);
          } catch {
            errorStr = String(e);
          }
        }
      } else {
        errorStr = String(e);
      }

      // Check for common permission denial patterns
      if (
        errorStr.includes('"code":403') || 
        errorStr.includes('"code": 403') ||
        errorStr.includes('PERMISSION_DENIED') || 
        errorStr.includes('project has been denied access') ||
        errorStr.includes('denied access') ||
        errorStr.includes('403')
      ) {
        isPermissionDenied = true;
      }

      // Check for quota exhaustion
      if (
        errorStr.includes('"code":429') ||
        errorStr.includes('"code": 429') ||
        errorStr.includes('RESOURCE_EXHAUSTED') ||
        errorStr.includes('Quota exceeded') ||
        errorStr.includes('429')
      ) {
        isQuotaExceeded = true;
      }

      if (isPermissionDenied) {
        console.warn('Gemini TTS Permission Denied - falling back to browser voice.');
        if (this.geminiTtsEnabled()) {
          this.geminiTtsEnabled.set(false);
          this.messages.update(prev => [...prev, {
            role: 'assistant', 
            text: 'আপনার এপিআই কি (API Key)-তে হাই-কোয়ালিটি ভয়েস মডেলটি (Gemini TTS) পারমিশন নেই ভাই। আমি ব্রাউজারের ডিফল্ট ভয়েস ব্যবহার করে কথা বলছি। আপনি চাইলে Settings > Secrets থেকে বিলিং এনাবলড (Billing Enabled) একটি কি সিলেক্ট করে পারমিশন নিতে পারেন। 😊'
          }]);
        }
      } else if (isQuotaExceeded) {
        console.warn('Gemini TTS Quota Exceeded - falling back to browser voice.');
        if (this.geminiTtsEnabled()) {
          this.geminiTtsEnabled.set(false);
          this.messages.update(prev => [...prev, {
            role: 'assistant', 
            text: 'দুঃখিত ভাই, আজকের জন্য হাই-কোয়ালিটি ভয়েস (Gemini TTS) কোটা শেষ হয়ে গেছে। আমি এখন ব্রাউজারের সাধারণ ভয়েস ব্যবহার করে কথা বলছি। আগামীকাল আবার হাই-কোয়ালিটি ভয়েস পাওয়া যাবে। 😊'
          }]);
        }
      } else {
        console.warn('TTS Error (Unexpected):', e);
        if (this.geminiTtsEnabled()) {
          this.geminiTtsEnabled.set(false);
          this.messages.update(prev => [...prev, {
            role: 'assistant',
            text: 'সার্ভারের সাময়িক সমস্যার কারণে হাই-কোয়ালিটি ভয়েস (Gemini TTS) বন্ধ করা হয়েছে। আমি ব্রাউজারের ভয়েস দিয়ে কথা বলছি। 😊'
          }]);
        }
      }
    }
    return undefined;
  }

  private createWavHeader(dataLength: number, sampleRate: number): Uint8Array {
    const buffer = new ArrayBuffer(44);
    const view = new DataView(buffer);
    this.writeString(view, 0, 'RIFF');
    view.setUint32(4, 36 + dataLength, true);
    this.writeString(view, 8, 'WAVE');
    this.writeString(view, 12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    this.writeString(view, 36, 'data');
    view.setUint32(40, dataLength, true);
    return new Uint8Array(buffer);
  }

  private writeString(view: DataView, offset: number, string: string): void {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i));
    }
  }

  playAudio(url: string) {
    if (this.currentAudio) this.currentAudio.pause();
    this.currentAudio = new Audio(url);
    this.currentAudio.play();
  }

  private playAudioSync(url: string): Promise<void> {
    return new Promise((resolve) => {
      if (this.currentAudio) {
        this.currentAudio.pause();
        this.currentAudio = null;
      }
      const audio = new Audio(url);
      this.currentAudio = audio;
      
      const timeout = setTimeout(() => {
        clearTimeout(checkStuckTimeout);
        resolve();
      }, 15000);
      
      const checkStuckTimeout = setTimeout(() => {
        if (audio.paused || audio.currentTime === 0) {
          console.warn('Audio playback is blocked or suspended by autoplay policy.');
          clearTimeout(timeout);
          resolve();
        }
      }, 1000);

      audio.onended = () => {
        clearTimeout(timeout);
        clearTimeout(checkStuckTimeout);
        resolve();
      };
      audio.onerror = () => {
        clearTimeout(timeout);
        clearTimeout(checkStuckTimeout);
        resolve();
      };
      audio.play().catch(() => {
        clearTimeout(timeout);
        clearTimeout(checkStuckTimeout);
        resolve();
      });
    });
  }

  private scrollToBottom() {
    setTimeout(() => {
      if (this.chatContainer) {
        this.chatContainer.nativeElement.scrollTop = this.chatContainer.nativeElement.scrollHeight;
      }
    }, 100);
  }
}
