// pagination.js - helpers for ?page=1&limit=20 lists.
export const skipFor = ({ page, limit }) => (page - 1) * limit;

// The "meta" part of a list response.
export const metaFor = ({ page, limit }, total) => ({ page, limit, total });
