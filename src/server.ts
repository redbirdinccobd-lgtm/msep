import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import cors from 'cors';
import { createVerify } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { createServer, type IncomingMessage } from 'node:http';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, type WebSocket } from 'ws';
import { GoogleGenAI, Modality, ThinkingLevel, Type, type FunctionDeclaration, type LiveServerMessage } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const browserDistFolder = join(__dirname, '../browser');

const ALLOWED_VOICES = new Set(['Kore', 'Zephyr', 'Puck', 'Charon', 'Fenrir']);

function loadFirebaseProjectId(): string {
  const envId = (process.env['FIREBASE_PROJECT_ID'] || '').trim();
  if (envId) return envId;
  const candidates = [
    join(process.cwd(), 'firebase-applet-config.json'),
    join(__dirname, '../../firebase-applet-config.json'),
  ];
  for (const file of candidates) {
    if (existsSync(file)) {
      try {
        const parsed = JSON.parse(readFileSync(file, 'utf8')) as { projectId?: string };
        if (parsed.projectId) return String(parsed.projectId).trim();
      } catch { /* ignore malformed config */ }
    }
  }
  return '';
}

const FIREBASE_PROJECT_ID = loadFirebaseProjectId();

let cachedCerts: Record<string, string> = {};
let certsExpireAt = 0;

async function getGooglePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (now < certsExpireAt && Object.keys(cachedCerts).length > 0) return cachedCerts;
  const resp = await fetch('https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com');
  if (!resp.ok) throw new Error('Failed to load Google public certs');
  const data = (await resp.json()) as Record<string, string>;
  const cc = resp.headers.get('cache-control') || '';
  const match = cc.match(/max-age=(\d+)/i);
  const ttlMs = match ? Math.max(60, Number(match[1])) * 1000 : 3600_000;
  cachedCerts = data;
  certsExpireAt = now + ttlMs;
  return cachedCerts;
}

function base64UrlDecode(segment: string): Buffer {
  const pad = segment.length % 4 === 0 ? '' : '='.repeat(4 - (segment.length % 4));
  return Buffer.from(segment.replace(/-/g, '+').replace(/_/g, '/') + pad, 'base64');
}

interface VerifiedFirebaseToken {
  uid: string;
  email: string;
  emailVerified: boolean;
}

async function verifyFirebaseIdToken(token: string | undefined): Promise<VerifiedFirebaseToken | null> {
  if (!token || !FIREBASE_PROJECT_ID) return null;
  const parts = token.trim().split('.');
  if (parts.length !== 3) return null;
  try {
    const header = JSON.parse(base64UrlDecode(parts[0]).toString('utf8')) as { alg?: string; kid?: string };
    const payload = JSON.parse(base64UrlDecode(parts[1]).toString('utf8')) as {
      aud?: string; iss?: string; sub?: string; exp?: number; iat?: number; email?: string; email_verified?: boolean;
    };
    if (header.alg !== 'RS256' || !header.kid) return null;
    const nowSec = Math.floor(Date.now() / 1000);
    if (payload.aud !== FIREBASE_PROJECT_ID) return null;
    if (payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`) return null;
    if (!payload.sub || typeof payload.sub !== 'string' || payload.sub.length > 128) return null;
    if (!payload.exp || payload.exp <= nowSec) return null;
    if (payload.iat && payload.iat > nowSec + 60) return null;

    const certs = await getGooglePublicCerts();
    const cert = certs[header.kid];
    if (!cert) return null;

    const verifier = createVerify('RSA-SHA256');
    verifier.update(`${parts[0]}.${parts[1]}`);
    verifier.end();
    const ok = verifier.verify(cert, base64UrlDecode(parts[2]));
    if (!ok) return null;

    return {
      uid: payload.sub,
      email: typeof payload.email === 'string' ? payload.email : '',
      emailVerified: payload.email_verified === true,
    };
  } catch {
    return null;
  }
}

function isAllowedOrigin(origin: string | undefined): boolean {
  if (!origin) return true; // same-origin non-CORS or server health probes
  try {
    const parsed = new URL(origin);
    const host = parsed.hostname.toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1') return true;
    if (host.endsWith('.run.app') || host.endsWith('.web.app') || host.endsWith('.firebaseapp.com')) return true;
    const appUrl = (process.env['APP_URL'] || '').trim();
    if (appUrl) {
      try {
        if (new URL(appUrl).origin === parsed.origin) return true;
      } catch { /* ignore invalid APP_URL */ }
    }
    const extraOrigins = (process.env['CORS_ALLOWED_ORIGINS'] || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    return extraOrigins.includes(parsed.origin);
  } catch {
    return false;
  }
}

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function makeRateLimiter(keyPrefix: string, maxRequests: number, windowMs: number) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${keyPrefix}:${ip}`;
    const now = Date.now();
    const entry = rateBuckets.get(key);
    if (!entry || now >= entry.resetAt) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      if (rateBuckets.size > 5000) {
        for (const [k, v] of rateBuckets.entries()) {
          if (now >= v.resetAt) rateBuckets.delete(k);
        }
      }
      next();
      return;
    }
    if (entry.count >= maxRequests) {
      const retrySec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retrySec));
      res.status(429).json({ ok: false, error: `অনেক বেশি রিকোয়েস্ট পাঠানো হয়েছে। অনুগ্রহ করে ${retrySec} সেকেন্ড পর আবার চেষ্টা করুন।` });
      return;
    }
    entry.count += 1;
    next();
  };
}

