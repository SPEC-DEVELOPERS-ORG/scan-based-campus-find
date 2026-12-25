import { createUserRepositoryPort } from '../../application/accounts/userRepository.js';
import { mongoUserRepository } from '../adapters/mongo/userRepository.js';
export const userRepository = createUserRepositoryPort(mongoUserRepository);
