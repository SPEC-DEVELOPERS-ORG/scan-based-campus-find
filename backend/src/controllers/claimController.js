// claimController.js - the student side of claims.
import { asyncHandler } from '../utils/asyncHandler.js';
import { toClaimResponse, toClaimSummary } from '../services/claimSerializer.js';
import { claimUseCases } from '../infrastructure/composition/claims.js';

export const createClaim = asyncHandler(async (req, res) => {
  const { claim, detail } = await claimUseCases.submitClaim(req.user, req.params.id, req.valid.body.answers);
  res.status(201).json({ data: toClaimResponse(claim, { detail }) });
});

export const getClaim = asyncHandler(async (req, res) => {
  const { claim, detail } = await claimUseCases.getClaimFor(req.user, req.params.id);
  res.status(200).json({ data: toClaimResponse(claim, { detail, isAdmin: req.user.role === 'ADMIN' }) });
});

export const getMyClaims = asyncHandler(async (req, res) => {
  const { claims, meta } = await claimUseCases.listMyClaims(req.user, req.valid.query);
  res.status(200).json({ data: claims.map((claim) => toClaimSummary(claim)), meta });
});

export const withdraw = asyncHandler(async (req, res) => {
  const { claim, detail } = await claimUseCases.withdrawClaim(req.user, req.params.id);
  res.status(200).json({ data: toClaimResponse(claim, { detail }) });
});
