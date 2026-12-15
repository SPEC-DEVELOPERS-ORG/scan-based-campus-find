// validate.js - checks req.body, req.query or req.params with a zod schema.
// On success the CLEAN data is stored in req.valid.<source> (controllers use that, never raw req.body).
// On failure it sends a 422 VALIDATION_ERROR with the list of bad fields.
export function validate(schema, source = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[source] ?? {});
    if (!result.success) return next(result.error); // errorHandler turns ZodError into 422
    req.valid = req.valid || {};
    req.valid[source] = result.data;
    return next();
  };
}
