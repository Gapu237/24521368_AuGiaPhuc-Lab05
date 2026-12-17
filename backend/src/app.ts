import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { reelsRouter } from './routes/reels.js';
import { syntheticTestEndorsementsEnabled } from './config/features.js';

export const app = express();
app.use(cors({ origin: process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173' }));
app.use(express.json());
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
app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const detail = error as { name?: string; code?: string | number };
  console.error('Request failed:', JSON.stringify({ name: detail?.name ?? 'UnknownError', code: detail?.code ?? 'none' }));
  res.status(500).json({ error: 'Internal server error' });
});
