import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadDir = path.join(__dirname, '../../uploads');

function hasCloudinaryConfig() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME?.trim() &&
      process.env.CLOUDINARY_API_KEY?.trim() &&
      process.env.CLOUDINARY_API_SECRET?.trim()
  );
}

const diskStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
  },
});

const memoryStorage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|webp|pdf/;
  const ext = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mime = allowedTypes.test(file.mimetype);

  if (ext && mime) {
    return cb(null, true);
  }
  cb(new Error('Format file tidak didukung. Harap unggah berkas PDF atau gambar (JPG, PNG, WEBP).'));
};

const upload = multer({
  storage: {
    _handleFile(req, file, cb) {
      const useMemory = hasCloudinaryConfig() || Boolean(process.env.VERCEL);
      const target = useMemory ? memoryStorage : diskStorage;
      target._handleFile(req, file, cb);
    },
    _removeFile(req, file, cb) {
      const useMemory = hasCloudinaryConfig() || Boolean(process.env.VERCEL);
      const target = useMemory ? memoryStorage : diskStorage;
      target._removeFile(req, file, cb);
    },
  },
  limits: { fileSize: 4 * 1024 * 1024 }, // Maks 4MB (aman untuk batas payload Vercel Serverless)
  fileFilter,
});

async function uploadToCloudinary(file) {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET.trim();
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
  if (!res.ok) {
    throw new Error(data?.error?.message || 'Gagal mengunggah berkas ke Cloudinary.');
  }

  return data.secure_url;
}

const router = express.Router();

router.post('/single', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Tidak ada berkas yang diunggah.' });
    }

    if (hasCloudinaryConfig() && req.file.buffer) {
      const cloudUrl = await uploadToCloudinary(req.file);
      return res.json({
        message: 'Berkas berhasil diunggah ke Cloudinary.',
        file: {
          fileName: req.file.originalname,
          savedName: req.file.originalname,
          fileUrl: cloudUrl,
          size: req.file.size,
          mimeType: req.file.mimetype,
          storage: 'cloudinary',
        },
      });
    }

    if (process.env.VERCEL) {
      return res.status(500).json({
        message:
          'Cloudinary belum dikonfigurasi di Vercel. Isi CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, dan CLOUDINARY_API_SECRET.',
      });
    }

    const fileUrl = `/uploads/${req.file.filename}`;
    return res.json({
      message: 'Berkas berhasil diunggah.',
      file: {
        fileName: req.file.originalname,
        savedName: req.file.filename,
        fileUrl,
        size: req.file.size,
        mimeType: req.file.mimetype,
        storage: 'local',
      },
    });
  } catch (error) {
    console.error('Error upload:', error);
    return res.status(500).json({ message: error.message || 'Gagal mengunggah berkas.' });
  }
});

export default router;
