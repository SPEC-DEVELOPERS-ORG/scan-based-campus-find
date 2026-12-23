// alerts.test.js - saved alerts (FR-16): the routes and the matching/email logic.
import request from 'supertest';
import app from '../app.js';
import SavedAlert from '../models/SavedAlert.js';
import ItemReport from '../models/ItemReport.js';
import { alertUseCases } from '../infrastructure/composition/alerts.js';
import { MAX_ACTIVE_ALERTS } from '../services/alertService.js';
const { notifyMatches } = alertUseCases;
import { getTestOutbox, clearTestOutbox, failTestEmailsTo, resetTestEmailFailures } from '../services/emailService.js';
import config from '../config/env.js';
import {
  connectTestDb, closeTestDb, clearDb, createUser, createLoggedInUser, createLocation, createItemDirect,
} from './helpers/db.js';

beforeAll(connectTestDb);
afterAll(closeTestDb);
beforeEach(async () => {
  await clearDb();
  clearTestOutbox();
  resetTestEmailFailures();
});

describe('alert routes', () => {
  it('creates, lists and deletes my alerts', async () => {
    const { agent } = await createLoggedInUser();
    const library = await createLocation('Library');
    const created = await agent.post('/api/v1/alerts').send({ category: 'WALLET_BAG', location: String(library._id), keywords: [' Black ', 'LEATHER', 'black'] });
    expect(created.status).toBe(201);
    expect(created.body.data).toMatchObject({
      category: 'WALLET_BAG',
      location: { id: String(library._id), name: 'Library' },
      keywords: ['black', 'leather'], // trimmed, lower-cased, no duplicates
      isActive: true,
    });
    const list = await agent.get('/api/v1/alerts');
    expect(list.body.data).toHaveLength(1);
    const id = created.body.data.id;
    expect((await agent.delete(`/api/v1/alerts/${id}`)).status).toBe(204);
    expect((await agent.get('/api/v1/alerts')).body.data).toHaveLength(0);
  });

  it('needs at least one of category, location or keywords, and validates each', async () => {
    const { agent } = await createLoggedInUser();
    const bad = [
      {}, { keywords: [] }, { category: 'WEAPONS' }, { location: 'bad' },
      { keywords: ['a'] }, { keywords: ['x'.repeat(31)] }, { keywords: ['aa', 'bb', 'cc', 'dd', 'ee', 'ff'] },
      { category: { $ne: 'KEYS' } },
    ];
    for (const body of bad) expect((await agent.post('/api/v1/alerts').send(body)).status).toBe(422);
    const noLocation = await agent.post('/api/v1/alerts').send({ location: '507f1f77bcf86cd799439011' });
    expect(noLocation.status).toBe(422);
    expect(await SavedAlert.countDocuments()).toBe(0);
  });

  it(`allows at most ${MAX_ACTIVE_ALERTS} active alerts per student`, async () => {
    const { agent } = await createLoggedInUser();
    for (let i = 0; i < MAX_ACTIVE_ALERTS; i += 1) {
      expect((await agent.post('/api/v1/alerts').send({ keywords: [`word${i}x`] })).status).toBe(201);
    }
    const sixth = await agent.post('/api/v1/alerts').send({ keywords: ['onemore'] });
    expect(sixth.status).toBe(409);
    expect(sixth.body.error.message).toMatch(/at most 5/);
    // deleting one makes room again
    const first = (await agent.get('/api/v1/alerts')).body.data[0];
    await agent.delete(`/api/v1/alerts/${first.id}`);
    expect((await agent.post('/api/v1/alerts').send({ keywords: ['onemore'] })).status).toBe(201);
  });

  it('a student cannot see or delete another student\'s alerts', async () => {
    const a = await createLoggedInUser();
    const b = await createLoggedInUser();
    const created = await a.agent.post('/api/v1/alerts').send({ keywords: ['umbrella'] });
    expect((await b.agent.get('/api/v1/alerts')).body.data).toHaveLength(0);
    expect((await b.agent.delete(`/api/v1/alerts/${created.body.data.id}`)).status).toBe(404);
    expect(await SavedAlert.countDocuments()).toBe(1);
  });

  it('needs a login; validates ids', async () => {
    expect((await request(app).get('/api/v1/alerts')).status).toBe(401);
    expect((await request(app).post('/api/v1/alerts').send({ keywords: ['umbrella'] })).status).toBe(401);
    const { agent } = await createLoggedInUser();
    expect((await agent.delete('/api/v1/alerts/bad')).status).toBe(422);
    expect((await agent.delete('/api/v1/alerts/507f1f77bcf86cd799439011')).status).toBe(404);
  });
});

