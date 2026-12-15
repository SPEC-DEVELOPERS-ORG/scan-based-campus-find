// itemSerializer.js - decides which fields of an item may be sent to the browser.
// Visitors get the PUBLIC view. The reporter and administrators get extra fields.
import { toUserSummary } from '../models/User.js';

export const imageUrl = (key) => `/api/v1/images/${key}`;

function toLocation(location) {
  if (!location) return null;
  // populated (a document with a name) or just an id
  if (location.name !== undefined) return { id: String(location._id), name: location.name };
  return { id: String(location), name: null };
}

const idOf = (value) => String(value?._id ?? value);

// item     - an ItemReport (location populated if possible)
// viewer   - req.user or undefined
// detail   - the ItemPrivateDetail, only used for the reporter and admins
export function toItemResponse(item, { viewer, detail } = {}) {
  const isOwner = Boolean(viewer) && idOf(item.reporter) === String(viewer._id);
  const isAdmin = viewer?.role === 'ADMIN';

  const response = {
    id: String(item._id),
    reportType: item.reportType,
    title: item.title,
    category: item.category,
    description: item.description,
    location: toLocation(item.location),
    eventDate: item.eventDate,
    status: item.status,
    images: (item.images || [])
      .filter((image) => image.visibility === 'PUBLIC' || isOwner || isAdmin)
      .map((image) => ({ id: String(image._id), url: imageUrl(image.key) })),
    createdAt: item.createdAt,
  };

  if (viewer) response.isMine = isOwner;

  if (isOwner || isAdmin) {
    response.isPubliclyListed = item.isPubliclyListed;
    response.identifierHint = item.identifierHint ?? null;
    if (detail) {
      response.privateDescription = detail.privateDescription ?? null;
      response.verificationQuestions = (detail.verificationQuestions || []).map((q) => ({
        id: String(q._id),
        text: q.questionText,
      }));
    }
  }

  // Administrators also see who reported the item (needs the reporter to be populated).
  if (isAdmin && item.reporter?.universityEmail) {
    response.reporter = toUserSummary(item.reporter);
  }

  return response;
}