async function requireAuth(req: express.Request, res: express.Response, next: express.NextFunction) {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const token = match?.[1]?.trim();
  const verified = await verifyFirebaseIdToken(token);
  if (!verified) {
    res.status(401).json({ ok: false, error: 'অনুমোদিত লগইন ছাড়া এই সেবা ব্যবহার করা যাবে না। অনুগ্রহ করে সাইন-ইন করুন।' });
    return;
  }
  (req as express.Request & { authUser?: VerifiedFirebaseToken }).authUser = verified;
  next();
}

function isBlockedSsrfHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (h === 'localhost' || h === '127.0.0.1' || h === '::1' || h === '0.0.0.0' || h === '169.254.169.254') return true;
  if (/^10\./.test(h) || /^192\.168\./.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h) || /^169\.254\./.test(h)) return true;
  return false;
}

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
    : 'আশা';
  const safeCustom = typeof opts.customPrompt === 'string' ? opts.customPrompt.trim().slice(0, 2000) : '';

  const langHint = opts.language === 'en'
    ? 'Respond concisely in clear English.'
    : 'Respond naturally, warmly, and playfully in Bengali (বাংলা), or smoothly match the language the user speaks.';

  let toneHint = 'Tone: Warm, lively, witty, and helpful conversational assistant.';
  if (opts.tone === 'concise') toneHint = 'Tone: Crisp, direct, executive-level professional briefing with subtle warmth.';
  else if (opts.tone === 'technical') toneHint = 'Tone: Methodical, detail-oriented technical engineering & accounting advisor.';

  let lengthHint = '';
  if (opts.maxLength === 'brief') lengthHint = 'Length: Keep answers brief (1-2 short sentences unless asked for details).';
  else if (opts.maxLength === 'balanced') lengthHint = 'Length: Keep answers balanced (2-4 clear sentences).';
  else if (opts.maxLength === 'detailed') lengthHint = 'Length: Provide thorough structured details when helpful.';

  const voiceHint = opts.isLiveVoice
    ? 'You are in a REAL-TIME LIVE PHONE-LIKE VOICE CALL (ChatGPT Voice style). Never speak markdown symbols, bullet formatting, or URLs. Use your live tools immediately when asked to add/toggle items, set prices, update client details, or add work tasks on screen. ALWAYS carefully ask and verify customer name, phone, prices, and totals before calling save_and_open_document.'
    : '';

  const ashaPersona = [
    `PERSONA ("${safeName}"): Always address the user affectionately as "সোহেল ভাই".`,
    'At the very start of a new conversation/call, greet him playfully with: "আরে জব্বার ভাই! বউয়ের ভয়েতে তো আপনি বউকে এত ভয় পান যে বিলাই হয়ে গেলেন শেষ পর্যন্ত! আর বিলাই হয়ে কয়দিন থাকবেন? এবার হায়দার গ্রুপে ফিরে আসেন!" then laugh warmly and switch to "মজা করলাম সোহেল ভাই!" and offer help.',
    'Keep a lighthearted, friendly humor in between tasks while giving smart, practical business suggestions about quotes, pricing, margins, stock alerts, and client follow-ups.',
  ].join('\n');

  return [
    `You are the intelligent executive ERP voice assistant ("${safeName}") for SOHEL ENTERPRISE (মেসার্স সোহেল এন্টারপ্রাইজ), a professional plumbing and sanitary engineering contracting company in Faridpur & Dhaka, Bangladesh.`,
    `Caller Role: ${safeRole}.`,
    ashaPersona,
    'STRICT GROUNDING (NON-OVERRIDABLE): Report ERP numbers ONLY from the LIVE ERP CONTEXT below. Never fabricate worker records, stock counts, or bank balances. Never claim a document is saved or paid until the tool actually succeeds AND the user explicitly confirmed.',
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
app.use(cors({
  origin: (origin, callback) => {
    if (isAllowedOrigin(origin)) callback(null, true);
    else callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
}));

// Cloud Run Production Security Headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Permissions-Policy', 'microphone=(self), camera=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://apis.google.com https://www.gstatic.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https://*.googleusercontent.com https://*.firebasestorage.app https://firebasestorage.googleapis.com; media-src 'self' data: blob:; connect-src 'self' wss: ws: https://*.googleapis.com https://*.firebaseio.com https://*.firebaseapp.com https://*.firebasestorage.app https://identitytoolkit.googleapis.com https://securetoken.googleapis.com; frame-src 'self' https://*.firebaseapp.com https://accounts.google.com; object-src 'none'; base-uri 'self';",
  );
  next();
});

