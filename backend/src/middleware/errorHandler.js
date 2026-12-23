// errorHandler.js - turns every error into the standard JSON error response:
// { "error": { "code": "...", "message": "...", "details": [] } }
import mongoose from 'mongoose';
import { ZodError } from 'zod';
import config from '../config/env.js';
import { ApiError, notFound } from '../utils/ApiError.js';
import { logSecurityEvent } from '../services/securityLogService.js';

// Runs when no route matched the request.
export function notFoundHandler(req, res, next) {
  next(notFound(`Route not found: ${req.method} ${req.originalUrl}`));
}

// Converts any error into { status, code, message, details }.
function normalizeError(err) {
  if (err instanceof ApiError) {
    return { status: err.statusCode, code: err.code, message: err.message, details: err.details };
  }

  // zod validation errors (bad request data)
  if (err instanceof ZodError) {
    return {
      status: 422,
      code: 'VALIDATION_ERROR',
      message: 'Validation failed',
      details: err.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      })),
    };
  }

  // Invalid JSON in the request body, or a body that is too large (from express.json)
  if (err.type === 'entity.parse.failed') {
    return { status: 400, code: 'BAD_REQUEST', message: 'Invalid JSON in request body', details: [] };
  }
  if (err.type === 'entity.too.large') {
    return { status: 400, code: 'BAD_REQUEST', message: 'Request body is too large', details: [] };
  }

  // Mongoose: a field failed the schema rules
  if (err instanceof mongoose.Error.ValidationError) {
    return {
      status: 422,
      code: 'VALIDATION_ERROR',
      message: 'Validation failed',
      details: Object.values(err.errors).map((e) => ({ field: e.path, message: e.message })),
    };
  }

  // Mongoose: a value has the wrong type, for example an invalid ObjectId
  if (err instanceof mongoose.Error.CastError) {
    return {
      status: 422,
      code: 'VALIDATION_ERROR',
      message: 'Validation failed',
      details: [{ field: err.path, message: `Invalid value for ${err.path}` }],
    };
  }

  // MongoDB: unique index violated (for example a duplicate email)
  if (err.code === 11000) {
    const fields = Object.keys(err.keyPattern || {});
    return {
      status: 409,
      code: 'CONFLICT',
      message: 'This value already exists',
      details: fields.map((field) => ({ field, message: 'Already in use' })),
    };
  }

  // Anything else is a bug on our side
  return { status: 500, code: 'INTERNAL_ERROR', message: 'Something went wrong', details: [] };
}

// Express recognises an error handler by its 4 parameters. Keep all 4!
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  const { status, code, message, details } = normalizeError(err);

  // Log real server errors (not in tests, to keep test output clean)
  if (status >= 500 && !config.isTest) {
    logSecurityEvent('http.server_error', req, {
      method: req.method,
      route: req.path,
      status,
      errorType: err?.name || 'Error',
    });
  }

  const body = { error: { code, message, details } };

  // Show the stack only while developing, never in production
  if (config.nodeEnv === 'development' && status >= 500) {
    body.error.stack = err.stack;
  }

  res.status(status).json(body);
}
