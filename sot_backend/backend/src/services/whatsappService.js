import env from '../config/env.js';
import * as whatsappLogRepository from '../repositories/whatsappLogRepository.js';
import { AppError } from '../utils/appError.js';
import { isNonEmptyString, isValidIndonesianPhone, normalizePhone } from '../utils/validators.js';

const REQUEST_TIMEOUT_MS = 10000;

/**
 * Normalizes an Indonesian phone number into Fonnte target format (628xxxxxxxxx).
 */
export function formatWhatsAppTarget(phone) {
  const cleaned = normalizePhone(phone).replace(/^\+/, '');
  if (!cleaned) {
    return '';
  }
  if (cleaned.startsWith('0')) {
    return `62${cleaned.slice(1)}`;
  }
  return cleaned;
}

function assertFonnteConfigured() {
  if (!env.fonnte.enabled || !env.fonnte.token) {
    throw new AppError(
      'Layanan WhatsApp Gateway (Fonnte) belum aktif atau token belum dikonfigurasi.',
      503,
      'WHATSAPP_NOT_CONFIGURED',
    );
  }
}

async function callFonnte(endpoint, bodyParams = null) {
  assertFonnteConfigured();

  const url = `${env.fonnte.apiUrl}${endpoint}`;
  const options = {
    method: 'POST',
    headers: {
      Authorization: env.fonnte.token,
    },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  };

  if (bodyParams) {
    options.body = bodyParams;
  }

  let response;
  try {
    response = await fetch(url, options);
  } catch (err) {
    throw new AppError(
      'Gagal terhubung ke server WhatsApp Gateway (Fonnte).',
      502,
      'WHATSAPP_GATEWAY_UNREACHABLE',
      [{ reason: err?.message || 'Network error' }],
    );
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new AppError(
      'Respons dari WhatsApp Gateway (Fonnte) tidak berformat JSON yang valid.',
      502,
      'WHATSAPP_INVALID_RESPONSE',
    );
  }

  if (!response.ok || payload?.status === false) {
    const reason = payload?.reason || payload?.detail || `HTTP ${response.status}`;
    throw new AppError(
      `Permintaan ke Fonnte gagal: ${reason}`,
      502,
      'WHATSAPP_GATEWAY_ERROR',
      [{ reason }],
    );
  }

  return payload;
}

/**
 * Checks the connection status and quota of the configured Fonnte device.
 */
export async function getDeviceStatus() {
  const payload = await callFonnte('/device');
  return {
    connected: payload.device_status === 'connect',
    deviceStatus: payload.device_status || 'unknown',
    device: payload.device || null,
    name: payload.name || null,
    package: payload.package || null,
    quota: payload.quota !== undefined ? Number(payload.quota) : null,
    messages: payload.messages !== undefined ? Number(payload.messages) : null,
    expired: payload.expired || null,
    attachment: Boolean(payload.attachment),
  };
}

/**
 * Sends a WhatsApp text message via Fonnte API.
 */
export async function sendMessage({ target, message, delay } = {}) {
  const details = [];
  if (!isValidIndonesianPhone(target)) {
    details.push({
      field: 'target',
      message: 'Nomor WhatsApp tujuan wajib berformat Indonesia (awalan 08 atau 62).',
    });
  }
  if (!isNonEmptyString(message, 1)) {
    details.push({
      field: 'message',
      message: 'Isi pesan WhatsApp wajib diisi.',
    });
  }

  let normalizedDelay;
  if (delay !== undefined && delay !== null && String(delay).trim() !== '') {
    const rawDelay = String(delay).trim();
    if (!/^\d+(-\d+)?$/.test(rawDelay)) {
      details.push({
        field: 'delay',
        message: 'Parameter delay harus berupa angka detik atau rentang (contoh: "2" atau "1-5").',
      });
    } else {
      normalizedDelay = rawDelay;
    }
  }

  if (details.length > 0) {
    throw new AppError('Data pengiriman pesan WhatsApp tidak valid.', 400, 'VALIDATION_ERROR', details);
  }

  const formattedTarget = formatWhatsAppTarget(target);
  const body = new URLSearchParams({
    target: formattedTarget,
    message: message.trim(),
    countryCode: '62',
  });
  if (normalizedDelay) {
    body.set('delay', normalizedDelay);
  }

  const payload = await callFonnte('/send', body);
  return {
    target: formattedTarget,
    detail: payload.detail || 'Pesan berhasil diproses oleh Fonnte.',
    id: payload.id || null,
    process: payload.process || null,
  };
}

/**
 * Sends a manual WhatsApp message via Fonnte API and logs the result.
 */
