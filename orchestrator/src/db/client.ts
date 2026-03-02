import { Db, MongoClient } from 'mongodb';

let db: Db | null = null;

export async function connectMongo(): Promise<Db> {
  if (db) return db;
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set');
  const client = new MongoClient(uri);
  await client.connect();
  const dbName = new URL(uri).pathname.replace('/', '') || 'knowledgeos';
  db = client.db(dbName);
  return db;
}

export function getDb(): Db {
  if (!db) throw new Error('MongoDB not connected');
  return db;
}

