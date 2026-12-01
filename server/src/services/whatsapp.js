/**
 * Layanan notifikasi WhatsApp untuk PPDB SPS Qurrota A'yun.
 * Mendukung pengiriman otomatis via WhatsApp Gateway (Fonnte API)
 * serta fallback URL click-to-chat (wa.me) dengan format Surat Kelulusan resmi.
 */

export function normalizePhoneNumber(raw) {
  if (!raw) return null;
  let digits = String(raw).replace(/\D/g, '');
  if (!digits || digits.length < 9) return null;

  if (digits.startsWith('0')) {
    digits = '62' + digits.slice(1);
  } else if (digits.startsWith('8')) {
    digits = '62' + digits;
  }

  return digits;
}

export function buildWhatsAppMessage({ applicant, status, announcementSetting, schoolInfo }) {
  const schoolName = schoolInfo?.name || "SPS QURROTA A'YUN";
  const foundation = schoolInfo?.foundation || 'YAYASAN BIRU MADANI';
  const npsn = schoolInfo?.npsn || '69908898';
  const parentName = applicant.parent || applicant.motherName || applicant.fatherName || 'Bapak/Ibu Orang Tua/Wali';
  const schoolYear = applicant.schoolYear || '2027/2028';

  const reRegPeriod = announcementSetting?.reRegistrationPeriod || '1 - 10 Februari 2027';
  const reRegPlace =
    announcementSetting?.reRegistrationPlace ||
    "Sekretariat SPS Qurrota A'yun, Perum Griya Cimanggu Indah C-14, RT.004/003, Kedung Badak, Tanah Sareal, Kota Bogor (Pukul 08.00 - 12.00 WIB)";
  const contactPerson =
    announcementSetting?.contactPerson || 'Ustadzah / Panitia PPDB (0812-3456-7890)';
  const announcementDate = announcementSetting?.announcementDate || '15 Januari 2027';

  if (status === 'Diterima') {
    return [
      `*${foundation}*`,
      `*${schoolName}* (NPSN: ${npsn})`,
      `_Kedung Badak, Tanah Sareal, Kota Bogor_`,
      `━━━━━━━━━━━━━━━━━━━━`,
      `*SURAT KETERANGAN KELULUSAN SELEKSI*`,
      `Nomor: 045/PPDB-QA/I/2027`,
      ``,
      `Assalamu'alaikum Wr. Wb.,`,
      `Yth. Bapak/Ibu *${parentName}*,`,
      ``,
      `Berdasarkan hasil verifikasi berkas dan seleksi administratif Panitia PPDB ${schoolName} Tahun Ajaran ${schoolYear}, dengan ini kami menerangkan bahwa:`,
      ``,
      `• *No. Registrasi:* ${applicant.id}`,
      `• *Nama Lengkap:* ${applicant.name}`,
      `• *Jenis Kelamin:* ${applicant.gender || '-'}`,
      `• *Orang Tua / Wali:* ${parentName}`,
      `• *Keputusan Seleksi:* *DINYATAKAN DITERIMA* ✅`,
      ``,
      `Selamat bergabung bersama keluarga besar ${schoolName}!`,
      ``,
      `*INFORMASI & JADWAL DAFTAR ULANG:*`,
      `• *Jadwal:* ${reRegPeriod}`,
      `• *Lokasi:* ${reRegPlace}`,
      `• *Persyaratan Dibawa:* Cetak bukti/surat kelulusan, fotokopi Akta Kelahiran & Kartu Keluarga, serta pas foto anak 3x4 (2 lembar).`,
      `• *Narahubung:* ${contactPerson}`,
      ...(applicant.verificationNote ? [``, `*Catatan Panitia:* _${applicant.verificationNote}_`] : []),
      ``,
      `Bogor, ${announcementDate}`,
      `*Panitia PPDB ${schoolName}*`,
      `Wassalamu'alaikum Wr. Wb.`,
    ].join('\n');
  }

  if (status === 'Perlu perbaikan') {
    return [
      `*${schoolName} - PPDB ${schoolYear}*`,
      ``,
      `Assalamu'alaikum Wr. Wb.,`,
      `Yth. Bapak/Ibu *${parentName}*,`,
      ``,
      `Pendaftaran atas nama *${applicant.name}* (No. Registrasi: *${applicant.id}*) berstatus *PERLU PERBAIKAN BERKAS/DATA*.`,
      ``,
      `*Catatan Verifikator:*`,
      `_${applicant.verificationNote || 'Mohon lengkapi atau unggah ulang dokumen Akta Kelahiran, Kartu Keluarga, atau Pas Foto melalui Dashboard Orang Tua.'}_`,
      ``,
      `Silakan login kembali ke portal PPDB untuk memperbarui berkas. Hubungi ${contactPerson} jika membutuhkan bantuan.`,
    ].join('\n');
  }

  if (status === 'Ditolak') {
    return [
      `*${schoolName} - PPDB ${schoolYear}*`,
      ``,
      `Assalamu'alaikum Wr. Wb.,`,
      `Yth. Bapak/Ibu *${parentName}*,`,
      ``,
      `Terima kasih telah mendaftarkan ananda *${applicant.name}* (No. Registrasi: *${applicant.id}*). Mohon maaf, pendaftaran belum dapat diterima pada periode seleksi kali ini.`,
      ...(applicant.verificationNote ? [``, `*Keterangan:* _${applicant.verificationNote}_`] : []),
      ``,
      `Untuk informasi lebih lanjut silakan menghubungi ${contactPerson}.`,
    ].join('\n');
  }

  return [
    `*${schoolName} - PPDB ${schoolYear}*`,
    `Status pendaftaran ananda *${applicant.name}* (${applicant.id}) saat ini: *${status}*.`,
  ].join('\n');
}

