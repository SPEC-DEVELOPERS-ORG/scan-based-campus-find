// adminLocationRoutes.js - mounted at /api/v1/admin (the admin check is added in routes/index.js)
import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { validateObjectId } from '../utils/objectId.js';
import { createLocationSchema, updateLocationSchema } from '../validators/locationValidators.js';
import { listAllLocations, createLocation, updateLocation } from '../controllers/locationController.js';

const router = Router();

router.get('/locations', listAllLocations);
router.post('/locations', validate(createLocationSchema), createLocation);
router.patch('/locations/:id', validateObjectId('id'), validate(updateLocationSchema), updateLocation);

export default router;
