// adminItemController.js - administrators see reports that are NOT listed publicly (ID cards, documents).
import ItemReport from '../models/ItemReport.js';
import ItemPrivateDetail from '../models/ItemPrivateDetail.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { toItemResponse } from '../services/itemSerializer.js';
import { skipFor, metaFor } from '../utils/pagination.js';

// GET /admin/items/unlisted?page=&limit=
// NOTE: "notify the owner" is NOT built yet. It needs the email provider decision (ADR-11).
export const listUnlistedItems = asyncHandler(async (req, res) => {
  const query = req.valid.query;
  const filter = { isPubliclyListed: false };

  const [items, total] = await Promise.all([
    ItemReport.find(filter)
      .sort({ createdAt: -1 })
      .skip(skipFor(query))
      .limit(query.limit)
      .populate('location', 'name')
      .populate('reporter', 'universityEmail displayName'),
    ItemReport.countDocuments(filter),
  ]);

  const details = await ItemPrivateDetail.find({ itemReport: { $in: items.map((item) => item._id) } });
  const detailById = new Map(details.map((detail) => [String(detail.itemReport), detail]));

  res.status(200).json({
    data: items.map((item) => toItemResponse(item, { viewer: req.user, detail: detailById.get(String(item._id)) })),
    meta: metaFor(query, total),
  });
});
