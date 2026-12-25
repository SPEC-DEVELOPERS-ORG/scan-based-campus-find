// Item creation use cases. Database operations are supplied by an item repository port.
import { validationError } from '../utils/ApiError.js';
import { assertNoIdNumber } from '../utils/idDocument.js';

export function createItemUseCases(repository) {
  async function requireActiveLocation(locationId) {
    const location = await repository.findLocationById(locationId);
    if (!location || !location.isActive) {
      throw validationError('Validation failed', [{ field: 'location', message: 'Choose a valid campus location' }]);
    }
    return location;
  }

  async function createItem(user, data) {
    assertNoIdNumber(data.category, { title: data.title, description: data.description });
    const location = await requireActiveLocation(data.location);
    const item = await repository.createReport({
      reporter: user._id,
      reportType: data.reportType,
      title: data.title,
      category: data.category,
      description: data.description,
      location: location._id,
      eventDate: data.eventDate,
      status: 'OPEN',
      isPubliclyListed: data.category !== 'ID_DOCUMENT',
      identifierHint: data.identifierHint || undefined,
    });
    const questions = data.verificationQuestions ?? [];
    let detail = null;
    if (data.privateDescription || questions.length > 0) {
      try {
        detail = await repository.createPrivateDetail({
          itemReport: item._id,
          privateDescription: data.privateDescription || undefined,
          verificationQuestions: questions.map((questionText) => ({ questionText })),
        });
      } catch (error) {
        await repository.deleteReport(item._id);
        throw error;
      }
    }
    item.location = location;
    return { item, detail };
  }

  const closeOpenReportsForDeletedUser = (userId) => repository.closeOpenReportsForUser(userId);
  return Object.freeze({ requireActiveLocation, createItem, closeOpenReportsForDeletedUser });
}
