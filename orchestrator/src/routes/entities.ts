import type { Router, Request, Response } from 'express';
import { ObjectId } from 'mongodb';

import { getDb } from '../db/client';
import type { Entity, KnowledgeChunk } from '../types';
import { skillQueue, compressionQueue } from '../queue/queues';

export function registerEntityRoutes(r: Router): void {
  const db = getDb();
  const entities = db.collection<Entity>('entities');
  const chunks = db.collection<KnowledgeChunk>('knowledge_chunks');

  r.get('/entities', async (req: Request, res: Response) => {
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 20);
    const type = (req.query.type as string) || undefined;
    const search = (req.query.search as string) || undefined;

    const filter: any = {};
    if (type) filter.entity_type_slug = type;
    if (search) filter.$text = { $search: search };

    const items = await entities.find(filter).sort({ updated_at: -1 }).skip((page - 1) * limit).limit(limit).toArray();
    const total = await entities.countDocuments(filter);
    res.json({ items, total, page, limit });
  });

  r.post('/entities', async (req: Request, res: Response) => {
    const now = new Date();
    const doc: Omit<Entity, '_id'> = {
      entity_type_slug: req.body.entity_type_slug,
      schema_version: 1,
      name: req.body.name,
      aliases: [],
      status: 'active',
      confidence: 0,
      fields: {},
      keywords: [],
      knowledge_digest: '',
      knowledge_digest_token_count: 0,
      relationships: [],
      crawl_schedule: [],
      last_crawled_at: null,
      next_crawl_at: null,
      chunk_count: 0,
      source_count: 0,
      created_by: 'user',
      created_at: now,
      updated_at: now
    };
    const ins = await entities.insertOne(doc as any);
    res.status(201).json({ _id: ins.insertedId, ...doc });
  });

  r.get('/entities/:id', async (req: Request, res: Response) => {
    const e = await entities.findOne({ _id: new ObjectId(req.params.id) as any });
    if (!e) return res.status(404).json({ error: 'not found' });
    res.json(e);
  });

  r.put('/entities/:id', async (req: Request, res: Response) => {
    const id = new ObjectId(req.params.id);
    await entities.updateOne({ _id: id }, { $set: { ...req.body, updated_at: new Date() } });
    res.json(await entities.findOne({ _id: id }));
  });

  r.delete('/entities/:id', async (req: Request, res: Response) => {
    await entities.deleteOne({ _id: new ObjectId(req.params.id) as any });
    res.status(204).end();
  });

  r.post('/entities/:id/crawl-now', async (req: Request, res: Response) => {
    const id = new ObjectId(req.params.id);
    const e = await entities.findOne({ _id: id });
    if (!e) return res.status(404).json({ error: 'not found' });
    const skillSlug = req.body.skill_slug as string;
    const config = (req.body.config as Record<string, unknown>) ?? {};
    await skillQueue.add('skill', { entityId: id.toString(), skillSlug, config });
    res.json({ queued: true });
  });

  r.post('/entities/:id/compress', async (req: Request, res: Response) => {
    const id = new ObjectId(req.params.id);
    await compressionQueue.add('compress', { entityId: id.toString() });
    res.json({ queued: true });
  });

  r.get('/entities/:id/chunks', async (req: Request, res: Response) => {
    const entityId = new ObjectId(req.params.id);
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 20);
    const items = await chunks.find({ entity_id: entityId }).sort({ created_at: -1 }).skip((page - 1) * limit).limit(limit).toArray();
    const total = await chunks.countDocuments({ entity_id: entityId });
    res.json({ items, total, page, limit });
  });
}