export async function sendWhatsAppNotification({
  applicant,
  status,
  announcementSetting,
  schoolInfo,
}) {
  const rawPhone = applicant.motherPhone || applicant.fatherPhone || applicant.phone;
  const targetPhone = normalizePhoneNumber(rawPhone);
  const message = buildWhatsAppMessage({
    applicant,
    status,
    announcementSetting,
    schoolInfo,
  });

  if (!targetPhone) {
    return {
      sent: false,
      mode: 'no_phone',
      targetPhone: null,
      waLink: null,
      message,
      reason: 'Nomor WhatsApp orang tua tidak tersedia atau tidak valid.',
    };
  }

  const waLink = `https://wa.me/${targetPhone}?text=${encodeURIComponent(message)}`;
  const fonnteToken = process.env.FONNTE_TOKEN?.trim();

  if (!fonnteToken) {
    return {
      sent: false,
      mode: 'manual_link',
      targetPhone,
      waLink,
      message,
      reason: 'FONNTE_TOKEN belum dikonfigurasi di server/.env (gunakan tombol Kirim WhatsApp 1-Klik).',
    };
  }

  try {
    const body = new URLSearchParams();
    body.append('target', targetPhone);
    body.append('message', message);
    body.append('countryCode', '62');

    const response = await fetch('https://api.fonnte.com/send', {
      method: 'POST',
      headers: {
        Authorization: fonnteToken,
      },
      body,
    });

    const result = await response.json();

    if (!response.ok || result.status === false) {
      return {
        sent: false,
        mode: 'gateway_error',
        targetPhone,
        waLink,
        message,
        reason: result.reason || 'Gagal mengirim pesan melalui WhatsApp Gateway.',
        gatewayResponse: result,
      };
    }

    return {
      sent: true,
      mode: 'gateway',
      targetPhone,
      waLink,
      message,
      gatewayResponse: result,
    };
  } catch (error) {
    console.error('WhatsApp Gateway error:', error);
    return {
      sent: false,
      mode: 'gateway_error',
      targetPhone,
      waLink,
      message,
      reason: error.message || 'Kesalahan jaringan saat menghubungi WhatsApp Gateway.',
    };
  }
}
