import { describe, it, expect } from 'vitest';
import { hashPassword, comparePassword } from '../../src/utils/password.js';
import { signToken, verifyToken } from '../../src/utils/jwt.js';

describe('Auth Utilities (Unit)', () => {
  describe('Password hashing', () => {
    it('hashes a plain password with bcrypt and never stores plain text', async () => {
      const plain = 'StrongPass123!';
      const hash = await hashPassword(plain);

      expect(hash).not.toBe(plain);
      expect(hash.startsWith('$2')).toBe(true);
      expect(await comparePassword(plain, hash)).toBe(true);
      expect(await comparePassword('WrongPass123!', hash)).toBe(false);
    });
  });

  describe('JWT tokens', () => {
    it('signs and verifies a user JWT payload', () => {
      const token = signToken({ userId: 'user-123', email: 'a@b.com', role: 'USER' });
      const decoded = verifyToken(token);

      expect(decoded.userId).toBe('user-123');
      expect(decoded.email).toBe('a@b.com');
      expect(decoded.role).toBe('USER');
    });

    it('throws when verifying an invalid or tampered JWT', () => {
      expect(() => verifyToken('invalid.jwt.token')).toThrow();
    });
  });
});
