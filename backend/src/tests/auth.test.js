// auth.test.js - register, login, logout, /users/me and the auth middleware.
import request from 'supertest';
import express from 'express';
import cookieParser from 'cookie-parser';
import jwt from 'jsonwebtoken';
import app from '../app.js';
import config from '../config/env.js';
import User from '../models/User.js';
import { requireAuth, requireRole, optionalAuth } from '../middleware/auth.js';
import { errorHandler } from '../middleware/errorHandler.js';
import { connectTestDb, closeTestDb, clearDb, createUser, loginAgent, PASSWORD } from './helpers/db.js';

beforeAll(connectTestDb);
afterAll(closeTestDb);
beforeEach(clearDb);

const validBody = { universityEmail: 'student1@example.edu', password: PASSWORD, displayName: 'Student One' };

describe('POST /api/v1/auth/register', () => {
  it('creates a STUDENT and never returns the password hash', async () => {
    const res = await request(app).post('/api/v1/auth/register').send(validBody);
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      universityEmail: 'student1@example.edu',
      displayName: 'Student One',
      role: 'STUDENT',
      accountStatus: 'ACTIVE',
    });
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|\$2[aby]\$/);
    const saved = await User.findOne({ universityEmail: 'student1@example.edu' }).select('+passwordHash');
    expect(saved.passwordHash).not.toBe(PASSWORD);
  });

  it('lowercases and trims the email', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({ ...validBody, universityEmail: '  Student1@Example.EDU ' });
    expect(res.status).toBe(201);
    expect(res.body.data.universityEmail).toBe('student1@example.edu');
  });

  it('rejects a duplicate email with 409', async () => {
    await request(app).post('/api/v1/auth/register').send(validBody);
    const res = await request(app).post('/api/v1/auth/register').send(validBody);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it('rejects an email from another domain with 422', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({ ...validBody, universityEmail: 'x@gmail.com' });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details[0].field).toBe('universityEmail');
  });

  it('rejects a short password with 422', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({ ...validBody, password: 'short' });
    expect(res.status).toBe(422);
    expect(res.body.error.details[0].field).toBe('password');
  });

  it('rejects a missing body with 422', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({});
    expect(res.status).toBe(422);
  });

  it('ignores role and accountStatus sent by the client', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ ...validBody, role: 'ADMIN', accountStatus: 'PENDING' });
    expect(res.status).toBe(201);
    expect(res.body.data.role).toBe('STUDENT');
    expect(res.body.data.accountStatus).toBe('ACTIVE');
  });

  it('does not accept MongoDB operators as the email', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ ...validBody, universityEmail: { $ne: '' } });
    expect(res.status).toBe(422);
  });
});

describe('POST /api/v1/auth/login', () => {
  it('logs in, sets an HttpOnly "token" cookie and returns the user', async () => {
    await createUser({ email: 'a@example.edu' });
    const res = await request(app).post('/api/v1/auth/login').send({ universityEmail: 'a@example.edu', password: PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.data.universityEmail).toBe('a@example.edu');
    const cookie = res.headers['set-cookie'].find((c) => c.startsWith('token='));
    expect(cookie).toBeDefined();
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash/);
  });

  it('gives the same generic 401 for a wrong password and an unknown email', async () => {
    await createUser({ email: 'a@example.edu' });
    const wrongPassword = await request(app).post('/api/v1/auth/login').send({ universityEmail: 'a@example.edu', password: 'WrongPassword1' });
    const unknownEmail = await request(app).post('/api/v1/auth/login').send({ universityEmail: 'nobody@example.edu', password: PASSWORD });
    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body).toEqual(unknownEmail.body);
    expect(wrongPassword.body.error.message).toBe('Invalid email or password');
  });

  it('blocks a SUSPENDED account with 403', async () => {
    await createUser({ email: 'a@example.edu', accountStatus: 'SUSPENDED' });
    const res = await request(app).post('/api/v1/auth/login').send({ universityEmail: 'a@example.edu', password: PASSWORD });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });
});

describe('GET /api/v1/users/me and logout', () => {
  it('returns 401 without a cookie', async () => {
    const res = await request(app).get('/api/v1/users/me');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('returns the current user with a valid cookie', async () => {
    const user = await createUser({ email: 'a@example.edu' });
    const agent = await loginAgent(user);
    const res = await agent.get('/api/v1/users/me');
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(String(user._id));
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash/);
  });

  it('rejects a tampered or expired token', async () => {
    const user = await createUser();
    const fake = jwt.sign({}, 'another-secret', { subject: String(user._id) });
    const res1 = await request(app).get('/api/v1/users/me').set('Cookie', `token=${fake}`);
    expect(res1.status).toBe(401);
    const expired = jwt.sign({}, config.jwtSecret, { subject: String(user._id), expiresIn: -10 });
    const res2 = await request(app).get('/api/v1/users/me').set('Cookie', `token=${expired}`);
    expect(res2.status).toBe(401);
  });

  it('blocks a user who is suspended AFTER logging in', async () => {
    const user = await createUser();
    const agent = await loginAgent(user);
    await User.updateOne({ _id: user._id }, { accountStatus: 'SUSPENDED' });
    const res = await agent.get('/api/v1/users/me');
    expect(res.status).toBe(403);
  });

  it('logout clears the cookie', async () => {
    const user = await createUser();
    const agent = await loginAgent(user);
    const out = await agent.post('/api/v1/auth/logout');
    expect(out.status).toBe(204);
    const res = await agent.get('/api/v1/users/me');
    expect(res.status).toBe(401);
  });

  it('logout needs a login', async () => {
    const res = await request(app).post('/api/v1/auth/logout');
    expect(res.status).toBe(401);
  });
});

describe('auth middleware', () => {
  // A tiny app that uses the middleware, so we can test requireRole and optionalAuth.
  const mini = express();
  mini.use(cookieParser());
  mini.get('/admin-only', requireAuth, requireRole('ADMIN'), (req, res) => res.json({ ok: true }));
  mini.get('/maybe', optionalAuth, (req, res) => res.json({ signedIn: Boolean(req.user) }));
  mini.use(errorHandler);

  it('requireRole("ADMIN") gives 403 to a student and 200 to an admin', async () => {
    const student = await createUser({ role: 'STUDENT' });
    const admin = await createUser({ role: 'ADMIN' });
    const login = async (u) => {
      const r = await request(app).post('/api/v1/auth/login').send({ universityEmail: u.universityEmail, password: PASSWORD });
      return r.headers['set-cookie'][0].split(';')[0];
    };
    const studentRes = await request(mini).get('/admin-only').set('Cookie', await login(student));
    expect(studentRes.status).toBe(403);
    const adminRes = await request(mini).get('/admin-only').set('Cookie', await login(admin));
    expect(adminRes.status).toBe(200);
    const anon = await request(mini).get('/admin-only');
    expect(anon.status).toBe(401);
  });

  it('optionalAuth never fails', async () => {
    const anon = await request(mini).get('/maybe');
    expect(anon.status).toBe(200);
    expect(anon.body.signedIn).toBe(false);
    const bad = await request(mini).get('/maybe').set('Cookie', 'token=garbage');
    expect(bad.status).toBe(200);
    expect(bad.body.signedIn).toBe(false);
  });
});
