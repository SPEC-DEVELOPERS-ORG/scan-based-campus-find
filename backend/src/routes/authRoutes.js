// authRoutes.js - mounted at /api/v1/auth
import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { authLimiter, accountAuthLimiter, resendVerificationIpLimiter, resendVerificationAccountLimiter } from '../middleware/rateLimiters.js';
import { registerSchema, loginSchema, verifyEmailSchema, resendVerificationSchema, setPasswordSchema } from '../validators/authValidators.js';
import { register, login, logout, verifyEmailAddress, resendVerification, setPassword } from '../controllers/authController.js';
import { requireAuthForLogout } from '../middleware/auth.js';

const router = Router();

router.post('/register', authLimiter, accountAuthLimiter, validate(registerSchema), register);
router.post('/login', authLimiter, accountAuthLimiter, validate(loginSchema), login);
router.post('/verify-email', authLimiter, validate(verifyEmailSchema), verifyEmailAddress);
router.post('/resend-verification', resendVerificationIpLimiter, resendVerificationAccountLimiter, validate(resendVerificationSchema), resendVerification);
router.post('/set-password', authLimiter, validate(setPasswordSchema), setPassword);
router.post('/logout', requireAuthForLogout, logout);

export default router;
