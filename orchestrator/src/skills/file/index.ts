import fs from 'fs';
import path from 'path';

import type { ConfigFieldSchema, KnowledgeChunk } from '../../types';
import { BaseSkill, type SkillContext, type SkillEvent, type ValidationResult, type CostEstimate } from '../base-skill';

export class FileSkill extends BaseSkill {
  slug = 'file';
  displayName = 'File';

  configSchema: Record<string, ConfigFieldSchema> = {
    source: { type: 'string', label: 'Source', required: true },
    path: { type: 'string', label: 'Path' },
    chunk_size_tokens: { type: 'number', label: 'Chunk size tokens', default: 800 },
    chunk_overlap_tokens: { type: 'number', label: 'Chunk overlap tokens', default: 100 }
  };

  validate(): ValidationResult {
    return { ok: true, errors: [] };
  }

  estimateCost(): CostEstimate {
    return { estimatedTokens: 1000, estimatedUsd: 0.0 };
  }

  async *execute(context: SkillContext): AsyncGenerator<SkillEvent> {
    const cfg = context.config as any;
    const uploadDir = process.env.UPLOAD_DIR ?? '/app/uploads';

    let fullPath = '';
    if (cfg.source === 'upload' && typeof cfg.path === 'string') {
      fullPath = path.join(uploadDir, path.basename(cfg.path));
    } else if (cfg.source === 'path' && typeof cfg.path === 'string') {
      fullPath = path.resolve(cfg.path);
    }

    if (!fullPath || !fs.existsSync(fullPath)) {
      yield { type: 'error', error: new Error('File not found'), recoverable: false };
      return;
    }

    const text = fs.readFileSync(fullPath, 'utf8');
    const chunkSize = Number(cfg.chunk_size_tokens ?? 800);
    const overlap = Number(cfg.chunk_overlap_tokens ?? 100);

    const chunks: string[] = [];
    let i = 0;
    while (i < text.length) {
      const end = Math.min(text.length, i + chunkSize * 4);
      chunks.push(text.slice(i, end));
      i = end - overlap * 4;
      if (i < 0) i = 0;
      if (end >= text.length) break;
    }

    let created = 0;
    for (let idx = 0; idx < chunks.length; idx += 1) {
      const raw = chunks[idx];
      const chunk: Partial<KnowledgeChunk> = {
        entity_id: context.entity._id,
        entity_type_slug: context.entity.entity_type_slug,
        content_raw: raw,
        content_compressed: raw,
        token_count_raw: raw.length / 4,
        token_count_compressed: raw.length / 4,
        compression_ratio: 1,
        overlap_refs: [],
        source: {
          skill_slug: this.slug,
          file_path: fullPath,
          fetched_at: new Date()
        } as any,
        extracted_fields: {},
        prompt_version_used: '',
        extraction_confidence: 0,
        keywords: [],
        language: 'de',
        created_at: new Date()
      };
      created += 1;
      yield { type: 'chunk', chunk };
      yield { type: 'progress', percent: Math.round(((idx + 1) / chunks.length) * 100), message: `Chunk ${idx + 1}/${chunks.length}` };
    }

    yield { type: 'done', summary: { chunksCreated: created, fieldsUpdated: 0, relationshipsFound: 0 } };
  }
}

