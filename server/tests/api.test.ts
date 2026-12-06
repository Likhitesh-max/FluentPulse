import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';

describe('Spoken English Assistant API', () => {
  const app = createApp();

  it('GET /api/health returns ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true, service: 'spoken-english-assistant-api' });
  });

  it('GET /api/elevenlabs/status returns configuration state', async () => {
    const res = await request(app).get('/api/elevenlabs/status');
    expect(res.status).toBe(200);
    expect(typeof res.body.configured).toBe('boolean');
  });

  it('POST /api/coach/analyze validates payload and returns demo report when no AI key is set', async () => {
    const prevKeys = {
      GROQ_API_KEY: process.env.GROQ_API_KEY,
      GEMINI_API_KEY: process.env.GEMINI_API_KEY,
      OPENAI_API_KEY: process.env.OPENAI_API_KEY,
    };
    delete process.env.GROQ_API_KEY;
    delete process.env.GEMINI_API_KEY;
    delete process.env.OPENAI_API_KEY;

    const badRes = await request(app).post('/api/coach/analyze').send({ scenarioTitle: 'Test' });
    expect(badRes.status).toBe(400);

    const okRes = await request(app)
      .post('/api/coach/analyze')
      .send({
        scenarioTitle: 'Job Interview',
        level: 'B1-B2',
        transcript: [
          { speaker: 'assistant', text: 'Tell me about yourself.' },
          { speaker: 'user', text: 'I am working as developer since two years.' },
        ],
      });

    expect(okRes.status).toBe(200);
    expect(okRes.body.mode).toBe('demo');
    expect(okRes.body.overallScore).toBeGreaterThan(0);
    expect(Array.isArray(okRes.body.corrections)).toBe(true);

    if (prevKeys.GROQ_API_KEY !== undefined) process.env.GROQ_API_KEY = prevKeys.GROQ_API_KEY;
    if (prevKeys.GEMINI_API_KEY !== undefined) process.env.GEMINI_API_KEY = prevKeys.GEMINI_API_KEY;
    if (prevKeys.OPENAI_API_KEY !== undefined) process.env.OPENAI_API_KEY = prevKeys.OPENAI_API_KEY;
  });

  it('POST /api/coach/hint returns suggestions in demo mode', async () => {
    const prevKeys = {
      GROQ_API_KEY: process.env.GROQ_API_KEY,
      GEMINI_API_KEY: process.env.GEMINI_API_KEY,
      OPENAI_API_KEY: process.env.OPENAI_API_KEY,
    };
    delete process.env.GROQ_API_KEY;
    delete process.env.GEMINI_API_KEY;
    delete process.env.OPENAI_API_KEY;

    const res = await request(app)
      .post('/api/coach/hint')
      .send({
        scenarioTitle: 'Daily Small Talk',
        level: 'A1-A2',
        recentTurns: [{ speaker: 'assistant', text: 'How was your weekend?' }],
      });

    expect(res.status).toBe(200);
    expect(res.body.mode).toBe('demo');
    expect(res.body.suggestions.length).toBeGreaterThan(0);

    if (prevKeys.GROQ_API_KEY !== undefined) process.env.GROQ_API_KEY = prevKeys.GROQ_API_KEY;
    if (prevKeys.GEMINI_API_KEY !== undefined) process.env.GEMINI_API_KEY = prevKeys.GEMINI_API_KEY;
    if (prevKeys.OPENAI_API_KEY !== undefined) process.env.OPENAI_API_KEY = prevKeys.OPENAI_API_KEY;
  });
});
