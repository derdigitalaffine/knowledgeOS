import type { Router, Request, Response } from 'express';
import { getDb } from '../db/client';
import type { EntityType } from '../types';

export function registerEntityTypeRoutes(r: Router): void {
  const db = getDb();
  const col = db.collection<EntityType>('entity_types');

  r.get('/entity-types', async (_req: Request, res: Response) => {
    res.json(await col.find({}).toArray());
  });
}

