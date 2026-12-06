import { Router } from 'express';

export function createElevenLabsRouter(): Router {
  const router = Router();

  router.get('/status', (_req, res) => {
    const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
    const agentId = process.env.ELEVENLABS_AGENT_ID?.trim();

    res.json({
      configured: Boolean(apiKey && agentId),
      hasApiKey: Boolean(apiKey),
      hasAgentId: Boolean(agentId),
      agentId: agentId || null,
    });
  });

  router.get('/signed-url', async (req, res) => {
    const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
    const agentId =
      (typeof req.query.agentId === 'string' && req.query.agentId.trim()) ||
      process.env.ELEVENLABS_AGENT_ID?.trim();

    if (!apiKey || !agentId) {
      res.status(400).json({
        error:
          'ElevenLabs is not configured. Set ELEVENLABS_API_KEY and ELEVENLABS_AGENT_ID in server/.env.',
      });
      return;
    }

    try {
      const response = await fetch(
        `https://api.elevenlabs.io/v1/convai/conversation/get-signed-url?agent_id=${encodeURIComponent(agentId)}`,
        {
          method: 'GET',
          headers: {
            'xi-api-key': apiKey,
          },
        }
      );

      if (!response.ok) {
        const detail = await response.text();
        res.status(response.status).json({
          error: 'Failed to obtain ElevenLabs signed URL',
          detail,
        });
        return;
      }

      const data = (await response.json()) as { signed_url?: string };
      if (!data.signed_url) {
        res.status(502).json({ error: 'ElevenLabs response missing signed_url' });
        return;
      }

      res.json({ signedUrl: data.signed_url, agentId });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      res.status(500).json({ error: 'Unable to reach ElevenLabs API', detail: message });
    }
  });

  return router;
}
