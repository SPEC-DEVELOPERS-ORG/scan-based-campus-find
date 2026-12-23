// item-hooks.test.js - creating a report still returns 201 even if the hook crashes completely.
// (The hook module is replaced BEFORE the app is loaded, so this file does not use helpers/db.js.)
import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import request from 'supertest';
import { jest } from '@jest/globals';

jest.unstable_mockModule('../services/itemHooks.js', () => ({
  createItemHooks: () => ({
    afterItemCreated: async () => { throw new Error('boom: the hook crashed'); },
  }),
}));

const { default: app } = await import('../app.js');
const { default: User } = await import('../models/User.js');
const { default: CampusLocation } = await import('../models/CampusLocation.js');
const { default: ItemReport } = await import('../models/ItemReport.js');

beforeAll(async () => {
  await mongoose.connect(process.env.TEST_MONGO_URI, { dbName: `campusfind_test_${crypto.randomBytes(6).toString('hex')}` });
});
afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

it('creates the report and returns 201 even when afterItemCreated throws', async () => {
  const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  await User.create({ universityEmail: 'a@example.edu', passwordHash: await bcrypt.hash('Password123', 4) });
  const location = await CampusLocation.create({ name: 'Library' });
  const agent = request.agent(app);
  await agent.post('/api/v1/auth/login').send({ universityEmail: 'a@example.edu', password: 'Password123' });

  const res = await agent.post('/api/v1/items').send({
    reportType: 'FOUND',
    title: 'Black wallet',
    category: 'WALLET_BAG',
    description: 'Near the gate',
    location: String(location._id),
    eventDate: new Date(Date.now() - 86400000).toISOString(),
    verificationQuestions: ['What color is the lining?'],
  });
  expect(res.status).toBe(201);
  expect(await ItemReport.countDocuments()).toBe(1);
  expect(errorSpy).toHaveBeenCalledWith('afterItemCreated failed:', 'boom: the hook crashed');
  errorSpy.mockRestore();
});
