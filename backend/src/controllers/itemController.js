// itemController.js - creating item reports.
import { asyncHandler } from '../utils/asyncHandler.js';
import { createItem } from '../services/itemService.js';
import { toItemResponse } from '../services/itemSerializer.js';
import { afterItemCreated } from '../services/itemHooks.js';

export const createItemReport = asyncHandler(async (req, res) => {
  const { item, detail } = await createItem(req.user, req.valid.body);

  // A failing hook (for example an email problem) must never stop the report from being created.
  try {
    await afterItemCreated(item);
  } catch (err) {
    console.error('afterItemCreated failed:', err.message);
  }

  res.status(201).json({ data: toItemResponse(item, { viewer: req.user, detail }) });
});
