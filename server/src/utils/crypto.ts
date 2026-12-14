import crypto from 'node:crypto';
import { env } from '../config/env.js';

const AES_PREFIX = 'v1:';
const DEV_FALLBACK_KEY = crypto
  .createHash('sha256')
  .update('cpp-learning-dev-only-aes-key')
  .digest();

function getEncryptionKey(): Buffer {
  if (env.ENCRYPTION_KEY) {
    return Buffer.from(env.ENCRYPTION_KEY, 'hex');
  }
  if (env.NODE_ENV === 'production') {
    throw new Error('ENCRYPTION_KEY is required in production');
  }
  return DEV_FALLBACK_KEY;
}

export function sha256Hash(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

export function encryptSensitive(plaintext: string): string {
  if (!plaintext) return '';
  if (plaintext.startsWith(AES_PREFIX)) return plaintext;

  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, 'utf8'),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return `${AES_PREFIX}${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decryptSensitive(value: string): string {
  if (!value) return '';
  if (!value.startsWith(AES_PREFIX)) {
    // Graceful backward-compatibility for legacy unencrypted strings
    return value;
  }

  const parts = value.slice(AES_PREFIX.length).split(':');
  if (parts.length !== 3) {
    throw new Error('Malformed encrypted payload');
  }

  const [ivHex, tagHex, dataHex] = parts;
  const key = getEncryptionKey();
  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(tagHex, 'hex');
  const encrypted = Buffer.from(dataHex, 'hex');

  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);

  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString(
    'utf8',
  );
}
