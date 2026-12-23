import config from '../../config/env.js';
import { resendVerificationEmail, verifyEmail, createAdminStudent, reissuePasswordSetup, setPasswordWithToken } from '../../services/accountVerificationService.js';
import { userRepository } from './users.js';
import { accountRiskUseCases } from './accountRisk.js';
import { verificationUseCases } from './verification.js';
import { auditUseCases } from './audit.js';
import { sendEmail, accountApprovedEmail, setPasswordEmail, verificationEmail } from '../../services/emailService.js';
import { logSecurityEvent } from '../../services/securityLogService.js';

const dependencies = { config, userRepository, accountRiskUseCases, verificationUseCases, auditUseCases, sendEmail, accountApprovedEmail, setPasswordEmail, verificationEmail, logSecurityEvent };
export const accountVerificationUseCases = Object.freeze({
  resendVerificationEmail: (email, req) => resendVerificationEmail(email, req, dependencies),
  verifyEmail: (token, req) => verifyEmail(token, req, dependencies),
  createAdminStudent: (data, admin, req) => createAdminStudent(data, admin, req, dependencies),
  reissuePasswordSetup: (id, admin, req) => reissuePasswordSetup(id, admin, req, dependencies),
  setPasswordWithToken: (token, password) => setPasswordWithToken(token, password, dependencies),
});
