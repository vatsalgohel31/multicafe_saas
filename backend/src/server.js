import { env } from './config/env.js';
import { createApp } from './app.js';
import { getPrisma } from './lib/prismaRls.js';
import { runGdprRetentionCleanup } from './jobs/retentionCron.js';

const app = createApp();

const server = app.listen(env.port, () => {
  console.log(`Cafe SaaS API listening on port ${env.port} (${env.nodeEnv}, ${env.appRegion})`);
});

let retentionTimer = null;
if (env.retentionCronIntervalHours > 0 && env.nodeEnv !== 'test') {
  const intervalMs = env.retentionCronIntervalHours * 60 * 60 * 1000;
  retentionTimer = setInterval(() => {
    runGdprRetentionCleanup().catch((err) => {
      console.error('Scheduled GDPR retention job failed:', err);
    });
  }, intervalMs);
  retentionTimer.unref();
}

async function shutdown(signal) {
  console.log(`Received ${signal}, shutting down gracefully...`);
  if (retentionTimer) clearInterval(retentionTimer);
  server.close(async () => {
    await getPrisma().$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
