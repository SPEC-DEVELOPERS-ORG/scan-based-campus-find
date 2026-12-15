// claims.test.js - submit, view, list and withdraw claims (the student side).
import request from 'supertest';
import app from '../app.js';
import ItemReport from '../models/ItemReport.js';
import Claim from '../models/Claim.js';
import { canTransition, assertTransition } from '../services/claimTransitions.js';
import {
  connectTestDb, closeTestDb, clearDb, createUser, createLoggedInUser, loginAgent,
  createClaimableItem, createLocation, createItemDirect, answersFor, createClaimDirect,
} from './helpers/db.js';

beforeAll(connectTestDb);
afterAll(closeTestDb);
beforeEach(clearDb);

const claimUrl = (item) => `/api/v1/items/${item._id}/claims`;
const statusOf = async (item) => (await ItemReport.findById(item._id)).status;

describe('claimTransitions', () => {
  it('allows only the documented changes', () => {
    expect(canTransition('SUBMITTED', 'UNDER_REVIEW')).toBe(true);
    expect(canTransition('SUBMITTED', 'WITHDRAWN')).toBe(true);
    expect(canTransition('UNDER_REVIEW', 'APPROVED')).toBe(true);
    expect(canTransition('UNDER_REVIEW', 'REJECTED')).toBe(true);
    expect(canTransition('UNDER_REVIEW', 'WITHDRAWN')).toBe(true);
    expect(canTransition('APPROVED', 'RETURNED')).toBe(true);
    expect(canTransition('APPROVED', 'EXPIRED')).toBe(true);
    expect(canTransition('SUBMITTED', 'APPROVED')).toBe(false);
    expect(canTransition('APPROVED', 'WITHDRAWN')).toBe(false);
    expect(canTransition('REJECTED', 'APPROVED')).toBe(false);
    expect(canTransition('RETURNED', 'SUBMITTED')).toBe(false);
    expect(canTransition('NOPE', 'SUBMITTED')).toBe(false);
    expect(() => assertTransition('REJECTED', 'APPROVED')).toThrow(/cannot change/);
  });
});