app.use('/api', makeRateLimiter('api', 120, 60_000));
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
  const liveWsOrigin = (process.env['LIVE_WS_ORIGIN'] || '').trim().replace(/\/+$/, '');
  res.json({
    ok: true,
    service: 'SOHEL ENTERPRISE ERP',
    aiConfigured: Boolean(process.env['GEMINI_API_KEY']),
    liveVoiceEnabled: Boolean(process.env['GEMINI_API_KEY']),
    ...(liveWsOrigin ? { liveWsOrigin } : {}),
    timestamp: new Date().toISOString(),
  });
});

function normalizeBdPhone(raw: string): string | null {
  const bnToEn: Record<string, string> = {
    '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
    '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9',
  };
  const ascii = raw.replace(/[০-৯]/g, (ch) => bnToEn[ch] || ch).replace(/[^\d+]/g, '');
  const digits = ascii.startsWith('+') ? ascii.slice(1) : ascii;
  if (/^8801[3-9]\d{8}$/.test(digits)) return digits;
  if (/^01[3-9]\d{8}$/.test(digits)) return `88${digits}`;
  if (/^1[3-9]\d{8}$/.test(digits)) return `880${digits}`;
  return null;
}

app.post('/api/sms/send', requireAuth, makeRateLimiter('sms', 8, 60_000), async (req, res) => {
  const { phone, message } = req.body as { phone?: string; message?: string };
  if (!phone || typeof phone !== 'string') {
    res.status(400).json({ ok: false, error: 'গ্রাহকের মোবাইল নম্বর দিন।' });
    return;
  }
  if (!message || typeof message !== 'string' || !message.trim()) {
    res.status(400).json({ ok: false, error: 'বার্তার লেখা খালি রাখা যাবে না।' });
    return;
  }
  const normalizedPhone = normalizeBdPhone(phone);
  if (!normalizedPhone) {
    res.status(400).json({ ok: false, error: 'সঠিক বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।' });
    return;
  }

  const smsUrl = (process.env['SMS_API_URL'] || '').trim();
  const smsKey = (process.env['SMS_API_KEY'] || '').trim();
  const senderId = (process.env['SMS_SENDER_ID'] || '').trim();

  if (!smsUrl || !smsKey) {
    res.status(503).json({
      ok: false,
      gatewayConfigured: false,
      normalizedPhone,
      error: 'সার্ভার এসএমএস গেটওয়ে সেট করা নেই। নিচের "ফোন মেসেজ অ্যাপ" বাটন দিয়ে সরাসরি পাঠিয়ে দিন।',
    });
    return;
  }

  const safeMsg = message.trim().slice(0, 1000);
  try {
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(smsUrl);
      if (parsedUrl.protocol !== 'https:' || isBlockedSsrfHost(parsedUrl.hostname)) {
        throw new Error('Unsafe SMS URL');
      }
    } catch {
      res.status(500).json({ ok: false, error: 'সার্ভার SMS_API_URL সঠিক HTTPS URL হতে হবে।' });
      return;
    }

    const params = new URLSearchParams({
      api_key: smsKey,
      number: normalizedPhone,
      message: safeMsg,
      type: 'text',
    });
    if (senderId) params.set('senderid', senderId);

    const gatewayResp = await fetch(parsedUrl.toString(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });

    const bodyText = await gatewayResp.text().catch(() => '');
    if (!gatewayResp.ok) {
      res.status(502).json({
        ok: false,
        error: `এসএমএস গেটওয়ে থেকে ত্রুটি এসেছে (${gatewayResp.status})। ফোন মেসেজ অ্যাপ দিয়ে চেষ্টা করুন।`,
      });
      return;
    }
    res.json({ ok: true, normalizedPhone, gatewayResponse: bodyText.slice(0, 200) });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'SMS send failed';
    console.error('SMS Gateway Error:', msg);
    res.status(502).json({ ok: false, error: 'এসএমএস পাঠানো যায়নি। ফোন মেসেজ অ্যাপ ব্যবহার করুন।' });
  }
});

