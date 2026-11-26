import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';

describe('API basics', () => {
  it('GET /health responds ok without auth', async () => {
    const res = await request(createApp()).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('returns the error envelope for unknown routes', async () => {
    const res = await request(createApp()).get('/api/v1/nope');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('rejects /me without a token', async () => {
    const res = await request(createApp()).get('/api/v1/me');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });
});

describe('health check settings report', () => {
  it('names missing settings without revealing values', async () => {
    const saved = { ...process.env };
    for (const k of ['SUPABASE_URL', 'SUPABASE_SECRET_KEY', 'SUPABASE_SERVICE_ROLE_KEY', 'PASSCODE_PEPPER']) delete process.env[k];
    process.env.SUPABASE_PUBLISHABLE_KEY = 'pk-value';
    process.env.CRON_SECRET = 'cron-secret-value';
    const res = await request(createApp()).get('/api/v1/health');
    process.env = saved;
    expect(res.body.config).toBe('incomplete');
    expect(res.body.missing).toEqual(['SUPABASE_URL', 'SUPABASE_SECRET_KEY', 'PASSCODE_PEPPER']);
    expect(JSON.stringify(res.body)).not.toContain('pk-value');
    expect(JSON.stringify(res.body)).not.toContain('cron-secret-value');
  });
});
