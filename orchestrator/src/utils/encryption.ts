import crypto from 'crypto';

const ALGO = 'aes-256-gcm';
const IV_LEN = 12;

function keyFromEnv(): Buffer {
  const key = process.env.ENCRYPTION_KEY;
  if (!key) throw new Error('ENCRYPTION_KEY is not set');

  if (key.length === 64 && /^[0-9a-fA-F]+$/.test(key)) {
    return Buffer.from(key, 'hex');
  }

  const buf = Buffer.from(key, 'utf8');
  if (buf.length !== 32) {
    throw new Error('ENCRYPTION_KEY must be 32 bytes (or 64 hex chars)');
  }
  return buf;
}

export function encryptString(plain: string): string {
  const key = keyFromEnv();
  const iv = crypto.randomBytes(IV_LEN);
  const cipher = crypto.createCipheriv(ALGO, key, iv);
  const ciphertext = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, ciphertext]).toString('base64');
}

export function decryptString(payload: string): string {
  const key = keyFromEnv();
  const data = Buffer.from(payload, 'base64');
  const iv = data.subarray(0, IV_LEN);
  const tag = data.subarray(IV_LEN, IV_LEN + 16);
  const ciphertext = data.subarray(IV_LEN + 16);
  const decipher = crypto.createDecipheriv(ALGO, key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
}

