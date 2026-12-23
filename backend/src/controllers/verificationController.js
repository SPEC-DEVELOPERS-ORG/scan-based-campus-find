// verificationController.js - the questions a claimant must answer (FR-13).
import { asyncHandler } from '../utils/asyncHandler.js';
import { catalogUseCases } from '../infrastructure/composition/catalog.js';

// GET /items/:id/verification-questions (signed in)
// Returns ONLY the question ids and texts: never the private description, never any answers.
export const getVerificationQuestions = asyncHandler(async (req, res) => {
  const questions = await catalogUseCases.getVerificationQuestions(req.params.id);
  res.status(200).json({ data: questions });
});