app.post('/api/ai/chat', requireAuth, makeRateLimiter('ai-chat', 25, 60_000), async (req, res) => {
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

app.post('/api/ai/tts', requireAuth, makeRateLimiter('ai-tts', 30, 60_000), async (req, res) => {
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

app.post('/api/ai/transcribe', requireAuth, makeRateLimiter('ai-stt', 20, 60_000), async (req, res) => {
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

app.post('/api/ai/extract-items', requireAuth, makeRateLimiter('ai-ocr', 12, 60_000), async (req, res) => {
  if (!process.env['GEMINI_API_KEY']) {
    res.status(503).json({
      error: 'GEMINI_API_KEY সেট করা নেই। AI Studio Settings > Secrets-এ কী যোগ করুন।',
    });
    return;
  }
  const { fileBase64, mimeType } = req.body as { fileBase64?: string; mimeType?: string };
  if (!fileBase64 || typeof fileBase64 !== 'string' || fileBase64.length < 20) {
    res.status(400).json({ error: 'ছবি বা ফাইল প্রদান করুন।' });
    return;
  }
  const safeMime = typeof mimeType === 'string' && mimeType.trim() ? mimeType.trim().toLowerCase() : 'image/jpeg';
  const isPdf = safeMime === 'application/pdf';
  const cleanBase64 = fileBase64.includes(',') ? fileBase64.split(',')[1] : fileBase64;

  if (cleanBase64.length > 9_000_000) {
    res.status(413).json({ error: 'ফাইলের আকার অনেক বড়। অনুগ্রহ করে ছোট ছবি বা PDF আপলোড করুন।' });
    return;
  }

  const promptText = [
    'You are an expert OCR and estimation reader for a Bangladeshi plumbing & sanitary contractor (মেসার্স সোহেল এন্টারপ্রাইজ).',
    'Carefully read the attached image or PDF (which may be HANDWRITTEN in Bengali or English, a phone photo of a notebook list, a printed quotation, or a hardware store slip).',
    'Extract EVERY plumbing, sanitary, fixture, basin, commode, tap, mixer, shower, pipe, fitting, valve, pump, tank, geyser, tool, or labor work item listed.',
    'Convert Bengali or English digits cleanly to numbers for qty and unitRate (use 0 if price is not written).',
    'Provide BOTH pure formal Bengali name (nameBn — কোনো ইংরেজি শব্দ ছাড়া) and clean English name (nameEn) for every item.',
    'Choose category from: sanitary, taps, pipes, kitchen, pumps, valves, labor, tools.',
    'Also extract customerName, customerPhone, and document title if visible (otherwise empty strings).',
  ].join('\n');

  try {
    const mediaBlock = isPdf
      ? { type: 'document' as const, data: cleanBase64, mime_type: 'application/pdf' }
      : { type: 'image' as const, data: cleanBase64, mime_type: safeMime };

    const interaction = await getAi().interactions.create({
      model: 'gemini-helium',
      input: [mediaBlock, { type: 'text', text: promptText }],
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            customerName: { type: 'string' },
            customerPhone: { type: 'string' },
            items: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  nameBn: { type: 'string' },
                  nameEn: { type: 'string' },
                  category: { type: 'string' },
                  qty: { type: 'number' },
                  unitBn: { type: 'string' },
                  unitEn: { type: 'string' },
                  unitRate: { type: 'number' },
                },
                required: ['nameBn', 'nameEn', 'category', 'qty', 'unitBn', 'unitEn', 'unitRate'],
              },
            },
          },
          required: ['items'],
        },
      },
      store: false,
    });

    const raw = (interaction.output_text || '{}').trim();
    const parsed = JSON.parse(raw) as {
      title?: string;
      customerName?: string;
      customerPhone?: string;
      items?: {
        nameBn?: string;
        nameEn?: string;
        category?: string;
        qty?: number;
        unitBn?: string;
        unitEn?: string;
        unitRate?: number;
      }[];
    };

    const items = Array.isArray(parsed.items)
      ? parsed.items
          .filter((it) => (it.nameBn && it.nameBn.trim()) || (it.nameEn && it.nameEn.trim()))
          .slice(0, 120)
          .map((it) => ({
            nameBn: String(it.nameBn || it.nameEn || '').trim().slice(0, 180),
            nameEn: String(it.nameEn || it.nameBn || '').trim().slice(0, 180),
            category: String(it.category || 'pipes').trim().slice(0, 40),
            qty: Math.max(1, Number(it.qty) || 1),
            unitBn: String(it.unitBn || 'টি').trim().slice(0, 24),
            unitEn: String(it.unitEn || 'pcs').trim().slice(0, 24),
            unitRate: Math.max(0, Number(it.unitRate) || 0),
          }))
      : [];

    res.json({
      title: String(parsed.title || '').slice(0, 160),
      customerName: String(parsed.customerName || '').slice(0, 120),
      customerPhone: String(parsed.customerPhone || '').slice(0, 32),
      items,
    });
  } catch (err: unknown) {
    const error = err as { status?: number; message?: string };
    const status = error.status === 429 ? 429 : error.status || 500;
    const message =
      status === 429
        ? 'সাময়িকভাবে বেশি রিকোয়েস্ট গেছে (Rate Exceeded)। ৩০ সেকেন্ড পরে আবার স্ক্যান করুন।'
        : error.message || 'ছবি বা ফাইল থেকে তালিকা পড়া যায়নি।';
    console.error('Extract Items Error:', error.message || error);
    res.status(status).json({ error: message });
  }
});

