import { ObjectId } from 'mongodb';
import type { Db } from 'mongodb';

import { getDb } from '../db/client';
import type { Entity, KnowledgeChunk } from '../types';

export class KnowledgeCompressor {
  private db: Db;

  constructor(db?: Db) {
    this.db = db ?? getDb();
  }

  private entities() {
    return this.db.collection<Entity>('entities');
  }

  private chunks() {
    return this.db.collection<KnowledgeChunk>('knowledge_chunks');
  }

  /**
   * Vereinfachte Komprimierung:
   * - nimmt alle Chunks einer Entity,
   * - erzeugt einen neuen "Digest"-Chunk mit concatiniertem Inhalt,
   * - markiert Originale als compressed,
   * - aktualisiert entity.knowledge_digest + confidence.
   */
  async compressEntity(entityId: string): Promise<void> {
    const _id = new ObjectId(entityId);
    const entity = await this.entities().findOne({ _id });
    if (!entity) return;

    const chunks = await this.chunks()
      .find({ entity_id: _id })
      .sort({ created_at: 1 })
      .toArray();
    if (!chunks.length) return;

    const combined = chunks.map((c) => c.content_raw).join('\n\n');
    const avgConfidence =
      chunks.reduce((acc, c) => acc + (c.extraction_confidence ?? 0), 0) / chunks.length;

    const digestChunk: Omit<KnowledgeChunk, '_id'> = {
      entity_id: _id,
      entity_type_slug: entity.entity_type_slug,
      content_raw: combined,
      content_compressed: combined,
      content_hash: '',
      embedding: [],
      token_count_raw: combined.length / 4,
      token_count_compressed: combined.length / 4,
      compression_ratio:
        combined.length > 0
          ? chunks.reduce((acc, c) => acc + c.token_count_raw, 0) / (combined.length / 4)
          : 1,
      overlap_refs: chunks.map((c) => c._id),
      source: {
        skill_slug: 'compression',
        fetched_at: new Date(),
      } as any,
      extracted_fields: {},
      prompt_version_used: '',
      extraction_confidence: avgConfidence,
      keywords: [],
      language: 'de',
      compressed: false,
      compressed_into: null,
      created_at: new Date(),
    };

    const insert = await this.chunks().insertOne(digestChunk as any);

    await this.chunks().updateMany(
      { _id: { $in: chunks.map((c) => c._id) } },
      { $set: { compressed: true, compressed_into: insert.insertedId } },
    );

    await this.entities().updateOne(
      { _id },
      {
        $set: {
          knowledge_digest: combined.slice(0, 4000),
          knowledge_digest_token_count: combined.length / 4,
          confidence: avgConfidence,
          updated_at: new Date(),
        },
      },
    );
  }
}

