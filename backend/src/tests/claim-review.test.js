// claim-review.test.js - administrators list, approve, reject and mark claims as returned.
import request from 'supertest';
import app from '../app.js';
import ItemReport from '../models/ItemReport.js';
import Claim from '../models/Claim.js';
import AdminAuditLog from '../models/AdminAuditLog.js';
import { canReviewClaim } from '../services/adminClaimService.js';
import {
  connectTestDb, closeTestDb, clearDb, createUser, createLoggedInUser, loginAgent, createClaimableItem, createClaimDirect,
} from './helpers/db.js';

beforeAll(connectTestDb);
afterAll(closeTestDb);
beforeEach(clearDb);

const review = (agent, claim, body) => agent.patch(`/api/v1/admin/claims/${claim._id}`).send(body);
const itemStatus = async (item) => (await ItemReport.findById(item._id)).status;

// An item with two competing claims (both waiting).
async function twoClaims() {
  const ctx = await createClaimableItem();
  const alice = await createUser({ email: 'alice@example.edu' });
  const bob = await createUser({ email: 'bob@example.edu' });
  await ItemReport.updateOne({ _id: ctx.item._id }, { status: 'CLAIM_PENDING' });
  const claimA = await createClaimDirect({ item: ctx.item, claimant: alice, questionId: ctx.questionId });
  const claimB = await createClaimDirect({ item: ctx.item, claimant: bob, questionId: ctx.questionId, status: 'UNDER_REVIEW' });
  const admin = await createLoggedInUser({ role: 'ADMIN' });
  return { ...ctx, alice, bob, claimA, claimB, admin };
}

describe('GET /api/v1/admin/claims', () => {
  it('lists claims with item title and claimant, filtered by status and paginated', async () => {
    const { admin, claimB } = await twoClaims();
    const all = await admin.agent.get('/api/v1/admin/claims');
    expect(all.status).toBe(200);
    expect(all.body.meta).toEqual({ page: 1, limit: 20, total: 2 });
    expect(all.body.data[0]).toMatchObject({ item: { title: 'Black leather wallet' }, claimant: { universityEmail: expect.stringMatching(/@example\.edu$/) } });
    expect(JSON.stringify(all.body)).not.toMatch(/answerText|privateDescription/); // lists are short

    const filtered = await admin.agent.get('/api/v1/admin/claims?status=UNDER_REVIEW');
    expect(filtered.body.data.map((c) => c.id)).toEqual([String(claimB._id)]);
    expect((await admin.agent.get('/api/v1/admin/claims?limit=1&page=2')).body.data).toHaveLength(1);
    expect((await admin.agent.get('/api/v1/admin/claims?status=NOPE')).status).toBe(422);
  });

  it('is only for admins', async () => {
    await twoClaims();
    const { agent } = await createLoggedInUser();
    expect((await agent.get('/api/v1/admin/claims')).status).toBe(403);
    expect((await request(app).get('/api/v1/admin/claims')).status).toBe(401);
  });
});

describe('PATCH /api/v1/admin/claims/:id (approve)', () => {
  it('approves one claim, rejects the competing ones and updates the item', async () => {
    const { admin, item, claimA, claimB } = await twoClaims();
    const res = await review(admin.agent, claimA, { decision: 'APPROVED', note: 'Answers match' });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ status: 'APPROVED', reviewNote: 'Answers match', item: { status: 'APPROVED' } });
    expect(res.body.data.reviewedBy.universityEmail).toBe(admin.user.universityEmail);
    expect(res.body.data.privateDescription).toBe('Contains a blue student card'); // admin view

    expect(await itemStatus(item)).toBe('APPROVED');
    const other = await Claim.findById(claimB._id);
    expect(other).toMatchObject({ status: 'REJECTED', isActive: false, reviewNote: 'Another claim was approved' });
    expect(String(other.reviewedBy)).toBe(String(admin.user._id));

    const approved = await Claim.findById(claimA._id);
    expect(approved).toMatchObject({ status: 'APPROVED', isActive: true });
    expect(approved.decidedAt).toBeInstanceOf(Date);

    // the approved item leaves the public list
    expect((await request(app).get('/api/v1/items')).body.data).toHaveLength(0);

    const log = await AdminAuditLog.findOne({ action: 'CLAIM_APPROVED' });
    expect(log).toMatchObject({ targetType: 'Claim', targetId: String(claimA._id) });
  });

  it('the claimant can read the decision note afterwards', async () => {
    const { admin, alice, claimA } = await twoClaims();
    await review(admin.agent, claimA, { decision: 'APPROVED', note: 'Collect it at the security office' });
    const aliceAgent = await loginAgent(alice);
    const res = await aliceAgent.get(`/api/v1/claims/${claimA._id}`);
    expect(res.body.data).toMatchObject({ status: 'APPROVED', reviewNote: 'Collect it at the security office' });
  });
});

describe('PATCH /api/v1/admin/claims/:id (reject)', () => {
  it('rejects a claim; the item goes back to OPEN when no other claim waits', async () => {
    const ctx = await createClaimableItem();
    const claimant = await createUser();
    await ItemReport.updateOne({ _id: ctx.item._id }, { status: 'CLAIM_PENDING' });
    const claim = await createClaimDirect({ item: ctx.item, claimant, questionId: ctx.questionId });
    const admin = await createLoggedInUser({ role: 'ADMIN' });
    const res = await review(admin.agent, claim, { decision: 'REJECTED', note: 'Answers do not match' });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('REJECTED');
    expect(await itemStatus(ctx.item)).toBe('OPEN');
    expect(await AdminAuditLog.countDocuments({ action: 'CLAIM_REJECTED' })).toBe(1);
  });

  it('keeps the item CLAIM_PENDING when another claim is still waiting', async () => {
    const { admin, item, claimA } = await twoClaims();
    await review(admin.agent, claimA, { decision: 'REJECTED' });
    expect(await itemStatus(item)).toBe('CLAIM_PENDING');
  });
});

