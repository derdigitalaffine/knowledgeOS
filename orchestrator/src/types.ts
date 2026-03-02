import type { ObjectId } from 'mongodb';

export type TaskType =
  | 'extraction'
  | 'compression'
  | 'schema_discovery'
  | 'embedding'
  | 'summarization'
  | 'prompt_optimization'
  | 'relationship_detection'
  | 'entity_classification';

export interface CallResult {
  success: boolean;
  latency_ms: number;
  tokens_input?: number;
  tokens_output?: number;
  error?: string;
}

export interface ProviderModel {
  model_id: string;
  display_name: string;
  context_window: number;
  capabilities: string[];
  is_active: boolean;
  performance_score: number;
  cost_score: number;
}

export interface Provider {
  _id: ObjectId;
  name: string;
  slug: string;
  base_url: string;
  api_key_encrypted: string;
  is_active: boolean;
  is_openai_compatible: boolean;
  capabilities: {
    chat: boolean;
    embeddings: boolean;
    vision: boolean;
    function_calling: boolean;
    json_mode: boolean;
  };
  models: ProviderModel[];
  models_last_fetched: Date | null;
  rate_limits: {
    requests_per_minute: number;
    tokens_per_minute: number;
    requests_per_day: number;
  };
  cost_per_1k_input_tokens: number;
  cost_per_1k_output_tokens: number;
  avg_latency_ms: number;
  error_rate: number;
  created_at: Date;
  updated_at: Date;
}

export interface RotationEntry {
  provider_slug: string;
  model_id: string;
  weight: number;
}

export interface ModelRoutingRule {
  _id: ObjectId;
  task_type: TaskType;
  strategy: 'manual' | 'cost' | 'quality' | 'hybrid';
  hybrid_quality_weight: number;
  primary_model: {
    provider_slug: string;
    model_id: string;
  } | null;
  fallback_chain: Array<{
    provider_slug: string;
    model_id: string;
    trigger: 'error' | 'rate_limit' | 'latency_exceeded';
    latency_threshold_ms?: number;
  }>;
  rotation_enabled: boolean;
  rotation_pool: RotationEntry[];
  max_tokens: number;
  temperature: number;
  use_full_context: boolean;
  updated_at: Date;
}

export interface ConfigFieldSchema {
  type: 'string' | 'number' | 'boolean' | 'array' | 'object';
  label: string;
  description?: string;
  required?: boolean;
  default?: unknown;
  enum?: unknown[];
}

export interface FieldDefinition {
  type: 'string' | 'number' | 'date' | 'boolean' | 'array' | 'object' | 'reference';
  description?: string;
  confidence?: number;
  times_seen?: number;
  times_populated?: number;
  is_stable?: boolean;
  reference_to?: string;
  array_item_type?: string;
  example_values?: unknown[];
}

export interface FieldDiscovery {
  field_name: string;
  first_seen: Date;
  seen_count: number;
  proposed_type: string;
  example_values: unknown[];
  status: 'pending_review' | 'accepted' | 'rejected';
}

export interface EntityType {
  _id: ObjectId;
  slug: string;
  display_name: string;
  description: string;
  icon: string;
  color: string;
  schema_version: number;
  fields: Record<string, FieldDefinition>;
  required_fields: string[];
  auto_discovered_fields: FieldDiscovery[];
  confidence_threshold_stable: number;
  created_by: 'user' | 'agent';
  created_at: Date;
  updated_at: Date;
}

export interface EntityFieldValue {
  value: unknown;
  confidence: number;
  source_chunk_id?: ObjectId;
  last_updated: Date;
  history: Array<{ value: unknown; date: Date; source: string }>;
}

export interface EntityRelationship {
  target_entity_id: ObjectId;
  relationship_type: string;
  confidence: number;
  bidirectional: boolean;
  evidence_chunk_ids: ObjectId[];
  discovered_by_skill: string;
  first_seen: Date;
}

export interface CrawlSchedule {
  skill_slug: string;
  config: Record<string, unknown>;
  cron: string;
  is_active: boolean;
  last_run: Date | null;
  last_run_status: 'success' | 'error' | 'partial' | null;
  consecutive_errors: number;
}

