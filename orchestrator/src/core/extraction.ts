import type { Db, ObjectId } from 'mongodb';

import { getDb } from '../db/client';
import type { Entity, EntityType, KnowledgeChunk } from '../types';
import { PromptEngine } from './prompt-engine';

interface ExtractionResponse {
  extracted_fields: Record<
    string,
    { value: unknown; confidence: number; evidence?: string }
  >;
  new_field_suggestions?: Array<{ name: string; value: unknown; type: string; confidence: number }>;
  relationships?: Array<{
    entity_name: string;
    entity_type_hint?: string;
    relationship_type: string;
    confidence: number;
    evidence?: string;
  }>;
  keywords?: string[];
  overall_confidence?: number;
  language?: string;
}

export class Extractor {
  private db: Db;
  private engine: PromptEngine;

  constructor(db?: Db) {
    this.db = db ?? getDb();
    this.engine = new PromptEngine(this.db);
  }

  private entities() {
    return this.db.collection<Entity>('entities');
  }

  private entityTypes() {
    return this.db.collection<EntityType>('entity_types');
  }

  private chunks() {
    return this.db.collection<KnowledgeChunk>('knowledge_chunks');
  }

  async extractChunk(chunkId: ObjectId): Promise<void> {
    const chunk = await this.chunks().findOne({ _id: chunkId });
    if (!chunk) return;

    const entity = await this.entities().findOne({ _id: chunk.entity_id });
    if (!entity) return;

    const et = await this.entityTypes().findOne({ slug: entity.entity_type_slug });
    const schema = et?.fields ?? {};
    const knownFields = Object.keys(entity.fields ?? {});

    const { parsed, prompt } = await this.engine.runJson<ExtractionResponse>('extraction', {
      ENTITY_NAME: entity.name,
      ENTITY_TYPE: entity.entity_type_slug,
      CURRENT_SCHEMA: JSON.stringify(schema),
      KNOWN_FIELDS: JSON.stringify(knownFields),
      SOURCE_TYPE: chunk.source.skill_slug,
      LANGUAGE: chunk.language ?? 'de',
      CONTENT: chunk.content_raw
    });

    if (!parsed) return;

    await this.chunks().updateOne(
      { _id: chunk._id },
      {
        $set: {
          extracted_fields: parsed.extracted_fields ?? {},
          keywords: parsed.keywords ?? [],
          extraction_confidence: parsed.overall_confidence ?? 0,
          language: parsed.language ?? chunk.language,
          prompt_version_used: `${prompt.task_type}-v${prompt.version}`
        }
      }
    );

    // Update entity fields (simple merge + history)
    const now = new Date();
    const updates: Record<string, any> = {};

    for (const [field, entry] of Object.entries(parsed.extracted_fields ?? {})) {
      updates[`fields.${field}`] = {
        value: entry.value,
        confidence: entry.confidence,
        source_chunk_id: chunk._id,
        last_updated: now,
        history: [
          ...(entity.fields?.[field]?.history ?? []),
          { value: entry.value, date: now, source: chunk.source.skill_slug }
        ]
      };
    }

    if (Object.keys(updates).length) {
      await this.entities().updateOne(
        { _id: entity._id },
        { $set: { ...updates, updated_at: now } }
      );
    }
  }
}

