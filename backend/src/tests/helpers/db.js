// helpers/db.js - connects each test file to its OWN temporary database,
// and provides small helpers to create users and log in during tests.
import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../../app.js';
import User from '../../models/User.js';

export async function connectTestDb() {
  const uri = process.env.TEST_MONGO_URI;
  if (!uri) throw new Error('TEST_MONGO_URI is not set. Run the tests with `npm test`.');
  const dbName = `campusfind_test_${crypto.randomBytes(6).toString('hex')}`;
  await mongoose.connect(uri, { dbName });
  // Wait until every model's indexes (unique and text) are built before any test runs.
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
}

export async function closeTestDb() {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
}

// Empties every collection (indexes stay).
export async function clearDb() {
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((c) => c.deleteMany({})));
}

export const PASSWORD = 'CampusFindTestPassphrase2026';

// Creates a user directly in the database (fast; no HTTP).
export async function createUser({
  email = `user${crypto.randomBytes(3).toString('hex')}@example.edu`,
  password = PASSWORD,
  role = 'STUDENT',
  accountStatus = 'ACTIVE',
  emailVerified = accountStatus === 'ACTIVE',
  displayName,
} = {}) {
  const passwordHash = await bcrypt.hash(password, 4);
  return User.create({ universityEmail: email, passwordHash, role, accountStatus, emailVerified, verifiedAt: emailVerified ? new Date() : null, displayName });
}

// Returns a supertest "agent" that is already logged in (keeps the cookie).
export async function loginAgent(user, password = PASSWORD) {
  const agent = request.agent(app);
  const res = await agent
    .post('/api/v1/auth/login')
    .send({ universityEmail: user.universityEmail, password });
  if (res.status !== 200) throw new Error(`Login failed in test helper: ${res.status} ${JSON.stringify(res.body)}`);
  return agent;
}

// Shortcut: create a user and return { user, agent }.
export async function createLoggedInUser(options = {}) {
  const user = await createUser(options);
  const agent = await loginAgent(user, options.password);
  return { user, agent };
}

// ---- helpers for item tests ----
import CampusLocation from '../../models/CampusLocation.js';
import ItemReport from '../../models/ItemReport.js';
import ItemPrivateDetail from '../../models/ItemPrivateDetail.js';

let locationCounter = 0;

export async function createLocation(name = `Location ${(locationCounter += 1)}`, extra = {}) {
  return CampusLocation.create({ name, ...extra });
}

// A valid request body for POST /items. Pass overrides to change fields.
export function itemBody(locationId, overrides = {}) {
  return {
    reportType: 'FOUND',
    title: 'Black leather wallet',
    category: 'WALLET_BAG',
    description: 'Found near the library entrance',
    location: String(locationId),
    eventDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    privateDescription: 'Contains a blue student card and 200 birr',
    verificationQuestions: ['What color is the card inside?'],
    ...overrides,
  };
}

// Creates an item directly in the database (fast). Returns { item, detail }.
export async function createItemDirect({ reporter, location, detail = {}, ...fields }) {
  const item = await ItemReport.create({
    reporter: reporter._id ?? reporter,
    reportType: 'FOUND',
    title: 'Black leather wallet',
    category: 'WALLET_BAG',
    description: 'Found near the library entrance',
    location: location._id ?? location,
    eventDate: new Date(Date.now() - 24 * 60 * 60 * 1000),
    ...fields,
  });
  let privateDetail = null;
  if (item.reportType === 'FOUND') {
    privateDetail = await ItemPrivateDetail.create({
      itemReport: item._id,
      privateDescription: 'Contains a blue student card',
      verificationQuestions: [{ questionText: 'What color is the card inside?' }],
      ...detail,
    });
  }
  return { item, detail: privateDetail };
}

// ---- helpers for claim tests ----
import Claim from '../../models/Claim.js';

// A found item with ONE verification question. Returns { reporter, item, detail, questionId }.
export async function createClaimableItem(itemFields = {}) {
  const reporter = await createUser();
  const location = await createLocation();
  const { item, detail } = await createItemDirect({ reporter, location, ...itemFields });
  return { reporter, location, item, detail, questionId: String(detail.verificationQuestions[0]._id) };
}

export const answersFor = (questionId, text = 'The card inside is blue') => ({ answers: [{ questionId: String(questionId), answerText: text }] });

// Creates a claim directly in the database.
export async function createClaimDirect({ item, claimant, questionId, status = 'SUBMITTED', ...fields }) {
  const isActive = ['SUBMITTED', 'UNDER_REVIEW', 'APPROVED'].includes(status);
  return Claim.create({
    itemReport: item._id,
    claimant: claimant._id,
    status,
    isActive,
    answers: [{ questionId, answerText: 'The card inside is blue' }],
    ...fields,
  });
}
