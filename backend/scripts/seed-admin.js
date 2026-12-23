// seed-admin.js - creates the FIRST administrator. Run once:  npm run seed:admin
// Uses ADMIN_EMAIL and ADMIN_PASSWORD from backend/.env. The password is never printed.
import bcrypt from 'bcrypt';
import config from '../src/config/env.js';
import { connectDb, disconnectDb } from '../src/config/db.js';
import User from '../src/models/User.js';

const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD || '';

async function main() {
  if (!email || !password) {
    console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env first.');
    process.exit(1);
  }
  if (password.length < 15 || password.length > 72 || Buffer.byteLength(password, 'utf8') > 72) {
    console.error('ADMIN_PASSWORD must be 15 to 72 characters and no more than 72 UTF-8 bytes.');
    process.exit(1);
  }

  await connectDb();
  try {
    const existing = await User.findOne({ universityEmail: email });
    if (existing) {
      console.error(`A user with the email ${email} already exists. Nothing was changed.`);
      process.exitCode = 1;
      return;
    }
    const passwordHash = await bcrypt.hash(password, config.bcryptRounds);
    await User.create({
      universityEmail: email,
      passwordHash,
      role: 'ADMIN',
      accountStatus: 'ACTIVE',
      displayName: 'Administrator',
    });
    console.log(`Admin created: ${email}`);
  } finally {
    await disconnectDb();
  }
}

main().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
