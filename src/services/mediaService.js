const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { cloudinary, configureCloudinary } = require('../config/cloudinary');
const { env } = require('../config/env');
const ApiError = require('../utils/ApiError');
const HTTP_STATUS = require('../constants/httpStatus');

const LOCAL_UPLOAD_DIR = path.resolve(process.cwd(), 'uploads', 'properties');

function isPrivateOrLocalHost(hostname) {
  const host = String(hostname || '').toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return true;
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local')) return true;
  if (host === '::1' || host.startsWith('fe80:') || host.startsWith('fc') || host.startsWith('fd')) {
    return true;
  }

  // IPv4 private, loopback, link-local, and metadata ranges
  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [, a, b] = ipv4Match.map(Number);
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  }
  return false;
}

function validateExternalImageUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(String(rawUrl || '').trim());
  } catch {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid image URL provided.', 'INVALID_IMAGE_URL');
  }

  if (!['https:', 'http:'].includes(parsed.protocol)) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      'Image URLs must use http or https.',
      'INVALID_IMAGE_PROTOCOL'
    );
  }

  if (parsed.username || parsed.password || isPrivateOrLocalHost(parsed.hostname)) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      'External image URL host is not permitted.',
      'SSRF_BLOCKED'
    );
  }

  return parsed.toString();
}

async function uploadPropertyImageBuffer(file) {
  const cloudinaryReady = configureCloudinary();

  if (cloudinaryReady) {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: 'mg-realty/properties',
          resource_type: 'image',
          transformation: [
            { width: 2560, crop: 'limit', quality: 'auto:best', fetch_format: 'auto' },
          ],
        },
        (err, result) => {
          if (err) return reject(err);
          return resolve({
            url: result.secure_url,
            cloudinaryPublicId: result.public_id,
            width: result.width || null,
            height: result.height || null,
          });
        }
      );
      stream.end(file.buffer);
    });
  }

  if (env.NODE_ENV === 'production') {
    throw new ApiError(
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      'Cloudinary storage must be configured in production.',
      'MEDIA_STORAGE_UNCONFIGURED'
    );
  }

  // Local development storage when Cloudinary keys are not yet configured
  fs.mkdirSync(LOCAL_UPLOAD_DIR, { recursive: true });
  const ext = file.detectedExtension || 'jpg';
  const filename = `${crypto.randomBytes(16).toString('hex')}.${ext}`;
  const fullPath = path.join(LOCAL_UPLOAD_DIR, filename);
  await fs.promises.writeFile(fullPath, file.buffer);

  return {
    url: `/uploads/properties/${filename}`,
    cloudinaryPublicId: `local:${filename}`,
    width: null,
    height: null,
  };
}

async function deleteStoredImage(imageDoc) {
  if (!imageDoc || imageDoc.sourceType === 'link' || !imageDoc.cloudinaryPublicId) return;

  if (imageDoc.cloudinaryPublicId.startsWith('local:')) {
    const filename = imageDoc.cloudinaryPublicId.replace('local:', '');
    const safeName = path.basename(filename);
    const fullPath = path.join(LOCAL_UPLOAD_DIR, safeName);
    if (fs.existsSync(fullPath)) {
      await fs.promises.unlink(fullPath).catch(() => {});
    }
    return;
  }

  if (configureCloudinary()) {
    await cloudinary.uploader.destroy(imageDoc.cloudinaryPublicId).catch(() => {});
  }
}

module.exports = {
  validateExternalImageUrl,
  uploadPropertyImageBuffer,
  deleteStoredImage,
  LOCAL_UPLOAD_DIR,
};