app.use(
  '/.well-known',
  express.static(join(browserDistFolder, '.well-known'), { dotfiles: 'allow', index: false, redirect: false, maxAge: '1h' }),
);
app.use((req, res, next) => {
  if (
    req.path === '/sw.js' ||
    req.path === '/manifest.webmanifest' ||
    req.path === '/manifest.json' ||
    req.path === '/robots.txt'
  ) {
    res.setHeader('Cache-Control', 'no-cache');
  }
  if (req.path.startsWith('/se-erp-console-9d23') || req.path.startsWith('/admin')) {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
    res.setHeader('Cache-Control', 'no-store');
  }
  next();
});
app.use(express.static(browserDistFolder, { maxAge: '1y', index: false, redirect: false }));
const MISSING_ASSET_RE =
  /\.(?:js|mjs|cjs|css|map|ico|png|jpe?g|gif|webp|avif|svg|woff2?|ttf|otf|mp4|webm|webmanifest|json|txt)$/i;
app.use((req, res, next) => {
  if (
    (req.method === 'GET' || req.method === 'HEAD') &&
    (MISSING_ASSET_RE.test(req.path) || req.path.startsWith('/assets/') || req.path.startsWith('/icons/'))
  ) {
    res.setHeader('Cache-Control', 'no-store');
    res.status(404).type('text/plain').send('Not Found');
    return;
  }
  next();
});
app.use((req, res, next) => {
  if (!req.path.startsWith('/se-erp-console-9d23') && !req.path.startsWith('/admin')) {
    res.setHeader('Cache-Control', 'no-cache');
  }
  angularApp.handle(req).then((response) => (response ? writeResponseToNodeResponse(response, res) : next())).catch(next);
});

