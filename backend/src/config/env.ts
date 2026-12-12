import dotenv from 'dotenv';
import path from 'node:path';
import { z } from 'zod';

const isTest = process.env.NODE_ENV === 'test' || Boolean(process.env.VITEST);
const envFile = isTest ? '.env.test' : '.env';
dotenv.config({ path: path.resolve(process.cwd(), envFile) });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  DATABASE_URL: z.string().min(1).default('postgresql://eventify:eventify_test_password@localhost:5433/eventify_test?schema=public'),
  JWT_SECRET: z.string().min(16).default('test_super_secret_eventify_jwt_key_for_vitest_suite_2026'),
  JWT_EXPIRES_IN: z.string().min(1).default('7d'),
  FRONTEND_URL: z.string().default('http://localhost:5173'),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  throw new Error(`Invalid environment configuration: ${parsed.error.message}`);
}

export const env = parsed.data;
