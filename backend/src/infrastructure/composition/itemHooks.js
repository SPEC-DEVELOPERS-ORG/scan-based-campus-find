import { alertUseCases } from './alerts.js';
import { createItemHooks } from '../../services/itemHooks.js';
export const itemHooks = createItemHooks({ notifyMatches: alertUseCases.notifyMatches });
