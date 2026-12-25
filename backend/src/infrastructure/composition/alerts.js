import config from '../../config/env.js';
import { createAlertRepositoryPort } from '../../application/alerts/alertRepository.js';
import { mongoAlertRepository } from '../adapters/mongo/alertRepository.js';
import { createAlertUseCases } from '../../services/alertService.js';
import { itemUseCases } from './items.js';
import { sendEmail } from '../../services/emailService.js';

export const alertUseCases = createAlertUseCases({
  repository: createAlertRepositoryPort(mongoAlertRepository),
  requireActiveLocation: itemUseCases.requireActiveLocation,
  sendEmail,
  clientUrl: config.clientUrl,
  isTest: config.isTest,
});
