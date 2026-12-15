// asyncHandler.js - wraps an async route function so any error it throws
// is passed to the error handler (otherwise Express 4 would not catch it).
//
// Usage: router.get('/x', asyncHandler(async (req, res) => { ... }));
export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

export default asyncHandler;
