// items-read.test.js - list, search, detail, edit, close and "my items".
import request from 'supertest';
import app from '../app.js';
import ItemReport from '../models/ItemReport.js';
import {
  connectTestDb, closeTestDb, clearDb, createUser, createLoggedInUser, createLocation, createItemDirect,
} from './helpers/db.js';

beforeAll(connectTestDb);
afterAll(closeTestDb);
beforeEach(clearDb);

const PRIVATE_KEYS = ['privateDescription', 'verificationQuestions', 'Contains a blue student card', 'What color is the card inside?'];
const expectNoPrivateData = (res) => {
  const text = JSON.stringify(res.body);
  for (const key of PRIVATE_KEYS) expect(text).not.toContain(key);
};

describe('GET /api/v1/items (public list)', () => {
  it('works without signing in and never returns private data', async () => {
    const reporter = await createUser();
    const location = await createLocation('Library');
    await createItemDirect({ reporter, location });
    const res = await request(app).get('/api/v1/items');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0]).toMatchObject({ title: 'Black leather wallet', location: { name: 'Library' } });
    expect(res.body.data[0].isMine).toBeUndefined();
    expect(res.body.meta).toEqual({ page: 1, limit: 20, total: 1 });
    expectNoPrivateData(res);
    expect(JSON.stringify(res.body)).not.toContain(reporter.universityEmail);
  });

  it('hides unlisted items and items that are not OPEN or CLAIM_PENDING', async () => {
    const reporter = await createUser();
    const location = await createLocation();
    await createItemDirect({ reporter, location, title: 'Visible one' });
    await createItemDirect({ reporter, location, title: 'Claim pending one', status: 'CLAIM_PENDING' });
    await createItemDirect({ reporter, location, title: 'Unlisted card', category: 'ID_DOCUMENT', isPubliclyListed: false });
    for (const status of ['APPROVED', 'RETURNED', 'EXPIRED', 'DISPOSED', 'CLOSED']) {
      await createItemDirect({ reporter, location, title: `Hidden ${status}`, status });
    }
    const res = await request(app).get('/api/v1/items');
    expect(res.body.data.map((i) => i.title).sort()).toEqual(['Claim pending one', 'Visible one']);
    expect(res.body.meta.total).toBe(2);
  });

  it('shows the newest items first and paginates', async () => {
    const reporter = await createUser();
    const location = await createLocation();
    for (let i = 1; i <= 5; i += 1) {
      await createItemDirect({ reporter, location, title: `Item number ${i}` });
    }
    const page1 = await request(app).get('/api/v1/items?limit=2&page=1');
    expect(page1.body.data.map((i) => i.title)).toEqual(['Item number 5', 'Item number 4']);
    expect(page1.body.meta).toEqual({ page: 1, limit: 2, total: 5 });
    const page3 = await request(app).get('/api/v1/items?limit=2&page=3');
    expect(page3.body.data.map((i) => i.title)).toEqual(['Item number 1']);
  });

  it('filters by category, location, type and dates', async () => {
    const reporter = await createUser();
    const library = await createLocation('Library');
    const gate = await createLocation('Main Gate');
    await createItemDirect({ reporter, location: library, title: 'Wallet at library', category: 'WALLET_BAG', eventDate: new Date('2026-12-01') });
    await createItemDirect({ reporter, location: gate, title: 'Keys at gate', category: 'KEYS', eventDate: new Date('2026-12-10') });
    await createItemDirect({ reporter, location: gate, title: 'Lost phone', category: 'ELECTRONICS', reportType: 'LOST', eventDate: new Date('2026-12-05') });
    const titles = async (qs) => (await request(app).get(`/api/v1/items?${qs}`)).body.data.map((i) => i.title).sort();

    expect(await titles('category=KEYS')).toEqual(['Keys at gate']);
    expect(await titles(`location=${library._id}`)).toEqual(['Wallet at library']);
    expect(await titles('reportType=LOST')).toEqual(['Lost phone']);
    expect(await titles('dateFrom=2026-12-04')).toEqual(['Keys at gate', 'Lost phone']);
    expect(await titles('dateTo=2026-12-04')).toEqual(['Wallet at library']);
    expect(await titles('dateFrom=2026-12-02&dateTo=2026-12-06')).toEqual(['Lost phone']);
  });

  it('searches text in title and description', async () => {
    const reporter = await createUser();
    const location = await createLocation();
    await createItemDirect({ reporter, location, title: 'Red umbrella', description: 'Left in the cafeteria' });
    await createItemDirect({ reporter, location, title: 'Calculator', description: 'Casio scientific, blue case' });
    const search = async (q) => (await request(app).get(`/api/v1/items?q=${encodeURIComponent(q)}`)).body.data.map((i) => i.title);
    expect(await search('umbrella')).toEqual(['Red umbrella']);
    expect(await search('casio')).toEqual(['Calculator']);
    expect(await search('nothing-matches')).toEqual([]);
  });

  it('rejects bad query values and MongoDB operators with 422', async () => {
    for (const qs of [
      'category[$ne]=KEYS',
      'category=WEAPONS',
      'limit=500',
      'limit=0',
      'page=-1',
      'location=bad',
      'dateFrom=abc',
      'q[$gt]=a',
      'dateFrom=2026-12-10&dateTo=2026-12-01',
    ]) {
      const res = await request(app).get(`/api/v1/items?${qs}`);
      expect(res.status).toBe(422);
    }
  });

  it('adds isMine for signed-in users', async () => {
    const { user, agent } = await createLoggedInUser();
    const other = await createUser();
    const location = await createLocation();
    await createItemDirect({ reporter: user, location, title: 'My wallet' });
    await createItemDirect({ reporter: other, location, title: 'Other wallet' });
    const res = await agent.get('/api/v1/items');
    const byTitle = Object.fromEntries(res.body.data.map((i) => [i.title, i.isMine]));
    expect(byTitle).toEqual({ 'My wallet': true, 'Other wallet': false });
    expectNoPrivateData(res);
  });
});

