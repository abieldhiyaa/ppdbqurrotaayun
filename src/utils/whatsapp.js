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

export function buildLocalWhatsAppNotification({
  applicant,
  status,
  note,
  announcementSettings,
  schoolProfile,
}) {
  const schoolName = schoolProfile?.name || "SPS QURROTA A'YUN";
  const foundation = schoolProfile?.foundation || 'YAYASAN BIRU MADANI';
  const npsn = schoolProfile?.npsn || '69908898';
  const parentName =
    applicant.parent ||
    applicant.mother?.name ||
    applicant.father?.name ||
    'Bapak/Ibu Orang Tua/Wali';
  const schoolYear = applicant.schoolYear || '2027/2028';
  const verificationNote = note !== undefined ? note : applicant.verificationNote;

  const reRegPeriod =
    announcementSettings?.reRegistrationPeriod || '1 - 10 Februari 2027';
  const reRegPlace =
    announcementSettings?.reRegistrationPlace ||
    "Sekretariat SPS Qurrota A'yun, Perum Griya Cimanggu Indah C-14, RT.004/003, Kedung Badak, Tanah Sareal, Kota Bogor (Pukul 08.00 - 12.00 WIB)";
  const contactPerson =
    announcementSettings?.contactPerson ||
    'Ustadzah / Panitia PPDB (0812-3456-7890)';
  const announcementDate =
    announcementSettings?.announcementDate || '15 Januari 2027';

  let message = '';
  if (status === 'Diterima') {
    message = [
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
      ...(verificationNote ? [``, `*Catatan Panitia:* _${verificationNote}_`] : []),
      ``,
      `Bogor, ${announcementDate}`,
      `*Panitia PPDB ${schoolName}*`,
      `Wassalamu'alaikum Wr. Wb.`,
    ].join('\n');
  } else if (status === 'Perlu perbaikan') {
    message = [
      `*${schoolName} - PPDB ${schoolYear}*`,
      ``,
      `Assalamu'alaikum Wr. Wb.,`,
      `Yth. Bapak/Ibu *${parentName}*,`,
      ``,
      `Pendaftaran atas nama *${applicant.name}* (No. Registrasi: *${applicant.id}*) berstatus *PERLU PERBAIKAN BERKAS/DATA*.`,
      ``,
      `*Catatan Verifikator:*`,
      `_${verificationNote || 'Mohon lengkapi atau unggah ulang dokumen Akta Kelahiran, Kartu Keluarga, atau Pas Foto melalui Dashboard Orang Tua.'}_`,
      ``,
      `Silakan login kembali ke portal PPDB untuk memperbarui berkas. Hubungi ${contactPerson} jika membutuhkan bantuan.`,
    ].join('\n');
  } else if (status === 'Ditolak') {
    message = [
      `*${schoolName} - PPDB ${schoolYear}*`,
      ``,
      `Assalamu'alaikum Wr. Wb.,`,
      `Yth. Bapak/Ibu *${parentName}*,`,
      ``,
      `Terima kasih telah mendaftarkan ananda *${applicant.name}* (No. Registrasi: *${applicant.id}*). Mohon maaf, pendaftaran belum dapat diterima pada periode seleksi kali ini.`,
      ...(verificationNote ? [``, `*Keterangan:* _${verificationNote}_`] : []),
      ``,
      `Untuk informasi lebih lanjut silakan menghubungi ${contactPerson}.`,
    ].join('\n');
  } else {
    message = `*${schoolName} - PPDB ${schoolYear}*\nStatus pendaftaran ananda *${applicant.name}* (${applicant.id}): *${status}*.`;
  }

  const rawPhone =
    applicant.mother?.phone && applicant.mother.phone !== '—'
      ? applicant.mother.phone
      : applicant.father?.phone && applicant.father.phone !== '—'
      ? applicant.father.phone
      : applicant.phone;

  const targetPhone = normalizePhoneNumber(rawPhone);
  const waLink = targetPhone
    ? `https://wa.me/${targetPhone}?text=${encodeURIComponent(message)}`
    : null;

  return {
    sent: false,
    mode: targetPhone ? 'manual_link' : 'no_phone',
    targetPhone,
    waLink,
    message,
  };
}
