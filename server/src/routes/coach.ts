import express, { Router } from 'express';
import OpenAI from 'openai';
import { z } from 'zod';

const TranscriptTurnSchema = z.object({
  speaker: z.enum(['user', 'assistant']),
  text: z.string().min(1),
});

const AnalyzeRequestSchema = z.object({
  scenarioTitle: z.string().min(1),
  level: z.enum(['A1-A2', 'B1-B2', 'C1-C2']),
  transcript: z.array(TranscriptTurnSchema).min(1),
});

const HintRequestSchema = z.object({
  scenarioTitle: z.string().min(1),
  level: z.enum(['A1-A2', 'B1-B2', 'C1-C2']),
  recentTurns: z.array(TranscriptTurnSchema),
});

const ChatTurnRequestSchema = z.object({
  userName: z.string().optional(),
  scenarioTitle: z.string().min(1),
  scenarioPrompt: z.string().min(1),
  level: z.enum(['A1-A2', 'B1-B2', 'C1-C2']),
  history: z.array(TranscriptTurnSchema),
  userMessage: z.string().min(1),
});

export const CoachingReportSchema = z.object({
  overallScore: z.number().min(0).max(100),
  scores: z.object({
    grammar: z.number().min(0).max(100),
    vocabulary: z.number().min(0).max(100),
    fluency: z.number().min(0).max(100),
  }),
  summary: z.string(),
  corrections: z.array(
    z.object({
      original: z.string(),
      corrected: z.string(),
      explanation: z.string(),
    })
  ),
  upgradedPhrases: z.array(
    z.object({
      basic: z.string(),
      natural: z.string(),
      context: z.string(),
    })
  ),
  nextSteps: z.array(z.string()),
});

export const HintResponseSchema = z.object({
  suggestions: z.array(
    z.object({
      phrase: z.string(),
      tone: z.string(),
    })
  ),
});

export type AiProvider = 'groq' | 'gemini' | 'demo';

export interface ResolvedAiClient {
  provider: AiProvider;
  model: string;
  client: OpenAI | null;
}

export function resolveAiClient(overrides?: {
  providerHeader?: string;
  apiKeyHeader?: string;
}): ResolvedAiClient {
  const headerProvider = overrides?.providerHeader?.trim().toLowerCase();
  const headerKey = overrides?.apiKeyHeader?.trim();

  if (headerProvider === 'demo') {
    return { provider: 'demo', model: 'demo', client: null };
  }

  const groqKey =
    (headerProvider === 'groq' && headerKey) || process.env.GROQ_API_KEY?.trim();
  const geminiKey =
    (headerProvider === 'gemini' && headerKey) || process.env.GEMINI_API_KEY?.trim();
  const explicitProvider =
    (headerProvider === 'groq' || headerProvider === 'gemini' ? headerProvider : undefined) ||
    process.env.AI_PROVIDER?.trim().toLowerCase();
  const modelOverride = process.env.AI_MODEL?.trim();

  const pick = (provider: 'groq' | 'gemini'): ResolvedAiClient | null => {
    if (provider === 'groq' && groqKey) {
      return {
        provider: 'groq',
        model: modelOverride || 'openai/gpt-oss-20b',
        client: new OpenAI({
          apiKey: groqKey,
          baseURL: 'https://api.groq.com/openai/v1',
        }),
      };
    }
    if (provider === 'gemini' && geminiKey) {
      return {
        provider: 'gemini',
        model: modelOverride || 'gemini-2.5-flash',
        client: new OpenAI({
          apiKey: geminiKey,
          baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/',
        }),
      };
    }
    return null;
  };

  if (explicitProvider === 'groq' || explicitProvider === 'gemini') {
    const selected = pick(explicitProvider);
    if (selected) return selected;
  }

  return (
    pick('groq') ||
    pick('gemini') || {
      provider: 'demo',
      model: 'demo',
      client: null,
    }
  );
}

function parseJsonResponse<T>(rawContent: string, schema: z.ZodSchema<T>): T {
  const cleaned = rawContent
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '');
  const parsed = JSON.parse(cleaned);
  return schema.parse(parsed);
}

