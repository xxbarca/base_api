import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, encoded: string): boolean {
  const [salt, stored] = encoded.split(':');
  if (!salt || !stored) return false;

  const current = scryptSync(password, salt, 64);
  const expected = Buffer.from(stored, 'hex');
  return (
    current.length === expected.length && timingSafeEqual(current, expected)
  );
}
