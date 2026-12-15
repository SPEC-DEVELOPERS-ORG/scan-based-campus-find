// health.test.js - tests for the skeleton: health route, 404, JSON errors, CORS, security headers.
import request from 'supertest';
import app from '../app.js';

describe('GET /api/v1/health', () => {
  it('returns 200 and { data: { status: "ok" } }', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ data: { status: 'ok' } });
  });
});

describe('unknown routes', () => {
  it('returns 404 with the standard error JSON', async () => {
    const res = await request(app).get('/api/v1/nothing');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
    expect(res.body.error.message).toContain('/api/v1/nothing');
    expect(res.body.error.details).toEqual([]);
  });

  it('does not serve routes outside /api/v1', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(404);
  });
});

describe('invalid request bodies', () => {
  it('returns 400 BAD_REQUEST for broken JSON', async () => {
    const res = await request(app)
      .post('/api/v1/health')
      .set('Content-Type', 'application/json')
      .send('{ this is not json');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('BAD_REQUEST');
  });
});

describe('CORS', () => {
  it('allows the frontend origin and the dashboard origin with credentials', async () => {
    for (const origin of ['http://localhost:5173', 'http://localhost:5174']) {
      const res = await request(app).get('/api/v1/health').set('Origin', origin);
      expect(res.status).toBe(200);
      expect(res.headers['access-control-allow-origin']).toBe(origin);
      expect(res.headers['access-control-allow-credentials']).toBe('true');
    }
  });

  it('blocks an unknown origin with 403 FORBIDDEN', async () => {
    const res = await request(app).get('/api/v1/health').set('Origin', 'http://evil.example');
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('allows requests with no Origin header (Postman, curl)', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
  });
});

describe('security', () => {
  it('sets helmet headers and hides x-powered-by', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });
});