describe('GET /api/v1/items/:id', () => {
  it('visitors and other students get the public view only', async () => {
    const reporter = await createUser();
    const location = await createLocation('Library');
    const { item } = await createItemDirect({ reporter, location });
    const visitor = await request(app).get(`/api/v1/items/${item._id}`);
    expect(visitor.status).toBe(200);
    expect(visitor.body.data.title).toBe('Black leather wallet');
    expectNoPrivateData(visitor);
    expect(visitor.body.data.isPubliclyListed).toBeUndefined();

    const { agent } = await createLoggedInUser();
    const student = await agent.get(`/api/v1/items/${item._id}`);
    expect(student.body.data.isMine).toBe(false);
    expectNoPrivateData(student);
  });

  it('the reporter and admins also see private details', async () => {
    const { user, agent } = await createLoggedInUser();
    const location = await createLocation();
    const { item } = await createItemDirect({ reporter: user, location });
    const own = await agent.get(`/api/v1/items/${item._id}`);
    expect(own.body.data.isMine).toBe(true);
    expect(own.body.data.privateDescription).toContain('student card');
    expect(own.body.data.verificationQuestions[0].text).toBe('What color is the card inside?');

    const { agent: adminAgent } = await createLoggedInUser({ role: 'ADMIN' });
    const admin = await adminAgent.get(`/api/v1/items/${item._id}`);
    expect(admin.body.data.privateDescription).toContain('student card');
    expect(admin.body.data.reporter.universityEmail).toBe(user.universityEmail);
  });

  it('returns 404 for unknown, invalid and hidden items', async () => {
    const reporter = await createUser();
    const location = await createLocation();
    const unlisted = (await createItemDirect({ reporter, location, category: 'ID_DOCUMENT', isPubliclyListed: false })).item;
    const returned = (await createItemDirect({ reporter, location, status: 'RETURNED' })).item;
    expect((await request(app).get('/api/v1/items/507f1f77bcf86cd799439011')).status).toBe(404);
    expect((await request(app).get('/api/v1/items/not-an-id')).status).toBe(422);
    expect((await request(app).get(`/api/v1/items/${unlisted._id}`)).status).toBe(404);
    expect((await request(app).get(`/api/v1/items/${returned._id}`)).status).toBe(404);

    // ...but the reporter and admins can still open them
    const owner = await createLoggedInUser();
    const own = (await createItemDirect({ reporter: owner.user, location, category: 'ID_DOCUMENT', isPubliclyListed: false })).item;
    expect((await owner.agent.get(`/api/v1/items/${own._id}`)).status).toBe(200);
    const admin = await createLoggedInUser({ role: 'ADMIN' });
    expect((await admin.agent.get(`/api/v1/items/${unlisted._id}`)).status).toBe(200);
  });
});

