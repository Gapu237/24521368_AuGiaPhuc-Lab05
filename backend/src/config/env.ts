import { z } from 'zod';

export const serverEnvSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  FRONTEND_ORIGIN: z.string().url().default('http://localhost:5173'),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  ENABLE_SYNTHETIC_TEST_ENDORSEMENTS: z.enum(['true', 'false']).default('false'),
  MONGODB_URI: z.string().min(1).optional(),
});
