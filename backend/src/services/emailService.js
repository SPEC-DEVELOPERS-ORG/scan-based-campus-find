// emailService.js - sends emails. The real provider is still TBD (team decision ADR-11),
// so everything goes through this one function. To add a provider later, change only this file.
import config from '../config/env.js';

// ---- test helpers (only used while running tests) ----
const testOutbox = []; // emails "sent" during tests
const failingAddresses = new Set(); // emails to these addresses fail, to test error handling
export const getTestOutbox = () => testOutbox;
export const clearTestOutbox = () => {
  testOutbox.length = 0;
};
export const failTestEmailsTo = (address) => failingAddresses.add(address);
export const resetTestEmailFailures = () => failingAddresses.clear();

export async function sendEmail({ to, subject, text }) {
  if (config.isTest) {
    if (failingAddresses.has(to)) throw new Error('Simulated email failure');
    testOutbox.push({ to, subject, text });
    return;
  }
  if (config.isProduction) {
    throw new Error('Email provider not configured');
  }
  // Development: just print the email in the terminal.
  console.log('\n--- EMAIL (development, not really sent) ---');
  console.log(`To: ${to}\nSubject: ${subject}\n\n${text}`);
  console.log('--------------------------------------------\n');
}
