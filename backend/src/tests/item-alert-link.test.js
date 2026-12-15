// item-alert-link.test.js - creating a FOUND report sends the saved-alert emails (B13).
import SavedAlert from '../models/SavedAlert.js';
import { getTestOutbox, clearTestOutbox, failTestEmailsTo, resetTestEmailFailures } from '../services/emailService.js';
import {
  connectTestDb, closeTestDb, clearDb, createUser, createLoggedInUser, createLocation, itemBody,
} from './helpers/db.js';

beforeAll(connectTestDb);
afterAll(closeTestDb);
beforeEach(async () => {
  await clearDb();
  clearTestOutbox();
  resetTestEmailFailures();
});

async function setup() {
  const finder = await createLoggedInUser({ email: 'finder@example.edu' });
  const location = await createLocation('Library');
  const watcher = await createUser({ email: 'watcher@example.edu' });
  await SavedAlert.create({ user: watcher._id, category: 'WALLET_BAG', keywords: ['leather'] });
  return { finder, location, watcher };
}

describe('POST /api/v1/items sends alert emails', () => {
  it('emails the watcher when a matching FOUND report is created', async () => {
    const { finder, location } = await setup();
    const res = await finder.agent.post('/api/v1/items').send(itemBody(location._id));
    expect(res.status).toBe(201);
    const outbox = getTestOutbox();
    expect(outbox).toHaveLength(1);
    expect(outbox[0].to).toBe('watcher@example.edu');
    expect(outbox[0].text).toContain(`/items/${res.body.data.id}`);
    expect(outbox[0].text).not.toMatch(/student card|What color/); // private details never leave
  });

  it('sends nothing for LOST reports, ID documents or non-matching reports', async () => {
    const { finder, location } = await setup();
    await finder.agent.post('/api/v1/items').send(itemBody(location._id, { reportType: 'LOST', privateDescription: undefined, verificationQuestions: undefined }));
    await finder.agent.post('/api/v1/items').send(
      itemBody(location._id, { category: 'ID_DOCUMENT', title: 'Leather ID holder', verificationQuestions: undefined })
    );
    await finder.agent.post('/api/v1/items').send(itemBody(location._id, { title: 'Plastic wallet', category: 'WALLET_BAG', description: 'Found at the gate' }));
    expect(getTestOutbox()).toHaveLength(0);
  });

  it('still returns 201 when an alert email fails', async () => {
    const { finder, location } = await setup();
    failTestEmailsTo('watcher@example.edu');
    const res = await finder.agent.post('/api/v1/items').send(itemBody(location._id));
    expect(res.status).toBe(201);
    expect(getTestOutbox()).toHaveLength(0);
  });
});
