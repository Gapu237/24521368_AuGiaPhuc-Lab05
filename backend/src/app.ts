import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { chatRouter } from './chat/routes.js';
import { reelsRouter } from './routes/reels.js';
import { syntheticTestEndorsementsEnabled } from './config/features.js';

export const app = express();
app.use(cors({ origin: (origin, cb) => cb(null, !origin || origin === (process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173')) }));
app.disable('x-powered-by');
app.use(express.json({ limit: '32kb' }));
app.get('/api/health', (_req, res) => res.json({
  status: 'ok',
  service: 'himass-telemetry-api',
  runtime: { demoProtocol: 1 },
  database: {
    connected: mongoose.connection.readyState === 1,
    state: ['disconnected', 'connected', 'connecting', 'disconnecting'][mongoose.connection.readyState] ?? 'unknown',
  },
  features: { syntheticTestEndorsements: syntheticTestEndorsementsEnabled() },
}));
app.use('/api/v2/reels', reelsRouter);
app.use('/api/v2/chat', chatRouter);
app.use('/api', (_req, res) => res.status(404).json({ error: 'API route not found' }));
if (process.env.NODE_ENV === 'production') {
  const frontendDist = fileURLToPath(new URL('../../frontend/dist/', import.meta.url));
  app.use(express.static(frontendDist, { index: 'index.html', dotfiles: 'deny' }));
  app.get('/{*path}', (_req, res) => res.sendFile(join(frontendDist, 'index.html')));
}
app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const detail = error as { name?: string; code?: string | number };
  console.error('Request failed:', JSON.stringify({ name: detail?.name ?? 'UnknownError', code: detail?.code ?? 'none' }));
  res.status(500).json({ error: 'Internal server error' });
});