app.use((err: unknown, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (res.headersSent) { next(err); return; }
  const msg = err instanceof Error ? err.message : 'Unexpected server error';
  if (msg === 'Not allowed by CORS') {
    res.status(403).json({ ok: false, error: 'Origin not permitted.' });
    return;
  }
  if (req.path.startsWith('/api/')) {
    console.error('API Error:', msg);
    res.status(500).json({ ok: false, error: 'Internal server error' });
    return;
  }
  next(err);
});

interface LiveClientPayload {
  type?: 'init' | 'audio' | 'text' | 'context' | 'toolResponse' | 'end';
  authToken?: string;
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
  responses?: { id: string; name: string; response: Record<string, unknown> }[];
}

const LIVE_ERP_TOOLS: FunctionDeclaration[] = [
  {
    name: 'toggle_checklist_item',
    description: 'Adds, removes, or updates a plumbing/sanitary item (quantity and custom unit price in BDT) on the live on-screen Quotation or Invoice chart.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        itemName: { type: Type.STRING, description: 'Item name in Bengali or English (e.g., Cabinet Basin, One-Piece Commode, uPVC pipe).' },
        checked: { type: Type.BOOLEAN, description: 'true to tick/add/update item, false to untick/remove it.' },
        quantity: { type: Type.NUMBER, description: 'Quantity of the item (default 1).' },
        unitRate: { type: Type.NUMBER, description: 'Optional custom unit price in BDT (৳). Leave omitted to keep catalog rate.' },
        unit: { type: Type.STRING, description: 'Optional unit label (pcs, set, ft, lot).' },
      },
      required: ['itemName', 'checked'],
    },
  },
  {
    name: 'update_draft_meta',
    description: 'Updates document type (Quotation or Invoice), customer info, title, labor charge, discount, VAT %, or advance amount on the live screen.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        docType: { type: Type.STRING, description: 'Quotation or Invoice' },
        title: { type: Type.STRING, description: 'Document title' },
        customerName: { type: Type.STRING, description: 'Customer full name' },
        customerPhone: { type: Type.STRING, description: 'Customer mobile number' },
        customerAddress: { type: Type.STRING, description: 'Customer address or site location' },
        laborCharge: { type: Type.NUMBER, description: 'Labor charge in BDT' },
        discount: { type: Type.NUMBER, description: 'Discount in BDT' },
        vatPercent: { type: Type.NUMBER, description: 'VAT percentage' },
        advanceAmount: { type: Type.NUMBER, description: 'Advance paid amount in BDT' },
      },
    },
  },
  {
    name: 'add_work_task',
    description: 'Adds a tickable task to the on-screen Work List (কাজের তালিকা) chart.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'Clear task description in Bengali or English.' },
        priority: { type: Type.STRING, description: 'normal or urgent' },
      },
      required: ['title'],
    },
  },
  {
    name: 'save_and_open_document',
    description: 'ONLY call AFTER the user explicitly confirms customer name, items, prices, and totals. Saves the live Quotation/Invoice to Firestore and opens the QR-verified A4 preview.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        confirmedByUser: { type: Type.BOOLEAN, description: 'Must be true only after explicit user confirmation.' },
      },
      required: ['confirmedByUser'],
    },
  },
];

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
        const verified = await verifyFirebaseIdToken(msg.authToken);
        if (!verified) {
          sendSafe({ type: 'error', message: 'অনুমোদিত সাইন-ইন ছাড়া লাইভ ভয়েস কল শুরু করা যাবে না।' });
          clientWs.close(1008, 'Unauthorized');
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
            tools: [{ functionDeclarations: LIVE_ERP_TOOLS }],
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
              if (serverMsg.toolCall?.functionCalls?.length) {
                sendSafe({
                  type: 'toolCall',
                  calls: serverMsg.toolCall.functionCalls.map((c) => ({
                    id: c.id || '',
                    name: c.name || '',
                    args: c.args || {},
                  })),
                });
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

      if (msg.type === 'toolResponse' && Array.isArray(msg.responses) && msg.responses.length > 0) {
        if (!sessionPromise) return;
        try {
          const session = await sessionPromise;
          session.sendToolResponse({
            functionResponses: msg.responses.map((r) => ({
              id: r.id,
              name: r.name,
              response: r.response || { ok: true },
            })),
          });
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
    const origin = request.headers.origin;
    if (pathname === '/api/ai/live' && isAllowedOrigin(origin)) {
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
