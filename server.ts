import dotenv from 'dotenv';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '15mb' }));

const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

app.post('/api/parse-reminder', async (req, res) => {
  const { whenText, whatText, referenceIso, timeZone } = req.body ?? {};

  if (!whenText && !whatText) {
    return res.status(400).json({ error: 'Please provide a time or reminder description.' });
  }

  if (!ai) {
    return res.status(503).json({
      error: 'Gemini API key is not configured on the server. Check Settings > Secrets.',
    });
  }

  try {
    const nowIso = typeof referenceIso === 'string' ? referenceIso : new Date().toISOString();
    const tz = typeof timeZone === 'string' && timeZone ? timeZone : 'UTC';

    const prompt = `Current local reference timestamp: ${nowIso} (Time zone: ${tz}).
User "When" input: "${String(whenText || '').trim()}"
User "What" input: "${String(whatText || '').trim()}"

Parse this reminder into structured fields:
1. "title": Clean, concise reminder title based on "What" (keep the user's meaning, capitalize cleanly).
2. "triggerAtIso": The exact ISO-8601 timestamp (including timezone offset or Z) for when it should occur relative to the reference timestamp. If the user only gave a day without a time (like "Tuesday"), default to 9:00 AM local time. If no time/date can be inferred at all, default to 1 hour from referenceIso.
3. "suggestedMode": Choose "calendar" for plans, errands, appointments, trips, meetings, or social plans; choose "alarm" for wake-ups, timers ("in 20 min"), medication/exact-moment pings, or recurring alarms; choose "notification" for gentle nudges/check-ins.
4. "recurrenceKind": One of "none", "daily", "weekdays", "weekends", "weekly", "interval", "monthly".
5. "weekdays": Array of day numbers (0=Sunday .. 6=Saturday) ONLY if recurrenceKind is "weekly".
6. "intervalValue" and "intervalUnit" ("minutes" or "hours"): ONLY if recurrenceKind is "interval" (e.g. "every 2 hours" -> 2, "hours").
7. "durationMinutes": Suggested event length in minutes if added to a calendar (e.g., 30 or 60).`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            triggerAtIso: { type: Type.STRING },
            suggestedMode: {
              type: Type.STRING,
              enum: ['alarm', 'notification', 'calendar'],
            },
            recurrenceKind: {
              type: Type.STRING,
              enum: ['none', 'daily', 'weekdays', 'weekends', 'weekly', 'interval', 'monthly'],
            },
            weekdays: {
              type: Type.ARRAY,
              items: { type: Type.INTEGER },
            },
            intervalValue: { type: Type.INTEGER },
            intervalUnit: {
              type: Type.STRING,
              enum: ['minutes', 'hours'],
            },
            durationMinutes: { type: Type.INTEGER },
          },
          required: ['title', 'triggerAtIso', 'suggestedMode', 'recurrenceKind'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    return res.json(parsed);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to parse reminder';
    console.error('Gemini parse-reminder error:', err);
    return res.status(500).json({ error: message });
  }
});

app.post('/api/transcribe', async (req, res) => {
  const { audioBase64, mimeType } = req.body ?? {};

  if (!audioBase64 || typeof audioBase64 !== 'string') {
    return res.status(400).json({ error: 'No audio recording was provided.' });
  }

  if (!ai) {
    return res.status(503).json({
      error: 'Gemini API key is not configured on the server. Check Settings > Secrets.',
    });
  }

  try {
    const cleanMime =
      typeof mimeType === 'string' && mimeType.startsWith('audio/')
        ? mimeType.split(';')[0]
        : 'audio/webm';

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-transcribe',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: cleanMime,
              data: audioBase64,
            },
          },
          {
            text: 'Transcribe this reminder voice note accurately into concise plain text. Return only the transcribed words without quotes or extra commentary.',
          },
        ],
      },
    });

    return res.json({ text: (response.text ?? '').trim() });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to transcribe audio.';
    console.error('Gemini transcribe error:', err);
    return res.status(500).json({ error: message });
  }
});

app.post('/api/suggest-titles', async (req, res) => {
  const { query, historyTitles } = req.body ?? {};
  const trimmedQuery = typeof query === 'string' ? query.trim() : '';

  if (trimmedQuery.length < 2) {
    return res.json({ suggestions: [] });
  }

  const pastTitles = Array.isArray(historyTitles)
    ? historyTitles
        .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
        .slice(0, 40)
    : [];

  if (!ai) {
    return res.status(503).json({
      error: 'Gemini API key is not configured on the server. Check Settings > Secrets.',
    });
  }

  try {
    const prompt = `You are a concise task autocomplete assistant for a personal reminder notepad.
User's current partial task input: "${trimmedQuery}"
Previous reminder titles from the user's history:
${pastTitles.length > 0 ? pastTitles.map((t) => `- ${t}`).join('\n') : '(No prior tasks yet)'}

Return up to 4 short, natural autocomplete suggestions that complete or closely match what the user is starting to type, prioritizing patterns and phrasing from their past reminder titles and sensible everyday continuations. Do not include timestamps, numbering, or quotes.`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            suggestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: ['suggestions'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    const rawList: string[] = Array.isArray(parsed.suggestions) ? parsed.suggestions : [];
    const seen = new Set<string>();
    const suggestions: string[] = [];

    for (const item of rawList) {
      if (typeof item !== 'string') continue;
      const clean = item.trim();
      if (!clean || clean.toLowerCase() === trimmedQuery.toLowerCase()) continue;
      const key = clean.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        suggestions.push(clean);
      }
      if (suggestions.length >= 4) break;
    }

    return res.json({ suggestions });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to generate title suggestions.';
    console.error('Gemini suggest-titles error:', err);
    return res.status(500).json({ error: message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Reminder Notepad server running on http://localhost:${PORT}`);
  });
}

startServer();
