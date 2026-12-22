# Cloud Run Deployment Guide — SOHEL ENTERPRISE ERP

এই অ্যাপটি **Google Cloud Run** (Single-Port HTTP + WebSocket Ingress)-এর জন্য সম্পূর্ণ প্রস্তুত।

## ১. ডিপ্লয় করার কমান্ড (gcloud CLI)

```bash
gcloud run deploy sohel-enterprise-erp \
  --source . \
  --region asia-southeast1 \
  --allow-unauthenticated \
  --session-affinity \
  --timeout 3600 \
  --set-secrets="GEMINI_API_KEY=GEMINI_API_KEY:latest"
```

> **গুরুত্বপূর্ণ নোট:**
> - `--session-affinity` এবং `--timeout 3600` দিলে **Real-Time Live Voice AI WebSocket (`/api/ai/live`)** সংযোগ স্থিতিশীল থাকে।
> - `GEMINI_API_KEY` কখনোই ফ্রন্টএন্ড কোডে রাখা হয়নি; এটি শুধুমাত্র সার্ভার-সাইড (`process.env.GEMINI_API_KEY`) এ থাকে।
> - হেলথ চেক এন্ডপয়েন্ট: `GET /api/health`

## ২. লোকাল প্রোডাকশন টেস্ট

```bash
npm run build
PORT=8080 GEMINI_API_KEY="your-key" npm start
```
