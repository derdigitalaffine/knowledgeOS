import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import cors from 'cors';

import { connectMongo } from './db/client';
import { ensureIndexes } from './db/indexes';
import { seedInitialData } from './db/seed';
import { registerProviderRoutes } from './routes/providers';
import { registerEntityRoutes } from './routes/entities';
import { registerEntityTypeRoutes } from './routes/entity-types';
import { registerRoutingRoutes } from './routes/routing';
import { registerSkillRoutes } from './routes/skills';
import { registerMonitorRoutes } from './routes/monitor';
import { registerIngestRoutes } from './routes/ingest';

const app = express();
app.use(express.json());
app.use(cors());

const port = Number(process.env.PORT) || 3001;

app.get('/health', async (_req: Request, res: Response) => {
  try {
    await connectMongo();
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ ok: false, error: (e as Error).message });
  }
});

async function bootstrap() {
  await connectMongo();
  await ensureIndexes();
  await seedInitialData();

  const api = express.Router();
  registerProviderRoutes(api);
  registerEntityTypeRoutes(api);
  registerEntityRoutes(api);
  registerRoutingRoutes(api);
  registerSkillRoutes(api);
  registerMonitorRoutes(api);
  registerIngestRoutes(api);
  app.use('/api', api);

  app.listen(port, () => {
    // eslint-disable-next-line no-console
    console.log(`Orchestrator listening on :${port}`);
  });
}

bootstrap().catch((e) => {
  // eslint-disable-next-line no-console
  console.error('Bootstrap failed', e);
  process.exit(1);
});