function buildDemoReport(transcript: Array<{ speaker: string; text: string }>) {
  const userTurns = transcript.filter((t) => t.speaker === 'user');
  const sampleText = userTurns[0]?.text || 'I want practice English speaking.';
  return {
    mode: 'demo' as const,
    overallScore: 78,
    scores: {
      grammar: 74,
      vocabulary: 79,
      fluency: 81,
    },
    summary:
      'Demo coaching report (add a free GROQ_API_KEY or GEMINI_API_KEY in server/.env for live AI analysis). You kept the conversation moving naturally and expressed your ideas clearly.',
    corrections: [
      {
        original: sampleText,
        corrected: sampleText.endsWith('.') ? sampleText : `${sampleText}.`,
        explanation:
          'Practice using complete clauses and clear connector words ("actually", "for example", "to be honest") to sound more natural.',
      },
    ],
    upgradedPhrases: [
      {
        basic: 'I think it is very good.',
        natural: 'I find it really worthwhile.',
        context: 'Sounds more idiomatic in everyday conversation and interviews.',
      },
      {
        basic: 'Can you repeat that?',
        natural: 'Could you clarify what you meant by that?',
        context: 'Polite and confident phrasing for meetings or interviews.',
      },
    ],
    nextSteps: [
      'Record 2-minute answers using the STAR method (Situation, Task, Action, Result).',
      'Focus on past-tense irregular verbs when telling stories.',
      'Add a free GROQ_API_KEY or GEMINI_API_KEY in server/.env to unlock personalized line-by-line AI feedback.',
    ],
  };
}