describe('POST /api/v1/items/:id/claims', () => {
  it('creates a SUBMITTED claim and sets the item to CLAIM_PENDING', async () => {
    const { item, questionId } = await createClaimableItem();
    const { user, agent } = await createLoggedInUser();
    const res = await agent.post(claimUrl(item)).send(answersFor(questionId));
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      status: 'SUBMITTED',
      item: { id: String(item._id), title: 'Black leather wallet', status: 'CLAIM_PENDING' },
      answers: [{ questionId, questionText: 'What color is the card inside?', answerText: 'The card inside is blue' }],
    });
    // the claimant does NOT get the private description or the claimant/reviewer fields
    expect(JSON.stringify(res.body)).not.toMatch(/privateDescription|Contains a blue student card/);
    expect(res.body.data.claimant).toBeUndefined();
    expect(await statusOf(item)).toBe('CLAIM_PENDING');
    const claim = await Claim.findOne();
    expect(String(claim.claimant)).toBe(String(user._id));
    expect(claim.isActive).toBe(true);
  });

  it('two different students can both claim the same item', async () => {
    const { item, questionId } = await createClaimableItem();
    const a = await createLoggedInUser();
    const b = await createLoggedInUser();
    expect((await a.agent.post(claimUrl(item)).send(answersFor(questionId))).status).toBe(201);
    expect((await b.agent.post(claimUrl(item)).send(answersFor(questionId, 'Maybe green'))).status).toBe(201);
    expect(await Claim.countDocuments()).toBe(2);
    expect(await statusOf(item)).toBe('CLAIM_PENDING');
  });

  it('cannot claim your own item (403)', async () => {
    const { reporter, item, questionId } = await createClaimableItem();
    const agent = await loginAgent(reporter);
    const res = await agent.post(claimUrl(item)).send(answersFor(questionId));
    expect(res.status).toBe(403);
    expect(await Claim.countDocuments()).toBe(0);
  });

  it('a second active claim by the same student gives 409', async () => {
    const { item, questionId } = await createClaimableItem();
    const { agent } = await createLoggedInUser();
    expect((await agent.post(claimUrl(item)).send(answersFor(questionId))).status).toBe(201);
    const again = await agent.post(claimUrl(item)).send(answersFor(questionId));
    expect(again.status).toBe(409);
    expect(again.body.error.code).toBe('CONFLICT');
    expect(await Claim.countDocuments()).toBe(1);
  });

  it('the database also blocks two active claims, even if the code check is skipped', async () => {
    const { item, questionId } = await createClaimableItem();
    const claimant = await createUser();
    await createClaimDirect({ item, claimant, questionId });
    await expect(createClaimDirect({ item, claimant, questionId })).rejects.toMatchObject({ code: 11000 });
    // ...but a finished claim does not block a new one
    await Claim.updateMany({}, { status: 'REJECTED', isActive: false });
    await expect(createClaimDirect({ item, claimant, questionId })).resolves.toBeTruthy();
  });

  it('answers must match the questions exactly (422)', async () => {
    const { item, questionId } = await createClaimableItem();
    const { agent } = await createLoggedInUser();
    const cases = [
      { answers: [] },
      {},
      { answers: [{ questionId: '507f1f77bcf86cd799439011', answerText: 'x' }] }, // unknown question
      { answers: [{ questionId, answerText: 'a' }, { questionId, answerText: 'b' }] }, // duplicate
      { answers: [{ questionId, answerText: '   ' }] }, // empty
      { answers: [{ questionId, answerText: 'x'.repeat(501) }] }, // too long
      { answers: [{ questionId: 'bad', answerText: 'x' }] },
      { answers: [{ questionId, answerText: { $ne: 1 } }] },
    ];
    for (const body of cases) {
      const res = await agent.post(claimUrl(item)).send(body);
      expect(res.status).toBe(422);
    }
    expect(await Claim.countDocuments()).toBe(0);
    expect(await statusOf(item)).toBe('OPEN');
  });

  it('every question must be answered when there are two', async () => {
    const { item, detail, questionId } = await createClaimableItem({ detail: { verificationQuestions: [{ questionText: 'First question here?' }, { questionText: 'Second question here?' }] } });
    const { agent } = await createLoggedInUser();
    const q1 = String(detail.verificationQuestions[0]._id);
    const q2 = String(detail.verificationQuestions[1]._id);
    const partial = await agent.post(claimUrl(item)).send({ answers: [{ questionId: q1, answerText: 'one' }] });
    expect(partial.status).toBe(422);
    expect(partial.body.error.details[0].message).toMatch(/Answer every verification question/);
    const full = await agent.post(claimUrl(item)).send({ answers: [{ questionId: q2, answerText: 'two' }, { questionId: q1, answerText: 'one' }] });
    expect(full.status).toBe(201);
    expect(questionId).toBe(q1);
  });

  it('refuses LOST items, closed items, unlisted items and unknown items', async () => {
    const reporter = await createUser();
    const location = await createLocation();
    const { agent } = await createLoggedInUser();
    const body = answersFor('507f1f77bcf86cd799439011');
    const lost = (await createItemDirect({ reporter, location, reportType: 'LOST' })).item;
    const approved = (await createItemDirect({ reporter, location, status: 'APPROVED' })).item;
    const unlisted = (await createItemDirect({ reporter, location, category: 'ID_DOCUMENT', isPubliclyListed: false })).item;
    expect((await agent.post(claimUrl(lost)).send(body)).status).toBe(409);
    expect((await agent.post(claimUrl(approved)).send(body)).status).toBe(409);
    expect((await agent.post(claimUrl(unlisted)).send(body)).status).toBe(404);
    expect((await agent.post('/api/v1/items/507f1f77bcf86cd799439011/claims').send(body)).status).toBe(404);
    expect((await agent.post('/api/v1/items/bad/claims').send(body)).status).toBe(422);
  });

  it('needs a login', async () => {
    const { item, questionId } = await createClaimableItem();
    expect((await request(app).post(claimUrl(item)).send(answersFor(questionId))).status).toBe(401);
  });
});

describe('GET /api/v1/claims/:id', () => {
  async function makeClaim() {
    const ctx = await createClaimableItem();
    const claimant = await createLoggedInUser();
    const res = await claimant.agent.post(claimUrl(ctx.item)).send(answersFor(ctx.questionId));
    return { ...ctx, claimant, claimId: res.body.data.id };
  }

  it('the claimant sees their claim and answers, but no private data', async () => {
    const { claimant, claimId } = await makeClaim();
    const res = await claimant.agent.get(`/api/v1/claims/${claimId}`);
    expect(res.status).toBe(200);
    expect(res.body.data.answers[0].questionText).toBe('What color is the card inside?');
    expect(JSON.stringify(res.body)).not.toMatch(/privateDescription|Contains a blue student card|universityEmail/);
  });

  it('an administrator also sees the claimant and the private description', async () => {
    const { claimant, claimId } = await makeClaim();
    const { agent: admin } = await createLoggedInUser({ role: 'ADMIN' });
    const res = await admin.get(`/api/v1/claims/${claimId}`);
    expect(res.status).toBe(200);
    expect(res.body.data.claimant.universityEmail).toBe(claimant.user.universityEmail);
    expect(res.body.data.privateDescription).toBe('Contains a blue student card');
  });

  it('other students and even the finder get 403; visitors 401; unknown 404; bad id 422', async () => {
    const { reporter, claimId } = await makeClaim();
    const { agent: stranger } = await createLoggedInUser();
    expect((await stranger.get(`/api/v1/claims/${claimId}`)).status).toBe(403);
    const finder = await loginAgent(reporter);
    expect((await finder.get(`/api/v1/claims/${claimId}`)).status).toBe(403);
    expect((await request(app).get(`/api/v1/claims/${claimId}`)).status).toBe(401);
    expect((await stranger.get('/api/v1/claims/507f1f77bcf86cd799439011')).status).toBe(404);
    expect((await stranger.get('/api/v1/claims/bad')).status).toBe(422);
  });
});

