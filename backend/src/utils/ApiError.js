// ApiError.js - an error with an HTTP status and a code, so the error handler
// can send the standard error JSON: { error: { code, message, details } }.
export class ApiError extends Error {
  constructor(statusCode, code, message, details = []) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

// Short helpers. Example: throw notFound('Item not found');
export const badRequest = (message = 'Bad request', details) =>
  new ApiError(400, 'BAD_REQUEST', message, details);

export const unauthenticated = (message = 'You are not signed in', details) =>
  new ApiError(401, 'UNAUTHENTICATED', message, details);

export const mfaRequired = () =>
  new ApiError(401, 'MFA_REQUIRED', 'Enter your authenticator code or a recovery code');

export const mfaInvalid = () =>
  new ApiError(401, 'MFA_INVALID', 'The authenticator or recovery code is invalid');

export const forbidden = (message = 'You are not allowed to do this', details) =>
  new ApiError(403, 'FORBIDDEN', message, details);

export const notFound = (message = 'Not found', details) =>
  new ApiError(404, 'NOT_FOUND', message, details);

export const conflict = (message = 'Conflict', details) =>
  new ApiError(409, 'CONFLICT', message, details);

// details example: [{ field: 'title', message: 'Required' }]
export const validationError = (message = 'Validation failed', details) =>
  new ApiError(422, 'VALIDATION_ERROR', message, details);

export const tooManyRequests = (message = 'Too many requests, please try again later', details) =>
  new ApiError(429, 'TOO_MANY_REQUESTS', message, details);
