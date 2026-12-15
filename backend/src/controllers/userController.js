// userController.js - the signed-in user's own profile.
import { toSafeUser } from '../models/User.js';

export const getMe = (req, res) => {
  res.status(200).json({ data: toSafeUser(req.user) });
};
