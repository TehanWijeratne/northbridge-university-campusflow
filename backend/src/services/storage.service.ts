import { v2 as cloudinary, type UploadApiResponse } from 'cloudinary';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { cloudinaryEnabled, env } from '../config/env';
import type { FileRef } from '../models/common';
import { ApiError } from '../utils/ApiError';
import { redact } from '../utils/redact';

/**
 * Image handling pipeline:
 *   mobile app --(multipart/form-data)--> Multer (memory) --> this service --> Cloudinary
 *   --> { url, publicId } saved on the document --> url returned to the app.
 *
 * Cloudinary is used whenever credentials are configured (required for deployment because
 * Render's disk is wiped on every redeploy). Without credentials we fall back to the
 * local ./uploads folder so the project still runs on a development machine.
 */
// backend/uploads, independent of the directory the server was started from.
export const UPLOAD_DIR = path.resolve(__dirname, '..', '..', 'uploads');

if (cloudinaryEnabled) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  });
}

export async function uploadImage(file: Express.Multer.File, folder: string): Promise<FileRef> {
  if (!cloudinaryEnabled) return saveLocally(file, folder);
  try {
    return await uploadToCloudinary(file, folder);
  } catch (err) {
    // Never leak Cloudinary internals to the client; log a redacted reason for the operator.
    console.error('[upload] Cloudinary upload failed:', redact(err));
    throw new ApiError(502, 'Image upload failed. Please try again in a moment.');
  }
}

/** Streams the in-memory Multer buffer straight to Cloudinary (no temp files on disk). */
async function uploadToCloudinary(file: Express.Multer.File, folder: string): Promise<FileRef> {
  const result = await new Promise<UploadApiResponse>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: `campusflow/${folder}`, resource_type: 'image', transformation: [{ width: 1600, crop: 'limit' }] },
      (err, res) => (err || !res ? reject(err ?? new Error('Upload failed')) : resolve(res)),
    );
    stream.end(file.buffer);
  });
  return { url: result.secure_url, publicId: result.public_id };
}

/**
 * Copies an image from a public URL into Cloudinary (Cloudinary fetches it server-side).
 * Used by the demo-content script. A fixed publicId makes it idempotent: re-running reuses the asset.
 * Returns null when Cloudinary isn't configured, so callers can fall back to the original URL.
 */
export async function uploadImageFromUrl(sourceUrl: string, folder: string, publicId: string): Promise<FileRef | null> {
  if (!cloudinaryEnabled) return null;
  const result = await cloudinary.uploader.upload(sourceUrl, {
    folder: `campusflow/${folder}`,
    public_id: publicId,
    overwrite: false,
    resource_type: 'image',
    transformation: [{ width: 1600, crop: 'limit' }],
  });
  return { url: result.secure_url, publicId: result.public_id };
}

/** Local fallback (development only - Render's disk is wiped on every deploy). */
async function saveLocally(file: Express.Multer.File, folder: string): Promise<FileRef> {
  // The extension comes from the validated MIME type, never the uploader's filename, so a file
  // named "page.html" can't end up being served as HTML.
  const ext = IMAGE_EXTENSIONS[file.mimetype];
  if (!ext) throw ApiError.badRequest('Only JPEG, PNG, WEBP or HEIC images are allowed');
  const name = `${folder}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`;
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOAD_DIR, name), file.buffer);
  return { url: `${env.publicBaseUrl}/uploads/${name}`, publicId: `local:${name}` };
}

export async function deleteImage(ref?: FileRef | null): Promise<void> {
  if (!ref?.publicId || ref.publicId.startsWith('seed:')) return; // seed images are external
  try {
    if (ref.publicId.startsWith('local:')) {
      await fs.unlink(path.join(UPLOAD_DIR, path.basename(ref.publicId.slice(6))));
    } else if (cloudinaryEnabled) {
      await cloudinary.uploader.destroy(ref.publicId);
    }
  } catch {
    // Deleting an old image must never break the main request.
  }
}

/** Allowed upload MIME types and the only extensions local storage will write. */
export const IMAGE_EXTENSIONS: Readonly<Record<string, string>> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/heic': '.heic',
  'image/heif': '.heif',
};