export async function sendManualMessage({ target, message, delay } = {}) {
  const formattedTarget = formatWhatsAppTarget(target) || (target ? String(target).trim() : null);
  try {
    const result = await sendMessage({ target, message, delay });
    await whatsappLogRepository.insertWhatsappLog({
      applicantId: null,
      eventType: 'MANUAL_TEST',
      targetPhone: result.target,
      messagePreview: message,
      deliveryStatus: 'sent',
      gatewayMode: 'gateway',
      gatewayMessageId: result.id,
      errorReason: null,
    });
    return result;
  } catch (error) {
    await whatsappLogRepository.insertWhatsappLog({
      applicantId: null,
      eventType: 'MANUAL_TEST',
      targetPhone: formattedTarget,
      messagePreview: message || '',
      deliveryStatus: 'failed',
      gatewayMode: error.code === 'WHATSAPP_NOT_CONFIGURED' ? 'manual_link' : 'gateway_error',
      gatewayMessageId: null,
      errorReason: error.message,
    });
    throw error;
  }
}

/**
 * Retrieves recent WhatsApp delivery logs.
 */
export async function getWhatsappLogs(limit = 30) {
  return whatsappLogRepository.findWhatsappLogs({ limit });
}

async function sendNotificationSafely(eventLabel, { applicantId = null, phone, message }) {
  const formattedTarget = formatWhatsAppTarget(phone) || (phone ? String(phone).trim() : null);
  if (!env.fonnte.enabled || !env.fonnte.token) {
    await whatsappLogRepository.insertWhatsappLog({
      applicantId,
      eventType: eventLabel,
      targetPhone: formattedTarget,
      messagePreview: message,
      deliveryStatus: 'skipped',
      gatewayMode: 'manual_link',
      errorReason: 'FONNTE_DISABLED',
    });
    return { sent: false, skipped: true, reason: 'FONNTE_DISABLED' };
  }
  if (!isValidIndonesianPhone(phone)) {
    await whatsappLogRepository.insertWhatsappLog({
      applicantId,
      eventType: eventLabel,
      targetPhone: formattedTarget,
      messagePreview: message,
      deliveryStatus: 'skipped',
      gatewayMode: 'no_phone',
      errorReason: 'INVALID_PHONE',
    });
    return { sent: false, skipped: true, reason: 'INVALID_PHONE' };
  }

  try {
    const result = await sendMessage({ target: phone, message });
    await whatsappLogRepository.insertWhatsappLog({
      applicantId,
      eventType: eventLabel,
      targetPhone: result.target,
      messagePreview: message,
      deliveryStatus: 'sent',
      gatewayMode: 'gateway',
      gatewayMessageId: result.id,
      errorReason: null,
    });
    return { sent: true, ...result };
  } catch (error) {
    console.error(`[WhatsApp][${eventLabel}] Gagal mengirim notifikasi ke ${phone}:`, error.message);
    await whatsappLogRepository.insertWhatsappLog({
      applicantId,
      eventType: eventLabel,
      targetPhone: formattedTarget,
      messagePreview: message,
      deliveryStatus: 'failed',
      gatewayMode: 'gateway_error',
      errorReason: error.message,
    });
    return { sent: false, skipped: false, reason: error.message };
  }
}

function greeting(parentName) {
  const name = isNonEmptyString(parentName) ? parentName.trim() : 'Bapak/Ibu Orang Tua/Wali';
  return `Assalamu'alaikum Wr. Wb., ${name}.`;
}

/**
 * Sends a non-blocking WhatsApp confirmation after a new registration is submitted.
 */
export async function notifyRegistrationCreated({
  id,
  name,
  parentName,
  phone,
  docsStatus,
  schoolYear,
}) {
  const message = [
    greeting(parentName),
    '',
    `Terima kasih telah mendaftarkan ananda *${name}* di *SPS / PAUD Qurrota A'yun* (Tahun Ajaran ${schoolYear}).`,
    '',
    `No. Registrasi: *${id}*`,
    `Status: *Menunggu verifikasi*`,
    `Kelengkapan Berkas: *${docsStatus}*`,
    '',
    'Pendaftaran Anda telah masuk ke antrean verifikasi panitia PPDB. Kami akan menginformasikan perkembangan selanjutnya melalui nomor ini.',
    '',
    "Wassalamu'alaikum Wr. Wb.",
    "Panitia PPDB SPS Qurrota A'yun",
  ].join('\n');

  return sendNotificationSafely('REGISTRATION_CREATED', { applicantId: id, phone, message });
}

/**
 * Builds a WhatsApp click-to-chat URL (wa.me) from a normalized phone number and message.
 */
export function buildWaLink(targetPhone, message) {
  if (!targetPhone || !message) {
    return null;
  }
  return `https://wa.me/${targetPhone}?text=${encodeURIComponent(message)}`;
}

