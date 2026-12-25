export function createItemHooks({ notifyMatches }) {
  async function afterItemCreated(item) {
    if (item.reportType === 'FOUND' && item.isPubliclyListed) await notifyMatches(item);
  }
  return Object.freeze({ afterItemCreated });
}
