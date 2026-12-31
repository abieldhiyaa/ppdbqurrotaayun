export const MAX_DOC_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB

export const PHOTO_ACCEPT_ATTR = '.jpg,.jpeg,.png,image/jpeg,image/png';
export const DOC_ACCEPT_ATTR = '.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png';

const PHOTO_MIME_TYPES = new Set(['image/jpeg', 'image/png']);
const PHOTO_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png']);

const DOC_MIME_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png']);
const DOC_EXTENSIONS = new Set(['.pdf', '.jpg', '.jpeg', '.png']);

function getFileExtension(fileName = '') {
  const idx = fileName.lastIndexOf('.');
  return idx >= 0 ? fileName.slice(idx).toLowerCase() : '';
}

/**
 * Validasi tipe dan ukuran berkas sebelum dikirim.
 * Mengembalikan pesan error (string) jika tidak valid, atau '' jika valid.
 */
export function validateDocumentFile(file, docKey) {
  if (!file) return '';

  const ext = getFileExtension(file.name);
  const mime = (file.type || '').toLowerCase();

  if (docKey === 'foto') {
    const validType = PHOTO_MIME_TYPES.has(mime) || (!mime && PHOTO_EXTENSIONS.has(ext));
    const validExt = PHOTO_EXTENSIONS.has(ext);
    if (!validType || !validExt) {
      return 'Pas foto anak harus berupa gambar berformat JPG atau PNG.';
    }
  } else {
    const validType = DOC_MIME_TYPES.has(mime) || (!mime && DOC_EXTENSIONS.has(ext));
    const validExt = DOC_EXTENSIONS.has(ext);
    if (!validType || !validExt) {
      return 'Format berkas harus PDF, JPG, atau PNG.';
    }
  }

  if (file.size > MAX_DOC_SIZE_BYTES) {
    return 'Ukuran berkas melebihi batas maksimal 2 MB.';
  }

  return '';
}

/**
 * Mengambil nama berkas dari berbagai format respons API / state lokal.
 */
export function getUploadedDocName(applicant, docKey) {
  if (!applicant || !docKey) return '';
  const fromFiles = applicant.files?.[docKey];
  if (typeof fromFiles === 'string' && fromFiles.trim()) return fromFiles.trim();
  if (fromFiles && typeof fromFiles === 'object' && fromFiles.name) return fromFiles.name;

  const fromDocDetails = applicant.docDetails?.[docKey];
  if (fromDocDetails && typeof fromDocDetails === 'object' && fromDocDetails.name) {
    return fromDocDetails.name;
  }

  const fromDocs = applicant.docs?.[docKey];
  if (fromDocs && typeof fromDocs === 'object' && fromDocs.name) {
    return fromDocs.name;
  }

  return '';
}

/**
 * Mengambil URL berkas yang bisa dirender (mis. `/uploads/...` atau URL penuh).
 */
export function getUploadedDocUrl(applicant, docKey) {
  if (!applicant || !docKey) return null;
  const candidate =
    applicant.docDetails?.[docKey]?.url ||
    (typeof applicant.docs === 'object' ? applicant.docs?.[docKey]?.url : null) ||
    (typeof applicant.files?.[docKey] === 'object' ? applicant.files?.[docKey]?.url : null);

  if (typeof candidate !== 'string' || !candidate.trim()) {
    return null;
  }
  return candidate.trim();
}