export function createCoachRouter(
  clientFactory: (overrides?: {
    providerHeader?: string;
    apiKeyHeader?: string;
  }) => ResolvedAiClient = resolveAiClient
): Router {
  const router = Router();

  const getOverrides = (req: express.Request) => ({
    providerHeader:
      typeof req.headers['x-ai-provider'] === 'string' ? req.headers['x-ai-provider'] : undefined,
    apiKeyHeader:
      typeof req.headers['x-ai-key'] === 'string' ? req.headers['x-ai-key'] : undefined,
  });

  router.get('/status', (req, res) => {
    const resolved = clientFactory(getOverrides(req));
    res.json({
      configured: Boolean(resolved.client),
      provider: resolved.provider,
      model: resolved.model,
    });
  });

  router.post('/analyze', async (req, res) => {
    const parsed = AnalyzeRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid request payload', details: parsed.error.flatten() });
      return;
    }

    const { scenarioTitle, level, transcript } = parsed.data;
    const userTurns = transcript.filter((t) => t.speaker === 'user');
    const totalUserWords = userTurns
      .map((t) => t.text.trim())
      .join(' ')
      .split(/\s+/)
      .filter((w) => /[a-zA-Z0-9]/.test(w)).length;

    if (userTurns.length === 0 || totalUserWords < 3) {
      res.status(400).json({
        error: 'Please speak at least one short sentence (3+ words) before requesting a coaching report.',
      });
      return;
    }

    const { client, model } = clientFactory(getOverrides(req));
    if (!client) {
      res.json(buildDemoReport(transcript));
      return;
    }

    const formattedTranscript = transcript
      .map((t) => `${t.speaker === 'user' ? 'Learner' : 'Coach'}: ${t.text}`)
      .join('\n');

    try {
      const completion = await client.chat.completions.create({
        model,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              `You are an encouraging, precise English speaking coach evaluating a CEFR ${level} learner in a "${scenarioTitle}" conversation. ` +
              `Return ONLY valid JSON matching this exact shape:\n` +
              `{\n` +
              `  "overallScore": number (0-100),\n` +
              `  "scores": { "grammar": number (0-100), "vocabulary": number (0-100), "fluency": number (0-100) },\n` +
              `  "summary": string,\n` +
              `  "corrections": [{ "original": string, "corrected": string, "explanation": string }],\n` +
              `  "upgradedPhrases": [{ "basic": string, "natural": string, "context": string }],\n` +
              `  "nextSteps": [string]\n` +
              `}`,
          },
          {
            role: 'user',
            content: `Analyze this spoken English practice transcript:\n\n${formattedTranscript}`,
          },
        ],
      });

      const content = completion.choices[0]?.message?.content;
      if (!content) {
        res.status(502).json({ error: 'Model returned empty analysis' });
        return;
      }

      const report = parseJsonResponse(content, CoachingReportSchema);
      res.json({ mode: 'live', ...report });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      res.status(500).json({ error: 'Failed to analyze transcript', detail: msg });
    }
  });

  router.post('/hint', async (req, res) => {
    const parsed = HintRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid request payload', details: parsed.error.flatten() });
      return;
    }

    const { scenarioTitle, level, recentTurns } = parsed.data;
    const { client, model } = clientFactory(getOverrides(req));

    if (!client) {
      res.json({
        mode: 'demo',
        suggestions: [
          {
            phrase: "That's a great point — from my experience, I'd say...",
            tone: 'Confident & natural',
          },
          {
            phrase: 'Could you tell me a bit more about what you mean by that?',
            tone: 'Polite follow-up',
          },
        ],
      });
      return;
    }

    const contextText =
      recentTurns.length > 0
        ? recentTurns.map((t) => `${t.speaker === 'user' ? 'Learner' : 'Partner'}: ${t.text}`).join('\n')
        : 'Conversation is just starting.';

    try {
      const completion = await client.chat.completions.create({
        model,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              `Give 3 short, natural spoken English response ideas for a CEFR ${level} learner in a "${scenarioTitle}" conversation. ` +
              `Return ONLY valid JSON: { "suggestions": [{ "phrase": string, "tone": string }] }`,
          },
          {
            role: 'user',
            content: `Recent conversation:\n${contextText}`,
          },
        ],
      });

      const content = completion.choices[0]?.message?.content;
      if (!content) {
        res.status(502).json({ error: 'Model returned empty hints' });
        return;
      }

      const parsedHint = parseJsonResponse(content, HintResponseSchema);
      res.json({ mode: 'live', ...parsedHint });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      res.status(500).json({ error: 'Failed to generate hints', detail: msg });
    }
  });

  router.post('/turn', async (req, res) => {
    const parsed = ChatTurnRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid request payload', details: parsed.error.flatten() });
      return;
    }

    const { userName, scenarioTitle, scenarioPrompt, level, history, userMessage } = parsed.data;
    const { client, model } = clientFactory(getOverrides(req));

    if (!client) {
      res.json({
        mode: 'demo',
        reply: `I hear you! You said: "${userMessage}". (Demo mode — add a free GROQ_API_KEY or GEMINI_API_KEY in server/.env for live AI replies.) Tell me a bit more about that!`,
      });
      return;
    }

    const levelGuidance =
      level === 'A1-A2'
        ? 'Use very basic, beginner-friendly English fluency: short 5-8 word sentences, common everyday words only, zero idioms, zero phrasal verbs, and simple direct questions.'
        : level === 'B1-B2'
          ? 'Use intermediate conversational English fluency: clear 10-15 word sentences, natural everyday expressions, and moderate detail.'
          : 'Use advanced native-level English fluency: rich nuanced vocabulary, natural idioms, and thought-provoking follow-up questions.';

    try {
      const completion = await client.chat.completions.create({
        model,
        messages: [
          {
            role: 'system',
            content:
              `You are an engaging spoken English conversation partner for a CEFR ${level} learner${userName ? ` named ${userName}` : ''}. ` +
              `Scenario: ${scenarioTitle}. ${scenarioPrompt} ` +
              `${levelGuidance} ` +
              `Keep responses concise (1-3 spoken sentences) and end with one clear follow-up question to keep the learner speaking.`,
          },
          ...history.map((h) => ({
            role: (h.speaker === 'user' ? 'user' : 'assistant') as 'user' | 'assistant',
            content: h.text,
          })),
          { role: 'user', content: userMessage },
        ],
      });

      const reply = completion.choices[0]?.message?.content?.trim();
      if (!reply) {
        res.status(502).json({ error: 'Empty reply from AI provider' });
        return;
      }

      res.json({ mode: 'live', reply });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      res.status(500).json({ error: 'Failed to generate conversation turn', detail: msg });
    }
  });

  return router;
}
