// itemController.js - creating item reports.
import { asyncHandler } from '../utils/asyncHandler.js';
import { itemUseCases } from '../infrastructure/composition/items.js';
import { toItemResponse } from '../services/itemSerializer.js';
import { itemHooks } from '../infrastructure/composition/itemHooks.js';

export const createItemReport = asyncHandler(async (req, res) => {
  const { item, detail } = await itemUseCases.createItem(req.user, req.valid.body);

  // A failing hook (for example an email problem) must never stop the report from being created.
  try {
    await itemHooks.afterItemCreated(item);
  } catch (err) {
    console.error('afterItemCreated failed:', err.message);
  }

  res.status(201).json({ data: toItemResponse(item, { viewer: req.user, detail }) });
});
