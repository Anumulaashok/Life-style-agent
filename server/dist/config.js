import { z } from 'zod';
const envSchema = z.object({
    PORT: z.coerce.number().default(8787),
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    DATABASE_URL: z.string().optional(),
    REDIS_URL: z.string().optional(),
    JWT_SECRET: z.string().default('lifepilot-dev-secret-change-in-production'),
    CORS_ORIGIN: z.string().default('*'),
    VECTOR_DIM: z.coerce.number().default(384),
});
export const config = envSchema.parse(process.env);
export const hasPostgres = !!config.DATABASE_URL;
export const hasRedis = !!config.REDIS_URL;
