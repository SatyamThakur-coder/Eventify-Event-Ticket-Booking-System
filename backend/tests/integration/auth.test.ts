import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import '../helpers/db.js';
import { resetDatabase, testPrisma } from '../helpers/db.js';
import { createApp } from '../../src/app.js';

const app = createApp();

describe('Authentication API (Integration)', () => {
  beforeAll(async () => {
    await testPrisma.$connect();
  });

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await resetDatabase();
    await testPrisma.$disconnect();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user, hashes password in DB, and returns JWT + safe user info', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeTypeOf('string');
      expect(res.body.data.user).toMatchObject({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        role: 'USER',
      });
      expect(res.body.data.user.passwordHash).toBeUndefined();
      expect(res.body.data.user.password).toBeUndefined();

      const saved = await testPrisma.user.findUnique({ where: { email: 'alice@example.com' } });
      expect(saved).not.toBeNull();
      expect(saved?.passwordHash).not.toBe('Password123!');
      expect(saved?.passwordHash.startsWith('$2')).toBe(true);
    });

    it('prevents mass assignment of ADMIN role during registration', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Mallory',
        email: 'mallory@example.com',
        password: 'Password123!',
        role: 'ADMIN',
      });

      expect(res.status).toBe(201);
      expect(res.body.data.user.role).toBe('USER');
    });

    it('rejects duplicate email registration with 409', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'Password123!',
      });

      const dup = await request(app).post('/api/auth/register').send({
        name: 'Alice Two',
        email: 'alice@example.com',
        password: 'Password123!',
      });

      expect(dup.status).toBe(409);
      expect(dup.body).toMatchObject({
        success: false,
        error: 'EMAIL_ALREADY_EXISTS',
      });
    });

    it('rejects invalid registration input with 400', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'A',
        email: 'not-an-email',
        password: '123',
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toBe('VALIDATION_ERROR');
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Bob Smith',
        email: 'bob@example.com',
        password: 'BobSecret123!',
      });
    });

    it('logs in with valid credentials and returns JWT + safe user info', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'bob@example.com',
        password: 'BobSecret123!',
      });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeTypeOf('string');
      expect(res.body.data.user).toMatchObject({
        name: 'Bob Smith',
        email: 'bob@example.com',
        role: 'USER',
      });
      expect(res.body.data.user.passwordHash).toBeUndefined();
    });

    it('rejects incorrect password with 401', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'bob@example.com',
        password: 'WrongPassword!',
      });

      expect(res.status).toBe(401);
      expect(res.body).toMatchObject({
        success: false,
        error: 'INVALID_CREDENTIALS',
      });
    });

    it('rejects non-existent user with 401', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(401);
      expect(res.body).toMatchObject({
        success: false,
        error: 'INVALID_CREDENTIALS',
      });
    });
  });

  describe('JWT authentication middleware (GET /api/auth/me)', () => {
    it('returns authenticated user profile for valid JWT', async () => {
      const reg = await request(app).post('/api/auth/register').send({
        name: 'Carol',
        email: 'carol@example.com',
        password: 'Password123!',
      });

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${reg.body.data.token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.user.email).toBe('carol@example.com');
      expect(res.body.data.user.passwordHash).toBeUndefined();
    });

    it('rejects missing or invalid JWT with 401', async () => {
      const noToken = await request(app).get('/api/auth/me');
      expect(noToken.status).toBe(401);
      expect(noToken.body.success).toBe(false);

      const badToken = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.token.here');
      expect(badToken.status).toBe(401);
      expect(badToken.body.success).toBe(false);
      expect(badToken.body.error).toBe('UNAUTHORIZED');
    });
  });
});
