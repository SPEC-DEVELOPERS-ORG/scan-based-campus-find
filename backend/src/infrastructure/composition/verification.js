import { createVerificationTokenRepositoryPort } from '../../application/verification/verificationTokenRepository.js';
import { mongoVerificationTokenRepository } from '../adapters/mongo/verificationTokenRepository.js';
import { createVerificationTokenUseCases } from '../../services/verificationTokenService.js';
export const verificationUseCases = createVerificationTokenUseCases(createVerificationTokenRepositoryPort(mongoVerificationTokenRepository));