describe('PATCH /api/v1/items/:id', () => {
  it('lets the reporter edit title, description, location and date while OPEN', async () => {
    const { user, agent } = await createLoggedInUser();
    const library = await createLocation('Library');
    const gate = await createLocation('Main Gate');
    const { item } = await createItemDirect({ reporter: user, location: library });
    const res = await agent.patch(`/api/v1/items/${item._id}`).send({ title: 'Brown wallet', location: String(gate._id), description: 'Updated text' });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ title: 'Brown wallet', description: 'Updated text', location: { name: 'Main Gate' } });
  });

  it('ignores fields that cannot be edited (reporter, status, category, type)', async () => {
    const { user, agent } = await createLoggedInUser();
    const location = await createLocation();
    const { item } = await createItemDirect({ reporter: user, location });
    const res = await agent.patch(`/api/v1/items/${item._id}`).send({
      title: 'New title here', status: 'RETURNED', reporter: '507f1f77bcf86cd799439011', category: 'KEYS', reportType: 'LOST', isPubliclyListed: false,
    });
    expect(res.status).toBe(200);
    const saved = await ItemReport.findById(item._id);
    expect(saved).toMatchObject({ title: 'New title here', status: 'OPEN', category: 'WALLET_BAG', reportType: 'FOUND', isPubliclyListed: true });
    expect(String(saved.reporter)).toBe(String(user._id));
  });

  it('forbids other students (403), visitors (401) and a report that is no longer OPEN (409)', async () => {
    const owner = await createUser();
    const location = await createLocation();
    const { item } = await createItemDirect({ reporter: owner, location });
    const { agent } = await createLoggedInUser();
    expect((await agent.patch(`/api/v1/items/${item._id}`).send({ title: 'Hacked title' })).status).toBe(403);
    expect((await request(app).patch(`/api/v1/items/${item._id}`).send({ title: 'Hacked title' })).status).toBe(401);

    const mine = await createLoggedInUser();
    const pending = (await createItemDirect({ reporter: mine.user, location, status: 'CLAIM_PENDING' })).item;
    expect((await mine.agent.patch(`/api/v1/items/${pending._id}`).send({ title: 'Another title' })).status).toBe(409);
  });

  it('validates the changes', async () => {
    const { user, agent } = await createLoggedInUser();
    const location = await createLocation();
    const { item } = await createItemDirect({ reporter: user, location });
    const patch = (body) => agent.patch(`/api/v1/items/${item._id}`).send(body);
    expect((await patch({})).status).toBe(422);
    expect((await patch({ title: 'ab' })).status).toBe(422);
    expect((await patch({ location: '507f1f77bcf86cd799439011' })).status).toBe(422);
    expect((await patch({ eventDate: new Date(Date.now() + 9 * 86400000).toISOString() })).status).toBe(422);
  });

  it('keeps the ID-number rule for ID documents', async () => {
    const { user, agent } = await createLoggedInUser();
    const location = await createLocation();
    const { item } = await createItemDirect({ reporter: user, location, category: 'ID_DOCUMENT', isPubliclyListed: false, title: 'Student ID card' });
    const res = await agent.patch(`/api/v1/items/${item._id}`).send({ description: 'ID 123456789' });
    expect(res.status).toBe(422);
  });
});

describe('POST /api/v1/items/:id/close', () => {
  it('closes a LOST report', async () => {
    const { user, agent } = await createLoggedInUser();
    const location = await createLocation();
    const { item } = await createItemDirect({ reporter: user, location, reportType: 'LOST' });
    const res = await agent.post(`/api/v1/items/${item._id}/close`);
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('CLOSED');
    expect((await agent.post(`/api/v1/items/${item._id}/close`)).status).toBe(409); // already closed
    expect((await request(app).get('/api/v1/items')).body.data).toHaveLength(0);
  });

  it('does not close FOUND reports, and only the reporter can close', async () => {
    const { user, agent } = await createLoggedInUser();
    const location = await createLocation();
    const found = (await createItemDirect({ reporter: user, location })).item;
    expect((await agent.post(`/api/v1/items/${found._id}/close`)).status).toBe(409);

    const owner = await createUser();
    const lost = (await createItemDirect({ reporter: owner, location, reportType: 'LOST' })).item;
    expect((await agent.post(`/api/v1/items/${lost._id}/close`)).status).toBe(403);
    expect((await request(app).post(`/api/v1/items/${lost._id}/close`)).status).toBe(401);
  });
});

describe('GET /api/v1/users/me/items', () => {
  it('lists only my reports, in every status, including unlisted ones', async () => {
    const { user, agent } = await createLoggedInUser();
    const other = await createUser();
    const location = await createLocation();
    await createItemDirect({ reporter: user, location, title: 'My open item' });
    await createItemDirect({ reporter: user, location, title: 'My returned item', status: 'RETURNED' });
    await createItemDirect({ reporter: user, location, title: 'My ID card', category: 'ID_DOCUMENT', isPubliclyListed: false });
    await createItemDirect({ reporter: other, location, title: 'Not mine' });
    const res = await agent.get('/api/v1/users/me/items');
    expect(res.status).toBe(200);
    expect(res.body.data.map((i) => i.title).sort()).toEqual(['My ID card', 'My open item', 'My returned item']);
    expect(res.body.data.every((i) => i.isMine)).toBe(true);
    expect(res.body.meta.total).toBe(3);
    expect((await request(app).get('/api/v1/users/me/items')).status).toBe(401);
  });
});
