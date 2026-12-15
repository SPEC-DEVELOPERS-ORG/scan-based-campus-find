// images.test.js - uploading and showing images.
import fs from 'node:fs/promises';
import request from 'supertest';
import app from '../app.js';
import config from '../config/env.js';
import ItemReport from '../models/ItemReport.js';
import * as storage from '../services/storageService.js';
import { detectImageType } from '../utils/imageType.js';
import {
  connectTestDb, closeTestDb, clearDb, createUser, createLoggedInUser, createLocation, createItemDirect,
} from './helpers/db.js';

beforeAll(connectTestDb);
afterAll(async () => {
  await closeTestDb();
  await fs.rm(config.uploadDir, { recursive: true, force: true });
});
beforeEach(clearDb);

// Tiny fake files that start with the real "magic bytes" of each type.
const filler = (n) => Buffer.alloc(n, 1);
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), filler(40)]);
const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), filler(40)]);
const WEBP = Buffer.concat([Buffer.from('RIFF'), Buffer.from([0x24, 0, 0, 0]), Buffer.from('WEBP'), filler(30)]);
const TEXT = Buffer.from('this is just text, not an image at all');

const attach = (req, files) => files.reduce((r, [buf, name, type]) => r.attach('images', buf, { filename: name, contentType: type }), req);

async function setup(itemFields = {}) {
  const { user, agent } = await createLoggedInUser();
  const location = await createLocation();
  const { item } = await createItemDirect({ reporter: user, location, ...itemFields });
  return { user, agent, location, item };
}

describe('detectImageType', () => {
  it('recognises JPEG, PNG and WebP by their first bytes, and nothing else', () => {
    expect(detectImageType(JPG)).toEqual({ ext: 'jpg', contentType: 'image/jpeg' });
    expect(detectImageType(PNG)).toEqual({ ext: 'png', contentType: 'image/png' });
    expect(detectImageType(WEBP)).toEqual({ ext: 'webp', contentType: 'image/webp' });
    expect(detectImageType(TEXT)).toBeNull();
    expect(detectImageType(Buffer.from('GIF89a......'))).toBeNull();
    expect(detectImageType(null)).toBeNull();
  });
});

describe('POST /api/v1/items/:id/images', () => {
  it('saves valid images, stores them on disk and returns their URLs', async () => {
    const { agent, item } = await setup();
    const res = await attach(agent.post(`/api/v1/items/${item._id}/images`), [
      [PNG, 'a.png', 'image/png'],
      [JPG, 'b.jpg', 'image/jpeg'],
    ]);
    expect(res.status).toBe(201);
    expect(res.body.data.images).toHaveLength(2);
    expect(res.body.data.images[0].url).toMatch(/^\/api\/v1\/images\/[a-f0-9-]{36}\.png$/);
    expect(res.body.data.images[1].url).toMatch(/\.jpg$/);

    const saved = await ItemReport.findById(item._id);
    expect(saved.images).toHaveLength(2);
    for (const image of saved.images) expect(await storage.exists(image.key)).toBe(true);
    expect(saved.images[0]).toMatchObject({ contentType: 'image/png', visibility: 'PUBLIC', size: PNG.length });
  });

  it('uses random file names, not the name sent by the client', async () => {
    const { agent, item } = await setup();
    const res = await attach(agent.post(`/api/v1/items/${item._id}/images`), [[PNG, '../../evil name.png', 'image/png']]);
    expect(res.status).toBe(201);
    expect(res.body.data.images[0].url).not.toContain('evil');
  });

  it('rejects a text file that is named like an image, and saves nothing', async () => {
    const { agent, item } = await setup();
    const res = await attach(agent.post(`/api/v1/items/${item._id}/images`), [
      [PNG, 'good.png', 'image/png'],
      [TEXT, 'fake.jpg', 'image/jpeg'],
    ]);
    expect(res.status).toBe(422);
    expect(res.body.error.details[0].message).toMatch(/fake\.jpg.*not a JPEG, PNG or WebP/);
    expect((await ItemReport.findById(item._id)).images).toHaveLength(0);
  });

  it('allows at most 3 images per report', async () => {
    const { agent, item } = await setup();
    const url = `/api/v1/items/${item._id}/images`;
    expect((await attach(agent.post(url), [[PNG, '1.png', 'image/png'], [JPG, '2.jpg', 'image/jpeg'], [WEBP, '3.webp', 'image/webp']])).status).toBe(201);
    const fourth = await attach(agent.post(url), [[PNG, '4.png', 'image/png']]);
    expect(fourth.status).toBe(422);
    expect(fourth.body.error.details[0].message).toMatch(/at most 3/);
    expect((await ItemReport.findById(item._id)).images).toHaveLength(3);
  });

  it('rejects 4 files sent at once', async () => {
    const { agent, item } = await setup();
    const res = await attach(agent.post(`/api/v1/items/${item._id}/images`), [
      [PNG, '1.png', 'image/png'], [PNG, '2.png', 'image/png'], [PNG, '3.png', 'image/png'], [PNG, '4.png', 'image/png'],
    ]);
    expect(res.status).toBe(422);
  });

  it('rejects a file bigger than 5 MB', async () => {
    const { agent, item } = await setup();
    const big = Buffer.concat([PNG, filler(5 * 1024 * 1024)]);
    const res = await attach(agent.post(`/api/v1/items/${item._id}/images`), [[big, 'big.png', 'image/png']]);
    expect(res.status).toBe(422);
    expect(res.body.error.details[0].message).toMatch(/5 MB/);
  });

  it('needs at least one file', async () => {
    const { agent, item } = await setup();
    const res = await agent.post(`/api/v1/items/${item._id}/images`).field('note', 'no file here');
    expect(res.status).toBe(422);
  });

  it('only the reporter can upload; visitors get 401', async () => {
    const { item } = await setup();
    const { agent: stranger } = await createLoggedInUser();
    expect((await attach(stranger.post(`/api/v1/items/${item._id}/images`), [[PNG, 'a.png', 'image/png']])).status).toBe(403);
    expect((await attach(request(app).post(`/api/v1/items/${item._id}/images`), [[PNG, 'a.png', 'image/png']])).status).toBe(401);
    expect((await ItemReport.findById(item._id)).images).toHaveLength(0);
  });

  it('gives 404 for an unknown report, 422 for a bad id and 409 when the report is no longer OPEN', async () => {
    const { agent } = await setup();
    expect((await attach(agent.post('/api/v1/items/507f1f77bcf86cd799439011/images'), [[PNG, 'a.png', 'image/png']])).status).toBe(404);
    expect((await attach(agent.post('/api/v1/items/nope/images'), [[PNG, 'a.png', 'image/png']])).status).toBe(422);
    const pending = await setup({ status: 'CLAIM_PENDING' });
    expect((await attach(pending.agent.post(`/api/v1/items/${pending.item._id}/images`), [[PNG, 'a.png', 'image/png']])).status).toBe(409);
  });
});

