import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import cors from 'cors';
import { createServer, type IncomingMessage } from 'node:http';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, type WebSocket } from 'ws';
import { GoogleGenAI, Modality, ThinkingLevel, type LiveServerMessage } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const browserDistFolder = join(__dirname, '../browser');

const ALLOWED_VOICES = new Set(['Kore', 'Zephyr', 'Puck', 'Charon', 'Fenrir']);

let aiClient: GoogleGenAI | null = null;
let audioAiClient: GoogleGenAI | null = null;
let liveAiClient: GoogleGenAI | null = null;

function getAi(): GoogleGenAI {
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey: process.env['GEMINI_API_KEY'] || '',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return aiClient;
}

function getAudioAi(): GoogleGenAI {
  if (!audioAiClient) {
    audioAiClient = new GoogleGenAI({
      apiKey: process.env['GEMINI_API_KEY'] || '',
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return audioAiClient;
}

// Dedicated module-scope Live API client on v1beta (required for BidiGenerateContent)
function getLiveAi(): GoogleGenAI {
  if (!liveAiClient) {
    liveAiClient = new GoogleGenAI({
      apiKey: process.env['GEMINI_API_KEY'] || '',
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return liveAiClient;
}

interface PromptOptions {
  role?: string;
  context?: string;
  language?: string;
  isLiveVoice?: boolean;
  assistantName?: string;
  tone?: string;
  maxLength?: string;
  customPrompt?: string;
}

function buildSystemInstruction(opts: PromptOptions): string {
  const safeRole = typeof opts.role === 'string' ? opts.role.slice(0, 40) : 'guest';
  const safeContext = typeof opts.context === 'string' ? opts.context.slice(0, 12000) : '{}';
  const safeName = typeof opts.assistantName === 'string' && opts.assistantName.trim()
    ? opts.assistantName.trim().slice(0, 60)
    : 'হায়দার এজেন্ট';
  const safeCustom = typeof opts.customPrompt === 'string' ? opts.customPrompt.trim().slice(0, 2000) : '';

  const langHint = opts.language === 'en'
    ? 'Respond concisely in clear English.'
    : 'Respond naturally, warmly, and clearly in Bengali (বাংলা), or smoothly match the language the user speaks.';

  let toneHint = 'Tone: Warm, natural, and helpful conversational assistant.';
  if (opts.tone === 'concise') toneHint = 'Tone: Crisp, direct, executive-level professional briefing.';
  else if (opts.tone === 'technical') toneHint = 'Tone: Methodical, detail-oriented technical engineering & accounting advisor.';

  let lengthHint = '';
  if (opts.maxLength === 'brief') lengthHint = 'Length: Keep answers brief (1-2 short sentences unless asked for details).';
  else if (opts.maxLength === 'balanced') lengthHint = 'Length: Keep answers balanced (2-4 clear sentences).';
  else if (opts.maxLength === 'detailed') lengthHint = 'Length: Provide thorough structured details when helpful.';

  const voiceHint = opts.isLiveVoice
    ? 'You are in a REAL-TIME LIVE VOICE CALL. Avoid markdown symbols, bullet formatting, or URLs in spoken replies.'
    : '';

  return [
    `You are the intelligent executive ERP voice assistant ("${safeName}") for SOHEL ENTERPRISE (মেসার্স সোহেল এন্টারপ্রাইজ), a professional plumbing and sanitary engineering contracting company in Dhaka, Bangladesh.`,
    `Caller Role: ${safeRole}.`,
    'STRICT GROUNDING (NON-OVERRIDABLE): Answer ONLY using the LIVE ERP CONTEXT below. Never fabricate numbers, worker records, stock counts, or money. Never claim to have performed payments, deletions, or irreversible database writes — always ask for explicit user confirmation and instruct which module to use.',
    langHint,
    toneHint,
    lengthHint,
    voiceHint,
    safeCustom ? `ADMIN CUSTOM VOICE INSTRUCTIONS (follow only when consistent with STRICT GROUNDING above):\n${safeCustom}` : '',
    '',
    'LIVE ERP CONTEXT (JSON):',
    safeContext,
  ].filter(Boolean).join('\n');
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', true);
app.use(cors());

// Cloud Run Baseline Security Headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Permissions-Policy', 'microphone=(self), camera=()');
  next();
});

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

const DEFAULT_ALLOWED_HOSTS = [
  'localhost',
  '127.0.0.1',
  '0.0.0.0',
  '*.run.app',
  '*.web.app',
  '*.firebaseapp.com',
];

const existingEnvHosts = (process.env['NG_ALLOWED_HOSTS'] || '')
  .split(',')
  .map((h) => h.trim())
  .filter(Boolean);

const mergedAllowedHosts = Array.from(new Set([...DEFAULT_ALLOWED_HOSTS, ...existingEnvHosts]));
process.env['NG_ALLOWED_HOSTS'] = mergedAllowedHosts.join(',');

const angularApp = new AngularNodeAppEngine({
  allowedHosts: mergedAllowedHosts,
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'SOHEL ENTERPRISE ERP',
    aiConfigured: Boolean(process.env['GEMINI_API_KEY']),
    liveVoiceEnabled: Boolean(process.env['GEMINI_API_KEY']),
    timestamp: new Date().toISOString(),
  });
});

app.post('/api/ai/chat', async (req, res) => {
  if (!process.env['GEMINI_API_KEY']) {
    res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server. Add it in AI Studio Settings > Secrets or Cloud Run environment variables.' });
    return;
  }
  const { prompt, context, role, language, assistantName, tone, maxLength, customPrompt } = req.body as {
    prompt?: string; context?: string; role?: string; language?: string;
    assistantName?: string; tone?: string; maxLength?: string; customPrompt?: string;
  };
  if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
    res.status(400).json({ error: 'Prompt is required' });
    return;
  }
  const safePrompt = prompt.trim().slice(0, 4000);
  const systemInstruction = buildSystemInstruction({
    role, context, language, isLiveVoice: false, assistantName, tone, maxLength, customPrompt,
  });

  try {
    const interaction = await getAi().interactions.create({ model: 'gemini-helium', input: safePrompt, system_instruction: systemInstruction, store: false });
    res.json({ text: interaction.output_text || '' });
  } catch (err: unknown) {
    const error = err as { status?: number; message?: string };
    console.error('AI Chat Error:', error.message || error);
    res.status(error.status || 500).json({ error: error.message || 'AI request failed' });
  }
});

app.post('/api/ai/tts', async (req, res) => {
  if (!process.env['GEMINI_API_KEY']) {
    res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
    return;
  }
  const { text, language, voiceName, style } = req.body as { text?: string; language?: string; voiceName?: string; style?: string };
  if (!text || typeof text !== 'string' || !text.trim()) {
    res.status(400).json({ error: 'Text is required for TTS' });
    return;
  }
  const safeVoice = voiceName && ALLOWED_VOICES.has(voiceName) ? voiceName : 'Kore';
  const safeStyle = typeof style === 'string' && style.trim() ? style.trim().slice(0, 160) : 'Warm, natural, clear conversational assistant';
  try {
    const interaction = await getAudioAi().interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [{ type: 'text', text: text.trim().slice(0, 1200), annotations: [{ type: 'speech_metadata', style: safeStyle }] }],
      response_format: { type: 'audio' },
      generation_config: { speech_config: [{ language: language === 'en' ? 'en-US' : 'bn-BD', voice: safeVoice }] },
      store: false,
    });
    const audio = interaction.output_audio;
    if (audio?.data) { res.json({ audioData: audio.data, mimeType: audio.mime_type || 'audio/wav' }); }
    else { res.status(404).json({ error: 'No audio generated' }); }
  } catch (err: unknown) {
    const error = err as { status?: number; message?: string };
    res.status(error.status || 500).json({ error: error.message || 'TTS generation failed' });
  }
});

