import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

function getConfiguredApiKey(): string | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return apiKey;
}

const initialKey = getConfiguredApiKey();

const sharedAi = initialKey
  ? new GoogleGenAI({
      apiKey: initialKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

// speechMetadata and speechConfig require v1beta (SDK 3.0+ defaults to v1).
const ttsAi = initialKey
  ? new GoogleGenAI({
      apiKey: initialKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

function getAiClient(): GoogleGenAI | null {
  if (sharedAi) return sharedAi;
  const key = getConfiguredApiKey();
  if (!key) return null;
  return new GoogleGenAI({
    apiKey: key,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function getTtsClient(): GoogleGenAI | null {
  if (ttsAi) return ttsAi;
  const key = getConfiguredApiKey();
  if (!key) return null;
  return new GoogleGenAI({
    apiKey: key,
    apiVersion: 'v1beta',
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16mb' }));

  // Check whether AI & Bengali TTS providers are configured on the server
  app.get('/api/ai/status', (_req, res) => {
    const client = getAiClient();
    const ttsClient = getTtsClient();
    res.json({
      available: Boolean(client),
      ttsAvailable: Boolean(ttsClient),
      providerName: client ? 'Gemini AI Adapter' : 'Local Procedural Engine',
      ttsProviderName: ttsClient
        ? 'Gemini Bengali TTS (gemini-3.8-flash-lite-tts)'
        : 'Browser SpeechSynthesis',
      model: client ? 'gemini-4-hydrogen' : null,
      ttsModel: ttsClient ? 'gemini-3.8-flash-lite-tts' : null,
    });
  });

  // Optional AI-assisted Bengali story & storyboard generator
  app.post('/api/ai/generate-story', async (req, res) => {
    const client = getAiClient();
    if (!client) {
      res.status(503).json({
        error:
          'এআই প্রোভাইডার সংযুক্ত নেই। অনুগ্রহ করে লোকাল স্ক্রিপ্ট ও সিন জেনারেটর ব্যবহার করুন।',
        code: 'AI_UNAVAILABLE',
      });
      return;
    }

    const { topic, styleLabel, sceneCount = 5, durationSeconds = 35 } =
      req.body ?? {};
    if (!topic || typeof topic !== 'string' || !topic.trim()) {
      res.status(400).json({
        error: 'ভিডিওর বিষয়বস্তু (টপিক) প্রদান করুন।',
        code: 'INVALID_TOPIC',
      });
      return;
    }

    const clampedScenes = Math.max(3, Math.min(10, Number(sceneCount) || 5));
    const avgDuration = Math.max(
      4,
      Math.round((Number(durationSeconds) || 35) / clampedScenes)
    );

    try {
      const response = await client.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `বিষয়: "${topic.trim()}"\nভিডিও স্টাইল: "${styleLabel || 'শিক্ষামূলক মোশন গ্রাফিক্স'}"\nদৃশ্য সংখ্যা: ${clampedScenes}\nপ্রতিটি দৃশ্যের গড় সময়: ${avgDuration} সেকেন্ড।\n\nএই বিষয়ের ওপর একটি সাবলীল, আকর্ষণীয় বাংলা মোশন গ্রাফিক্স ভিডিওর স্ক্রিপ্ট ও স্টোরিবোর্ড তৈরি করুন।`,
        config: {
          systemInstruction:
            'You are a professional Bengali 2D motion-graphics scriptwriter and storyboard planner. ' +
            'Write natural, clear, idiomatic Bengali suitable for voiceover narration and on-screen kinetic subtitles. ' +
            'Each scene must have a short Bengali title (2-5 words), a rich narration sentence in Bengali (12-25 words), ' +
            'a concise on-screen headline/subtitle (5-12 words), a visual description in Bengali, ' +
            'a visualAsset key chosen strictly from: mosque, quran, lantern, atom, planet, rocket, dna, microscope, clock, sunrise, trophy, lightbulb, chart, globe, scroll, pillar, narrator, megaphone, heart, tree, circuit, compass, graduation, stars; ' +
            'a layout chosen strictly from: center-focus, split-left, split-right, kinetic-quote, timeline-card, stat-spotlight; ' +
            'and a cameraMotion chosen strictly from: zoom-in, zoom-out, pan-left, pan-right, ken-burns.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              projectTitle: { type: Type.STRING },
              fullScript: { type: Type.STRING },
              scenes: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    narration: { type: Type.STRING },
                    subtitle: { type: Type.STRING },
                    visualDescription: { type: Type.STRING },
                    visualAsset: { type: Type.STRING },
                    layout: { type: Type.STRING },
                    cameraMotion: { type: Type.STRING },
                    durationSec: { type: Type.NUMBER },
                  },
                  required: [
                    'title',
                    'narration',
                    'subtitle',
                    'visualDescription',
                    'visualAsset',
                    'layout',
                    'cameraMotion',
                    'durationSec',
                  ],
                },
              },
            },
            required: ['projectTitle', 'fullScript', 'scenes'],
          },
        },
      });

      const rawText = response.text?.trim();
      if (!rawText) {
        res.status(502).json({
          error: 'এআই মডেল থেকে খালি উত্তর পাওয়া গেছে। লোকাল প্ল্যানার ব্যবহার করুন।',
          code: 'EMPTY_RESPONSE',
        });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json({
        provider: 'gemini-4-hydrogen',
        ...parsed,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unknown AI error';
      console.error('AI generation error:', message);
      res.status(500).json({
        error: `এআই গল্প তৈরিতে সমস্যা হয়েছে: ${message}`,
        code: 'AI_REQUEST_FAILED',
      });
    }
  });

  // Real Bengali TTS synthesis using Gemini 3.8 Flash Lite TTS (single batched request to respect RPM/RPD quotas)
  app.post('/api/tts/generate', async (req, res) => {
    const ttsClient = getTtsClient();
    if (!ttsClient) {
      res.status(503).json({
        error:
          'সার্ভার টিটিএস প্রোভাইডার সংযুক্ত নেই। ব্রাউজার ভয়েস অথবা অডিও আপলোড/রেকর্ডিং ব্যবহার করুন।',
        code: 'TTS_UNAVAILABLE',
      });
      return;
    }

    const {
      sentences,
      voiceName = 'Kore',
      voiceStyle = 'Clear, natural, expressive Bengali narrator',
    } = req.body ?? {};

    if (!Array.isArray(sentences) || sentences.length === 0) {
      res.status(400).json({
        error: 'ভয়েস তৈরি করার জন্য অন্তত একটি বাংলা বাক্য প্রয়োজন।',
        code: 'INVALID_SENTENCES',
      });
      return;
    }

    const allowedVoices = new Set(['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr']);
    const chosenVoice = allowedVoices.has(String(voiceName))
      ? String(voiceName)
      : 'Kore';

    const cleanSentences = sentences
      .slice(0, 14)
      .map((s) => String(s || '').trim())
      .filter(Boolean);

    if (cleanSentences.length === 0) {
      res.status(400).json({
        error: 'বৈধ বাংলা বাক্য পাওয়া যায়নি।',
        code: 'INVALID_SENTENCES',
      });
      return;
    }

    try {
      // Combine all sentences into ONE TTS call so we don't hit 3 RPM free-tier limits per video
      const combinedText = cleanSentences.join(' ... ');
      const ttsRes = await ttsClient.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: combinedText,
                speechMetadata: {
                  style: `${String(voiceStyle)}. Speak clearly in natural Bengali with brief natural pauses between sentences.`,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: chosenVoice },
            },
          },
        },
      });

      const base64Audio =
        ttsRes.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        throw new Error('TTS থেকে কোনো অডিও ডেটা পাওয়া যায়নি।');
      }

      res.json({
        provider: 'gemini-3.8-flash-lite-tts',
        voiceName: chosenVoice,
        isSingleCombined: true,
        clips: [
          {
            index: 0,
            text: combinedText,
            audioBase64Wav: base64Audio,
          },
        ],
      });
    } catch (error) {
      const rawMsg =
        error instanceof Error ? error.message : 'Unknown TTS error';
      const isQuota =
        rawMsg.includes('429') ||
        rawMsg.includes('RESOURCE_EXHAUSTED') ||
        rawMsg.toLowerCase().includes('quota');

      if (isQuota) {
        console.warn('TTS quota limit reached (429): returning fallback guidance.');
        res.status(429).json({
          error:
            'ক্লাউড TTS-এর ফ্রি কোটা (প্রতি মিনিটে ৩টি / দৈনিক ১০টি অনুরোধ) শেষ হয়েছে। দয়া করে "আপলোড", "রেকর্ড" অথবা "ব্রাউজার ভয়েস" ব্যবহার করুন অথবা কিছুক্ষণ পর পুনরায় চেষ্টা করুন।',
          code: 'TTS_QUOTA_EXCEEDED',
        });
        return;
      }

      console.warn('TTS generation failed:', rawMsg);
      res.status(500).json({
        error: `বাংলা ভয়েস জেনারেশন ব্যর্থ হয়েছে: ${rawMsg}`,
        code: 'TTS_REQUEST_FAILED',
      });
    }
  });

  // Real Bengali audio transcription for Subtitle Studio using Gemini 3.5 Transcribe
  app.post('/api/tts/transcribe', async (req, res) => {
    const client = getAiClient();
    if (!client) {
      res.status(503).json({
        error:
          'অডিও ট্রান্সক্রিপশন সেবা সংযুক্ত নেই। অনুগ্রহ করে স্ক্রিপ্ট থেকে স্বয়ংক্রিয় সাবটাইটেল তৈরি করুন।',
        code: 'TRANSCRIBE_UNAVAILABLE',
      });
      return;
    }

    const { base64Audio, mimeType = 'audio/wav' } = req.body ?? {};
    if (!base64Audio || typeof base64Audio !== 'string') {
      res.status(400).json({
        error: 'ট্রান্সক্রাইব করার জন্য অডিও ডেটা পাওয়া যায়নি।',
        code: 'INVALID_AUDIO',
      });
      return;
    }

    try {
      const response = await client.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: String(mimeType),
                data: base64Audio,
              },
            },
            {
              text: 'Transcribe this Bengali speech accurately into clean Bengali sentences separated by newlines (।). Return only the Bengali transcription text.',
            },
          ],
        },
      });

      const transcript = response.text?.trim();
      if (!transcript) {
        res.status(502).json({
          error: 'অডিও থেকে কোনো লেখা শনাক্ত করা যায়নি।',
          code: 'EMPTY_TRANSCRIPT',
        });
        return;
      }

      res.json({
        provider: 'gemini-3.5-transcribe',
        transcript,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Transcription error';
      console.error('Transcribe error:', message);
      res.status(500).json({
        error: `অডিও ট্রান্সক্রিপশন ব্যর্থ হয়েছে: ${message}`,
        code: 'TRANSCRIBE_FAILED',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Sajib Motion Studio server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