describe('review rules', () => {
  it('cannot decide a claim twice, or a withdrawn claim (409)', async () => {
    const { admin, claimA, claimB, alice } = await twoClaims();
    expect((await review(admin.agent, claimA, { decision: 'APPROVED' })).status).toBe(200);
    expect((await review(admin.agent, claimA, { decision: 'APPROVED' })).status).toBe(409); // already approved
    expect((await review(admin.agent, claimA, { decision: 'REJECTED' })).status).toBe(409);
    expect((await review(admin.agent, claimB, { decision: 'APPROVED' })).status).toBe(409); // auto-rejected
    await Claim.updateOne({ _id: claimA._id }, { status: 'WITHDRAWN', isActive: false });
    expect((await review(admin.agent, claimA, { decision: 'APPROVED' })).status).toBe(409);
    expect(alice).toBeTruthy();
  });

  it('refuses an approval when the item is no longer waiting', async () => {
    const ctx = await createClaimableItem();
    const claimant = await createUser();
    const claim = await createClaimDirect({ item: ctx.item, claimant, questionId: ctx.questionId });
    // item is still OPEN (not CLAIM_PENDING) -> inconsistent state -> 409
    const admin = await createLoggedInUser({ role: 'ADMIN' });
    expect((await review(admin.agent, claim, { decision: 'APPROVED' })).status).toBe(409);
    expect((await Claim.findById(claim._id)).status).toBe('SUBMITTED');
  });

  it('validates the body, the id, and the note length', async () => {
    const { admin, claimA } = await twoClaims();
    for (const body of [{}, { decision: 'RETURNED' }, { decision: 'MAYBE' }, { decision: 'APPROVED', note: 'x'.repeat(501) }]) {
      expect((await review(admin.agent, claimA, body)).status).toBe(422);
    }
    expect((await admin.agent.patch('/api/v1/admin/claims/bad').send({ decision: 'APPROVED' })).status).toBe(422);
    expect((await admin.agent.patch('/api/v1/admin/claims/507f1f77bcf86cd799439011').send({ decision: 'APPROVED' })).status).toBe(404);
    expect((await Claim.findById(claimA._id)).status).toBe('SUBMITTED');
  });

  it('students get 403 and visitors 401', async () => {
    const { claimA, alice } = await twoClaims();
    const { agent } = await createLoggedInUser();
    expect((await review(agent, claimA, { decision: 'APPROVED' })).status).toBe(403);
    expect((await request(app).patch(`/api/v1/admin/claims/${claimA._id}`).send({ decision: 'APPROVED' })).status).toBe(401);
    expect(alice).toBeTruthy();
    expect((await Claim.findById(claimA._id)).status).toBe('SUBMITTED');
  });

  it('an admin cannot review their own claim', async () => {
    const ctx = await createClaimableItem();
    const admin = await createLoggedInUser({ role: 'ADMIN' });
    await ItemReport.updateOne({ _id: ctx.item._id }, { status: 'CLAIM_PENDING' });
    const claim = await createClaimDirect({ item: ctx.item, claimant: admin.user, questionId: ctx.questionId });
    expect((await review(admin.agent, claim, { decision: 'APPROVED' })).status).toBe(403);
  });

  it('canReviewClaim: admins yes, students no, own claim no', async () => {
    const admin = await createUser({ role: 'ADMIN' });
    const student = await createUser();
    expect(canReviewClaim(admin, { claimant: student._id })).toBe(true);
    expect(canReviewClaim(student, { claimant: admin._id })).toBe(false);
    expect(canReviewClaim(admin, { claimant: admin._id })).toBe(false);
  });
});

describe('POST /api/v1/admin/claims/:id/mark-returned', () => {
  it('marks an approved claim and its item as RETURNED and audits it', async () => {
    const { admin, item, claimA } = await twoClaims();
    await review(admin.agent, claimA, { decision: 'APPROVED' });
    const res = await admin.agent.post(`/api/v1/admin/claims/${claimA._id}/mark-returned`);
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('RETURNED');
    expect(await itemStatus(item)).toBe('RETURNED');
    expect((await Claim.findById(claimA._id)).isActive).toBe(false);
    expect(await AdminAuditLog.countDocuments({ action: 'CLAIM_RETURNED' })).toBe(1);
  });

  it('works only from APPROVED (409), and only for admins', async () => {
    const { admin, claimA } = await twoClaims();
    expect((await admin.agent.post(`/api/v1/admin/claims/${claimA._id}/mark-returned`)).status).toBe(409);
    const { agent } = await createLoggedInUser();
    expect((await agent.post(`/api/v1/admin/claims/${claimA._id}/mark-returned`)).status).toBe(403);
    expect((await request(app).post(`/api/v1/admin/claims/${claimA._id}/mark-returned`)).status).toBe(401);
    expect((await admin.agent.post('/api/v1/admin/claims/bad/mark-returned')).status).toBe(422);
  });
});