export interface Entity {
  _id: ObjectId;
  entity_type_slug: string;
  schema_version: number;
  name: string;
  aliases: string[];
  status: 'active' | 'archived' | 'merging';
  confidence: number;
  fields: Record<string, EntityFieldValue>;
  keywords: string[];
  knowledge_digest: string;
  knowledge_digest_token_count: number;
  relationships: EntityRelationship[];
  crawl_schedule: CrawlSchedule[];
  last_crawled_at: Date | null;
  next_crawl_at: Date | null;
  chunk_count: number;
  source_count: number;
  created_by: 'user' | 'agent';
  created_at: Date;
  updated_at: Date;
}

export interface KnowledgeChunk {
  _id: ObjectId;
  entity_id: ObjectId;
  entity_type_slug: string;
  content_raw: string;
  content_compressed: string;
  content_hash: string;
  embedding: number[];
  token_count_raw: number;
  token_count_compressed: number;
  compression_ratio: number;
  overlap_refs: ObjectId[];
  source: {
    skill_slug: string;
    url?: string;
    email_id?: string;
    file_path?: string;
    social_post_id?: string;
    fetched_at: Date;
  };
  extracted_fields: Record<string, unknown>;
  prompt_version_used: string;
  extraction_confidence: number;
  keywords: string[];
  language: string;
  compressed?: boolean;
  compressed_into?: ObjectId | null;
  created_at: Date;
}

export interface PromptRecord {
  _id: ObjectId;
  task_type: TaskType;
  version: string;
  version_number: number;
  status: 'active' | 'testing' | 'retired' | 'draft';
  template: string;
  variables: string[];
  system_prompt: string;
  model_routing_override?: { provider_slug: string; model_id: string };
  performance: {
    total_runs: number;
    avg_fields_extracted: number;
    avg_confidence: number;
    avg_tokens_used: number;
    avg_latency_ms: number;
    success_rate: number;
    cost_per_run_usd: number;
  };
  ab_test?: {
    is_challenger: boolean;
    runs_target: number;
    runs_completed: number;
    competing_with_version: string;
  };
  evolved_from_version?: string;
  evolution_reason?: string;
  created_by: 'agent' | 'user';
  created_at: Date;
}

export interface SkillDefinition {
  _id: ObjectId;
  slug: string;
  display_name: string;
  version: string;
  description: string;
  icon: string;
  is_enabled: boolean;
  config_schema: Record<string, ConfigFieldSchema>;
  default_config: Record<string, unknown>;
  capabilities: string[];
  tuning: {
    aggressiveness: 'conservative' | 'semi-auto' | 'full-auto';
    min_runs_before_optimization: number;
    confidence_threshold: number;
  };
  performance: {
    total_jobs: number;
    success_rate: number;
    avg_chunks_per_job: number;
    avg_fields_per_chunk: number;
  };
  last_updated: Date;
}

export interface JobRecord {
  _id: ObjectId;
  bull_job_id: string;
  skill_slug: string;
  entity_id: ObjectId;
  entity_name: string;
  status: 'queued' | 'running' | 'done' | 'error' | 'retrying';
  trigger: 'scheduled' | 'manual' | 'agent' | 'event';
  config: Record<string, unknown>;
  progress: number;
  result?: {
    chunks_created: number;
    fields_updated: number;
    relationships_found: number;
    tokens_used: number;
    cost_usd: number;
    duration_ms: number;
  };
  error?: { message: string; stack: string; retry_count: number };
  logs: Array<{ ts: Date; level: string; msg: string }>;
  created_at: Date;
  started_at?: Date;
  finished_at?: Date;
}

export interface AuditEntry {
  _id: ObjectId;
  ts: Date;
  category: 'crawl' | 'learn' | 'prompt' | 'compress' | 'error' | 'export' | 'config';
  level: 'info' | 'warn' | 'error' | 'success';
  message: string;
  details: Record<string, unknown>;
  entity_id?: ObjectId;
  job_id?: ObjectId;
  skill_slug?: string;
  prompt_version?: string;
  tokens_used?: number;
  cost_usd?: number;
}

