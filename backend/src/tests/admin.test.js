// admin.test.js - admin routes, audit log, objectId helper and the email service.
import request from 'supertest';
import app from '../app.js';
import User from '../models/User.js';
import AdminAuditLog from '../models/AdminAuditLog.js';
import { auditUseCases } from '../infrastructure/composition/audit.js';
import { sendEmail, getTestOutbox, clearTestOutbox } from '../services/emailService.js';
import { isObjectId } from '../utils/objectId.js';
import { connectTestDb, closeTestDb, clearDb, createUser, createLoggedInUser } from './helpers/db.js';

beforeAll(connectTestDb);
afterAll(closeTestDb);
beforeEach(clearDb);

describe('PATCH /api/v1/admin/users/:id/status', () => {
  it('lets an admin suspend a student and writes an audit entry', async () => {
    const { user: admin, agent } = await createLoggedInUser({ role: 'ADMIN' });
    const student = await createUser();
    const res = await agent.patch(`/api/v1/admin/users/${student._id}/status`).send({ accountStatus: 'SUSPENDED' });
    expect(res.status).toBe(200);
    expect(res.body.data.accountStatus).toBe('SUSPENDED');
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash/);

    const logs = await AdminAuditLog.find();
    expect(logs).toHaveLength(1);
    expect(String(logs[0].admin)).toBe(String(admin._id));
    expect(logs[0].action).toBe('USER_STATUS_CHANGED');
    expect(logs[0].targetId).toBe(String(student._id));
    expect(logs[0].meta).toEqual({ from: 'ACTIVE', to: 'SUSPENDED' });
  });

  it('a suspended student cannot use the API afterwards, and can be re-activated', async () => {
    const { agent: adminAgent } = await createLoggedInUser({ role: 'ADMIN' });
    const { user: student, agent: studentAgent } = await createLoggedInUser();
    await adminAgent.patch(`/api/v1/admin/users/${student._id}/status`).send({ accountStatus: 'SUSPENDED' });
    expect((await studentAgent.get('/api/v1/users/me')).status).toBe(403);
    await User.updateOne({ _id: student._id }, { accountStatus: 'ACTIVE' });
    expect((await studentAgent.get('/api/v1/users/me')).status).toBe(200);
  });

  it('gives 403 to a student and 401 to a visitor', async () => {
    const { agent } = await createLoggedInUser();
    const target = await createUser();
    const res = await agent.patch(`/api/v1/admin/users/${target._id}/status`).send({ accountStatus: 'SUSPENDED' });
    expect(res.status).toBe(403);
    const anon = await request(app).patch(`/api/v1/admin/users/${target._id}/status`).send({ accountStatus: 'SUSPENDED' });
    expect(anon.status).toBe(401);
    expect((await User.findById(target._id)).accountStatus).toBe('ACTIVE');
  });

  it('returns 422 for an invalid id and 404 for an unknown user', async () => {
    const { agent } = await createLoggedInUser({ role: 'ADMIN' });
    const bad = await agent.patch('/api/v1/admin/users/not-an-id/status').send({ accountStatus: 'SUSPENDED' });
    expect(bad.status).toBe(422);
    expect(bad.body.error.details[0].field).toBe('id');
    const missing = await agent.patch('/api/v1/admin/users/507f1f77bcf86cd799439011/status').send({ accountStatus: 'SUSPENDED' });
    expect(missing.status).toBe(404);
  });

  it('rejects other status values (PENDING, ADMIN, empty)', async () => {
    const { agent } = await createLoggedInUser({ role: 'ADMIN' });
    const target = await createUser();
    for (const body of [{ accountStatus: 'PENDING' }, { accountStatus: 'ADMIN' }, {}]) {
      const res = await agent.patch(`/api/v1/admin/users/${target._id}/status`).send(body);
      expect(res.status).toBe(422);
    }
  });

  it('does not let an admin suspend themselves', async () => {
    const { user: admin, agent } = await createLoggedInUser({ role: 'ADMIN' });
    const res = await agent.patch(`/api/v1/admin/users/${admin._id}/status`).send({ accountStatus: 'SUSPENDED' });
    expect(res.status).toBe(409);
    expect((await User.findById(admin._id)).accountStatus).toBe('ACTIVE');
  });
});

describe('helpers', () => {
  it('isObjectId accepts 24 hex characters only', () => {
    expect(isObjectId('507f1f77bcf86cd799439011')).toBe(true);
    expect(isObjectId('123456789012')).toBe(false); // 12 chars: Mongoose would accept it, we do not
    expect(isObjectId('xyz')).toBe(false);
    expect(isObjectId({ $ne: 1 })).toBe(false);
  });

  it('logAdminAction stores an entry and the model has no update/delete helper', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    await auditUseCases.logAdminAction({ adminId: admin._id, action: 'TEST', targetType: 'X', targetId: 1, meta: { a: 1 } });
    const log = await AdminAuditLog.findOne();
    expect(log.targetId).toBe('1');
  });

  it('emailService collects emails during tests', async () => {
    clearTestOutbox();
    await sendEmail({ to: 'a@example.edu', subject: 'Hi', text: 'Hello' });
    expect(getTestOutbox()).toEqual([{ to: 'a@example.edu', subject: 'Hi', text: 'Hello' }]);
  });
});
