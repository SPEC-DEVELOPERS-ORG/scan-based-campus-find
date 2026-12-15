// items-create.test.js - POST /api/v1/items
import request from 'supertest';
import app from '../app.js';
import ItemReport from '../models/ItemReport.js';
import ItemPrivateDetail from '../models/ItemPrivateDetail.js';
import {
  connectTestDb, closeTestDb, clearDb, createLoggedInUser, createLocation, itemBody,
} from './helpers/db.js';

beforeAll(connectTestDb);
afterAll(closeTestDb);
beforeEach(clearDb);

async function setup() {
  const { user, agent } = await createLoggedInUser();
  const location = await createLocation('Library');
  return { user, agent, location };
}

const errorFields = (res) => res.body.error.details.map((d) => d.field);

describe('POST /api/v1/items', () => {
  it('creates a FOUND report with a question and private details', async () => {
    const { user, agent, location } = await setup();
    const res = await agent.post('/api/v1/items').send(itemBody(location._id));
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      reportType: 'FOUND',
      title: 'Black leather wallet',
      category: 'WALLET_BAG',
      status: 'OPEN',
      isMine: true,
      isPubliclyListed: true,
      location: { id: String(location._id), name: 'Library' },
      images: [],
    });
    // the reporter sees private details in their own response
    expect(res.body.data.privateDescription).toContain('student card');
    expect(res.body.data.verificationQuestions).toHaveLength(1);
    expect(res.body.data.verificationQuestions[0].text).toBe('What color is the card inside?');

    const item = await ItemReport.findById(res.body.data.id);
    expect(String(item.reporter)).toBe(String(user._id));
    const detail = await ItemPrivateDetail.findOne({ itemReport: item._id });
    expect(detail.verificationQuestions).toHaveLength(1);
  });

  it('creates a LOST report without private details', async () => {
    const { agent, location } = await setup();
    const res = await agent.post('/api/v1/items').send(
      itemBody(location._id, { reportType: 'LOST', title: 'Blue backpack', privateDescription: undefined, verificationQuestions: undefined })
    );
    expect(res.status).toBe(201);
    expect(res.body.data.reportType).toBe('LOST');
    expect(await ItemPrivateDetail.countDocuments()).toBe(0);
  });

  it('requires a login', async () => {
    const { location } = await setup();
    const res = await request(app).post('/api/v1/items').send(itemBody(location._id));
    expect(res.status).toBe(401);
  });

  it('FOUND without verification questions gives 422 (except ID documents)', async () => {
    const { agent, location } = await setup();
    const res = await agent.post('/api/v1/items').send(itemBody(location._id, { verificationQuestions: undefined }));
    expect(res.status).toBe(422);
    expect(errorFields(res)).toContain('verificationQuestions');
    const empty = await agent.post('/api/v1/items').send(itemBody(location._id, { verificationQuestions: [] }));
    expect(empty.status).toBe(422);
  });

  it('more than 2 questions, or a too short question, gives 422', async () => {
    const { agent, location } = await setup();
    const three = await agent.post('/api/v1/items').send(itemBody(location._id, { verificationQuestions: ['Question one?', 'Question two?', 'Question three?'] }));
    expect(three.status).toBe(422);
    const short = await agent.post('/api/v1/items').send(itemBody(location._id, { verificationQuestions: ['abc'] }));
    expect(short.status).toBe(422);
  });

  it('LOST with questions or private details gives 422', async () => {
    const { agent, location } = await setup();
    const withQuestions = await agent.post('/api/v1/items').send(itemBody(location._id, { reportType: 'LOST', privateDescription: undefined }));
    expect(withQuestions.status).toBe(422);
    expect(errorFields(withQuestions)).toContain('verificationQuestions');
    const withPrivate = await agent.post('/api/v1/items').send(itemBody(location._id, { reportType: 'LOST', verificationQuestions: undefined }));
    expect(withPrivate.status).toBe(422);
    expect(errorFields(withPrivate)).toContain('privateDescription');
  });

  it('rejects a date in the future, an invalid date and a short title', async () => {
    const { agent, location } = await setup();
    const future = await agent.post('/api/v1/items').send(itemBody(location._id, { eventDate: new Date(Date.now() + 5 * 86400000).toISOString() }));
    expect(future.status).toBe(422);
    expect(errorFields(future)).toContain('eventDate');
    const badDate = await agent.post('/api/v1/items').send(itemBody(location._id, { eventDate: 'tomorrow-ish' }));
    expect(badDate.status).toBe(422);
    const shortTitle = await agent.post('/api/v1/items').send(itemBody(location._id, { title: 'ab' }));
    expect(shortTitle.status).toBe(422);
  });

  it('rejects an unknown, inactive or malformed location with 422', async () => {
    const { agent } = await setup();
    const inactive = await createLocation('Closed Gate', { isActive: false });
    for (const location of ['507f1f77bcf86cd799439011', String(inactive._id), 'not-an-id']) {
      const res = await agent.post('/api/v1/items').send(itemBody(location));
      expect(res.status).toBe(422);
      expect(errorFields(res)).toContain('location');
    }
  });

  it('rejects an invalid category or report type', async () => {
    const { agent, location } = await setup();
    expect((await agent.post('/api/v1/items').send(itemBody(location._id, { category: 'WEAPONS' }))).status).toBe(422);
    expect((await agent.post('/api/v1/items').send(itemBody(location._id, { reportType: 'STOLEN' }))).status).toBe(422);
  });

  it('ignores reporter, status and isPubliclyListed sent by the client', async () => {
    const { user, agent, location } = await setup();
    const res = await agent.post('/api/v1/items').send(
      itemBody(location._id, {
        reporter: '507f1f77bcf86cd799439011',
        status: 'RETURNED',
        isPubliclyListed: false,
        images: [{ key: 'x.jpg' }],
      })
    );
    expect(res.status).toBe(201);
    const item = await ItemReport.findById(res.body.data.id);
    expect(String(item.reporter)).toBe(String(user._id));
    expect(item.status).toBe('OPEN');
    expect(item.isPubliclyListed).toBe(true);
    expect(item.images).toHaveLength(0);
  });

  it('does not accept MongoDB operators in fields', async () => {
    const { agent, location } = await setup();
    const res = await agent.post('/api/v1/items').send(itemBody(location._id, { title: { $ne: 'x' } }));
    expect(res.status).toBe(422);
  });
});

