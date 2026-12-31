import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import env from '../config/env.js';
import { AppError } from '../utils/appError.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const UPLOADS_DIR = path.resolve(__dirname, '../../uploads');

const MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png']);
const ALLOWED_EXTENSIONS = new Set(['.pdf', '.jpg', '.jpeg', '.png']);
const PHOTO_MIME_TYPES = new Set(['image/jpeg', 'image/png']);
const PHOTO_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png']);

const diskStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ALLOWED_EXTENSIONS.has(ext) ? ext : '';
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${file.fieldname}-${uniqueSuffix}${safeExt}`);
  },
});

const memoryStorage = multer.memoryStorage();

function shouldUseMemoryStorage() {
  return env.cloudinary.enabled || Boolean(process.env.VERCEL);
}

const dynamicStorage = {
  _handleFile(req, file, cb) {
    const target = shouldUseMemoryStorage() ? memoryStorage : diskStorage;
    target._handleFile(req, file, cb);
  },
  _removeFile(req, file, cb) {
    const target = shouldUseMemoryStorage() ? memoryStorage : diskStorage;
    target._removeFile(req, file, cb);
  },
};

function fileFilter(_req, file, cb) {
  const ext = path.extname(file.originalname || '').toLowerCase();
  if (file.fieldname === 'foto') {
    if (!PHOTO_MIME_TYPES.has(file.mimetype) || !PHOTO_EXTENSIONS.has(ext)) {
      return cb(
        new AppError(
          'Format pas foto anak tidak valid. Hanya JPG atau PNG yang diperbolehkan.',
          400,
          'INVALID_FILE_TYPE',
          [{ field: file.fieldname }],
        ),
      );
    }
    return cb(null, true);
  }
  if (!ALLOWED_MIME_TYPES.has(file.mimetype) || !ALLOWED_EXTENSIONS.has(ext)) {
    return cb(
      new AppError(
        `Format berkas ${file.fieldname} tidak valid. Hanya PDF, JPG, atau PNG yang diperbolehkan.`,
        400,
        'INVALID_FILE_TYPE',
        [{ field: file.fieldname }],
      ),
    );
  }
  return cb(null, true);
}

const upload = multer({
  storage: dynamicStorage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
  },
});

const uploadFields = upload.fields([
  { name: 'akta', maxCount: 1 },
  { name: 'kk', maxCount: 1 },
  { name: 'foto', maxCount: 1 },
]);

async function uploadBufferToCloudinary(file) {
  const { cloudName, apiKey, apiSecret } = env.cloudinary;
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = 'ppdb-qurrota-ayun';
  const paramsToSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto.createHash('sha1').update(paramsToSign).digest('hex');

  const formData = new FormData();
  const blob = new Blob([file.buffer], { type: file.mimetype });
  formData.append('file', blob, file.originalname);
  formData.append('api_key', apiKey);
  formData.append('timestamp', String(timestamp));
  formData.append('folder', folder);
  formData.append('signature', signature);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`, {
    method: 'POST',
    body: formData,
  });

  const data = await res.json();
  if (!res.ok || !data?.secure_url) {
    throw new AppError(
      data?.error?.message || `Gagal mengunggah berkas ${file.fieldname} ke Cloudinary.`,
      502,
      'CLOUDINARY_UPLOAD_FAILED',
      [{ field: file.fieldname }],
    );
  }

  return data.secure_url;
}

/**
 * Multer middleware accepting optional/required applicant requirement documents (akta, kk, foto).
 * Uploads to Cloudinary when configured (required on Vercel), or saves to local disk in development.
 */
export function uploadApplicantDocuments(req, res, next) {
  uploadFields(req, res, async (err) => {
    if (err) {
      return next(err);
    }

    const files = Object.values(req.files || {}).flat().filter(Boolean);
    if (files.length === 0) {
      return next();
    }

    if (env.cloudinary.enabled) {
      try {
        await Promise.all(
          files.map(async (file) => {
            if (file.buffer) {
              file.cloudUrl = await uploadBufferToCloudinary(file);
            }
          }),
        );
        return next();
      } catch (uploadError) {
        return next(uploadError);
      }
    }

    if (process.env.VERCEL) {
      return next(
        new AppError(
          'Cloudinary belum dikonfigurasi di Vercel. Isi CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, dan CLOUDINARY_API_SECRET.',
          500,
          'CLOUDINARY_NOT_CONFIGURED',
        ),
      );
    }

    return next();
  });
}
