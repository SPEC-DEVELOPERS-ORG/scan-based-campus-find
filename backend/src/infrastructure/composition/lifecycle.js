import { createLifecycleRepositoryPort } from '../../application/lifecycle/lifecycleRepository.js';
import { mongoLifecycleRepository } from '../adapters/mongo/lifecycleRepository.js';
import { createLifecycleUseCases } from '../../services/lifecycleGuard.js';
export const lifecycleUseCases = createLifecycleUseCases(createLifecycleRepositoryPort(mongoLifecycleRepository));
