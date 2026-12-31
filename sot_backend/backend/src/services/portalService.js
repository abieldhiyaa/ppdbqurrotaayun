import * as portalRepository from '../repositories/portalRepository.js';
import { AppError } from '../utils/appError.js';
import { isNonEmptyString } from '../utils/validators.js';

/**
 * Retrieves public school profile, PPDB homepage announcement, and required document types.
 */
export async function getPublicPortalData() {
  const [schoolProfile, announcement, requiredDocs] = await Promise.all([
    portalRepository.getSchoolProfile(),
    portalRepository.getPpdbAnnouncement(),
    portalRepository.getRequiredDocumentTypes(),
  ]);

  return {
    schoolProfile,
    announcement,
    requiredDocs,
  };
}

/**
 * Checks a candidate's registration status publicly by registration ID or child's name.
 */
export async function checkPublicRegistrationStatus(query) {
  if (!isNonEmptyString(query, 1)) {
    throw new AppError(
      'Masukkan nomor registrasi atau nama calon peserta didik.',
      400,
      'VALIDATION_ERROR',
      [{ field: 'q', message: 'Parameter pencarian q wajib diisi.' }],
    );
  }

  const applicant = await portalRepository.findPublicStatusByQuery(query);
  if (!applicant) {
    throw new AppError(
      'Data pendaftaran tidak ditemukan. Periksa kembali nomor registrasi atau nama anak.',
      404,
      'APPLICANT_NOT_FOUND',
    );
  }

  return applicant;
}

/**
 * Retrieves selection announcement settings, accepted applicants (when published), and optional search result.
 */
export async function getPublicAnnouncements(query = '') {
  const announcementSettings = await portalRepository.getAnnouncementSettings();
  if (!announcementSettings || !announcementSettings.isPublished) {
    return {
      announcementSettings: announcementSettings || { isPublished: false },
      acceptedApplicants: [],
      searchResult: null,
    };
  }

  const trimmedQuery = typeof query === 'string' ? query.trim() : '';
  const [acceptedApplicants, searchResult] = await Promise.all([
    portalRepository.findAcceptedApplicants(),
    trimmedQuery
      ? portalRepository.findAnnouncementSearchByQuery(trimmedQuery)
      : Promise.resolve(null),
  ]);

  return {
    announcementSettings,
    acceptedApplicants,
    searchResult,
  };
}

/**
 * Updates the homepage PPDB announcement info, full landing page content, and optional school profile.
 */
