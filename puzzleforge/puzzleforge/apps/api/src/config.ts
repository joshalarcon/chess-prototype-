// Centralized, validated env config — fail fast on boot if misconfigured
// rather than throwing a confusing error mid-request in production.
import { z } from "zod";

const EnvSchema = z.object({
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().min(1),
  JWT_ACCESS_SECRET: z.string().min(16),
  JWT_REFRESH_SECRET: z.string().min(16),
  CORS_ORIGIN: z.string().min(1),
  PORT: z.coerce.number().default(4000),
});

export const config = EnvSchema.parse(process.env);
