import { createHmac, randomUUID } from 'node:crypto';
import config from '../config/env.js';

export const requestId = () => randomUUID();

const digest = (value) =>
  createHmac('sha256', config.jwtSecret).update(String(value || 'unknown')).digest('hex').slice(0, 20);

// Emit structured, secret-free events to stdout so the hosting platform can collect and alert on them.
export function logSecurityEvent(event, req, fields = {}) {
  const record = {
    level: 'security',
    timestamp: new Date().toISOString(),
    event,
    requestId: req?.requestId || null,
    ipHash: digest(req?.ip),
    ...fields,
  };
  console.info(JSON.stringify(record));
}
