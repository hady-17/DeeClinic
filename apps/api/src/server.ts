import { createApp } from './app';
import { getEnv } from './config/env';
import { logger } from './lib/logger';

const env = getEnv();
createApp().listen(env.PORT, () => {
  logger.info(`API listening on http://localhost:${env.PORT}`);
});
