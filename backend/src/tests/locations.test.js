// locations.test.js - public list and admin management of campus locations.
import request from 'supertest';
import app from '../app.js';
import CampusLocation from '../models/CampusLocation.js';
import AdminAuditLog from '../models/AdminAuditLog.js';
import { connectTestDb, closeTestDb, clearDb, createLoggedInUser } from './helpers/db.js';

beforeAll(connectTestDb);
afterAll(closeTestDb);
beforeEach(clearDb);

describe('GET /api/v1/locations (public)', () => {
  it('shows only active locations, sorted by name, without signing in', async () => {
    await CampusLocation.create([{ name: 'Library' }, { name: 'cafeteria' }, { name: 'Old Gate', isActive: false }]);
    const res = await request(app).get('/api/v1/locations');
    expect(res.status).toBe(200);
    expect(res.body.data.map((l) => l.name)).toEqual(['cafeteria', 'Library']);
    expect(res.body.data[0]).toEqual({ id: expect.any(String), name: 'cafeteria', buildingCode: null, isActive: true });
  });
});

describe('admin location routes', () => {
  it('a student cannot create (403) and a visitor gets 401', async () => {
    const { agent } = await createLoggedInUser();
    expect((await agent.post('/api/v1/admin/locations').send({ name: 'Library' })).status).toBe(403);
    expect((await request(app).post('/api/v1/admin/locations').send({ name: 'Library' })).status).toBe(401);
    expect(await CampusLocation.countDocuments()).toBe(0);
  });

  it('an admin can create, edit and deactivate a location, and each change is audited', async () => {
    const { agent } = await createLoggedInUser({ role: 'ADMIN' });
    const created = await agent.post('/api/v1/admin/locations').send({ name: 'Library', buildingCode: 'B1' });
    expect(created.status).toBe(201);
    expect(created.body.data).toMatchObject({ name: 'Library', buildingCode: 'B1', isActive: true });

    const id = created.body.data.id;
    const renamed = await agent.patch(`/api/v1/admin/locations/${id}`).send({ name: 'Main Library' });
    expect(renamed.status).toBe(200);
    expect(renamed.body.data.name).toBe('Main Library');

    const off = await agent.patch(`/api/v1/admin/locations/${id}`).send({ isActive: false });
    expect(off.body.data.isActive).toBe(false);

    // gone from the public list, but still in the admin list
    expect((await request(app).get('/api/v1/locations')).body.data).toHaveLength(0);
    expect((await agent.get('/api/v1/admin/locations')).body.data).toHaveLength(1);

    const actions = (await AdminAuditLog.find().sort({ createdAt: 1 })).map((l) => l.action);
    expect(actions).toEqual(['LOCATION_CREATED', 'LOCATION_UPDATED', 'LOCATION_UPDATED']);
  });

  it('rejects a duplicate name (even with different capital letters) with 409', async () => {
    const { agent } = await createLoggedInUser({ role: 'ADMIN' });
    await agent.post('/api/v1/admin/locations').send({ name: 'Library' });
    const dup = await agent.post('/api/v1/admin/locations').send({ name: 'LIBRARY' });
    expect(dup.status).toBe(409);
    expect(dup.body.error.code).toBe('CONFLICT');

    const other = await agent.post('/api/v1/admin/locations').send({ name: 'Cafeteria' });
    const rename = await agent.patch(`/api/v1/admin/locations/${other.body.data.id}`).send({ name: 'library' });
    expect(rename.status).toBe(409);
  });

  it('validates input: short name, empty update, bad id, unknown location', async () => {
    const { agent } = await createLoggedInUser({ role: 'ADMIN' });
    expect((await agent.post('/api/v1/admin/locations').send({ name: 'A' })).status).toBe(422);
    expect((await agent.post('/api/v1/admin/locations').send({})).status).toBe(422);
    const created = await agent.post('/api/v1/admin/locations').send({ name: 'Library' });
    expect((await agent.patch(`/api/v1/admin/locations/${created.body.data.id}`).send({})).status).toBe(422);
    expect((await agent.patch('/api/v1/admin/locations/bad-id').send({ name: 'X Y' })).status).toBe(422);
    expect((await agent.patch('/api/v1/admin/locations/507f1f77bcf86cd799439011').send({ name: 'Nope' })).status).toBe(404);
  });

  it('ignores unknown fields', async () => {
    const { agent } = await createLoggedInUser({ role: 'ADMIN' });
    const res = await agent.post('/api/v1/admin/locations').send({ name: 'Library', _id: '507f1f77bcf86cd799439011', hack: true });
    expect(res.status).toBe(201);
    expect(res.body.data.id).not.toBe('507f1f77bcf86cd799439011');
    expect(res.body.data.hack).toBeUndefined();
  });
});
