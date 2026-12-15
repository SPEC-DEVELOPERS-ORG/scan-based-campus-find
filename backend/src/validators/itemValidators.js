// itemValidators.js - zod rules for creating an item report.
// Only the listed fields are accepted. reporter, status and isPubliclyListed are NEVER read from the client.
import { z } from 'zod';
import { REPORT_TYPES, CATEGORIES } from '../models/ItemReport.js';
import { objectIdString } from './common.js';
import { hasLongDigitRun, ID_NUMBER_MESSAGE } from '../utils/idDocument.js';

const DAY_MS = 24 * 60 * 60 * 1000;

export const titleField = z.string({ error: 'Title is required' }).trim().min(3, 'Title must be at least 3 characters').max(100);
export const descriptionField = z.string().trim().max(1000, 'Description must be at most 1000 characters');
export const eventDateField = z.coerce.date({ error: 'Enter a valid date' });

// The date cannot be in the future (one day of tolerance for time zones).
export const notInFuture = (date) => date.getTime() <= Date.now() + DAY_MS;

export const createItemSchema = z
  .object({
    reportType: z.enum(REPORT_TYPES, { error: 'reportType must be LOST or FOUND' }),
    title: titleField,
    category: z.enum(CATEGORIES, { error: `category must be one of: ${CATEGORIES.join(', ')}` }),
    description: descriptionField.default(''),
    location: objectIdString,
    eventDate: eventDateField,
    privateDescription: z.string().trim().max(1000, 'Private details must be at most 1000 characters').optional(),
    verificationQuestions: z
      .array(z.string().trim().min(5, 'A question must be at least 5 characters').max(200, 'A question must be at most 200 characters'))
      .max(2, 'You can add at most 2 questions')
      .optional(),
    identifierHint: z.string().trim().max(4, 'identifierHint can be at most 4 characters').optional(),
  })
  .superRefine((data, ctx) => {
    const issue = (path, message) => ctx.addIssue({ code: 'custom', path: [path], message });
    const questionCount = data.verificationQuestions?.length ?? 0;

    if (!notInFuture(data.eventDate)) issue('eventDate', 'The date cannot be in the future');

    if (data.reportType === 'LOST') {
      if (data.privateDescription) issue('privateDescription', 'Private details are only for found items');
      if (questionCount > 0) issue('verificationQuestions', 'Verification questions are only for found items');
    }

    if (data.reportType === 'FOUND' && data.category !== 'ID_DOCUMENT' && questionCount < 1) {
      issue('verificationQuestions', 'Add 1 or 2 verification questions that only the real owner can answer');
    }

    if (data.category === 'ID_DOCUMENT') {
      if (hasLongDigitRun(data.title)) issue('title', ID_NUMBER_MESSAGE);
      if (hasLongDigitRun(data.description)) issue('description', ID_NUMBER_MESSAGE);
    }
  });

// ---- reading and editing items ----
import { paginationQuery } from './common.js';

// GET /items?q=&category=&location=&reportType=&dateFrom=&dateTo=&page=&limit=
// Values like ?category[$ne]=x are not strings, so they are rejected with 422.
export const listItemsQuerySchema = z
  .object({
    q: z.string().trim().max(100).optional().transform((value) => value || undefined),
    category: z.enum(CATEGORIES).optional(),
    location: objectIdString.optional(),
    reportType: z.enum(REPORT_TYPES).optional(),
    dateFrom: z.coerce.date().optional(),
    dateTo: z.coerce.date().optional(),
    ...paginationQuery,
  })
  .refine((data) => !data.dateFrom || !data.dateTo || data.dateFrom <= data.dateTo, {
    path: ['dateFrom'],
    error: 'dateFrom must be before dateTo',
  });

// GET /users/me/items?page=&limit=
export const pageQuerySchema = z.object({ ...paginationQuery });

// PATCH /items/:id - only these four fields can be edited
export const updateItemSchema = z
  .object({
    title: titleField.optional(),
    description: descriptionField.optional(),
    location: objectIdString.optional(),
    eventDate: eventDateField.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { error: 'Send at least one field to change' })
  .refine((data) => !data.eventDate || notInFuture(data.eventDate), {
    path: ['eventDate'],
    error: 'The date cannot be in the future',
  });