/**
 * Builds the official verification notification message matching the admin UI preview.
 */
export function buildVerificationMessage({
  id,
  name,
  gender,
  parentName,
  schoolYear,
  status,
  verificationNote,
  announcementSettings,
  schoolProfile,
}) {
  const schoolName = schoolProfile?.name || "SPS QURROTA A'YUN";
  const foundation = schoolProfile?.foundation || 'YAYASAN BIRU MADANI';
  const npsn = schoolProfile?.npsn || '69908898';
  const city = schoolProfile?.city || 'Kota Bogor';
  const displayParent = isNonEmptyString(parentName)
    ? parentName.trim()
    : 'Bapak/Ibu Orang Tua/Wali';
  const displayYear = isNonEmptyString(schoolYear) ? schoolYear.trim() : '2027/2028';
  const trimmedNote = isNonEmptyString(verificationNote) ? verificationNote.trim() : '';

  const reRegPeriod =
    announcementSettings?.reRegistrationPeriod || '1 - 10 Februari 2027';
  const reRegPlace =
    announcementSettings?.reRegistrationPlace ||
    "Sekretariat SPS Qurrota A'yun, Perum Griya Cimanggu Indah C-14, RT.004/003, Kedung Badak, Tanah Sareal, Kota Bogor (Pukul 08.00 - 12.00 WIB)";
  const contactPerson =
    announcementSettings?.contactPerson || 'Ustadzah / Panitia PPDB (0895401588510)';
  const announcementDate =
    announcementSettings?.announcementDate || '15 Januari 2027';

  if (status === 'Diterima') {
    return [
      `*${foundation}*`,
      `*${schoolName}* (NPSN: ${npsn})`,
      `_Kedung Badak, Tanah Sareal, ${city}_`,
      `━━━━━━━━━━━━━━━━━━━━`,
      `*SURAT KETERANGAN KELULUSAN SELEKSI*`,
      `Nomor: 045/PPDB-QA/I/2027`,
      ``,
      `Assalamu'alaikum Wr. Wb.,`,
      `Yth. Bapak/Ibu *${displayParent}*,`,
      ``,
      `Berdasarkan hasil verifikasi berkas dan seleksi administratif Panitia PPDB ${schoolName} Tahun Ajaran ${displayYear}, dengan ini kami menerangkan bahwa:`,
      ``,
      `• *No. Registrasi:* ${id}`,
      `• *Nama Lengkap:* ${name}`,
      `• *Jenis Kelamin:* ${gender || '-'}`,
      `• *Orang Tua / Wali:* ${displayParent}`,
      `• *Keputusan Seleksi:* *DINYATAKAN DITERIMA* ✅`,
      ``,
      `Selamat bergabung bersama keluarga besar ${schoolName}!`,
      ``,
      `*INFORMASI & JADWAL DAFTAR ULANG:*`,
      `• *Jadwal:* ${reRegPeriod}`,
      `• *Lokasi:* ${reRegPlace}`,
      `• *Persyaratan Dibawa:* Cetak bukti/surat kelulusan, fotokopi Akta Kelahiran & Kartu Keluarga, serta pas foto anak 3x4 (2 lembar).`,
      `• *Narahubung:* ${contactPerson}`,
      ...(trimmedNote ? [``, `*Catatan Panitia:* _${trimmedNote}_`] : []),
      ``,
      `Bogor, ${announcementDate}`,
      `*Panitia PPDB ${schoolName}*`,
      `Wassalamu'alaikum Wr. Wb.`,
    ].join('\n');
  }

  if (status === 'Perlu perbaikan') {
    return [
      `*${schoolName} - PPDB ${displayYear}*`,
      ``,
      `Assalamu'alaikum Wr. Wb.,`,
      `Yth. Bapak/Ibu *${displayParent}*,`,
      ``,
      `Pendaftaran atas nama *${name}* (No. Registrasi: *${id}*) berstatus *PERLU PERBAIKAN BERKAS/DATA*.`,
      ``,
      `*Catatan Verifikator:*`,
      `_${trimmedNote || 'Mohon lengkapi atau unggah ulang dokumen Akta Kelahiran, Kartu Keluarga, atau Pas Foto melalui Dashboard Orang Tua.'}_`,
      ``,
      `Silakan login kembali ke portal PPDB untuk memperbarui berkas. Hubungi ${contactPerson} jika membutuhkan bantuan.`,
    ].join('\n');
  }

  if (status === 'Ditolak') {
    return [
      `*${schoolName} - PPDB ${displayYear}*`,
      ``,
      `Assalamu'alaikum Wr. Wb.,`,
      `Yth. Bapak/Ibu *${displayParent}*,`,
      ``,
      `Terima kasih telah mendaftarkan ananda *${name}* (No. Registrasi: *${id}*). Mohon maaf, pendaftaran belum dapat diterima pada periode seleksi kali ini.`,
      ...(trimmedNote ? [``, `*Keterangan:* _${trimmedNote}_`] : []),
      ``,
      `Untuk informasi lebih lanjut silakan menghubungi ${contactPerson}.`,
    ].join('\n');
  }

  return `*${schoolName} - PPDB ${displayYear}*\nStatus pendaftaran ananda *${name}* (${id}): *${status}*.`;
}

