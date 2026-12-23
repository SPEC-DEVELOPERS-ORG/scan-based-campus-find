// itemService.js - business rules for creating item reports.
import CampusLocation from '../models/CampusLocation.js';
import ItemReport from '../models/ItemReport.js';
import ItemPrivateDetail from '../models/ItemPrivateDetail.js';
import { validationError } from '../utils/ApiError.js';
import { assertNoIdNumber } from '../utils/idDocument.js';

// Returns the location when it exists and is active, otherwise throws a 422 on the "location" field.
export async function requireActiveLocation(locationId) {
  const location = await CampusLocation.findById(locationId);
  if (!location || !location.isActive) {
    throw validationError('Validation failed', [{ field: 'location', message: 'Choose a valid campus location' }]);
  }
  return location;
}

export async function createItem(user, data) {
  assertNoIdNumber(data.category, { title: data.title, description: data.description });
  const location = await requireActiveLocation(data.location);

  const item = await ItemReport.create({
    reporter: user._id, // always the signed-in user, never from the request body
    reportType: data.reportType,
    title: data.title,
    category: data.category,
    description: data.description,
    location: location._id,
    eventDate: data.eventDate,
    status: 'OPEN',
    // ID cards and documents are never listed publicly (FR-24). The client cannot change this.
    isPubliclyListed: data.category !== 'ID_DOCUMENT',
    identifierHint: data.identifierHint || undefined,
  });

  const questions = data.verificationQuestions ?? [];
  let detail = null;
  if (data.privateDescription || questions.length > 0) {
    try {
      detail = await ItemPrivateDetail.create({
        itemReport: item._id,
        privateDescription: data.privateDescription || undefined,
        verificationQuestions: questions.map((questionText) => ({ questionText })),
      });
    } catch (err) {
      // No transactions: if the second step fails, remove the first so no half-finished report stays.
      await ItemReport.deleteOne({ _id: item._id });
      throw err;
    }
  }

  item.location = location; // so the response can show the location name
  return { item, detail };
}

// System lifecycle helper used when an account is soft-deleted.
export async function closeOpenReportsForDeletedUser(userId) {
  return ItemReport.updateMany({ reporter: userId, status: 'OPEN' }, { $set: { status: 'CLOSED' } });
}
