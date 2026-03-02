import type { Job } from 'bullmq';
import { KnowledgeCompressor } from '../../core/knowledge-compressor';
import { getDb } from '../../db/client';

export async function processCompressionJob(job: Job<{ entityId: string }, unknown>): Promise<unknown> {
  const db = getDb();
  const compressor = new KnowledgeCompressor(db);
  await compressor.compressEntity(job.data.entityId);
  return { ok: true };
}

