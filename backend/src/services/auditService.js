// auditService.js - writes audit log entries.
// There are NO update or delete functions on purpose: the log is append-only.
import AdminAuditLog from '../models/AdminAuditLog.js';

export async function logAdminAction({ adminId, actorType = adminId ? 'ADMIN' : 'SYSTEM', action, targetType, targetId, meta = {} }) {
  return AdminAuditLog.create({
    ...(adminId ? { admin: adminId } : {}),
    actorType,
    action,
    targetType,
    targetId: String(targetId),
    meta,
  });
}
