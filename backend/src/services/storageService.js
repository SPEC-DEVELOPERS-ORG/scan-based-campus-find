// storageService.js - saves and reads uploaded image files.
// This version stores files on the local disk (folder UPLOAD_DIR, default backend/uploads).
// The real storage provider is still TBD. To switch later, keep these four functions
// (save, stream, exists, remove) and change only what is inside them.
import fs from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import config from '../config/env.js';

// Keys look like "3f2c9a3e-....-....jpg". Checking this stops path tricks like "../../secret".
const KEY_PATTERN = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.(jpg|png|webp)$/;

export const isValidKey = (key) => typeof key === 'string' && KEY_PATTERN.test(key);

const filePath = (key) => {
  if (!isValidKey(key)) throw new Error('Invalid storage key');
  return path.join(config.uploadDir, key);
};

// Saves the file and returns its new random key.
export async function save(buffer, ext) {
  await fs.mkdir(config.uploadDir, { recursive: true });
  const key = `${crypto.randomUUID()}.${ext}`;
  await fs.writeFile(filePath(key), buffer, { flag: 'wx' });
  return key;
}

export function stream(key) {
  return createReadStream(filePath(key));
}

export async function exists(key) {
  try {
    await fs.access(filePath(key));
    return true;
  } catch {
    return false;
  }
}

export async function remove(key) {
  await fs.rm(filePath(key), { force: true });
}