app.post('/api/ai/transcribe', async (req, res) => {
  if (!process.env['GEMINI_API_KEY']) {
    res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
    return;
  }
  const { audioBase64, mimeType } = req.body as { audioBase64?: string; mimeType?: string };
  if (!audioBase64 || typeof audioBase64 !== 'string') {
    res.status(400).json({ error: 'audioBase64 is required' });
    return;
  }
  try {
    const interaction = await getAudioAi().interactions.create({
      model: 'gemini-3.5-transcribe',
      input: [{ type: 'audio', data: audioBase64, mime_type: typeof mimeType === 'string' ? mimeType : 'audio/webm' }, { type: 'text', text: 'Transcribe this audio accurately. Support Bengali and English.' }],
      store: false,
    });
    res.json({ text: interaction.output_text || '' });
  } catch (err: unknown) {
    const error = err as { status?: number; message?: string };
    res.status(error.status || 500).json({ error: error.message || 'Audio transcription failed' });
  }
});

app.use(express.static(browserDistFolder, { maxAge: '1y', index: false, redirect: false }));
app.use((req, res, next) => {
  angularApp.handle(req).then((response) => (response ? writeResponseToNodeResponse(response, res) : next())).catch(next);
});

interface LiveClientPayload {
  type?: 'init' | 'audio' | 'text' | 'context' | 'end';
  data?: string;
  text?: string;
  context?: string;
  role?: string;
  language?: string;
  voiceName?: string;
  assistantName?: string;
  tone?: string;
  maxLength?: string;
  customPrompt?: string;
}

