// itemHooks.js - things that happen AFTER an item is created.
// Kept in its own file so other features can plug in without editing the item controller.
import { notifyMatches } from './alertService.js';

export async function afterItemCreated(item) {
  // Only listed FOUND reports can match a saved alert (notifyMatches checks this too).
  if (item.reportType === 'FOUND' && item.isPubliclyListed) {
    await notifyMatches(item);
  }
}
