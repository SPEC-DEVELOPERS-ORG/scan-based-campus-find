import { createClaimRepositoryPort } from '../../application/claims/claimRepository.js';
import { mongoClaimRepository } from '../adapters/mongo/claimRepository.js';
import { createClaimUseCases } from '../../services/claimService.js';
import { createAdminClaimUseCases } from '../../services/adminClaimService.js';
import { auditUseCases } from './audit.js';
import { lifecycleUseCases } from './lifecycle.js';

// The composition root selects MongoDB for the production claim persistence port.
export const claimRepository = createClaimRepositoryPort(mongoClaimRepository);
export const claimUseCases = createClaimUseCases(claimRepository);
export const adminClaimUseCases = createAdminClaimUseCases({
  claimRepository,
  loadClaim: claimUseCases.loadClaim,
  reopenItemIfNoActiveClaims: claimUseCases.reopenItemIfNoActiveClaims,
  audit: auditUseCases.logAdminAction,
  withLifecycleGuard: lifecycleUseCases.withLifecycleGuard,
});
