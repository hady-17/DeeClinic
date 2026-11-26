import { Router } from 'express';

export const healthRouter = Router();

// Settings the API cannot work without. Either name of a pair is accepted.
const REQUIRED: { name: string; anyOf: string[] }[] = [
  { name: 'SUPABASE_URL', anyOf: ['SUPABASE_URL'] },
  { name: 'SUPABASE_SECRET_KEY', anyOf: ['SUPABASE_SECRET_KEY', 'SUPABASE_SERVICE_ROLE_KEY'] },
  { name: 'SUPABASE_PUBLISHABLE_KEY', anyOf: ['SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_ANON_KEY'] },
  { name: 'CRON_SECRET', anyOf: ['CRON_SECRET'] },
  { name: 'PASSCODE_PEPPER', anyOf: ['PASSCODE_PEPPER'] },
];

/**
 * Says the API is up, and whether its settings are complete. It lists the names of missing
 * settings (never their values), so a fresh deployment can be checked from the browser.
 */
healthRouter.get('/health', (_req, res) => {
  const missing = REQUIRED.filter((r) => !r.anyOf.some((n) => process.env[n])).map((r) => r.name);
  res.json({
    status: 'ok',
    time: new Date().toISOString(),
    config: missing.length === 0 ? 'complete' : 'incomplete',
    ...(missing.length > 0 && { missing }),
  });
});
