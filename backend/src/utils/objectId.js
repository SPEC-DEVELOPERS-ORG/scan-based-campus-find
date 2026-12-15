// objectId.js - checks that an id from the URL looks like a MongoDB ObjectId.
import { validationError } from './ApiError.js';

const OBJECT_ID = /^[a-fA-F0-9]{24}$/;

// (Mongoose's own isValidObjectId accepts some 12-character strings, so we use our own check.)
export const isObjectId = (value) => typeof value === 'string' && OBJECT_ID.test(value);

// Use on routes with an id in the URL: validateObjectId('id')  ->  returns 422 when the id is invalid.
export function validateObjectId(paramName = 'id') {
  return (req, res, next) => {
    if (!isObjectId(req.params[paramName])) {
      return next(validationError('Validation failed', [{ field: paramName, message: 'Invalid id' }]));
    }
    return next();
  };
}
