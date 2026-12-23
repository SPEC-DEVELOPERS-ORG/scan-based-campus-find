import { createAdminUserRepositoryPort } from '../../application/adminUsers/adminUserRepository.js';
import { mongoAdminUserRepository } from '../adapters/mongo/adminUserRepository.js';
export const adminUserRepository = createAdminUserRepositoryPort(mongoAdminUserRepository);
