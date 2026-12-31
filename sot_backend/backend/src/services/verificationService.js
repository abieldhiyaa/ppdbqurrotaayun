import { withTransaction } from '../config/db.js';
import * as applicantRepository from '../repositories/applicantRepository.js';
import * as portalRepository from '../repositories/portalRepository.js';
import * as verificationRepository from '../repositories/verificationRepository.js';
import * as whatsappService from './whatsappService.js';
import { AppError } from '../utils/appError.js';

const VALID_STATUSES = new Set([
  'Menunggu verifikasi',
  'Perlu perbaikan',
  'Diterima',
  'Ditolak',
]);
const REQUIRED_DOC_KEYS = ['akta', 'kk', 'foto'];

/**
 * Verifies document checklist items, updates application status & note, and records an audit log atomically.
 */
export async function verifyApplicant(
  applicantId,
  actorUserId,
  { status, verificationNote, docChecks, sendWa },
) {
  const details = [];
  if (!VALID_STATUSES.has(status)) {
    details.push({
      field: 'status',
      message:
        "Status harus salah satu dari: 'Menunggu verifikasi', 'Perlu perbaikan', 'Diterima', atau 'Ditolak'.",
    });
  }

  if (
    verificationNote !== undefined &&
    verificationNote !== null &&
    typeof verificationNote !== 'string'
  ) {
    details.push({
      field: 'verificationNote',
      message: 'Catatan verifikator harus berupa teks.',
    });
  }

  if (docChecks !== undefined) {
    if (typeof docChecks !== 'object' || Array.isArray(docChecks) || docChecks === null) {
      details.push({
        field: 'docChecks',
        message: 'Checklist dokumen harus berupa objek.',
      });
    } else {
      for (const key of REQUIRED_DOC_KEYS) {
        if (docChecks[key] !== undefined && typeof docChecks[key] !== 'boolean') {
          details.push({
            field: `docChecks.${key}`,
            message: `Checklist ${key} harus bernilai boolean.`,
          });
        }
      }
    }
  }

  if (sendWa !== undefined && typeof sendWa !== 'boolean') {
    details.push({
      field: 'sendWa',
      message: 'Parameter sendWa harus bernilai boolean (true/false).',
    });
  }

  if (details.length > 0) {
    throw new AppError('Data verifikasi tidak valid.', 400, 'VALIDATION_ERROR', details);
  }

  const shouldSendWa = sendWa === undefined ? true : sendWa;

  const trimmedNote =
    verificationNote === undefined
      ? undefined
      : verificationNote === null || verificationNote.trim() === ''
        ? null
        : verificationNote.trim();

  let notificationTarget = null;
  const result = await withTransaction(async (connection) => {
    const existing = await applicantRepository.findApplicantVerificationStateForUpdate(
      applicantId,
      connection,
    );
    if (!existing) {
      throw new AppError(
        `Data pendaftar dengan ID ${applicantId} tidak ditemukan.`,
        404,
        'APPLICANT_NOT_FOUND',
      );
    }

    const existingDocs = await applicantRepository.findApplicantDocumentChecklist(
      applicantId,
      connection,
    );
    const docStatusMap = new Map(
      existingDocs.map((doc) => [doc.doc_key, Boolean(doc.is_valid_checked)]),
    );

    if (docChecks) {
      for (const key of REQUIRED_DOC_KEYS) {
        if (typeof docChecks[key] === 'boolean' && docStatusMap.has(key)) {
          await applicantRepository.updateDocumentCheckedStatus(
            applicantId,
            key,
            docChecks[key],
            connection,
          );
          docStatusMap.set(key, docChecks[key]);
        }
      }
    }

    let docsStatus;
    if (docChecks) {
      const allPresentAndChecked = REQUIRED_DOC_KEYS.every(
        (key) => docStatusMap.has(key) && docStatusMap.get(key) === true,
      );
      docsStatus = allPresentAndChecked ? 'Lengkap' : 'Belum lengkap';
    } else {
      const allPresent = REQUIRED_DOC_KEYS.every((key) => docStatusMap.has(key));
      docsStatus = allPresent ? 'Lengkap' : existing.docs_status;
    }

    const finalNote =
      trimmedNote !== undefined ? trimmedNote : existing.verification_note ?? null;

    await applicantRepository.updateApplicantVerification(
      applicantId,
      {
        status,
        docsStatus,
        verificationNote: finalNote,
      },
      connection,
    );

    await verificationRepository.insertVerificationLog(
      {
        applicantId,
        actorUserId,
        actorRole: 'admin',
        previousStatus: existing.application_status,
        newStatus: status,
        docsStatus,
        actionNote: finalNote,
      },
      connection,
    );

    notificationTarget = {
      id: applicantId,
      name: existing.full_name,
      gender: existing.gender,
      schoolYear: existing.school_year,
      parentName: existing.main_parent_name,
      phone: existing.contact_phone,
      status,
      docsStatus,
      verificationNote: finalNote,
    };

    return {
      id: applicantId,
      status,
      docs: docsStatus,
      verificationNote: finalNote,
    };
  });

  let whatsapp = null;
  if (shouldSendWa && notificationTarget && status !== 'Menunggu verifikasi') {
    const [announcementSettings, schoolProfile] = await Promise.all([
      portalRepository.getAnnouncementSettings().catch(() => null),
      portalRepository.getSchoolProfile().catch(() => null),
    ]);
    whatsapp = await whatsappService.notifyVerificationUpdated({
      ...notificationTarget,
      announcementSettings,
      schoolProfile,
    });
  }

  return {
    ...result,
    whatsapp,
  };
}

/**
 * Retrieves verification audit history for a specific applicant.
 */
export async function getApplicantLogs(applicantId) {
  const existing = await applicantRepository.findApplicantById(applicantId);
  if (!existing) {
    throw new AppError(
      `Data pendaftar dengan ID ${applicantId} tidak ditemukan.`,
      404,
      'APPLICANT_NOT_FOUND',
    );
  }

  return verificationRepository.findLogsByApplicantId(applicantId);
}
