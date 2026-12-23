// storageService.js - saves and reads uploaded image files.
// Uses authenticated Cloudinary storage when configured, with local UPLOAD_DIR storage as fallback.
// Keep provider details inside these storage functions.
import fs from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import config from '../config/env.js';
import { v2 as cloudinary } from 'cloudinary';
import { notFound } from '../utils/ApiError.js';

if (config.cloudinary) {
  cloudinary.config({
    cloud_name: config.cloudinary.cloudName,
    api_key: config.cloudinary.apiKey,
    api_secret: config.cloudinary.apiSecret,
    secure: true,
  });
}

// Keys look like "3f2c9a3e-....-....jpg". Checking this stops path tricks like "../../secret".
const KEY_PATTERN = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.(jpg|png|webp)$/;

export const isValidKey = (key) => typeof key === 'string' && KEY_PATTERN.test(key);
export const currentProvider = () => config.cloudinary ? 'cloudinary' : 'local';

const filePath = (key) => {
  if (!isValidKey(key)) throw new Error('Invalid storage key');
  return path.join(config.uploadDir, key);
};

// Saves the file and returns its new random key.
export async function save(buffer, ext) {
  const key = `${crypto.randomUUID()}.${ext}`;
  if (config.cloudinary) {
    await new Promise((resolve, reject) => {
      const upload = cloudinary.uploader.upload_stream(
        { public_id: cloudinaryId(key), resource_type: 'image', type: 'authenticated', format: ext, overwrite: false },
        (error, result) => (error ? reject(error) : resolve(result))
      );
      upload.end(buffer);
    });
    return key;
  }
  await fs.mkdir(config.uploadDir, { recursive: true });
  await fs.writeFile(filePath(key), buffer, { flag: 'wx' });
  return key;
}

export function stream(key, provider = currentProvider()) {
  if (provider === 'cloudinary' && config.cloudinary) {
    const ext = key.slice(key.lastIndexOf('.') + 1);
    const url = cloudinary.url(cloudinaryId(key), {
      type: 'authenticated', resource_type: 'image', format: ext, secure: true, sign_url: true,
    });
    return fetch(url).then(async (response) => {
      if (response.ok && response.body) return response.body;
      if (response.body) await response.body.cancel().catch(() => {});
      return localFallback(key);
    }).catch(() => localFallback(key));
  }
  return createReadStream(filePath(key));
}

async function localFallback(key) {
  // Keep images uploaded before the Cloudinary switch readable from UPLOAD_DIR.
  try {
    await fs.access(filePath(key));
    return createReadStream(filePath(key));
  } catch {
    throw notFound('Image not found');
  }
}

export async function exists(key, provider = currentProvider()) {
  if (provider === 'cloudinary') return Boolean(config.cloudinary);
  try {
    await fs.access(filePath(key));
    return true;
  } catch {
    return false;
  }
}

export async function remove(key, provider = currentProvider()) {
  if (provider === 'cloudinary' && config.cloudinary) {
    await cloudinary.uploader.destroy(cloudinaryId(key), { resource_type: 'image', type: 'authenticated', invalidate: true });
    await fs.rm(filePath(key), { force: true });
    return;
  }
  await fs.rm(filePath(key), { force: true });
}

function cloudinaryId(key) {
  if (!isValidKey(key)) throw new Error('Invalid storage key');
  return `campusfind/${key.slice(0, key.lastIndexOf('.'))}`;
}
