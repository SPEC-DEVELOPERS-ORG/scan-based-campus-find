import config from '../../config/env.js';
import { registerUser, loginUser } from '../../services/authService.js';
import { userRepository } from './users.js';
import { accountRiskUseCases } from './accountRisk.js';
import { sendEmail, verificationEmail } from '../../services/emailService.js';
import { logSecurityEvent } from '../../services/securityLogService.js';

const dependencies = { config, userRepository, accountRiskUseCases, sendEmail, verificationEmail, logSecurityEvent };
export const authUseCases = Object.freeze({
  registerUser: (data, req) => registerUser(data, req, dependencies),
  loginUser: (data, req) => loginUser(data, req, dependencies),
});
