import type { NextConfig } from 'next';

const config: NextConfig = {
  // Workspace packages written in TypeScript. @deeclinic/api is the API, served from
  // src/pages/api/v1 so the whole clinic is one deployment.
  transpilePackages: ['@deeclinic/shared', '@deeclinic/api'],
  // Server-only libraries the API uses. Loaded from node_modules at run time instead of being
  // bundled, which is how they are designed to run.
  serverExternalPackages: ['express', 'pino', 'pino-http', 'helmet', 'cors'],
  // Lets a second dev server (for example a design preview) run beside the main one
  distDir: process.env.NEXT_DIST_DIR || '.next',
  // Next's dev server writes an AGENTS.md file by default. This project keeps its own docs.
  agentRules: false,
};

export default config;
