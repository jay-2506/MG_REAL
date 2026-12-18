const path = require('path');
const multer = require('multer');
const ApiError = require('../utils/ApiError');
const HTTP_STATUS = require('../constants/httpStatus');

const BLOCKED_EXT = new Set(['.svg', '.svgz', '.html', '.htm', '.js', '.exe', '.sh']);
const ALLOWED_MIME = new Set([
  'image/jpeg',
  'image/jpg',
  'image/pjpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
  'image/bmp',
  'image/x-ms-bmp',
  'image/tiff',
  'image/heic',
  'image/heif',
]);
const ALLOWED_EXT = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.avif',
  '.gif',
  '.bmp',
  '.tif',
  '.tiff',
  '.heic',
  '.heif',
]);
const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB per HD photo

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 15,
  },
  fileFilter(_req, file, cb) {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const mime = String(file.mimetype || '').toLowerCase();

    if (BLOCKED_EXT.has(ext) || mime === 'image/svg+xml') {
      return cb(
        new ApiError(
          HTTP_STATUS.BAD_REQUEST,
          'SVG or executable files cannot be uploaded. Use a raster photo format (JPG, PNG, WebP, AVIF, HEIC, BMP, TIFF, GIF).',
          'INVALID_FILE_TYPE'
        )
      );
    }

    const validMime = ALLOWED_MIME.has(mime) || mime.startsWith('image/');
    const validExt = !ext || ALLOWED_EXT.has(ext);
    if (!validMime || !validExt) {
      return cb(
        new ApiError(
          HTTP_STATUS.BAD_REQUEST,
          'Please upload a valid image file (JPG, PNG, WebP, AVIF, HEIC, BMP, TIFF, or GIF).',
          'INVALID_FILE_TYPE'
        )
      );
    }
    return cb(null, true);
  },
});

function detectImageTypeFromBuffer(buffer, originalExt = '') {
  if (!buffer || buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpg';
  // PNG: 89 50 4E 47
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'png';
  }
  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  // GIF: GIF87a / GIF89a
  const head6 = buffer.subarray(0, 6).toString('ascii');
  if (head6 === 'GIF87a' || head6 === 'GIF89a') return 'gif';
  // BMP: BM
  if (buffer[0] === 0x42 && buffer[1] === 0x4d) return 'bmp';
  // TIFF: II*\0 or MM\0*
  if (
    (buffer[0] === 0x49 && buffer[1] === 0x49 && buffer[2] === 0x2a && buffer[3] === 0x00) ||
    (buffer[0] === 0x4d && buffer[1] === 0x4d && buffer[2] === 0x00 && buffer[3] === 0x2a)
  ) {
    return 'tiff';
  }
  // ISO BMFF (AVIF / HEIC / HEIF): ....ftyp
  if (buffer.subarray(4, 8).toString('ascii') === 'ftyp') {
    const brand = buffer.subarray(8, 12).toString('ascii').toLowerCase();
    if (brand.startsWith('avif') || brand.startsWith('avis')) return 'avif';
    if (['heic', 'heix', 'hevc', 'hevx', 'mif1', 'msf1'].includes(brand)) return 'heic';
    if (originalExt === '.avif') return 'avif';
    return 'heic';
  }
  return null;
}

function verifyMagicBytes(req, _res, next) {
  const files = req.files || (req.file ? [req.file] : []);
  for (const file of files) {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const detected = detectImageTypeFromBuffer(file.buffer, ext);
    if (!detected) {
      return next(
        new ApiError(
          HTTP_STATUS.BAD_REQUEST,
          'Uploaded file does not match a valid image signature.',
          'INVALID_IMAGE_SIGNATURE'
        )
      );
    }
    file.detectedExtension = detected;
  }
  return next();
}

module.exports = { upload, verifyMagicBytes };