describe('GET /api/v1/images/:key', () => {
  async function itemWithImage(itemFields = {}) {
    const ctx = await setup(itemFields);
    const res = await attach(ctx.agent.post(`/api/v1/items/${ctx.item._id}/images`), [[PNG, 'a.png', 'image/png']]);
    return { ...ctx, url: res.body.data.images[0].url };
  }

  it('shows the image to anyone when the report is listed, with the right type', async () => {
    const { url } = await itemWithImage();
    const res = await request(app).get(url).buffer(true).parse((r, cb) => {
      const chunks = [];
      r.on('data', (c) => chunks.push(c));
      r.on('end', () => cb(null, Buffer.concat(chunks)));
    });
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toBe('image/png');
    expect(res.headers['cache-control']).toMatch(/public/);
    expect(res.headers['cross-origin-resource-policy']).toBe('cross-origin');
    expect(Buffer.compare(res.body, PNG)).toBe(0);
  });

  it('hides images of an unlisted report from visitors and other students, but not from the reporter or admins', async () => {
    // An ID document is created directly as "unlisted" (the images are uploaded by the reporter).
    const { agent, url } = await itemWithImage({ category: 'ID_DOCUMENT', isPubliclyListed: false });
    expect((await request(app).get(url)).status).toBe(404);
    const { agent: stranger } = await createLoggedInUser();
    expect((await stranger.get(url)).status).toBe(404);
    const owner = await agent.get(url);
    expect(owner.status).toBe(200);
    expect(owner.headers['cache-control']).toMatch(/private/);
    const { agent: admin } = await createLoggedInUser({ role: 'ADMIN' });
    expect((await admin.get(url)).status).toBe(200);
  });

  it('hides a RESTRICTED image from the public', async () => {
    const { item, url } = await itemWithImage();
    await ItemReport.updateOne({ _id: item._id }, { $set: { 'images.0.visibility': 'RESTRICTED' } });
    expect((await request(app).get(url)).status).toBe(404);
  });

  it('gives 404 for unknown keys and path tricks', async () => {
    await itemWithImage();
    for (const key of [
      '3f2c9a3e-0000-4000-8000-000000000000.png', // looks right, does not exist
      '..%2F..%2Fetc%2Fpasswd',
      'not-a-key.png',
      '%2e%2e%2f%2e%2e%2fpackage.json',
    ]) {
      expect((await request(app).get(`/api/v1/images/${key}`)).status).toBe(404);
    }
  });

  it('gives 404 when the file is missing on disk', async () => {
    const { item, url } = await itemWithImage();
    const key = (await ItemReport.findById(item._id)).images[0].key;
    await storage.remove(key);
    expect((await request(app).get(url)).status).toBe(404);
  });
});

describe('storageService', () => {
  it('refuses keys that are not generated by the service', async () => {
    expect(storage.isValidKey('../secret.png')).toBe(false);
    expect(storage.isValidKey('abc.png')).toBe(false);
    expect(() => storage.stream('../x.png')).toThrow();
  });
});
