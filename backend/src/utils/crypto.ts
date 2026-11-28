import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { AppError } from './AppError.js';

function getEncryptionKeyBuffer(): Buffer {
  const configured =
    process.env.SAVINGS_TOKEN_ENCRYPTION_KEY || env.savingsTokenEncryptionKey;
  if (!configured) {
    throw new AppError(
      503,
      'ENCRYPTION_KEY_NOT_CONFIGURED',
      'SAVINGS_TOKEN_ENCRYPTION_KEY must be configured on the server before storing provider tokens'
    );
  }
  return crypto.createHash('sha256').update(configured).digest();
}

export function encryptSensitiveToken(plaintext: string): string {
  const key = getEncryptionKeyBuffer();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decryptSensitiveToken(payload: string): string {
  const parts = payload.split(':');
  if (parts.length !== 3) {
    throw new AppError(500, 'TOKEN_DECRYPT_FAILED', 'Stored token payload is malformed');
  }
  const [ivHex, tagHex, dataHex] = parts;
  const key = getEncryptionKeyBuffer();
  const decipher = crypto.createDecipheriv(
    'aes-256-gcm',
    key,
    Buffer.from(ivHex, 'hex')
  );
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, 'hex')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

export function verifyHmacSha256Signature(
  rawPayload: string,
  providedHexSignature: string,
  secret: string
): boolean {
  if (!secret || !providedHexSignature) return false;
  const normalized = providedHexSignature.replace(/^sha256=/i, '').trim().toLowerCase();
  const expected = crypto
    .createHmac('sha256', secret)
    .update(rawPayload)
    .digest('hex')
    .toLowerCase();
  if (normalized.length !== expected.length) return false;
  return crypto.timingSafeEqual(
    Buffer.from(normalized, 'utf8'),
    Buffer.from(expected, 'utf8')
  );
}
