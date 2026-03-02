import type { Job } from 'bullmq';
import { ObjectId } from 'mongodb';

import { getDb } from '../../db/client';
import type { Entity, JobRecord, KnowledgeChunk } from '../../types';
import { SkillRegistry } from '../../skills/registry';
import { Extractor } from '../../core/extraction';
import { auditLog } from '../../utils/logger';

interface SkillJobData {
  entityId: string;
  skillSlug: string;
  config: Record<string, unknown>;
}

export async function processSkillJob(job: Job<SkillJobData, unknown>): Promise<unknown> {
  const db = getDb();
  const entities = db.collection<Entity>('entities');
  const chunks = db.collection<KnowledgeChunk>('knowledge_chunks');
  const jobs = db.collection<JobRecord>('jobs');
  const extractor = new Extractor(db);

  const entity = await entities.findOne({ _id: new ObjectId(job.data.entityId) as any });
  if (!entity) throw new Error('Entity not found');

  const registry = SkillRegistry.getInstance();
  const skill = registry.getSkill(job.data.skillSlug);
  if (!skill) throw new Error('Skill not found');

  const jobId = String(job.id ?? 'unknown');
  const jobRecord = await jobs.insertOne({
    _id: undefined as any,
    bull_job_id: jobId,
    skill_slug: job.data.skillSlug,
    entity_id: entity._id,
    entity_name: entity.name,
    status: 'running',
    trigger: 'manual',
    config: job.data.config,
    progress: 0,
    logs: [],
    created_at: new Date(),
    started_at: new Date(),
  } as any);

  // minimal context; full implementation can wire PromptEngine/ModelRouter later
  const ctx: any = {
    entity,
    config: job.data.config,
    db,
    modelRouter: null,
    promptEngine: null,
    logger: { info: async () => {}, warn: async () => {}, error: async () => {} },
  };

  for await (const event of skill.execute(ctx)) {
    if (event.type === 'chunk') {
      const insert = await chunks.insertOne({
        ...event.chunk,
        content_hash: '',
        embedding: [],
      } as any);
      await auditLog({
        category: 'crawl',
        level: 'info',
        message: 'Chunk created',
        details: { chunkId: insert.insertedId.toString(), skill: job.data.skillSlug, entityId: job.data.entityId }
      });

      // Run LLM extraction (best-effort; if no provider configured, extraction will fail silently)
      try {
        await extractor.extractChunk(insert.insertedId as any);
      } catch (e) {
        await auditLog({
          category: 'error',
          level: 'warn',
          message: 'Extraction failed',
          details: { error: (e as Error).message, skill: job.data.skillSlug }
        });
      }
      await jobs.updateOne(
        { _id: jobRecord.insertedId },
        { $set: { progress: 50 } },
      );
    }
    if (event.type === 'done') {
      await jobs.updateOne(
        { _id: jobRecord.insertedId },
        { $set: { status: 'done', finished_at: new Date() } },
      );
    }
  }

  return { ok: true };
}

