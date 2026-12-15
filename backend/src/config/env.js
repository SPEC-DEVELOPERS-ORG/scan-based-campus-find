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
  const corsOrigins = get('CORS_ORIGINS');
  const allowedEmailDomains = get('ALLOWED_EMAIL_DOMAINS');

  if (missing.length > 0) {
    console.error(
      `\nMissing environment variable(s): ${missing.join(', ')}\n` +
        'Copy backend/.env.example to backend/.env and fill in the values.\n'
    );
    process.exit(1);
  }

  const nodeEnv = (process.env.NODE_ENV || 'development').trim();
  const isProduction = nodeEnv === 'production';

  // A weak secret in production is dangerous, so stop the app.
  if (isProduction && (jwtSecret.length < 32 || jwtSecret.startsWith('change-me'))) {
    console.error('\nJWT_SECRET is too weak for production. Use a random text of 32+ characters.\n');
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
    // Base URL of the student website, used in email links. Defaults to the first CORS origin.
    clientUrl: (process.env.CLIENT_URL || '').trim().replace(/\/+$/, '') || parseList(corsOrigins)[0].replace(/\/+$/, ''),
    // Folder for uploaded images (local-disk storage, the real provider is still TBD).
    uploadDir: isTest
      ? path.join(os.tmpdir(), `campusfind-test-uploads-${process.pid}`)
      : path.resolve(process.cwd(), (process.env.UPLOAD_DIR || 'uploads').trim()),
    mongoUri,
    jwtSecret,
    // Remove a trailing "/" so "http://localhost:5173/" matches "http://localhost:5173".
    corsOrigins: parseList(corsOrigins).map((origin) => origin.replace(/\/+$/, '')),
    // "@Example.edu" -> "example.edu"
    allowedEmailDomains: parseList(allowedEmailDomains).map((d) => d.replace(/^@/, '').toLowerCase()),
  };
}

const config = Object.freeze(readEnv());

export default config;
