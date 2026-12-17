import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  CLIENT_ORIGIN: z.string().default('http://localhost:5173'),
  ESCALATION_MINUTES: z.coerce.number().positive().default(15),
  ESCALATION_CHECK_SECONDS: z.coerce.number().positive().default(30),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  // Fail fast at startup: a server with bad config is worse than no server.
  const problems = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`);
  process.stderr.write(`Invalid environment:\n  ${problems.join('\n  ')}\n`);
  process.exit(1);
}

export const config = Object.freeze(parsed.data);