describe('notifyMatches', () => {
  async function setup() {
    const finder = await createUser({ email: 'finder@example.edu' });
    const library = await createLocation('Library');
    const gate = await createLocation('Main Gate');
    const { item } = await createItemDirect({
      reporter: finder, location: library, title: 'Black leather wallet', description: 'Found near the entrance', category: 'WALLET_BAG',
    });
    return { finder, library, gate, item };
  }
  const alertFor = (user, fields) => SavedAlert.create({ user: user._id, ...fields });

  it('emails students whose alert matches by category, location and/or keywords', async () => {
    const { library, gate, item } = await setup();
    const [byCategory, byLocation, byKeywords, byAll, byNothing] = await Promise.all(
      ['cat', 'loc', 'kw', 'all', 'none'].map((n) => createUser({ email: `${n}@example.edu` }))
    );
    await alertFor(byCategory, { category: 'WALLET_BAG' });
    await alertFor(byLocation, { location: library._id });
    await alertFor(byKeywords, { keywords: ['leather', 'wallet'] });
    await alertFor(byAll, { category: 'WALLET_BAG', location: library._id, keywords: ['black'] });
    // none of these match:
    await alertFor(byNothing, { category: 'KEYS' });
    await alertFor(byNothing, { location: gate._id });
    await alertFor(byNothing, { keywords: ['umbrella'] });
    await alertFor(byNothing, { keywords: ['leather', 'umbrella'] }); // ALL keywords must match

    const result = await notifyMatches(item);
    expect(result).toEqual({ matched: 4, sent: 4, failed: 0 });
    expect(getTestOutbox().map((e) => e.to).sort()).toEqual(['all@example.edu', 'cat@example.edu', 'kw@example.edu', 'loc@example.edu']);
  });

  it('sends only ONE email per student, even with several matching alerts', async () => {
    const { item } = await setup();
    const student = await createUser({ email: 'two@example.edu' });
    await alertFor(student, { category: 'WALLET_BAG' });
    await alertFor(student, { keywords: ['wallet'] });
    expect(await notifyMatches(item)).toEqual({ matched: 1, sent: 1, failed: 0 });
  });

  it('email text has the public details and links, and NEVER private details', async () => {
    const { item } = await setup();
    const student = await createUser({ email: 'a@example.edu' });
    await alertFor(student, { category: 'WALLET_BAG' });
    await notifyMatches(item);
    const [mail] = getTestOutbox();
    expect(mail.subject).toBe('Possible match: Black leather wallet');
    expect(mail.text).toContain('Black leather wallet');
    expect(mail.text).toContain('wallet bag'); // category in plain words
    expect(mail.text).toContain('Library');
    expect(mail.text).toContain(`${config.clientUrl}/items/${item._id}`);
    expect(mail.text).toContain(`${config.clientUrl}/my/alerts`);
    expect(mail.text).not.toMatch(/Contains a blue student card|What color|privateDescription|finder@example\.edu/);
  });

  it('skips the finder, suspended students and paused alerts', async () => {
    const { finder, item } = await setup();
    const suspended = await createUser({ email: 'suspended@example.edu', accountStatus: 'SUSPENDED' });
    const paused = await createUser({ email: 'paused@example.edu' });
    await alertFor(finder, { category: 'WALLET_BAG' });
    await alertFor(suspended, { category: 'WALLET_BAG' });
    await alertFor(paused, { category: 'WALLET_BAG', isActive: false });
    expect(await notifyMatches(item)).toEqual({ matched: 0, sent: 0, failed: 0 });
    expect(getTestOutbox()).toHaveLength(0);
  });

  it('does nothing for LOST items and for unlisted items (ID documents)', async () => {
    const { finder, library } = await setup();
    const student = await createUser({ email: 'a@example.edu' });
    await alertFor(student, { keywords: ['card'] });
    const lost = (await createItemDirect({ reporter: finder, location: library, reportType: 'LOST', title: 'Lost card' })).item;
    const idCard = (await createItemDirect({ reporter: finder, location: library, title: 'Student card', category: 'ID_DOCUMENT', isPubliclyListed: false })).item;
    expect(await notifyMatches(lost)).toEqual({ matched: 0, sent: 0, failed: 0 });
    expect(await notifyMatches(idCard)).toEqual({ matched: 0, sent: 0, failed: 0 });
    expect(getTestOutbox()).toHaveLength(0);
  });

  it('one failing email does not stop the others', async () => {
    const { item } = await setup();
    const good = await createUser({ email: 'good@example.edu' });
    const broken = await createUser({ email: 'broken@example.edu' });
    await alertFor(good, { category: 'WALLET_BAG' });
    await alertFor(broken, { category: 'WALLET_BAG' });
    failTestEmailsTo('broken@example.edu');
    expect(await notifyMatches(item)).toEqual({ matched: 2, sent: 1, failed: 1 });
    expect(getTestOutbox().map((e) => e.to)).toEqual(['good@example.edu']);
    expect(await ItemReport.countDocuments()).toBe(1);
  });
});
