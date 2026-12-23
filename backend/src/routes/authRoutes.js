// authRoutes.js - mounted at /api/v1/auth
import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { authLimiter, accountAuthLimiter, resendVerificationIpLimiter, resendVerificationAccountLimiter } from '../middleware/rateLimiters.js';
import { requireAuth } from '../middleware/auth.js';
import { registerSchema, loginSchema, mfaEnableSchema, mfaDisableSchema, verifyEmailSchema, resendVerificationSchema, setPasswordSchema } from '../validators/authValidators.js';
import { register, login, logout, verifyEmailAddress, resendVerification, setPassword } from '../controllers/authController.js';
import { disableMfa, enableMfa, regenerateRecoveryCodes, startMfaSetup } from '../controllers/mfaController.js';

const router = Router();

router.post('/register', authLimiter, accountAuthLimiter, validate(registerSchema), register);
router.post('/login', authLimiter, accountAuthLimiter, validate(loginSchema), login);
router.post('/verify-email', authLimiter, validate(verifyEmailSchema), verifyEmailAddress);
router.post('/resend-verification', resendVerificationIpLimiter, resendVerificationAccountLimiter, validate(resendVerificationSchema), resendVerification);
router.post('/set-password', authLimiter, validate(setPasswordSchema), setPassword);
router.post('/logout', logout);
router.post('/mfa/setup', requireAuth, startMfaSetup);
router.post('/mfa/enable', requireAuth, validate(mfaEnableSchema), enableMfa);
router.post('/mfa/disable', requireAuth, validate(mfaDisableSchema), disableMfa);
router.post('/mfa/recovery-codes', requireAuth, validate(mfaDisableSchema), regenerateRecoveryCodes);

export default router;
