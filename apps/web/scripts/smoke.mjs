// Starts the built web app (which also serves the API) and checks that the API answers from the
// same address. Run after `next build`. Needs no database.
//
//   npm run smoke -w @deeclinic/web
import { spawn } from 'node:child_process';
import net from 'node:net';

const freePort = () =>
  new Promise((resolve) => {
    const s = net.createServer().listen(0, () => {
      const { port } = s.address();
      s.close(() => resolve(port));
    });
  });

const port = await freePort();
const base = `http://127.0.0.1:${port}`;
const server = spawn(`npx next start -p ${port}`, { shell: true, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, NODE_ENV: 'production' } });
let output = '';
server.stdout.on('data', (d) => (output += d));
server.stderr.on('data', (d) => (output += d));

const stop = () => {
  if (process.platform === 'win32') spawn('taskkill', ['/pid', String(server.pid), '/T', '/F']);
  else server.kill('SIGTERM');
};
const fail = (msg) => {
  console.error(`SMOKE TEST FAILED: ${msg}\n--- server output ---\n${output.slice(-2000)}`);
  stop();
  process.exit(1);
};

// Wait up to 60 seconds for the server to answer
let health;
for (let i = 0; i < 60 && !health; i++) {
  try {
    const r = await fetch(`${base}/api/v1/health`);
    if (r.ok) health = await r.json();
  } catch {
    await new Promise((r) => setTimeout(r, 1000));
  }
}
if (!health || health.status !== 'ok') fail('the API health check never answered from the web app');

const check = async (label, request, expectStatus) => {
  const r = await request();
  if (r.status !== expectStatus) fail(`${label}: answered ${r.status}, expected ${expectStatus}`);
};

await check('a protected route without a login', () => fetch(`${base}/api/v1/clients`, { redirect: 'manual' }), 401);
await check('an unknown API route', () => fetch(`${base}/api/v1/nope`), 404);
// Login itself is not checked here: its rate limit deliberately refuses requests when it cannot
// reach the database to count attempts, and this test runs without one.
await check('another protected route, with a body', () =>
  fetch(`${base}/api/v1/payments`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ currency: 'USD', amount: 1 }),
  }), 401);

console.log('Smoke test passed: the web app serves the API at /api/v1 (health, login required, errors).');
stop();
process.exit(0);
