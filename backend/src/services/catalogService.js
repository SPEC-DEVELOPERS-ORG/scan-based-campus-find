import { conflict, notFound } from '../utils/ApiError.js';
import { PUBLIC_ITEM_STATUSES } from '../domain/claims/claimPolicy.js';
import { metaFor } from '../utils/pagination.js';

export function createCatalogUseCases({ repository, audit }) {
  const listLocations = () => repository.listActiveLocations();
  const listAllLocations = () => repository.listAllLocations();

  async function createLocation(admin, data) {
    let location;
    try { location = await repository.createLocation(data); }
    catch (error) { if (error.code === 11000) throw conflict('A location with this name already exists'); throw error; }
    await audit({ adminId: admin._id, action: 'LOCATION_CREATED', targetType: 'CampusLocation', targetId: location._id, meta: { name: location.name } });
    return location;
  }

  async function updateLocation(admin, id, changes) {
    const location = await repository.findLocationById(id);
    if (!location) throw notFound('Location not found');
    Object.assign(location, changes);
    try { await repository.saveLocation(location); }
    catch (error) { if (error.code === 11000) throw conflict('A location with this name already exists'); throw error; }
    await audit({ adminId: admin._id, action: 'LOCATION_UPDATED', targetType: 'CampusLocation', targetId: location._id, meta: { changes } });
    return location;
  }

  async function getVerificationQuestions(id) {
    const item = await repository.findClaimableItem(id);
    if (!item || item.reportType !== 'FOUND' || !item.isPubliclyListed || !PUBLIC_ITEM_STATUSES.includes(item.status)) throw notFound('Item not found');
    const detail = await repository.findVerificationDetail(item._id);
    return (detail?.verificationQuestions ?? []).map((question) => ({ id: String(question._id), text: question.questionText }));
  }
  async function listUnlistedItems(query) {
    const { items, total, details } = await repository.listUnlistedItems(query);
    return { items, total, meta: metaFor(query, total), detailById: new Map(details.map((detail) => [String(detail.itemReport), detail])) };
  }
  return Object.freeze({ listLocations, listAllLocations, createLocation, updateLocation, getVerificationQuestions, listUnlistedItems });
}