describe('GET /api/v1/users/me/claims', () => {
  it('lists only my claims, newest first, with pagination', async () => {
    const me = await createLoggedInUser();
    const other = await createUser();
    const ctxA = await createClaimableItem();
    const ctxB = await createClaimableItem({ title: 'Silver keys' });
    const ctxC = await createClaimableItem({ title: 'Someone else item' });
    await createClaimDirect({ item: ctxA.item, claimant: me.user, questionId: ctxA.questionId, submittedAt: new Date(Date.now() - 5000) });
    await createClaimDirect({ item: ctxB.item, claimant: me.user, questionId: ctxB.questionId });
    await createClaimDirect({ item: ctxC.item, claimant: other, questionId: ctxC.questionId });
    const res = await me.agent.get('/api/v1/users/me/claims');
    expect(res.status).toBe(200);
    expect(res.body.data.map((c) => c.item.title)).toEqual(['Silver keys', 'Black leather wallet']);
    expect(res.body.meta).toEqual({ page: 1, limit: 20, total: 2 });
    expect(res.body.data[0].answers).toBeUndefined(); // lists are short
    const page2 = await me.agent.get('/api/v1/users/me/claims?limit=1&page=2');
    expect(page2.body.data).toHaveLength(1);
    expect((await request(app).get('/api/v1/users/me/claims')).status).toBe(401);
  });
});

describe('POST /api/v1/claims/:id/withdraw', () => {
  it('withdraws a claim and reopens the item when it was the only claim', async () => {
    const { item, questionId } = await createClaimableItem();
    const { agent } = await createLoggedInUser();
    const created = await agent.post(claimUrl(item)).send(answersFor(questionId));
    const res = await agent.post(`/api/v1/claims/${created.body.data.id}/withdraw`);
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('WITHDRAWN');
    expect(await statusOf(item)).toBe('OPEN');
    // a new claim is possible again
    expect((await agent.post(claimUrl(item)).send(answersFor(questionId))).status).toBe(201);
  });

  it('keeps the item CLAIM_PENDING when another claim is still waiting', async () => {
    const { item, questionId } = await createClaimableItem();
    const a = await createLoggedInUser();
    const b = await createLoggedInUser();
    const claimA = await a.agent.post(claimUrl(item)).send(answersFor(questionId));
    await b.agent.post(claimUrl(item)).send(answersFor(questionId));
    await a.agent.post(`/api/v1/claims/${claimA.body.data.id}/withdraw`);
    expect(await statusOf(item)).toBe('CLAIM_PENDING');
  });

  it('only the claimant can withdraw (403) and only while waiting (409)', async () => {
    const { item, questionId } = await createClaimableItem();
    const owner = await createLoggedInUser();
    const created = await owner.agent.post(claimUrl(item)).send(answersFor(questionId));
    const id = created.body.data.id;
    const { agent: stranger } = await createLoggedInUser();
    expect((await stranger.post(`/api/v1/claims/${id}/withdraw`)).status).toBe(403);
    expect((await request(app).post(`/api/v1/claims/${id}/withdraw`)).status).toBe(401);

    await owner.agent.post(`/api/v1/claims/${id}/withdraw`);
    expect((await owner.agent.post(`/api/v1/claims/${id}/withdraw`)).status).toBe(409); // already withdrawn

    const ctx = await createClaimableItem({ title: 'Approved thing' });
    const approved = await createClaimDirect({ item: ctx.item, claimant: owner.user, questionId: ctx.questionId, status: 'APPROVED' });
    expect((await owner.agent.post(`/api/v1/claims/${approved._id}/withdraw`)).status).toBe(409);
    expect((await owner.agent.post('/api/v1/claims/507f1f77bcf86cd799439011/withdraw')).status).toBe(404);
  });
});
