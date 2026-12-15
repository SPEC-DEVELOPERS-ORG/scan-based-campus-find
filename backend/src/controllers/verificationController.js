// verificationController.js - the questions a claimant must answer (FR-13).
import ItemReport, { PUBLIC_STATUSES } from '../models/ItemReport.js';
import ItemPrivateDetail from '../models/ItemPrivateDetail.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { notFound } from '../utils/ApiError.js';

// GET /items/:id/verification-questions (signed in)
// Returns ONLY the question ids and texts: never the private description, never any answers.
export const getVerificationQuestions = asyncHandler(async (req, res) => {
  const item = await ItemReport.findById(req.params.id);
  const claimable =
    item && item.reportType === 'FOUND' && item.isPubliclyListed && PUBLIC_STATUSES.includes(item.status);
  if (!claimable) throw notFound('Item not found');

  const detail = await ItemPrivateDetail.findOne({ itemReport: item._id });
  const questions = (detail?.verificationQuestions ?? []).map((q) => ({ id: String(q._id), text: q.questionText }));
  res.status(200).json({ data: questions });
});
