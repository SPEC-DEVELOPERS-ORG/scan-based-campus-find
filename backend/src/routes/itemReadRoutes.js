// itemReadRoutes.js - mounted at /api/v1/items (list, search, detail, edit, close)
import { Router } from 'express';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { validateObjectId } from '../utils/objectId.js';
import { listItemsQuerySchema, updateItemSchema } from '../validators/itemValidators.js';
import { listItems, getItem, editItem, closeItemReport } from '../controllers/itemReadController.js';

const router = Router();

// Public: anyone can search. Signed-in users get "isMine" on their own items.
router.get('/', optionalAuth, validate(listItemsQuerySchema, 'query'), listItems);
router.get('/:id', optionalAuth, validateObjectId('id'), getItem);

// Reporter only
router.patch('/:id', requireAuth, validateObjectId('id'), validate(updateItemSchema), editItem);
router.post('/:id/close', requireAuth, validateObjectId('id'), closeItemReport);

export default router;
