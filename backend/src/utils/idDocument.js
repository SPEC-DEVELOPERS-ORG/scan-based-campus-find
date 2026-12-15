// idDocument.js - rule for ID cards and documents (FR-24):
// the public title and description must not contain a long number (an ID number).
import { validationError } from './ApiError.js';

export const ID_NUMBER_MESSAGE = 'Do not include ID numbers. Use identifierHint for the last 4 characters only.';

// True when the text has 6 or more digits in a row (spaces, dashes and dots between digits are ignored).
export function hasLongDigitRun(text) {
  if (!text) return false;
  return /\d{6,}/.test(String(text).replace(/[\s\-._/]/g, ''));
}

// Throws a 422 when category is ID_DOCUMENT and the title/description contain an ID number.
export function assertNoIdNumber(category, fields) {
  if (category !== 'ID_DOCUMENT') return;
  const details = Object.entries(fields)
    .filter(([, value]) => hasLongDigitRun(value))
    .map(([field]) => ({ field, message: ID_NUMBER_MESSAGE }));
  if (details.length > 0) throw validationError('Validation failed', details);
}
