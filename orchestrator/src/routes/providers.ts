import type { Router, Request, Response } from 'express';
import { ObjectId } from 'mongodb';

import { getDb } from '../db/client';
import type { Provider } from '../types';
import { encryptString } from '../utils/encryption';
import { ModelRouter } from '../core/model-router';

export function registerProviderRoutes(r: Router): void {
  const db = getDb();
  const col = db.collection<Provider>('providers');
  const router = new ModelRouter(db);

  r.get('/providers', async (_req: Request, res: Response) => {
    res.json(await col.find({}).toArray());
  });

  r.post('/providers', async (req: Request, res: Response) => {
    const now = new Date();
    const apiKeyPlain = req.body.api_key_plain as string | undefined;
    const apiKeyEncrypted = (req.body.api_key_encrypted as string | undefined) ?? (apiKeyPlain ? encryptString(apiKeyPlain) : '');

    const doc: Omit<Provider, '_id'> = {
      name: req.body.name,
      slug: req.body.slug,
      base_url: req.body.base_url,
      api_key_encrypted: apiKeyEncrypted,
      is_active: req.body.is_active ?? true,
      is_openai_compatible: true,
      capabilities: req.body.capabilities ?? {
        chat: true,
        embeddings: true,
        vision: false,
        function_calling: true,
        json_mode: true
      },
      models: [],
      models_last_fetched: null,
      rate_limits: req.body.rate_limits ?? { requests_per_minute: 0, tokens_per_minute: 0, requests_per_day: 0 },
      cost_per_1k_input_tokens: req.body.cost_per_1k_input_tokens ?? 0,
      cost_per_1k_output_tokens: req.body.cost_per_1k_output_tokens ?? 0,
      avg_latency_ms: 0,
      error_rate: 0,
      created_at: now,
      updated_at: now
    };

    const ins = await col.insertOne(doc as any);
    res.status(201).json({ _id: ins.insertedId, ...doc, api_key_encrypted: '***' });
  });

  r.put('/providers/:id', async (req: Request, res: Response) => {
    const id = new ObjectId(req.params.id);
    const patch: any = { ...req.body, updated_at: new Date() };
    if (typeof req.body.api_key_plain === 'string') {
      patch.api_key_encrypted = encryptString(req.body.api_key_plain);
      delete patch.api_key_plain;
    }
    await col.updateOne({ _id: id }, { $set: patch });
    const updated = await col.findOne({ _id: id });
    res.json(updated ? { ...updated, api_key_encrypted: '***' } : null);
  });

  r.delete('/providers/:id', async (req: Request, res: Response) => {
    await col.deleteOne({ _id: new ObjectId(req.params.id) });
    res.status(204).end();
  });

  r.post('/providers/:id/sync-models', async (req: Request, res: Response) => {
    const provider = await col.findOne({ _id: new ObjectId(req.params.id) });
    if (!provider) return res.status(404).json({ error: 'not found' });
    await router.syncModels(provider.slug);
    res.json({ ok: true });
  });
}

