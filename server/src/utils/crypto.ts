import crypto from 'crypto';

export function generateSalt(length: number = 16): string {
  return crypto.randomBytes(length).toString('hex');
}

export function hashPasswordWithSalt(password: string, salt: string): string {
  const saltedPassword = password + salt;
  return crypto.createHash('sha256').update(saltedPassword, 'utf8').digest('hex');
}

export function verifyPassword(password: string, salt: string, storedHash: string): boolean {
  const hash = hashPasswordWithSalt(password, salt);
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(storedHash, 'hex'));
}
