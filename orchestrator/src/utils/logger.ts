import type { ObjectId } from 'mongodb';

import { getDb } from '../db/client';
import type { AuditEntry } from '../types';

export async function auditLog(entry: Omit<AuditEntry, '_id' | 'ts'> & { ts?: Date }): Promise<void> {
  const db = getDb();
  const col = db.collection<AuditEntry>('audit_log');
  await col.insertOne({
    _id: undefined as any,
    ts: entry.ts ?? new Date(),
    ...entry,
  } as any);
}

export async function auditInfo(message: string, details: Record<string, unknown> = {}): Promise<void> {
  return auditLog({ category: 'config', level: 'info', message, details });
}

export async function auditError(message: string, details: Record<string, unknown> = {}): Promise<void> {
  return auditLog({ category: 'error', level: 'error', message, details });
}

export function asObjectId(id?: string): ObjectId | undefined {
  if (!id) return undefined;
  return id as any;
}

