import { createCatalogRepositoryPort } from '../../application/catalog/catalogRepository.js';
import { mongoCatalogRepository } from '../adapters/mongo/catalogRepository.js';
import { createCatalogUseCases } from '../../services/catalogService.js';
import { auditUseCases } from './audit.js';

export const catalogUseCases = createCatalogUseCases({ repository: createCatalogRepositoryPort(mongoCatalogRepository), audit: auditUseCases.logAdminAction });