/**
 * Sends a WhatsApp notification when admin updates verification status and returns delivery metadata.
 */
export async function notifyVerificationUpdated({
  id,
  name,
  gender,
  parentName,
  schoolYear,
  phone,
  status,
  docsStatus,
  verificationNote,
  announcementSettings,
  schoolProfile,
}) {
  const message = buildVerificationMessage({
    id,
    name,
    gender,
    parentName,
    schoolYear,
    status,
    docsStatus,
    verificationNote,
    announcementSettings,
    schoolProfile,
  });

  if (!isValidIndonesianPhone(phone)) {
    const reason = 'Nomor WhatsApp orang tua tidak tersedia atau tidak valid.';
    await whatsappLogRepository.insertWhatsappLog({
      applicantId: id,
      eventType: 'VERIFICATION_UPDATED',
      targetPhone: null,
      messagePreview: message,
      deliveryStatus: 'skipped',
      gatewayMode: 'no_phone',
      errorReason: reason,
    });
    return {
      sent: false,
      skipped: true,
      mode: 'no_phone',
      targetPhone: null,
      waLink: null,
      message,
      reason,
    };
  }

  const targetPhone = formatWhatsAppTarget(phone);
  const waLink = buildWaLink(targetPhone, message);

  if (!env.fonnte.enabled || !env.fonnte.token) {
    const reason =
      'WhatsApp Gateway (Fonnte) belum aktif atau token belum dikonfigurasi. Gunakan tombol Kirim 1-Klik.';
    await whatsappLogRepository.insertWhatsappLog({
      applicantId: id,
      eventType: 'VERIFICATION_UPDATED',
      targetPhone,
      messagePreview: message,
      deliveryStatus: 'skipped',
      gatewayMode: 'manual_link',
      errorReason: reason,
    });
    return {
      sent: false,
      skipped: true,
      mode: 'manual_link',
      targetPhone,
      waLink,
      message,
      reason,
    };
  }

  try {
    const result = await sendMessage({ target: phone, message });
    await whatsappLogRepository.insertWhatsappLog({
      applicantId: id,
      eventType: 'VERIFICATION_UPDATED',
      targetPhone: result.target || targetPhone,
      messagePreview: message,
      deliveryStatus: 'sent',
      gatewayMode: 'gateway',
      gatewayMessageId: result.id,
      errorReason: null,
    });
    return {
      sent: true,
      skipped: false,
      mode: 'gateway',
      targetPhone: result.target || targetPhone,
      waLink,
      message,
      id: result.id,
      detail: result.detail,
      process: result.process,
    };
  } catch (error) {
    const reason = error.message || 'Gagal mengirim pesan melalui WhatsApp Gateway.';
    console.error(`[WhatsApp][VERIFICATION_UPDATED] Gagal mengirim notifikasi ke ${phone}:`, reason);
    await whatsappLogRepository.insertWhatsappLog({
      applicantId: id,
      eventType: 'VERIFICATION_UPDATED',
      targetPhone,
      messagePreview: message,
      deliveryStatus: 'failed',
      gatewayMode: 'gateway_error',
      errorReason: reason,
    });
    return {
      sent: false,
      skipped: false,
      mode: 'gateway_error',
      targetPhone,
      waLink,
      message,
      reason,
    };
  }
}

/**
 * Sends a non-blocking WhatsApp confirmation after a guardian submits revised documents.
 */
export async function notifyRevisionSubmitted({ id, name, parentName, phone, docsStatus }) {
  const message = [
    greeting(parentName),
    '',
    `Berkas perbaikan untuk pendaftaran ananda *${name}* (No. Registrasi: *${id}*) telah kami terima.`,
    '',
    `Status: *Menunggu verifikasi*`,
    `Kelengkapan Berkas: *${docsStatus}*`,
    '',
    'Panitia PPDB akan segera melakukan verifikasi ulang. Terima kasih.',
    '',
    "Wassalamu'alaikum Wr. Wb.",
    "Panitia PPDB SPS Qurrota A'yun",
  ].join('\n');

  return sendNotificationSafely('REVISION_SUBMITTED', { applicantId: id, phone, message });
}
