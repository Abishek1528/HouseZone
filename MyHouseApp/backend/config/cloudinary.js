import { v2 as cloudinary } from 'cloudinary';
import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });

let lastSignature = '';

const getCloudinaryConfig = () => ({
  cloudName: (process.env.CLOUDINARY_CLOUD_NAME || '').trim(),
  apiKey: (process.env.CLOUDINARY_API_KEY || '').trim(),
  apiSecret: (process.env.CLOUDINARY_API_SECRET || '').trim(),
  cloudinaryUrl: (process.env.CLOUDINARY_URL || '').trim(),
});

export const getMissingCloudinaryVars = () => {
  const cfg = getCloudinaryConfig();
  if (cfg.cloudinaryUrl) return [];
  const missing = [];
  if (!cfg.cloudName) missing.push('CLOUDINARY_CLOUD_NAME');
  if (!cfg.apiKey) missing.push('CLOUDINARY_API_KEY');
  if (!cfg.apiSecret) missing.push('CLOUDINARY_API_SECRET');
  return missing;
};

export const isCloudinaryConfigured = () => getMissingCloudinaryVars().length === 0;

const ensureConfigured = () => {
  const missing = getMissingCloudinaryVars();
  if (missing.length > 0) {
    const err = new Error(`Cloudinary is not configured. Missing env vars: ${missing.join(', ')}`);
    err.statusCode = 503;
    throw err;
  }

  const cfg = getCloudinaryConfig();
  const signature = `${cfg.cloudName}|${cfg.apiKey}|${cfg.cloudinaryUrl}`;
  if (lastSignature !== signature) {
    if (cfg.cloudName && cfg.apiKey && cfg.apiSecret) {
      cloudinary.config({
        cloud_name: cfg.cloudName,
        api_key: cfg.apiKey,
        api_secret: cfg.apiSecret,
        secure: true,
      });
    } else {
      cloudinary.config({ secure: true });
    }
    lastSignature = signature;
  }
  return cloudinary;
};

const sanitizeSegment = (value, fallback = 'item') => {
  const cleaned = String(value ?? '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
  return cleaned || fallback;
};

export const buildCloudinaryPublicId = ({
  category = 'general',
  entityId = 'unknown',
  fieldName = '',
}) => {
  const safeCategory = sanitizeSegment(category, 'general').toLowerCase();
  const safeEntity = sanitizeSegment(entityId, 'unknown');
  const safeField = fieldName && fieldName !== 'images' ? `-${sanitizeSegment(fieldName)}` : '';
  const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
  return {
    folder: `housezone/${safeCategory}`,
    publicId: `${safeCategory}-${safeEntity}${safeField}-${uniqueSuffix}`,
  };
};

/**
 * Upload a single in-memory file buffer to Cloudinary and return its secure HTTPS URL.
 */
export const uploadBufferToCloudinary = async ({
  buffer,
  category = 'general',
  entityId = 'unknown',
  fieldName = '',
}) => {
  if (!buffer) {
    throw new Error('Cannot upload empty file buffer to Cloudinary');
  }
  const client = ensureConfigured();
  const { folder, publicId } = buildCloudinaryPublicId({ category, entityId, fieldName });

  return new Promise((resolve, reject) => {
    const stream = client.uploader.upload_stream(
      {
        folder,
        public_id: publicId,
        resource_type: 'image',
        overwrite: false,
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }
        if (!result?.secure_url) {
          return reject(new Error('Cloudinary upload did not return a secure_url'));
        }
        resolve({
          publicId: result.public_id,
          url: result.secure_url,
        });
      }
    );
    stream.end(buffer);
  });
};

/**
 * Upload multiple multer memory-storage files to Cloudinary in parallel.
 */
export const uploadFilesToCloudinary = async (files = [], { category = 'general', entityId = 'unknown' } = {}) => {
  if (!Array.isArray(files) || files.length === 0) {
    return [];
  }
  return Promise.all(
    files.map((file) =>
      uploadBufferToCloudinary({
        buffer: file.buffer,
        category,
        entityId,
        fieldName: file.fieldname,
      })
    )
  );
};

const extractPublicIdFromUrl = (urlOrId) => {
  const trimmed = String(urlOrId || '').trim();
  if (!trimmed) return null;
  if (!/^https?:\/\//i.test(trimmed)) return trimmed;
  const match = trimmed.match(/\/upload\/(?:v\d+\/)?(.+?)(?:\.[a-zA-Z0-9]+)?(?:\?.*)?$/);
  return match ? match[1] : null;
};

/**
 * Delete an image from Cloudinary by its public_id or secure URL.
 */
export const deleteFromCloudinary = async (urlOrPublicId) => {
  const publicId = extractPublicIdFromUrl(urlOrPublicId);
  if (!publicId) return null;
  const client = ensureConfigured();
  return client.uploader.destroy(publicId, { resource_type: 'image' });
};
