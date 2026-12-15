// items-rules.test.js - verification questions (FR-13) and ID documents (FR-24).
import request from 'supertest';
import app from '../app.js';
import ItemReport from '../models/ItemReport.js';
import {
  connectTestDb, closeTestDb, clearDb, createUser, createLoggedInUser, createLocation, createItemDirect, itemBody,
} from './helpers/db.js';

beforeAll(connectTestDb);
afterAll(closeTestDb);
beforeEach(clearDb);

describe('GET /api/v1/items/:id/verification-questions', () => {
  it('needs a login', async () => {
    const reporter = await createUser();
    const { item } = await createItemDirect({ reporter, location: await createLocation() });
    expect((await request(app).get(`/api/v1/items/${item._id}/verification-questions`)).status).toBe(401);
  });

  it('returns only ids and question texts: no private details, no answers', async () => {
    const reporter = await createUser();
    const { item, detail } = await createItemDirect({
      reporter,
      location: await createLocation(),
      detail: { verificationQuestions: [{ questionText: 'What sticker is on the back?' }, { questionText: 'What is the wallpaper?' }] },
    });
    const { agent } = await createLoggedInUser();
    const res = await agent.get(`/api/v1/items/${item._id}/verification-questions`);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([
      { id: String(detail.verificationQuestions[0]._id), text: 'What sticker is on the back?' },
      { id: String(detail.verificationQuestions[1]._id), text: 'What is the wallpaper?' },
    ]);
    const text = JSON.stringify(res.body);
    expect(text).not.toContain('Contains a blue student card'); // the private description
    expect(text).not.toMatch(/privateDescription|answer/i);
  });

  it('works for a CLAIM_PENDING item', async () => {
    const reporter = await createUser();
    const { item } = await createItemDirect({ reporter, location: await createLocation(), status: 'CLAIM_PENDING' });
    const { agent } = await createLoggedInUser();
    expect((await agent.get(`/api/v1/items/${item._id}/verification-questions`)).status).toBe(200);
  });

  it('gives 404 for LOST items, unlisted items, closed statuses, unknown ids; 422 for a bad id', async () => {
    const reporter = await createUser();
    const location = await createLocation();
    const { agent } = await createLoggedInUser();
    const lost = (await createItemDirect({ reporter, location, reportType: 'LOST' })).item;
    const unlisted = (await createItemDirect({ reporter, location, category: 'ID_DOCUMENT', isPubliclyListed: false })).item;
    const returned = (await createItemDirect({ reporter, location, status: 'RETURNED' })).item;
    const approved = (await createItemDirect({ reporter, location, status: 'APPROVED' })).item;
    for (const item of [lost, unlisted, returned, approved]) {
      expect((await agent.get(`/api/v1/items/${item._id}/verification-questions`)).status).toBe(404);
    }
    expect((await agent.get('/api/v1/items/507f1f77bcf86cd799439011/verification-questions')).status).toBe(404);
    expect((await agent.get('/api/v1/items/bad/verification-questions')).status).toBe(422);
  });
});

describe('ID documents end to end (FR-24)', () => {
  it('an ID card report never shows up in public search, detail, questions or images', async () => {
    const { agent: reporterAgent } = await createLoggedInUser();
    const location = await createLocation('Cafeteria');
    const created = await reporterAgent.post('/api/v1/items').send(
      itemBody(location._id, {
        title: 'Student ID card',
        category: 'ID_DOCUMENT',
        description: 'Found on a table',
        verificationQuestions: undefined,
        identifierHint: '9021',
      })
    );
    expect(created.status).toBe(201);
    const id = created.body.data.id;

    expect((await request(app).get('/api/v1/items')).body.data).toHaveLength(0);
    expect((await request(app).get('/api/v1/items?category=ID_DOCUMENT')).body.data).toHaveLength(0);
    expect((await request(app).get('/api/v1/items?q=student')).body.data).toHaveLength(0);
    expect((await request(app).get(`/api/v1/items/${id}`)).status).toBe(404);

    const { agent: stranger } = await createLoggedInUser();
    expect((await stranger.get(`/api/v1/items/${id}`)).status).toBe(404);
    expect((await stranger.get(`/api/v1/items/${id}/verification-questions`)).status).toBe(404);
    expect((await stranger.get('/api/v1/items')).body.data).toHaveLength(0);

    expect((await reporterAgent.get(`/api/v1/items/${id}`)).status).toBe(200);
  });
});

describe('GET /api/v1/admin/items/unlisted', () => {
  async function seed() {
    const reporter = await createUser({ email: 'finder@example.edu' });
    const location = await createLocation();
    await createItemDirect({ reporter, location, title: 'Listed wallet' });
    await createItemDirect({
      reporter, location, title: 'Student ID card', category: 'ID_DOCUMENT', isPubliclyListed: false, identifierHint: '4821',
      detail: { privateDescription: 'Student of the law faculty' },
    });
  }

  it('lets an admin see unlisted reports with private details and the reporter', async () => {
    await seed();
    const { agent } = await createLoggedInUser({ role: 'ADMIN' });
    const res = await agent.get('/api/v1/admin/items/unlisted');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0]).toMatchObject({
      title: 'Student ID card',
      isPubliclyListed: false,
      identifierHint: '4821',
      privateDescription: 'Student of the law faculty',
      reporter: { universityEmail: 'finder@example.edu' },
    });
    expect(res.body.meta).toEqual({ page: 1, limit: 20, total: 1 });
  });

  it('is only for admins', async () => {
    await seed();
    const { agent } = await createLoggedInUser();
    expect((await agent.get('/api/v1/admin/items/unlisted')).status).toBe(403);
    expect((await request(app).get('/api/v1/admin/items/unlisted')).status).toBe(401);
  });

  it('paginates and validates the query', async () => {
    await seed();
    const { agent } = await createLoggedInUser({ role: 'ADMIN' });
    expect((await agent.get('/api/v1/admin/items/unlisted?limit=500')).status).toBe(422);
    expect((await ItemReport.countDocuments({ isPubliclyListed: false }))).toBe(1);
  });
});
