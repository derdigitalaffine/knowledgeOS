import type { Db } from 'mongodb';
import type { ConfigFieldSchema, Entity, EntityRelationship, KnowledgeChunk } from '../types';

export interface ValidationResult {
  ok: boolean;
  errors: string[];
}

export interface CostEstimate {
  estimatedTokens: number;
  estimatedUsd: number;
}

export interface SkillContext {
  entity: Entity;
  config: Record<string, unknown>;
  db: Db;
  modelRouter: unknown;
  promptEngine: unknown;
  logger: {
    info: (msg: string, details?: Record<string, unknown>) => Promise<void>;
    warn: (msg: string, details?: Record<string, unknown>) => Promise<void>;
    error: (msg: string, details?: Record<string, unknown>) => Promise<void>;
  };
}

export type SkillEvent =
  | { type: 'progress'; percent: number; message: string }
  | { type: 'chunk'; chunk: Partial<KnowledgeChunk> }
  | { type: 'field_update'; field: string; value: unknown; confidence: number }
  | { type: 'relationship'; relationship: EntityRelationship }
  | { type: 'error'; error: Error; recoverable: boolean }
  | { type: 'done'; summary: { chunksCreated: number; fieldsUpdated: number; relationshipsFound: number } };

export abstract class BaseSkill {
  abstract slug: string;
  abstract displayName: string;
  abstract configSchema: Record<string, ConfigFieldSchema>;

  abstract execute(context: SkillContext): AsyncGenerator<SkillEvent>;
  abstract validate(config: Record<string, unknown>): ValidationResult;
  abstract estimateCost(config: Record<string, unknown>): CostEstimate;
}

