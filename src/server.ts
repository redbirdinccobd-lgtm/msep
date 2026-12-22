import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import cors from 'cors';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const browserDistFolder = join(__dirname, '../browser');

const ai = new GoogleGenAI({
  apiKey: process.env['GEMINI_API_KEY'] || '',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const audioAi = new GoogleGenAI({
  apiKey: process.env['GEMINI_API_KEY'] || '',
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const app = express();
app.use(cors());
app.set('trust proxy', true);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

const angularApp = new AngularNodeAppEngine();

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'SOHEL ENTERPRISE ERP', aiConfigured: Boolean(process.env['GEMINI_API_KEY']), timestamp: new Date().toISOString() });
});

app.post('/api/ai/chat', async (req, res) => {
  if (!process.env['GEMINI_API_KEY']) {
    res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server. Add it in AI Studio Settings > Secrets.' });
    return;
  }
  const { prompt, context, role, language } = req.body as { prompt?: string; context?: string; role?: string; language?: string };
  if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
    res.status(400).json({ error: 'Prompt is required' });
    return;
  }
  const safePrompt = prompt.trim().slice(0, 4000);
  const safeContext = typeof context === 'string' ? context.slice(0, 12000) : '{}';
  const safeRole = typeof role === 'string' ? role.slice(0, 40) : 'guest';
  const langHint = language === 'en' ? 'Respond concisely in clear English.' : 'Respond naturally and warmly in Bengali (বাংলা) or match the user language.';
  const systemInstruction = [
    'You are the intelligent ERP assistant for SOHEL ENTERPRISE (মেসার্স সোহেল এন্টারপ্রাইজ), a professional plumbing and sanitary contracting company in Bangladesh.',
    `Caller Role: ${safeRole}.`,
    'STRICT GROUNDING: Answer ONLY using the LIVE ERP CONTEXT below. Never invent numbers, workers, stock, or money. Never claim to have performed payments, deletions, or irreversible actions — ask for confirmation.',
    langHint,
    '',
    'LIVE ERP CONTEXT (JSON):',
    safeContext,
  ].join('\n');

  try {
    const interaction = await ai.interactions.create({ model: 'gemini-helium', input: safePrompt, system_instruction: systemInstruction, store: false });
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
  const { text, language } = req.body as { text?: string; language?: string };
  if (!text || typeof text !== 'string' || !text.trim()) {
    res.status(400).json({ error: 'Text is required for TTS' });
    return;
  }
  try {
    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [{ type: 'text', text: text.trim().slice(0, 1200), annotations: [{ type: 'speech_metadata', style: 'Warm, natural, clear conversational assistant' }] }],
      response_format: { type: 'audio' },
      generation_config: { speech_config: [{ language: language === 'en' ? 'en-US' : 'bn-BD', voice: 'Kore' }] },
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
    const interaction = await audioAi.interactions.create({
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

if (isMainModule(import.meta.url)) {
  const port = Number(process.env['PORT'] || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`SOHEL ENTERPRISE ERP server listening on http://0.0.0.0:${port}`);
  });
}

export const reqHandler = createNodeRequestHandler(app);
