import type { Router, Request, Response } from 'express';
import { getDb } from '../db/client';
import type { SkillDefinition } from '../types';

export function registerSkillRoutes(r: Router): void {
  const db = getDb();
  const col = db.collection<SkillDefinition>('skills');

  r.get('/skills', async (_req: Request, res: Response) => {
    res.json(await col.find({}).toArray());
  });

  r.get('/skills/:slug', async (req: Request, res: Response) => {
    const s = await col.findOne({ slug: req.params.slug });
    if (!s) return res.status(404).json({ error: 'not found' });
    res.json(s);
  });
}

