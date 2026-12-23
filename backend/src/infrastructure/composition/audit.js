import { createAuditRepositoryPort } from '../../application/audit/auditRepository.js';
import { mongoAuditRepository } from '../adapters/mongo/auditRepository.js';
import { createAuditUseCases } from '../../services/auditService.js';
export const auditUseCases = createAuditUseCases(createAuditRepositoryPort(mongoAuditRepository));
