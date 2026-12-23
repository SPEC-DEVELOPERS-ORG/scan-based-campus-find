// authController.js - handles register, login, logout.
import { toSafeUser } from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  createToken,
  setAuthCookie,
  clearAuthCookie,
} from '../services/authService.js';
import { authUseCases } from '../infrastructure/composition/auth.js';
import { logSecurityEvent } from '../services/securityLogService.js';
import { accountVerificationUseCases } from '../infrastructure/composition/accountVerification.js';

export const register = asyncHandler(async (req, res) => {
  const user = await authUseCases.registerUser(req.valid.body, req);
  res.status(201).json({ data: toSafeUser(user), message: 'Registration successful' });
});

export const verifyEmailAddress = asyncHandler(async (req, res) => {
  const data = await accountVerificationUseCases.verifyEmail(req.valid.body.token, req);
  res.status(200).json({ data });
});

export const resendVerification = asyncHandler(async (req, res) => {
  await accountVerificationUseCases.resendVerificationEmail(req.valid.body.universityEmail, req);
  res.status(200).json({ data: { message: 'If this account needs verification, a new email was sent' } });
});

export const setPassword = asyncHandler(async (req, res) => {
  const user = await accountVerificationUseCases.setPasswordWithToken(req.valid.body.token, req.valid.body.password);
  res.status(200).json({ data: user });
});

export const login = asyncHandler(async (req, res) => {
  const user = await authUseCases.loginUser(req.valid.body, req);
  logSecurityEvent('auth.login.success', req, { userId: String(user._id) });
  setAuthCookie(res, createToken(user));
  res.status(200).json({ data: toSafeUser(user) });
});

export const logout = (req, res) => {
  clearAuthCookie(res);
  res.status(204).end();
};
