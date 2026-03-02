import type { Router, Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { ObjectId } from 'mongodb';

import { getDb } from '../db/client';
import type { Entity } from '../types';
import { skillQueue } from '../queue/queues';

const uploadDir = process.env.UPLOAD_DIR ?? '/app/uploads';

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const safe = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}-${safe}`);
  }
});

const upload = multer({ storage });

export function registerIngestRoutes(r: Router): void {
  const db = getDb();
  const entities = db.collection<Entity>('entities');

  r.post('/ingest/file', upload.single('file'), async (req: Request, res: Response) => {
    const entityId = req.body.entity_id as string | undefined;
    const mode = (req.body.processing_mode as string | undefined) ?? 'auto';

    if (!req.file) return res.status(400).json({ error: 'file missing' });

    let targetEntityId: ObjectId;
    if (entityId) {
      targetEntityId = new ObjectId(entityId);
      const entity = await entities.findOne({ _id: targetEntityId as any });
      if (!entity) return res.status(404).json({ error: 'entity not found' });
    } else {
      const now = new Date();
      const created = await entities.insertOne({
        _id: undefined as any,
        entity_type_slug: 'document',
        schema_version: 1,
        name: req.file.originalname,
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
        source_count: 1,
        created_by: 'user',
        created_at: now,
        updated_at: now
      } as any);
      targetEntityId = created.insertedId as any;
    }

    const relPath = path.basename(req.file.path);

    await skillQueue.add('skill', {
      entityId: targetEntityId.toString(),
      skillSlug: 'file',
      config: {
        source: 'upload',
        path: relPath,
        processing_mode: mode,
        chunk_size_tokens: 800,
        chunk_overlap_tokens: 100
      }
    });

    res.json({ ok: true, entity_id: targetEntityId.toString(), file: relPath });
  });
}

