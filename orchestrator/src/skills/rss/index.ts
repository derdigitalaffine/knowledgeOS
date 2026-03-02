import Parser from 'rss-parser';

import type { ConfigFieldSchema, KnowledgeChunk } from '../../types';
import { BaseSkill, type SkillContext, type SkillEvent, type ValidationResult, type CostEstimate } from '../base-skill';

export class RssSkill extends BaseSkill {
  slug = 'rss';
  displayName = 'RSS';

  configSchema: Record<string, ConfigFieldSchema> = {
    feed_urls: { type: 'array', label: 'Feed URLs', required: true },
    poll_interval_minutes: { type: 'number', label: 'Poll interval minutes', default: 60 },
    max_items_per_fetch: { type: 'number', label: 'Max items', default: 20 }
  };

  validate(config: Record<string, unknown>): ValidationResult {
    const errors: string[] = [];
    if (!Array.isArray(config.feed_urls) || (config.feed_urls as unknown[]).length === 0) {
      errors.push('feed_urls must be a non-empty array');
    }
    return { ok: errors.length === 0, errors };
  }

  estimateCost(): CostEstimate {
    return { estimatedTokens: 3000, estimatedUsd: 0.001 };
  }

  async *execute(context: SkillContext): AsyncGenerator<SkillEvent> {
    const parser = new Parser();
    const urls = (context.config.feed_urls as string[]) ?? [];
    let created = 0;

    for (const url of urls) {
      const feed = await parser.parseURL(url);
      for (const item of feed.items.slice(0, (context.config.max_items_per_fetch as number) ?? 20)) {
        const text = `${item.title ?? ''}\n\n${(item.contentSnippet ?? item.content ?? '') as string}`;
        const chunk: Partial<KnowledgeChunk> = {
          entity_id: context.entity._id,
          entity_type_slug: context.entity.entity_type_slug,
          content_raw: text,
          content_compressed: text,
          token_count_raw: text.length / 4,
          token_count_compressed: text.length / 4,
          source: { skill_slug: this.slug, url: item.link ?? undefined, fetched_at: new Date() } as any,
          extracted_fields: {},
          prompt_version_used: '',
          extraction_confidence: 0,
          keywords: [],
          language: 'de',
          created_at: new Date()
        };
        created += 1;
        yield { type: 'chunk', chunk };
      }
    }

    yield { type: 'done', summary: { chunksCreated: created, fieldsUpdated: 0, relationshipsFound: 0 } };
  }
}

