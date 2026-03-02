import type { Job } from 'bullmq';
import type { TaskType } from '../../types';
import { SelfTuner } from '../../core/self-tuner';
import { getDb } from '../../db/client';

export async function processTuningJob(job: Job<{ taskType: TaskType }, unknown>): Promise<unknown> {
  const db = getDb();
  const tuner = new SelfTuner(db);
  await tuner.midTerm(job.data.taskType);
  return { ok: true };
}

