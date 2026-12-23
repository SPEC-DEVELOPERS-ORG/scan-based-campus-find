// adminClaimController.js - administrators review claims.
import { asyncHandler } from '../utils/asyncHandler.js';
import { toClaimResponse, toClaimSummary } from '../services/claimSerializer.js';
import { adminClaimUseCases, claimUseCases } from '../infrastructure/composition/claims.js';

export const listClaims = asyncHandler(async (req, res) => {
  const { claims, meta } = await adminClaimUseCases.listClaimsForAdmin(req.valid.query);
  res.status(200).json({ data: claims.map((claim) => toClaimSummary(claim, { includeClaimant: true })), meta });
});

export const getClaim = asyncHandler(async (req, res) => {
  const { claim, detail } = await claimUseCases.loadClaim(req.params.id);
  res.status(200).json({ data: toClaimResponse(claim, { detail, isAdmin: true }) });
});

export const review = asyncHandler(async (req, res) => {
  const { claim, detail } = await adminClaimUseCases.reviewClaim(req.user, req.params.id, req.valid.body);
  res.status(200).json({ data: toClaimResponse(claim, { detail, isAdmin: true }) });
});

export const markReturned = asyncHandler(async (req, res) => {
  const { claim, detail } = await adminClaimUseCases.markClaimReturned(req.user, req.params.id);
  res.status(200).json({ data: toClaimResponse(claim, { detail, isAdmin: true }) });
});
