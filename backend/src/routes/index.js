// routes/index.js - the main router. It is mounted at /api/v1 in app.js,
// so every route added here automatically starts with /api/v1.
import { Router } from 'express';
import authRoutes from './authRoutes.js';
import userRoutes from './userRoutes.js';
import adminUserRoutes from './adminUserRoutes.js';
import locationRoutes from './locationRoutes.js';
import adminLocationRoutes from './adminLocationRoutes.js';
import itemRoutes from './itemRoutes.js';
import itemReadRoutes from './itemReadRoutes.js';
import userItemRoutes from './userItemRoutes.js';
import itemImageRoutes from './itemImageRoutes.js';
import imageRoutes from './imageRoutes.js';
import itemVerificationRoutes from './itemVerificationRoutes.js';
import adminItemRoutes from './adminItemRoutes.js';
import itemClaimRoutes from './itemClaimRoutes.js';
import claimRoutes from './claimRoutes.js';
import userClaimRoutes from './userClaimRoutes.js';
import adminClaimRoutes from './adminClaimRoutes.js';
import alertRoutes from './alertRoutes.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

// Every route under /api/v1/admin needs a signed-in ADMIN.
const adminOnly = [requireAuth, requireRole('ADMIN')];

// GET /api/v1/health - used to check that the API is running
router.get('/health', (req, res) => {
  res.status(200).json({ data: { status: 'ok' } });
});

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/users', userItemRoutes);
router.use('/users', userClaimRoutes);
router.use('/locations', locationRoutes);
router.use('/items', itemRoutes);
router.use('/items', itemReadRoutes);
router.use('/items', itemImageRoutes);
router.use('/items', itemVerificationRoutes);
router.use('/items', itemClaimRoutes);
router.use('/claims', claimRoutes);
router.use('/alerts', alertRoutes);
router.use('/images', imageRoutes);
router.use('/admin', adminOnly, adminUserRoutes);
router.use('/admin', adminOnly, adminLocationRoutes);
router.use('/admin', adminOnly, adminItemRoutes);
router.use('/admin', adminOnly, adminClaimRoutes);

export default router;
