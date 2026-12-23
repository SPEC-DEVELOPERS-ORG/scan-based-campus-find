// Append-only audit use case. Storage is provided by the audit repository port.
export function createAuditUseCases(repository) {
  async function logAdminAction({ adminId, actorType = adminId ? 'ADMIN' : 'SYSTEM', action, targetType, targetId, meta = {} }) {
    return repository.append({
      ...(adminId ? { admin: adminId } : {}),
      actorType,
      action,
      targetType,
      targetId: String(targetId),
      meta,
    });
  }
  return Object.freeze({ logAdminAction });
}
