import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';

function parsePositiveInt(value, fallback, fieldName) {
  const raw = value === undefined || value === '' ? fallback : value;
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed <= 0 || parsed > 65535) {
    throw new Error(`Konfigurasi ${fieldName} tidak valid: "${value}".`);
  }
  return parsed;
}

function resolveRequiredString(envKey, devFallback) {
  const raw = process.env[envKey];
  if (raw !== undefined && raw.trim() !== '') {
    return raw.trim();
  }
  if (!isProduction && devFallback) {
    return devFallback;
  }
  throw new Error(`Variabel lingkungan wajib ${envKey} belum diatur.`);
}

function resolveCorsOrigin(rawOrigin) {
  const value = (rawOrigin || 'http://localhost:5173').trim();
  if (value.includes(',')) {
    return value
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean);
  }
  return value;
}

const port = parsePositiveInt(process.env.PORT, 5000, 'PORT');
const dbHost = resolveRequiredString('DB_HOST', '127.0.0.1');
const dbPort = parsePositiveInt(process.env.DB_PORT, 3306, 'DB_PORT');
const dbUser = resolveRequiredString('DB_USER', 'root');
const dbName = resolveRequiredString('DB_NAME', 'ppdb_qurrota_ayun');
const dbSsl = (process.env.DB_SSL || '').trim().toLowerCase() === 'true';
const dbSslRejectUnauthorized =
  (process.env.DB_SSL_REJECT_UNAUTHORIZED || 'true').trim().toLowerCase() !== 'false';
const jwtSecret = resolveRequiredString(
  'JWT_SECRET',
  'dev_secret_ppdb_qurrota_ayun_minimal_32_karakter',
);
const cloudinaryCloudName = (process.env.CLOUDINARY_CLOUD_NAME || '').trim();
const cloudinaryApiKey = (process.env.CLOUDINARY_API_KEY || '').trim();
const cloudinaryApiSecret = (process.env.CLOUDINARY_API_SECRET || '').trim();
const fonnteToken = (process.env.FONNTE_TOKEN || '').trim();
const fonnteApiUrl = (process.env.FONNTE_API_URL || 'https://api.fonnte.com')
  .trim()
  .replace(/\/+$/, '');
const fonnteEnabledRaw = (process.env.FONNTE_ENABLED || '').trim().toLowerCase();
const fonnteEnabled =
  fonnteEnabledRaw === '' ? Boolean(fonnteToken) : fonnteEnabledRaw === 'true';

if (isProduction && jwtSecret.length < 32) {
  throw new Error('Variabel JWT_SECRET pada mode produksi minimal harus 32 karakter.');
}

export const env = Object.freeze({
  nodeEnv,
  isProduction,
  port,
  corsOrigin: resolveCorsOrigin(process.env.CORS_ORIGIN),
  db: Object.freeze({
    host: dbHost,
    port: dbPort,
    user: dbUser,
    password: process.env.DB_PASSWORD ?? '',
    database: dbName,
    ssl: dbSsl,
    sslRejectUnauthorized: dbSslRejectUnauthorized,
  }),
  cloudinary: Object.freeze({
    cloudName: cloudinaryCloudName,
    apiKey: cloudinaryApiKey,
    apiSecret: cloudinaryApiSecret,
    enabled: Boolean(cloudinaryCloudName && cloudinaryApiKey && cloudinaryApiSecret),
  }),
  jwt: Object.freeze({
    secret: jwtSecret,
    expiresIn: (process.env.JWT_EXPIRES_IN || '1d').trim(),
  }),
  fonnte: Object.freeze({
    enabled: fonnteEnabled && Boolean(fonnteToken),
    apiUrl: fonnteApiUrl,
    token: fonnteToken,
  }),
});

export default env;
