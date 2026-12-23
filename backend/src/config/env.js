// env.js - reads and checks the environment variables (from backend/.env).
// Every other file imports `config` from here instead of using process.env.
import os from 'node:os';
import path from 'node:path';
import dotenv from 'dotenv';

// "quiet" hides dotenv's startup tip message.
dotenv.config({ quiet: true });

const isTest = process.env.NODE_ENV === 'test';

// Safe fake values used ONLY when running tests, so tests work without a .env file.
const TEST_DEFAULTS = {
  MONGO_URI: 'mongodb://localhost:27017/campusfind-test',
  JWT_SECRET: 'test-secret-only-for-automated-tests',
  CORS_ORIGINS: 'http://localhost:5173,http://localhost:5174',
  ALLOWED_EMAIL_DOMAINS: 'example.edu',
  EMAIL_VERIFICATION_REQUIRED: 'false',
  EMAIL_PROVIDER: 'console',
  FRONTEND_URL: 'http://localhost:5173',
};

// "a, b ,,c" -> ["a", "b", "c"]
export function parseList(value) {
  if (!value) return [];
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function readEnv() {
  const missing = [];

  const get = (name) => {
    let value = process.env[name];
    if ((value === undefined || value.trim() === '') && isTest) {
      value = TEST_DEFAULTS[name];
    }
    if (value === undefined || value.trim() === '') {
      missing.push(name);
      return '';
    }
    return value.trim();
  };

  const mongoUri = get('MONGO_URI');
  const jwtSecret = get('JWT_SECRET');
  const mfaEncryptionKey = (process.env.MFA_ENCRYPTION_KEY || '').trim();
  const publicApiUrl = (process.env.PUBLIC_API_URL || '').trim().replace(/\/+$/, '');
  const corsOrigins = get('CORS_ORIGINS');
  const allowedEmailDomains = get('ALLOWED_EMAIL_DOMAINS');
  const emailVerificationRaw = String(process.env.EMAIL_VERIFICATION_REQUIRED ?? (isTest ? TEST_DEFAULTS.EMAIL_VERIFICATION_REQUIRED : 'true')).trim().toLowerCase();
  const emailVerificationRequired = emailVerificationRaw !== 'false';
  const emailProvider = (process.env.EMAIL_PROVIDER || 'console').trim().toLowerCase();
  const frontendUrl = (process.env.FRONTEND_URL || process.env.CLIENT_URL || parseList(corsOrigins)[0] || 'http://localhost:5173').trim().replace(/\/+$/, '');
  const smtpHost = (process.env.SMTP_HOST || '').trim();
  const smtpPort = Number(process.env.SMTP_PORT || 587);
  const smtpUser = (process.env.SMTP_USER || '').trim();
  const smtpPass = process.env.SMTP_PASS || '';
  const emailFrom = (process.env.EMAIL_FROM || '').trim();
  const smtpSecureRaw = String(process.env.SMTP_SECURE ?? 'false').trim().toLowerCase();
  const smtpSecure = smtpSecureRaw === 'true';
  const resendApiKey = (process.env.RESEND_API_KEY || '').trim();
  const aiApiKey = (process.env.AI_API_KEY || '').trim();
  const aiModel = (process.env.AI_MODEL || '').trim();
  const aiTimeoutMs = Number(process.env.AI_TIMEOUT_MS || 5000);
  const aiDailyLimit = Number(process.env.AI_DAILY_LIMIT || 500);
  const aiApproveBelow = Number(process.env.AI_APPROVE_BELOW || 30);

  const cloudinaryCloudName = (process.env.CLOUDINARY_CLOUD_NAME || '').trim();
  const cloudinaryApiKey = (process.env.CLOUDINARY_API_KEY || '').trim();
  const cloudinaryApiSecret = (process.env.CLOUDINARY_API_SECRET || '').trim();
  const cloudinaryValues = [cloudinaryCloudName, cloudinaryApiKey, cloudinaryApiSecret];
  if (cloudinaryValues.some(Boolean) && !cloudinaryValues.every(Boolean)) {
    console.error('\nSet CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET together.\n');
    process.exit(1);
  }

  if (missing.length > 0) {
    console.error(
      `\nMissing environment variable(s): ${missing.join(', ')}\n` +
        'Copy backend/.env.example to backend/.env and fill in the values.\n'
    );
    process.exit(1);
  }

  const nodeEnv = (process.env.NODE_ENV || 'development').trim();
  const isProduction = nodeEnv === 'production';

  if (!['console', 'smtp', 'resend'].includes(emailProvider)) {
    console.error('\nEMAIL_PROVIDER must be console, smtp, or resend.\n');
    process.exit(1);
  }
  if (!['true', 'false'].includes(emailVerificationRaw)) {
    console.error('\nEMAIL_VERIFICATION_REQUIRED must be true or false.\n');
    process.exit(1);
  }
  if (emailProvider === 'smtp') {
    const smtpMissing = [['SMTP_HOST', smtpHost], ['SMTP_PORT', process.env.SMTP_PORT || '587'], ['SMTP_USER', smtpUser], ['SMTP_PASS', smtpPass], ['EMAIL_FROM', emailFrom]]
      .filter(([, value]) => !String(value).trim()).map(([name]) => name);
    if (smtpMissing.length) {
      console.error(`\nSMTP email requires: ${smtpMissing.join(', ')}.\n`);
      process.exit(1);
    }
  }
  if (!['true', 'false'].includes(smtpSecureRaw)) {
    console.error('\nSMTP_SECURE must be true or false.\n');
    process.exit(1);
  }
  if (emailProvider === 'resend' && (!resendApiKey || !emailFrom)) {
    console.error('\nResend email requires RESEND_API_KEY and EMAIL_FROM.\n');
    process.exit(1);
  }
  if (!Number.isInteger(smtpPort) || smtpPort < 1 || smtpPort > 65535
    || !Number.isFinite(aiTimeoutMs) || aiTimeoutMs <= 0
    || !Number.isInteger(aiDailyLimit) || aiDailyLimit < 0
    || !Number.isInteger(aiApproveBelow) || aiApproveBelow < 0 || aiApproveBelow > 100) {
    console.error('\nSMTP_PORT, AI_TIMEOUT_MS, AI_DAILY_LIMIT or AI_APPROVE_BELOW has an invalid value.\n');
    process.exit(1);
  }
  if (isProduction && (!/^https:\/\//i.test(frontendUrl) || emailProvider === 'console')) {
    console.error('\nProduction requires an HTTPS FRONTEND_URL and SMTP or Resend email delivery.\n');
    process.exit(1);
  }

  // A weak secret in production is dangerous, so stop the app.
  if (isProduction && (jwtSecret.length < 32 || jwtSecret.startsWith('change-me'))) {
    console.error('\nJWT_SECRET is too weak for production. Use a random text of 32+ characters.\n');
    process.exit(1);
  }
  if (isProduction && mfaEncryptionKey.length < 32) {
    console.error('\nMFA_ENCRYPTION_KEY must be a separate random value of at least 32 characters in production.\n');
    process.exit(1);
  }
  if (isProduction && (!publicApiUrl || !/^https:\/\//i.test(publicApiUrl))) {
    console.error('\nPUBLIC_API_URL must be the canonical https:// URL of this API in production.\n');
    process.exit(1);
  }

  return {
    nodeEnv,
    isProduction,
    isTest,
    port: Number(process.env.PORT) || 5000,
    // bcrypt cost: 12 is slow on purpose (safer). Tests use 4 to stay fast.
    bcryptRounds: isTest ? 4 : 12,
    // Login cookie / token lifetime
    tokenTtlSeconds: 2 * 60 * 60,
    // Base URL of the student website, used by existing app links.
    clientUrl: (process.env.CLIENT_URL || '').trim().replace(/\/+$/, '') || parseList(corsOrigins)[0].replace(/\/+$/, ''),
    frontendUrl,
    emailVerificationRequired,
    emailProvider,
    smtp: { host: smtpHost, port: smtpPort, user: smtpUser, pass: smtpPass, from: emailFrom, secure: smtpSecure },
    resendApiKey,
    emailFrom,
    aiApiKey,
    aiModel,
    aiTimeoutMs: Number.isFinite(aiTimeoutMs) && aiTimeoutMs > 0 ? aiTimeoutMs : 5000,
    aiDailyLimit: Number.isFinite(aiDailyLimit) && aiDailyLimit >= 0 ? aiDailyLimit : 500,
    aiApproveBelow: Number.isFinite(aiApproveBelow) ? aiApproveBelow : 30,
    // Folder for uploaded images (local-disk storage, the real provider is still TBD).
    uploadDir: isTest
      ? path.join(os.tmpdir(), `campusfind-test-uploads-${process.pid}`)
      : path.resolve(process.cwd(), (process.env.UPLOAD_DIR || 'uploads').trim()),
    mongoUri,
    jwtSecret,
    // In development only, derive MFA-at-rest encryption from the development JWT key.
    // Production must set an independent encryption key so JWT rotation does not erase MFA enrollment.
    mfaEncryptionKey: mfaEncryptionKey || jwtSecret,
    publicApiUrl,
    // Remove a trailing "/" so "http://localhost:5173/" matches "http://localhost:5173".
    corsOrigins: parseList(corsOrigins).map((origin) => origin.replace(/\/+$/, '')),
    // "@Example.edu" -> "example.edu"
    allowedEmailDomains: parseList(allowedEmailDomains).map((d) => d.replace(/^@/, '').toLowerCase()),
    cloudinary: !isTest && cloudinaryValues.every(Boolean)
      ? { cloudName: cloudinaryCloudName, apiKey: cloudinaryApiKey, apiSecret: cloudinaryApiSecret }
      : null,
  };
}

const config = Object.freeze(readEnv());

export default config;
