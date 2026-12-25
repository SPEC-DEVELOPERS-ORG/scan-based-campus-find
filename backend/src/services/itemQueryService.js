import { notFound, forbidden, conflict } from '../utils/ApiError.js';
import { assertNoIdNumber } from '../utils/idDocument.js';

const PUBLIC_STATUSES = ['OPEN', 'CLAIM_PENDING'];
const isOwnerOf = (item, user) => Boolean(user) && String(item.reporter?._id ?? item.reporter) === String(user._id);
const isAdminUser = (user) => user?.role === 'ADMIN';

export function createItemQueryUseCases(repository, requireActiveLocation) {
  async function searchPublicItems(query) {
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
    return repository.searchPublic(filter, query);
  }

  const listMyItems = (user, query) => repository.listForReporter(user._id, query);
  const canSeeItem = (item, viewer) => (item.isPubliclyListed && PUBLIC_STATUSES.includes(item.status)) || isOwnerOf(item, viewer) || isAdminUser(viewer);

  async function getVisibleItem(id, viewer) {
    const item = await repository.findById(id, isAdminUser(viewer));
    if (!item || !canSeeItem(item, viewer)) throw notFound('Item not found');
    const detail = isOwnerOf(item, viewer) || isAdminUser(viewer) ? await repository.findPrivateDetail(item._id) : null;
    return { item, detail };
  }

  async function getOwnedItem(id, user) {
    const item = await repository.findById(id);
    if (!item || !canSeeItem(item, user)) throw notFound('Item not found');
    if (!isOwnerOf(item, user)) throw forbidden('Only the reporter can do this');
    return item;
  }

  async function updateItem(user, id, changes) {
    const item = await getOwnedItem(id, user);
    if (item.status !== 'OPEN') throw conflict('This report can no longer be edited');
    assertNoIdNumber(item.category, { title: changes.title ?? item.title, description: changes.description ?? item.description });
    if (changes.location) item.location = await requireActiveLocation(changes.location);
    for (const field of ['title', 'description', 'eventDate']) if (changes[field] !== undefined) item[field] = changes[field];
    await repository.saveItem(item);
    const detail = await repository.findPrivateDetail(item._id);
    return { item, detail };
  }

  async function closeItem(user, id) {
    const item = await getOwnedItem(id, user);
    if (item.reportType !== 'LOST') throw conflict('Found items cannot be closed this way');
    if (item.status !== 'OPEN') throw conflict('This report is already closed');
    item.status = 'CLOSED';
    await repository.saveItemOnly(item);
    return item;
  }
  return Object.freeze({ searchPublicItems, listMyItems, canSeeItem, getVisibleItem, getOwnedItem, updateItem, closeItem });
}
