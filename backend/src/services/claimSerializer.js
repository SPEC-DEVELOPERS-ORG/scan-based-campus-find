// claimSerializer.js - decides what a claim response contains.
import { toUserSummary } from '../models/User.js';
import { imageUrl } from './itemSerializer.js';

const idOf = (value) => String(value?._id ?? value);

// A short version, used in lists.
export function toClaimSummary(claim, { includeClaimant = false } = {}) {
  const item = claim.itemReport;
  const summary = {
    id: String(claim._id),
    status: claim.status,
    submittedAt: claim.submittedAt,
    decidedAt: claim.decidedAt ?? null,
    item: item?.title
      ? { id: String(item._id), title: item.title, category: item.category, status: item.status }
      : { id: idOf(item) },
  };
  if (includeClaimant && claim.claimant?.universityEmail) summary.claimant = toUserSummary(claim.claimant);
  return summary;
}

// The full version. `detail` (ItemPrivateDetail) is needed to show the question texts.
// Administrators also get the claimant and the item's private description.
export function toClaimResponse(claim, { detail, isAdmin = false } = {}) {
  const item = claim.itemReport;
  const questionText = new Map((detail?.verificationQuestions ?? []).map((q) => [String(q._id), q.questionText]));

  const response = {
    ...toClaimSummary(claim),
    reviewNote: claim.reviewNote ?? null,
    item: {
      id: idOf(item),
      title: item.title,
      category: item.category,
      reportType: item.reportType,
      status: item.status,
      description: item.description,
      images: (item.images || []).filter((image) => image.visibility === 'PUBLIC').map((image) => ({ id: String(image._id), url: imageUrl(image.key) })),
    },
    answers: claim.answers.map((answer) => ({
      questionId: String(answer.questionId),
      questionText: questionText.get(String(answer.questionId)) ?? null,
      answerText: answer.answerText,
    })),
  };

  if (isAdmin) {
    response.claimant = toUserSummary(claim.claimant);
    response.reviewedBy = claim.reviewedBy?.universityEmail ? toUserSummary(claim.reviewedBy) : null;
    response.privateDescription = detail?.privateDescription ?? null;
  }
  return response;
}