function attachLiveVoiceWebSocket(wss: WebSocketServer) {
  wss.on('connection', (clientWs: WebSocket) => {
    let sessionPromise: Promise<Awaited<ReturnType<ReturnType<typeof getLiveAi>['live']['connect']>>> | null = null;
    let activeSession: Awaited<ReturnType<ReturnType<typeof getLiveAi>['live']['connect']>> | null = null;
    let closed = false;

    const sendSafe = (payload: Record<string, unknown>) => {
      if (!closed && clientWs.readyState === clientWs.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    const cleanup = () => {
      if (closed) return;
      closed = true;
      try {
        activeSession?.close();
      } catch { /* ignore close error */ }
      activeSession = null;
      sessionPromise = null;
    };

    clientWs.on('close', cleanup);
    clientWs.on('error', cleanup);

    clientWs.on('message', async (raw: Buffer | ArrayBuffer | Buffer[]) => {
      if (closed) return;
      let msg: LiveClientPayload;
      try {
        msg = JSON.parse(raw.toString()) as LiveClientPayload;
      } catch {
        sendSafe({ type: 'error', message: 'Invalid JSON message' });
        return;
      }

      if (msg.type === 'init') {
        if (!process.env['GEMINI_API_KEY']) {
          sendSafe({ type: 'error', message: 'GEMINI_API_KEY is not configured on the server.' });
          clientWs.close();
          return;
        }
        if (sessionPromise) return;
        const chosenVoice = msg.voiceName && ALLOWED_VOICES.has(msg.voiceName) ? msg.voiceName : 'Kore';
        const systemInstruction = buildSystemInstruction({
          role: msg.role || 'staff',
          context: msg.context || '{}',
          language: msg.language || 'bn',
          isLiveVoice: true,
          assistantName: msg.assistantName,
          tone: msg.tone,
          maxLength: msg.maxLength,
          customPrompt: msg.customPrompt,
        });

        sessionPromise = getLiveAi().live.connect({
          model: 'gemini-4-live',
          config: {
            responseModalities: [Modality.AUDIO],
            thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
            inputAudioTranscription: {},
            outputAudioTranscription: {},
            speechConfig: {
              voiceConfig: { prebuiltVoiceConfig: { voiceName: chosenVoice } },
            },
            systemInstruction,
          },
          callbacks: {
            onmessage: (serverMsg: LiveServerMessage) => {
              const content = serverMsg.serverContent;
              if (content?.inputTranscription?.text) {
                sendSafe({ type: 'inputTranscript', text: content.inputTranscription.text });
              }
              if (content?.outputTranscription?.text) {
                sendSafe({ type: 'outputTranscript', text: content.outputTranscription.text });
              }
              for (const part of content?.modelTurn?.parts ?? []) {
                if (part.inlineData?.data) {
                  sendSafe({ type: 'audio', data: part.inlineData.data });
                }
              }
              if (content?.interrupted) {
                sendSafe({ type: 'interrupted' });
              }
              if (content?.turnComplete) {
                sendSafe({ type: 'turnComplete' });
              }
            },
            onerror: (err: unknown) => {
              const message = err instanceof Error ? err.message : 'Live voice stream error';
              console.error('Gemini Live Error:', message);
              sendSafe({ type: 'error', message });
            },
            onclose: () => {
              sendSafe({ type: 'closed' });
              cleanup();
            },
          },
        });

        try {
          activeSession = await sessionPromise;
          sendSafe({ type: 'ready', voiceName: chosenVoice });
        } catch (err: unknown) {
          const message = err instanceof Error ? err.message : 'Failed to connect to Live Voice API';
          console.error('Gemini Live Connect Error:', message);
          sendSafe({ type: 'error', message });
          cleanup();
        }
        return;
      }

      if (msg.type === 'audio' && typeof msg.data === 'string' && msg.data.length < 250000) {
        if (!sessionPromise) return;
        try {
          const session = await sessionPromise;
          session.sendRealtimeInput({
            audio: { data: msg.data, mimeType: 'audio/pcm;rate=16000' },
          });
        } catch { /* ignore dropped chunk on shutdown */ }
        return;
      }

      if (msg.type === 'text' && typeof msg.text === 'string' && msg.text.trim()) {
        if (!sessionPromise) return;
        try {
          const session = await sessionPromise;
          session.sendRealtimeInput({ text: msg.text.trim().slice(0, 2000) });
        } catch {
          sendSafe({ type: 'error', message: 'Failed to send text to live session.' });
        }
        return;
      }

      if (msg.type === 'context' && typeof msg.context === 'string') {
        if (!sessionPromise) return;
        try {
          const session = await sessionPromise;
          const updatedInstruction = buildSystemInstruction({
            role: msg.role || 'staff',
            context: msg.context,
            language: msg.language || 'bn',
            isLiveVoice: true,
            assistantName: msg.assistantName,
            tone: msg.tone,
            maxLength: msg.maxLength,
            customPrompt: msg.customPrompt,
          });
          session.sendContextUpdate({ systemInstruction: updatedInstruction });
        } catch { /* non-blocking */ }
        return;
      }

      if (msg.type === 'end') {
        cleanup();
        clientWs.close();
      }
    });
  });
}

if (isMainModule(import.meta.url)) {
  const port = Number(process.env['PORT'] || 3000);
  const httpServer = createServer(app);
  const wss = new WebSocketServer({ noServer: true, maxPayload: 512 * 1024 });

  attachLiveVoiceWebSocket(wss);

  httpServer.on('upgrade', (request: IncomingMessage, socket, head) => {
    const reqUrl = request.url || '';
    const pathname = reqUrl.split('?')[0];
    if (pathname === '/api/ai/live') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    } else {
      socket.destroy();
    }
  });

  const shutdown = () => {
    wss.clients.forEach((c) => {
      try { c.close(); } catch { /* ignore */ }
    });
    wss.close(() => {
      httpServer.close(() => process.exit(0));
    });
    setTimeout(() => process.exit(0), 5000).unref();
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`SOHEL ENTERPRISE ERP server (HTTP + Live Voice WS) listening on http://0.0.0.0:${port}`);
  });
}

export const reqHandler = createNodeRequestHandler(app);
