/**
 * Helper untuk ekspor data pendaftar PPDB ke format CSV (Excel-compatible UTF-8 BOM).
 */
function escapeCSV(val) {
  if (val === null || val === undefined) return '""';
  const str = String(val).replace(/"/g, '""');
  return `"${str}"`;
}

export function exportApplicantsToCSV(applicants, customFilename) {
  if (!applicants || applicants.length === 0) {
    alert('Tidak ada data pendaftar untuk diekspor.');
    return;
  }

  const headers = [
    'No.',
    'Nomor Registrasi',
    'Nama Calon Siswa',
    'Nama Panggilan',
    'Jenis Kelamin',
    'Tempat Lahir',
    'Tanggal Lahir',
    'Tahun Ajaran',
    'Nama Orang Tua / Wali',
    'Nomor WhatsApp / HP',
    'Alamat Email',
    'Alamat Lengkap',
    'Nama Ayah',
    'Pekerjaan Ayah',
    'Telepon Ayah',
    'Nama Ibu',
    'Pekerjaan Ibu',
    'Telepon Ibu',
    'Tanggal Daftar',
    'Kelengkapan Berkas',
    'Status Seleksi',
    'Catatan Verifikasi',
  ];

  const rows = applicants.map((a, idx) => [
    idx + 1,
    a.id || '',
    a.name || '',
    a.nickname || '',
    a.gender || '',
    a.birthPlace || '',
    a.birthDate || '',
    a.schoolYear || '2027/2028',
    a.parent || a.mother?.name || a.father?.name || '',
    a.phone || '',
    a.email || '',
    a.address || '',
    a.father?.name || '',
    a.father?.job || '',
    a.father?.phone || '',
    a.mother?.name || '',
    a.mother?.job || '',
    a.mother?.phone || '',
    a.date || '',
    a.docs || '',
    a.status || '',
    a.verificationNote || '',
  ]);

  const csvContent = [
    headers.map(escapeCSV).join(','),
    ...rows.map((row) => row.map(escapeCSV).join(',')),
  ].join('\r\n');

  // \uFEFF adalah UTF-8 Byte Order Mark agar Microsoft Excel membaca aksen dan karakter huruf Indonesia dengan benar
  const blob = new Blob(['\uFEFF' + csvContent], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  const dateStr = new Date().toISOString().slice(0, 10);
  link.setAttribute(
    'download',
    customFilename || `Data_Pendaftar_PPDB_Qurrota_Ayun_${dateStr}.csv`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
