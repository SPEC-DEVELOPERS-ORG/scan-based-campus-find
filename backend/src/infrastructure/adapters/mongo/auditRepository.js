import AdminAuditLog from '../../../models/AdminAuditLog.js';
export const mongoAuditRepository = { append: (entry) => AdminAuditLog.create(entry) };