describe('ID documents (FR-24)', () => {
  const idBody = (location, overrides = {}) =>
    itemBody(location._id, {
      title: 'Student ID card',
      category: 'ID_DOCUMENT',
      description: 'Found in the cafeteria',
      verificationQuestions: undefined,
      identifierHint: '4821',
      ...overrides,
    });

  it('is never publicly listed, needs no questions and keeps only a hint', async () => {
    const { agent, location } = await setup();
    const res = await agent.post('/api/v1/items').send(idBody(location));
    expect(res.status).toBe(201);
    expect(res.body.data.isPubliclyListed).toBe(false);
    expect(res.body.data.identifierHint).toBe('4821');
    const item = await ItemReport.findById(res.body.data.id);
    expect(item.isPubliclyListed).toBe(false);
  });

  it('cannot be made public by the client', async () => {
    const { agent, location } = await setup();
    const res = await agent.post('/api/v1/items').send(idBody(location, { isPubliclyListed: true }));
    expect(res.body.data.isPubliclyListed).toBe(false);
  });

  it('rejects ID numbers (6 or more digits, even with spaces or dashes) in the title or description', async () => {
    const { agent, location } = await setup();
    for (const overrides of [
      { description: 'ID number 12345678' },
      { description: 'number 123-456-789' },
      { title: 'Card UGR 123 456' },
    ]) {
      const res = await agent.post('/api/v1/items').send(idBody(location, overrides));
      expect(res.status).toBe(422);
      expect(res.body.error.details[0].message).toMatch(/Do not include ID numbers/);
    }
    expect(await ItemReport.countDocuments()).toBe(0);
  });

  it('allows long numbers for other categories and a hint longer than 4 is rejected', async () => {
    const { agent, location } = await setup();
    const phone = await agent.post('/api/v1/items').send(itemBody(location._id, { description: 'Phone serial 123456789' }));
    expect(phone.status).toBe(201);
    const longHint = await agent.post('/api/v1/items').send(idBody(location, { identifierHint: '12345' }));
    expect(longHint.status).toBe(422);
  });
});
