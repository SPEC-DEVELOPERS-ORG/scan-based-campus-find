// alertService.js - saved alerts (FR-16): create, list, delete, and email people about new matching items.
import config from '../config/env.js';
import SavedAlert from '../models/SavedAlert.js';
import { conflict, notFound } from '../utils/ApiError.js';
import { requireActiveLocation } from './itemService.js';
import { sendEmail } from './emailService.js';

export const MAX_ACTIVE_ALERTS = 5;

export async function createAlert(user, data) {
  const activeCount = await SavedAlert.countDocuments({ user: user._id, isActive: true });
  if (activeCount >= MAX_ACTIVE_ALERTS) {
    throw conflict(`You can have at most ${MAX_ACTIVE_ALERTS} active alerts. Delete one first.`);
  }
  const location = data.location ? await requireActiveLocation(data.location) : null;

  const alert = await SavedAlert.create({
    user: user._id,
    category: data.category ?? null,
    location: location?._id ?? null,
    keywords: data.keywords,
  });
  await alert.populate('location', 'name');
  return alert;
}

export const listAlerts = (user) =>
  SavedAlert.find({ user: user._id }).sort({ createdAt: -1 }).populate('location', 'name');

export async function deleteAlert(user, id) {
  // Only the owner can delete. Someone else's alert looks like it does not exist.
  const alert = await SavedAlert.findOneAndDelete({ _id: id, user: user._id });
  if (!alert) throw notFound('Alert not found');
}

const prettyCategory = (category) => category.replace(/_/g, ' ').toLowerCase();

// The email only contains PUBLIC information (title, category, location name) and a link.
function buildEmail(item) {
  const link = `${config.clientUrl}/items/${item._id}`;
  return {
    subject: `Possible match: ${item.title}`,
    text: [
      'A found item that matches one of your alerts was just posted on CampusFind.',
      '',
      `Item: ${item.title}`,
      `Category: ${prettyCategory(item.category)}`,
      `Location: ${item.location?.name ?? 'campus'}`,
      '',
      `View it here: ${link}`,
      '',
      `Manage your alerts: ${config.clientUrl}/my/alerts`,
    ].join('\n'),
  };
}

// Called after a new FOUND report is created. Sends ONE email per matching student.
// Returns { matched, sent, failed } (useful for tests). One failing email never stops the others.
export async function notifyMatches(item) {
  if (item.reportType !== 'FOUND' || !item.isPubliclyListed) return { matched: 0, sent: 0, failed: 0 };
  if (!item.location?.name) await item.populate('location', 'name');

  const candidates = await SavedAlert.find({
    isActive: true,
    category: { $in: [null, item.category] },
    location: { $in: [null, item.location._id] },
  }).populate('user', 'universityEmail accountStatus');

  const haystack = `${item.title} ${item.description ?? ''}`.toLowerCase();
  const recipients = new Map(); // userId -> email address (one email per student)
  for (const alert of candidates) {
    const owner = alert.user;
    if (!owner || owner.accountStatus !== 'ACTIVE') continue;
    if (String(owner._id) === String(item.reporter?._id ?? item.reporter)) continue; // not the finder
    if (!alert.keywords.every((word) => haystack.includes(word))) continue;
    recipients.set(String(owner._id), owner.universityEmail);
  }

  const { subject, text } = buildEmail(item);
  const results = await Promise.allSettled(
    [...recipients.values()].map((to) => sendEmail({ to, subject, text }))
  );

  const failed = results.filter((r) => r.status === 'rejected' || r.value === false);
  if (failed.length > 0 && !config.isTest) {
    console.error(`${failed.length} alert email(s) failed:`, failed.map((r) => r.reason?.message));
  }
  return { matched: recipients.size, sent: results.length - failed.length, failed: failed.length };
}
