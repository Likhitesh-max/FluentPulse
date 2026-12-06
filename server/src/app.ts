import cors from 'cors';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCoachRouter } from './routes/coach.js';
import { createElevenLabsRouter } from './routes/elevenlabs.js';
import { createFishAudioRouter } from './routes/fishAudio.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp() {
  const app = express();

  const corsOrigin = process.env.CORS_ORIGIN || 'http://localhost:5173';
  app.use(
    cors({
      origin: corsOrigin.split(',').map((o) => o.trim()),
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'spoken-english-assistant-api' });
  });

  app.use('/api/elevenlabs', createElevenLabsRouter());
  app.use('/api/voice', createFishAudioRouter());
  app.use('/api/coach', createCoachRouter());

  // Serve built React frontend in production / Render single-service deployment
  const clientDistPath = path.resolve(__dirname, '../../client/dist');
  if (fs.existsSync(clientDistPath)) {
    app.use(express.static(clientDistPath));
    app.get(/^(?!\/api\/).*/, (_req, res) => {
      res.sendFile(path.join(clientDistPath, 'index.html'));
    });
  }

  return app;
}
