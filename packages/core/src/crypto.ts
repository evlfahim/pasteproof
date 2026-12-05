import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

const IV_LEN = 12;
const TAG_LEN = 16;

export function generateKey(): Buffer {
  return randomBytes(32);
}

/** Load key from hex/base64 string (env PASTEPROOF_KEY). Returns undefined if unset. */
export function loadKey(raw: string | undefined | null): Buffer | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (/^[0-9a-fA-F]{64}$/.test(trimmed)) return Buffer.from(trimmed, 'hex');
  const buf = Buffer.from(trimmed, 'base64');
  if (buf.length === 32) return buf;
  throw new Error('PASTEPROOF_KEY must be 32 bytes as hex (64 chars) or base64');
}

export function encryptText(plain: string, key: Buffer): string {
  if (key.length !== 32) throw new Error('Key must be 32 bytes');
  const iv = randomBytes(IV_LEN);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const ct = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, ct]).toString('base64');
}

export function decryptText(payload: string, key: Buffer): string {
  if (key.length !== 32) throw new Error('Key must be 32 bytes');
  const buf = Buffer.from(payload, 'base64');
  if (buf.length < IV_LEN + TAG_LEN + 1) throw new Error('Invalid encrypted payload');
  const iv = buf.subarray(0, IV_LEN);
  const tag = buf.subarray(IV_LEN, IV_LEN + TAG_LEN);
  const ct = buf.subarray(IV_LEN + TAG_LEN);
  const decipher = createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ct), decipher.final()]).toString('utf8');
}

export function isEncrypted(payload: string): boolean {
  // encrypted payloads are base64 of iv+tag+ct and never plain text we wrote; heuristic:
  // try base64 decode and length check
  try {
    const buf = Buffer.from(payload, 'base64');
    return buf.length >= IV_LEN + TAG_LEN + 1;
  } catch { return false; }
}
