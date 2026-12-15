// locationRoutes.js - mounted at /api/v1/locations (public)
import { Router } from 'express';
import { listLocations } from '../controllers/locationController.js';

const router = Router();

router.get('/', listLocations);

export default router;
