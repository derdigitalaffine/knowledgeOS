import { getDb } from './client';

export async function ensureIndexes(): Promise<void> {
  const db = getDb();

  await db.collection('entities').createIndex({ entity_type_slug: 1, status: 1 });
  await db.collection('entities').createIndex({ name: 'text', keywords: 'text', knowledge_digest: 'text' });
  await db.collection('entities').createIndex({ next_crawl_at: 1, status: 1 });
  await db.collection('entities').createIndex({ 'relationships.target_entity_id': 1 });

  await db.collection('knowledge_chunks').createIndex({ entity_id: 1, created_at: -1 });
  await db.collection('knowledge_chunks').createIndex({ content_hash: 1 }, { unique: true });
  await db.collection('knowledge_chunks').createIndex({ 'source.skill_slug': 1, created_at: -1 });

  await db.collection('jobs').createIndex({ status: 1, created_at: -1 });
  await db.collection('jobs').createIndex({ entity_id: 1, status: 1 });
  await db.collection('jobs').createIndex({ skill_slug: 1, status: 1 });

  await db.collection('prompts').createIndex({ task_type: 1, status: 1, version_number: -1 });

  await db.collection('audit_log').createIndex({ ts: -1 });
  await db.collection('audit_log').createIndex({ category: 1, ts: -1 });
  await db.collection('audit_log').createIndex({ entity_id: 1, ts: -1 });
  await db.collection('audit_log').createIndex({ ts: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 });

  await db.collection('providers').createIndex({ slug: 1 }, { unique: true });
  await db.collection('model_routing').createIndex({ task_type: 1 }, { unique: true });
}

