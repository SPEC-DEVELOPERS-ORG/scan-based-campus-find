// Saved-alert application use cases, independent of MongoDB and email providers.
import { conflict, notFound } from '../utils/ApiError.js';

export const MAX_ACTIVE_ALERTS = 5;
const prettyCategory = (category) => category.replace(/_/g, ' ').toLowerCase();

export function createAlertUseCases({ repository, requireActiveLocation, sendEmail, clientUrl, isTest }) {
  async function createAlert(user, data) {
    const activeCount = await repository.countActiveForUser(user._id);
    if (activeCount >= MAX_ACTIVE_ALERTS) throw conflict(`You can have at most ${MAX_ACTIVE_ALERTS} active alerts. Delete one first.`);
    const location = data.location ? await requireActiveLocation(data.location) : null;
    return repository.create({
      user: user._id,
      category: data.category ?? null,
      location: location?._id ?? null,
      keywords: data.keywords,
    });
  }

  const listAlerts = (user) => repository.listForUser(user._id);

  async function deleteAlert(user, id) {
    if (!await repository.deleteForUser(id, user._id)) throw notFound('Alert not found');
  }

  function buildEmail(item) {
    const link = `${clientUrl}/items/${item._id}`;
    return {
      subject: `Possible match: ${item.title}`,
      text: [
        'A found item that matches one of your alerts was just posted on CampusFind.', '',
        `Item: ${item.title}`, `Category: ${prettyCategory(item.category)}`,
        `Location: ${item.location?.name ?? 'campus'}`, '', `View it here: ${link}`, '',
        `Manage your alerts: ${clientUrl}/my/alerts`,
      ].join('\n'),
    };
  }

  async function notifyMatches(item) {
    if (item.reportType !== 'FOUND' || !item.isPubliclyListed) return { matched: 0, sent: 0, failed: 0 };
    if (!item.location?.name) await item.populate('location', 'name');
    const candidates = await repository.findMatchingAlerts(item.category, item.location._id);
    const haystack = `${item.title} ${item.description ?? ''}`.toLowerCase();
    const recipients = new Map();
    for (const alert of candidates) {
      const owner = alert.user;
      if (!owner || owner.accountStatus !== 'ACTIVE') continue;
      if (String(owner._id) === String(item.reporter?._id ?? item.reporter)) continue;
      if (!alert.keywords.every((word) => haystack.includes(word))) continue;
      recipients.set(String(owner._id), owner.universityEmail);
    }
    const { subject, text } = buildEmail(item);
    const results = await Promise.allSettled([...recipients.values()].map((to) => sendEmail({ to, subject, text })));
    const failed = results.filter((result) => result.status === 'rejected' || result.value === false);
    if (failed.length > 0 && !isTest) console.error(`${failed.length} alert email(s) failed:`, failed.map((result) => result.reason?.message));
    return { matched: recipients.size, sent: results.length - failed.length, failed: failed.length };
  }

  return Object.freeze({ createAlert, listAlerts, deleteAlert, notifyMatches });
}
