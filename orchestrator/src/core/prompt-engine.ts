import OpenAI from 'openai';
import type { Db } from 'mongodb';

import { getDb } from '../db/client';
import type { PromptRecord, TaskType } from '../types';
import { ModelRouter } from './model-router';
import { auditLog } from '../utils/logger';

export type RenderContext = Record<string, string | number | boolean | null | undefined>;

function render(template: string, ctx: RenderContext): string {
  return template.replace(/{{\s*([A-Z0-9_]+)\s*}}/g, (_m, key: string) => {
    const v = ctx[key];
    return v === null || v === undefined ? '' : String(v);
  });
}

export class PromptEngine {
  private db: Db;
  private router: ModelRouter;

  constructor(db?: Db) {
    this.db = db ?? getDb();
    this.router = new ModelRouter(this.db);
  }

  private prompts() {
    return this.db.collection<PromptRecord>('prompts');
  }

  async getActive(taskType: TaskType): Promise<PromptRecord> {
    const p = await this.prompts().findOne({ task_type: taskType, status: 'active' }, { sort: { version_number: -1 } });
    if (!p) throw new Error(`No active prompt for ${taskType}`);
    return p;
  }

  async runJson<T>(taskType: TaskType, ctx: RenderContext): Promise<{ raw: string; parsed: T | null; prompt: PromptRecord }> {
    const prompt = await this.getActive(taskType);
    const user = render(prompt.template, ctx);
    const system = render(prompt.system_prompt, ctx);

    const { client, model, provider } = await this.router.getClient(taskType);

    const start = Date.now();
    const resp = await (client as OpenAI).chat.completions.create({
      model,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user }
      ],
      temperature: 0,
      response_format: { type: 'json_object' }
    });
    const latency = Date.now() - start;
    const raw = resp.choices[0]?.message?.content ?? '';

    let parsed: T | null = null;
    try {
      parsed = JSON.parse(raw) as T;
    } catch {
      parsed = null;
    }

    await auditLog({
      category: 'prompt',
      level: parsed ? 'success' : 'warn',
      message: `Prompt run ${taskType}`,
      details: { provider: provider.slug, model, latency_ms: latency, version: prompt.version }
    });

    return { raw, parsed, prompt };
  }
}

