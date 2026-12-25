// adminItemController.js - administrators see reports that are NOT listed publicly (ID cards, documents).
import { asyncHandler } from '../utils/asyncHandler.js';
import { toItemResponse } from '../services/itemSerializer.js';
import { catalogUseCases } from '../infrastructure/composition/catalog.js';

// GET /admin/items/unlisted?page=&limit=
// NOTE: "notify the owner" is NOT built yet. It needs the email provider decision (ADR-11).
export const listUnlistedItems = asyncHandler(async (req, res) => {
  const query = req.valid.query;
  const { items, meta, detailById } = await catalogUseCases.listUnlistedItems(query);

  res.status(200).json({
    data: items.map((item) => toItemResponse(item, { viewer: req.user, detail: detailById.get(String(item._id)) })),
    meta,
  });
});
