import type { Router, Request, Response } from 'express';
import { getDb } from '../db/client';
import type { ModelRoutingRule, TaskType } from '../types';

export function registerRoutingRoutes(r: Router): void {
  const db = getDb();
  const col = db.collection<ModelRoutingRule>('model_routing');

  r.get('/routing', async (_req: Request, res: Response) => {
    res.json(await col.find({}).toArray());
  });

  r.put('/routing/:taskType', async (req: Request, res: Response) => {
    const taskType = req.params.taskType as TaskType;
    await col.updateOne({ task_type: taskType }, { $set: { ...req.body, updated_at: new Date() } });
    res.json(await col.findOne({ task_type: taskType }));
  });
}

