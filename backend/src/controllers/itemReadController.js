// itemReadController.js - list, search, detail, edit, close and "my items".
import { asyncHandler } from '../utils/asyncHandler.js';
import { toItemResponse } from '../services/itemSerializer.js';
import { itemQueryUseCases } from '../infrastructure/composition/items.js';

export const listItems = asyncHandler(async (req, res) => {
  const { items, meta } = await itemQueryUseCases.searchPublicItems(req.valid.query);
  // Visitors and students alike get the PUBLIC view in lists.
  res.status(200).json({ data: items.map((item) => toItemResponse(item, { viewer: req.user })), meta });
});

export const getItem = asyncHandler(async (req, res) => {
  const { item, detail } = await itemQueryUseCases.getVisibleItem(req.params.id, req.user);
  res.status(200).json({ data: toItemResponse(item, { viewer: req.user, detail }) });
});

export const editItem = asyncHandler(async (req, res) => {
  const { item, detail } = await itemQueryUseCases.updateItem(req.user, req.params.id, req.valid.body);
  res.status(200).json({ data: toItemResponse(item, { viewer: req.user, detail }) });
});

export const closeItemReport = asyncHandler(async (req, res) => {
  const item = await itemQueryUseCases.closeItem(req.user, req.params.id);
  res.status(200).json({ data: toItemResponse(item, { viewer: req.user }) });
});

export const getMyItems = asyncHandler(async (req, res) => {
  const { items, meta } = await itemQueryUseCases.listMyItems(req.user, req.valid.query);
  res.status(200).json({ data: items.map((item) => toItemResponse(item, { viewer: req.user })), meta });
});
