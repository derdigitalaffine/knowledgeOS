import type { Db } from 'mongodb';

import { getDb } from '../db/client';
import type { PromptRecord, TaskType } from '../types';
import { auditLog } from '../utils/logger';

export class SelfTuner {
  private db: Db;

  constructor(db?: Db) {
    this.db = db ?? getDb();
  }

  private prompts() {
    return this.db.collection<PromptRecord>('prompts');
  }

  /**
   * Kurzfristig: nach einem Run einfache Erfolgsrate hochzählen.
   */
  async recordRun(taskType: TaskType, version: string, success: boolean): Promise<void> {
    const p = await this.prompts().findOne({ task_type: taskType, version });
    if (!p) return;

    const perf = p.performance;
    const total = perf.total_runs + 1;
    const successCount = perf.success_rate * perf.total_runs * 0.01 + (success ? 1 : 0);
    const successRate = (successCount / total) * 100;

    await this.prompts().updateOne(
      { _id: p._id },
      { $set: { 'performance.total_runs': total, 'performance.success_rate': successRate } },
    );
  }

  /**
   * Mittelfristig: wenn ein Prompt genug Runs hat, dupliziere ihn als '-test'
   * Version, die dann manuell oder per UI weiterverwendet werden kann.
   */
  async midTerm(taskType: TaskType, minRuns = 50): Promise<void> {
    const current = await this.prompts()
      .find({ task_type: taskType, status: 'active' })
      .sort({ version_number: -1 })
      .limit(1)
      .toArray();
    if (!current.length) return;
    const base = current[0];
    if (base.performance.total_runs < minRuns) return;

    const challenger: Omit<PromptRecord, '_id'> = {
      task_type: base.task_type,
      version: `${base.version}-test`,
      version_number: base.version_number + 1,
      status: 'testing',
      system_prompt: base.system_prompt,
      template: base.template,
      variables: base.variables,
      performance: {
        total_runs: 0,
        avg_fields_extracted: 0,
        avg_confidence: 0,
        avg_tokens_used: 0,
        avg_latency_ms: 0,
        success_rate: 0,
        cost_per_run_usd: 0,
      },
      created_by: 'agent',
      created_at: new Date(),
    };

    await this.prompts().insertOne(challenger as any);
    await auditLog({
      category: 'prompt',
      level: 'info',
      message: `SelfTuner created challenger for ${taskType}`,
      details: { base: base.version, challenger: challenger.version },
    });
  }
}

