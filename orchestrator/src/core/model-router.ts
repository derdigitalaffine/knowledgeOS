import OpenAI from 'openai';
import type { Db } from 'mongodb';

import { getDb } from '../db/client';
import type { CallResult, ModelRoutingRule, Provider, ProviderModel, RotationEntry, TaskType } from '../types';
import { decryptString } from '../utils/encryption';

export class ModelRouter {
  private db: Db;

  constructor(db?: Db) {
    this.db = db ?? getDb();
  }

  private providers() {
    return this.db.collection<Provider>('providers');
  }

  private routing() {
    return this.db.collection<ModelRoutingRule>('model_routing');
  }

  selectFromPool(pool: RotationEntry[]): RotationEntry | null {
    if (!pool.length) return null;
    const total = pool.reduce((sum, p) => sum + p.weight, 0);
    const r = Math.random() * (total || 1);
    let acc = 0;
    for (const p of pool) {
      acc += p.weight;
      if (r <= acc) return p;
    }
    return pool[pool.length - 1];
  }

  async getClient(taskType: TaskType): Promise<{ client: OpenAI; model: string; provider: Provider }> {
    const rule = await this.routing().findOne({ task_type: taskType });
    if (!rule) throw new Error(`No routing rule for ${taskType}`);

    const target = rule.rotation_enabled
      ? this.selectFromPool(rule.rotation_pool)
      : rule.primary_model ?? this.selectFromPool(rule.rotation_pool);
    if (!target) throw new Error(`No model configured for ${taskType}`);

    const provider = await this.providers().findOne({ slug: target.provider_slug, is_active: true });
    if (!provider) throw new Error(`Provider ${target.provider_slug} not found/inactive`);

    let apiKey = '';
    if (provider.api_key_encrypted) {
      apiKey = decryptString(provider.api_key_encrypted);
    } else {
      apiKey = process.env[`PROVIDER_${provider.slug.toUpperCase()}_API_KEY`] ?? '';
    }
    if (!apiKey) throw new Error(`Missing API key for provider ${provider.slug}`);

    const client = new OpenAI({ apiKey, baseURL: provider.base_url });
    return { client, model: target.model_id, provider };
  }

  async syncModels(providerSlug: string): Promise<void> {
    const provider = await this.providers().findOne({ slug: providerSlug });
    if (!provider) throw new Error(`Provider ${providerSlug} not found`);

    const apiKey = provider.api_key_encrypted
      ? decryptString(provider.api_key_encrypted)
      : process.env[`PROVIDER_${provider.slug.toUpperCase()}_API_KEY`];
    if (!apiKey) throw new Error(`Missing API key for provider ${provider.slug}`);

    const client = new OpenAI({ apiKey, baseURL: provider.base_url });
    const result = await client.models.list();

    const models: ProviderModel[] = result.data.map((m) => ({
      model_id: m.id,
      display_name: m.id,
      context_window: (m as any).context_length ?? 0,
      capabilities: ['chat'],
      is_active: true,
      performance_score: 0,
      cost_score: 0,
    }));

    await this.providers().updateOne(
      { _id: provider._id },
      { $set: { models, models_last_fetched: new Date(), updated_at: new Date() } },
    );
  }

  async recordCall(providerSlug: string, modelId: string, result: CallResult): Promise<void> {
    const provider = await this.providers().findOne({ slug: providerSlug });
    if (!provider) return;
    await this.providers().updateOne(
      { _id: provider._id, 'models.model_id': modelId },
      { $set: { updated_at: new Date(), avg_latency_ms: result.latency_ms } },
    );
  }
}

