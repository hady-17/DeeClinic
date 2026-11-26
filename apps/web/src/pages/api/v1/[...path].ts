import { createApp } from '@deeclinic/api/app';
import type { NextApiRequest, NextApiResponse } from 'next';

/**
 * The whole API runs here, inside the web app, so the clinic is one Vercel project with one
 * address. Every request under /api/v1 is handed to the same Express app that `npm run dev:api`
 * runs on its own. The API code stays in apps/api and is tested there.
 *
 * This uses a Pages Router API route on purpose: it receives Node's own request and response,
 * which is exactly what Express expects.
 */
const app = createApp();

export const config = {
  api: {
    // Express reads and parses the body itself (JSON, and the larger CSV import)
    bodyParser: false,
    // Express always answers; this stops Next warning that the route "did not respond"
    externalResolver: true,
    // Lists such as the client history can be large
    responseLimit: false,
  },
  maxDuration: 30,
};

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  return app(req, res);
}