export async function updatePpdbInfo({
  title,
  period,
  quota,
  quotaLimit,
  description,
  landingContent,
  schoolProfile: schoolProfileInput,
}) {
  const existing = await portalRepository.getPpdbAnnouncement();
  const details = [];

  const nextTitle = title !== undefined ? (isNonEmptyString(title) ? title.trim() : null) : existing?.title;
  if (!nextTitle) {
    details.push({ field: 'title', message: 'Judul informasi PPDB wajib diisi.' });
  }

  const nextPeriod = period !== undefined ? (isNonEmptyString(period) ? period.trim() : null) : existing?.period;
  if (!nextPeriod) {
    details.push({ field: 'period', message: 'Periode pendaftaran wajib diisi.' });
  }

  const nextQuota = quota !== undefined ? (isNonEmptyString(quota) ? quota.trim() : null) : existing?.quota;
  if (!nextQuota) {
    details.push({ field: 'quota', message: 'Teks kuota peserta didik wajib diisi.' });
  }

  const nextDescription =
    description !== undefined
      ? isNonEmptyString(description)
        ? description.trim()
        : null
      : existing?.description;
  if (!nextDescription) {
    details.push({ field: 'description', message: 'Deskripsi informasi PPDB wajib diisi.' });
  }

  let nextQuotaLimit = existing?.quotaLimit ?? 60;
  if (quotaLimit !== undefined && quotaLimit !== null && quotaLimit !== '') {
    const parsed = Number(quotaLimit);
    if (!Number.isInteger(parsed) || parsed < 1) {
      details.push({
        field: 'quotaLimit',
        message: 'Batas kuota harus berupa bilangan bulat positif.',
      });
    } else {
      nextQuotaLimit = parsed;
    }
  }

  let nextLandingContent = existing?.landingContent || null;
  if (landingContent !== undefined) {
    if (landingContent === null) {
      nextLandingContent = null;
    } else if (typeof landingContent !== 'object' || Array.isArray(landingContent)) {
      details.push({
        field: 'landingContent',
        message: 'Konten landing page harus berupa objek JSON.',
      });
    } else {
      nextLandingContent = {
        ...(existing?.landingContent || {}),
        ...landingContent,
      };
    }
  }

  let nextSchoolProfile = null;
  if (schoolProfileInput !== undefined && schoolProfileInput !== null) {
    if (typeof schoolProfileInput !== 'object' || Array.isArray(schoolProfileInput)) {
      details.push({
        field: 'schoolProfile',
        message: 'Data profil sekolah harus berupa objek.',
      });
    } else {
      const existingSchool = await portalRepository.getSchoolProfile();
      const pick = (key, fallback = '') =>
        schoolProfileInput[key] !== undefined && isNonEmptyString(String(schoolProfileInput[key]))
          ? String(schoolProfileInput[key]).trim()
          : existingSchool?.[key] || fallback;

      nextSchoolProfile = {
        foundation: pick('foundation', 'YAYASAN BIRU MADANI'),
        name: pick('name', "SPS QURROTA A'YUN"),
        address: pick('address'),
        operationalLicense: pick('operationalLicense'),
        npsn: pick('npsn'),
        email: pick('email'),
        phone: pick('phone', '0895401588510'),
        city: pick('city', 'Kota Bogor'),
      };
    }
  }

  if (details.length > 0) {
    throw new AppError('Data informasi PPDB tidak valid.', 400, 'VALIDATION_ERROR', details);
  }

  const updatedAnnouncement = await portalRepository.updatePpdbAnnouncement({
    title: nextTitle,
    period: nextPeriod,
    quota: nextQuota,
    quotaLimit: nextQuotaLimit,
    description: nextDescription,
    landingContent: nextLandingContent,
  });

  const updatedSchool = nextSchoolProfile
    ? await portalRepository.updateSchoolProfile(nextSchoolProfile)
    : await portalRepository.getSchoolProfile();

  return {
    ...updatedAnnouncement,
    schoolProfile: updatedSchool,
  };
}

/**
 * Updates selection announcement & re-registration schedule settings.
 */
export async function updateAnnouncementSettings(body) {
  const existing = await portalRepository.getAnnouncementSettings();
  const details = [];

  const fields = [
    ['title', 'Judul pengumuman'],
    ['announcementDate', 'Tanggal pengumuman'],
    ['reRegistrationPeriod', 'Periode daftar ulang'],
    ['reRegistrationPlace', 'Lokasi daftar ulang'],
    ['contactPerson', 'Narahubung'],
  ];

  const merged = {};
  for (const [key, label] of fields) {
    if (body[key] !== undefined) {
      if (!isNonEmptyString(body[key])) {
        details.push({ field: key, message: `${label} tidak boleh kosong.` });
      } else {
        merged[key] = body[key].trim();
      }
    } else {
      merged[key] = existing?.[key] || '';
    }
  }

  if (details.length > 0) {
    throw new AppError(
      'Data pengaturan pengumuman tidak valid.',
      400,
      'VALIDATION_ERROR',
      details,
    );
  }

  return portalRepository.updateAnnouncementSettings(merged);
}

/**
 * Sets or toggles the public visibility of the selection announcement.
 */
export async function toggleAnnouncementPublish(body = {}) {
  let nextPublished;
  if (body.isPublished !== undefined) {
    if (typeof body.isPublished !== 'boolean') {
      throw new AppError(
        'Nilai isPublished harus berupa boolean (true/false).',
        400,
        'VALIDATION_ERROR',
        [{ field: 'isPublished' }],
      );
    }
    nextPublished = body.isPublished;
  } else {
    const current = await portalRepository.getAnnouncementPublishState();
    nextPublished = !current.isPublished;
  }

  return portalRepository.updateAnnouncementPublishState(nextPublished);
}
