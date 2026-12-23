import config from '../../config/env.js';
import { createAccountRiskRepositoryPort } from '../../application/accounts/accountRiskRepository.js';
import { mongoAccountRiskRepository } from '../adapters/mongo/accountRiskRepository.js';
import { assessAccountRisk as assess, claimDailyBudget as claimBudget, countRecentRegistrationsFromIp as countByIp, isLowRiskApproval as isLowRisk, registrationIpHash as hashIp } from '../../services/accountRiskService.js';

const repository = createAccountRiskRepositoryPort(mongoAccountRiskRepository);
const settings = { apiKey: config.aiApiKey, model: config.aiModel, timeoutMs: config.aiTimeoutMs, dailyLimit: config.aiDailyLimit };
export const accountRiskUseCases = Object.freeze({
  assessAccountRisk: (input) => assess(input, settings, (day, limit) => claimBudget(day, limit, repository)),
  claimDailyBudget: (day, limit) => claimBudget(day, limit, repository),
  countRecentRegistrationsFromIp: (hash, now = new Date()) => countByIp(hash, now, repository),
  isLowRiskApproval: (result) => isLowRisk(result, config.aiApproveBelow),
  registrationIpHash: (ip) => hashIp(ip, config.jwtSecret),
});
