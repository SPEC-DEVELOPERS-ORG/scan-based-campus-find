// itemQueryService.js - searching, reading, editing and closing items.
import ItemReport, { PUBLIC_STATUSES } from '../models/ItemReport.js';
import ItemPrivateDetail from '../models/ItemPrivateDetail.js';
import { notFound, forbidden, conflict } from '../utils/ApiError.js';
import { assertNoIdNumber } from '../utils/idDocument.js';
import { skipFor, metaFor } from '../utils/pagination.js';
import { requireActiveLocation } from './itemService.js';

const isOwnerOf = (item, user) => Boolean(user) && String(item.reporter?._id ?? item.reporter) === String(user._id);
const isAdminUser = (user) => user?.role === 'ADMIN';

// Public lists only contain listed items that are still OPEN or CLAIM_PENDING.
export async function searchPublicItems(query) {
  const { q, category, location, reportType, dateFrom, dateTo } = query;
  const filter = { isPubliclyListed: true, status: { $in: PUBLIC_STATUSES } };
  if (category) filter.category = category;
  if (location) filter.location = location;
  if (reportType) filter.reportType = reportType;
  if (dateFrom || dateTo) {
    filter.eventDate = {};
    if (dateFrom) filter.eventDate.$gte = dateFrom;
    if (dateTo) filter.eventDate.$lte = dateTo;
  }
  if (q) filter.$text = { $search: q };

  const [items, total] = await Promise.all([
    ItemReport.find(filter)
      .sort({ createdAt: -1 })
      .skip(skipFor(query))
      .limit(query.limit)
      .populate('location', 'name'),
    ItemReport.countDocuments(filter),
  ]);
  return { items, meta: metaFor(query, total) };
}

export async function listMyItems(user, query) {
  const filter = { reporter: user._id };
  const [items, total] = await Promise.all([
    ItemReport.find(filter)
      .sort({ createdAt: -1 })
      .skip(skipFor(query))
      .limit(query.limit)
      .populate('location', 'name'),
    ItemReport.countDocuments(filter),
  ]);
  return { items, meta: metaFor(query, total) };
}

// Is this item visible to this viewer? (visitors: only listed + open items)
export function canSeeItem(item, viewer) {
  const publiclyVisible = item.isPubliclyListed && PUBLIC_STATUSES.includes(item.status);
  return publiclyVisible || isOwnerOf(item, viewer) || isAdminUser(viewer);
}

// Loads an item the viewer is allowed to see, or throws 404 (hidden items look like they do not exist).
export async function getVisibleItem(id, viewer) {
  const query = ItemReport.findById(id).populate('location', 'name');
  if (isAdminUser(viewer)) query.populate('reporter', 'universityEmail displayName');
  const item = await query;
  if (!item || !canSeeItem(item, viewer)) throw notFound('Item not found');

  const detail = isOwnerOf(item, viewer) || isAdminUser(viewer)
    ? await ItemPrivateDetail.findOne({ itemReport: item._id })
    : null;
  return { item, detail };
}

// Like getVisibleItem, but only the reporter may continue (others: 404 if hidden, else 403).
export async function getOwnedItem(id, user) {
  const item = await ItemReport.findById(id).populate('location', 'name');
  if (!item || !canSeeItem(item, user)) throw notFound('Item not found');
  if (!isOwnerOf(item, user)) throw forbidden('Only the reporter can do this');
  return item;
}

export async function updateItem(user, id, changes) {
  const item = await getOwnedItem(id, user);
  if (item.status !== 'OPEN') throw conflict('This report can no longer be edited');

  assertNoIdNumber(item.category, {
    title: changes.title ?? item.title,
    description: changes.description ?? item.description,
  });

  if (changes.location) item.location = await requireActiveLocation(changes.location);
  for (const field of ['title', 'description', 'eventDate']) {
    if (changes[field] !== undefined) item[field] = changes[field];
  }
  await item.save();
  await item.populate('location', 'name');
  const detail = await ItemPrivateDetail.findOne({ itemReport: item._id });
  return { item, detail };
}

export async function closeItem(user, id) {
  const item = await getOwnedItem(id, user);
  if (item.reportType !== 'LOST') throw conflict('Found items cannot be closed this way');
  if (item.status !== 'OPEN') throw conflict('This report is already closed');
  item.status = 'CLOSED';
  await item.save();
  return item;
}
