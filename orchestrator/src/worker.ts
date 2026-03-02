import 'dotenv/config';

import { Worker } from 'bullmq';
import { connectMongo } from './db/client';
import { getRedisConnection } from './queue/redis-connection';
import { processSkillJob } from './queue/processors/skill-processor';
import { processCompressionJob } from './queue/processors/compression-processor';
import { processTuningJob } from './queue/processors/tuning-processor';

const connection = getRedisConnection();

async function bootstrap() {
  await connectMongo();

  // eslint-disable-next-line no-new
  new Worker('skill-queue', processSkillJob, { connection });
  // eslint-disable-next-line no-new
  new Worker('compression-queue', processCompressionJob, { connection });
  // eslint-disable-next-line no-new
  new Worker('tuning-queue', processTuningJob, { connection });
}

bootstrap().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('Failed to start worker', err);
  process.exit(1);
});

