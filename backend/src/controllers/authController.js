// authController.js - handles register, login, logout.
import { toSafeUser } from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  registerUser,
  loginUser,
  createToken,
  setAuthCookie,
  clearAuthCookie,
} from '../services/authService.js';

export const register = asyncHandler(async (req, res) => {
  const user = await registerUser(req.valid.body);
  res.status(201).json({ data: toSafeUser(user), message: 'Registration successful' });
});

export const login = asyncHandler(async (req, res) => {
  const user = await loginUser(req.valid.body);
  setAuthCookie(res, createToken(user));
  res.status(200).json({ data: toSafeUser(user) });
});

export const logout = (req, res) => {
  clearAuthCookie(res);
  res.status(204).end();
};
