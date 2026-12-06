import express, { Router } from 'express';
import OpenAI, { toFile } from 'openai';
import { z } from 'zod';

const TtsRequestSchema = z.object({
  text: z.string().min(1).max(2000),
  referenceId: z.string().optional(),
  speed: z.number().min(0.7).max(1.3).optional(),
});

export function createFishAudioRouter(): Router {
  const router = Router();

  router.get('/status', (_req, res) => {
    const apiKey = process.env.FISH_AUDIO_API_KEY?.trim();
    res.json({
      configured: Boolean(apiKey),
      provider: apiKey ? 'fish-audio' : 'browser',
      model: process.env.FISH_AUDIO_MODEL?.trim() || 's2.1-pro-free',
    });
  });

  router.post('/tts', async (req, res) => {
    const parsed = TtsRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid TTS payload', details: parsed.error.flatten() });
      return;
    }

    const apiKey = process.env.FISH_AUDIO_API_KEY?.trim();
    if (!apiKey) {
      res.status(400).json({ error: 'FISH_AUDIO_API_KEY is not configured' });
      return;
    }

    const model = process.env.FISH_AUDIO_MODEL?.trim() || 's2.1-pro-free';
    const referenceId = parsed.data.referenceId?.trim() || process.env.FISH_AUDIO_REFERENCE_ID?.trim();

    const payload: Record<string, unknown> = {
      text: parsed.data.text,
      format: 'mp3',
      latency: 'balanced',
    };
    if (parsed.data.speed !== undefined) {
      payload.prosody = { speed: parsed.data.speed };
    }
    if (referenceId) {
      payload.reference_id = referenceId;
    }

    try {
      const response = await fetch('https://api.fish.audio/v1/tts', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          model,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const detail = await response.text();
        res.status(response.status).json({
          error: 'Fish Audio TTS request failed',
          detail,
        });
        return;
      }

      const audioBuffer = Buffer.from(await response.arrayBuffer());
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Content-Length', audioBuffer.length.toString());
      res.send(audioBuffer);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      res.status(500).json({ error: 'Unable to reach Fish Audio API', detail: msg });
    }
  });

  router.post(
    '/stt',
    express.raw({ type: ['audio/*', 'application/octet-stream'], limit: '15mb' }),
    async (req, res) => {
      const groqKey = process.env.GROQ_API_KEY?.trim();
      if (!groqKey) {
        res.status(400).json({ error: 'GROQ_API_KEY is required for speech transcription' });
        return;
      }

      const audioBuffer = req.body as Buffer;
      if (!Buffer.isBuffer(audioBuffer) || audioBuffer.length === 0) {
        res.status(400).json({ error: 'Empty audio recording' });
        return;
      }

      const contentType = req.headers['content-type'] || 'audio/webm';
      const ext = contentType.includes('mp4')
        ? 'mp4'
        : contentType.includes('ogg')
          ? 'ogg'
          : contentType.includes('wav')
            ? 'wav'
            : 'webm';

      try {
        const groq = new OpenAI({
          apiKey: groqKey,
          baseURL: 'https://api.groq.com/openai/v1',
        });

        const file = await toFile(audioBuffer, `speech.${ext}`, { type: contentType });
        const transcription = (await groq.audio.transcriptions.create({
          file,
          model: 'whisper-large-v3-turbo',
          language: 'en',
          response_format: 'verbose_json',
        })) as unknown as {
          text?: string;
          segments?: Array<{ no_speech_prob?: number }>;
        };

        const rawText = transcription.text?.trim() || '';
        const hasWords = /[a-zA-Z0-9]{2,}/.test(rawText);
        const segments = transcription.segments || [];
        const allSilence =
          segments.length > 0 && segments.every((s) => (s.no_speech_prob ?? 0) > 0.72);

        if (!hasWords || allSilence) {
          res.json({ text: '', noSpeech: true });
          return;
        }

        res.json({ text: rawText, noSpeech: false });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unknown error';
        res.status(500).json({ error: 'Speech transcription failed', detail: msg });
      }
    }
  );

  return router;
}
