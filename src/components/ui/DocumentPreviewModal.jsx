import React, { useState } from 'react';
import { X, FileText, CheckCircle2, User, Printer, Eye, Award } from 'lucide-react';

export default function DocumentPreviewModal({
  isOpen,
  onClose,
  initialDoc = 'akta',
  applicant,
}) {
  const [activeDoc, setActiveDoc] = useState(initialDoc);

  if (!isOpen || !applicant) return null;

  const childName = applicant.name || 'Calon Siswa';
  const childNik = applicant.nik || '3271046508210002';
  const birthInfo = applicant.birth || `${applicant.birthPlace || 'Bogor'}, ${applicant.birthDate || '12 Agustus 2022'}`;
  const fatherName = applicant.father?.name || applicant.parent || 'Bapak Rahmat Hidayat';
  const motherName = applicant.mother?.name || 'Ibu Dewi Lestari';
  const address = applicant.address || 'Perum Griya Cimanggu Indah C-14, Kedung Badak, Tanah Sareal, Kota Bogor';
  const regId = applicant.id || 'QA-2027-001';

  const getDocName = (key, fallback) => {
    const val = applicant.files?.[key] || applicant.docs?.[key]?.name;
    if (typeof val === 'object') return val?.name || fallback;
    return val || fallback;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-2xl bg-emerald-100 text-emerald-800">
              <Eye size={20} />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">
                Pratinjau Dokumen Persyaratan Digital
              </h3>
              <p className="text-xs text-slate-500">
                {childName} • No. Registrasi: <span className="font-mono font-bold text-emerald-700">{regId}</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Tab selection */}
        <div className="flex border-b border-slate-100 bg-slate-50/80 px-6 pt-3">
          {[
            { key: 'akta', label: 'Akta Kelahiran' },
            { key: 'kk', label: 'Kartu Keluarga (KK)' },
            { key: 'foto', label: 'Pas Foto Anak (3x4)' },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveDoc(tab.key)}
              className={
                'flex items-center gap-2 border-b-2 px-5 py-3 text-xs font-extrabold transition-all ' +
                (activeDoc === tab.key
                  ? 'border-emerald-800 bg-white text-emerald-900 shadow-sm rounded-t-xl'
                  : 'border-transparent text-slate-500 hover:text-slate-800')
              }
            >
              <FileText size={14} /> {tab.label}
              {applicant.files?.[tab.key] ? (
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                  Tersedia
                </span>
              ) : (
                <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] text-slate-600">
                  Simulasi
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Document Content Viewport */}
        <div className="flex-1 overflow-y-auto p-6 bg-slate-100/60">
          {/* ─── 1. AKTA KELAHIRAN ─── */}
          {activeDoc === 'akta' && (
            <div className="mx-auto max-w-xl rounded-2xl border-4 border-double border-amber-900/30 bg-[#fffdfa] p-8 shadow-md font-serif text-slate-800">
              <div className="text-center">
                <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-sans font-black text-sm">
                  ★ RI ★
                </div>
                <h4 className="mt-2 text-xs font-bold uppercase tracking-widest text-slate-600">
                  REPUBLIK INDONESIA
                </h4>
                <p className="text-[11px] font-bold text-slate-500">
                  DINAS KEPENDUDUKAN DAN PENCATATAN SIPIL KOTA BOGOR
                </p>
                <div className="my-3 border-b-2 border-slate-900/40 pb-2">
                  <h3 className="text-lg font-black tracking-wider text-slate-900">
                    KUTIPAN AKTA KELAHIRAN
                  </h3>
                  <p className="font-mono text-xs font-semibold text-slate-600">
                    Nomor: 3271-LT-{regId.replace(/[^0-9]/g, '') || '2022'}-004921
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-3 text-xs leading-relaxed">
                <p>
                  Berdasarkan Akta Kelahiran Nomor <span className="font-mono font-bold">3271-LU-12082022-0012</span> menurut stbld tahun 2022 bahwa di:
                </p>
                <div className="rounded-xl bg-amber-50/50 p-4 border border-amber-200/60 space-y-1.5 font-sans">
                  <div className="flex justify-between">
                    <span className="text-slate-500 text-[11px]">Tempat, Tanggal Lahir</span>
                    <span className="font-bold text-slate-900">{birthInfo}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 text-[11px]">Telah Lahir</span>
                    <span className="font-black text-emerald-950 text-sm uppercase">{childName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 text-[11px]">Nomor Induk Kependudukan (NIK)</span>
                    <span className="font-mono font-bold text-slate-800">{childNik}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 text-[11px]">Jenis Kelamin</span>
                    <span className="font-bold text-slate-800">{applicant.gender || 'Perempuan'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 text-[11px]">Anak ke-</span>
                    <span className="font-bold text-slate-800">
                      {applicant.childOrder || '1'} dari {applicant.totalSiblings || '1'} bersaudara
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-amber-200/50 pt-1.5">
                    <span className="text-slate-500 text-[11px]">Nama Orang Tua</span>
                    <span className="font-bold text-slate-900">Ayah: {fatherName} • Ibu: {motherName}</span>
                  </div>
                </div>

                <div className="mt-6 flex items-end justify-between font-sans pt-4">
                  <div className="text-[10px] text-slate-400">
                    <p>File lampiran: <strong className="text-slate-600 font-mono">{getDocName('akta', 'akta_kelahiran_resmi.pdf')}</strong></p>
                    <p className="mt-1 flex items-center gap-1 text-emerald-700 font-bold">
                      <CheckCircle2 size={13} /> Dokumen terverifikasi sah
                    </p>
                  </div>
                  <div className="text-center text-xs">
                    <p className="text-[11px] text-slate-500">Bogor, Catatan Sipil</p>
                    <div className="my-1 mx-auto h-12 w-12 rounded border border-slate-300 bg-white grid place-items-center text-[9px] font-mono text-slate-400">
                      [QR-VALID]
                    </div>
                    <p className="font-bold text-[11px] text-slate-800">Kepala Dinas Dukcapil</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ─── 2. KARTU KELUARGA ─── */}
          {activeDoc === 'kk' && (
            <div className="mx-auto max-w-2xl rounded-2xl border border-slate-300 bg-white p-6 shadow-md font-sans text-slate-800">
              <div className="border-b-2 border-slate-900 pb-3 text-center">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-500">
                  REPUBLIK INDONESIA
                </h4>
                <h3 className="text-lg font-black tracking-widest text-slate-900">
                  KARTU KELUARGA
                </h3>
                <p className="font-mono text-xs font-bold text-slate-700">
                  No. 3271042008150003
                </p>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <p className="text-slate-400 text-[11px]">Nama Kepala Keluarga</p>
                  <p className="font-bold text-slate-800 uppercase">{fatherName}</p>
                  <p className="text-slate-400 text-[11px] mt-2">Alamat Lengkap</p>
                  <p className="font-medium text-slate-700">{address}</p>
                </div>
                <div className="text-right">
                  <p className="text-slate-400 text-[11px]">Kecamatan / Kota</p>
                  <p className="font-bold text-slate-800">Tanah Sareal, Kota Bogor</p>
                  <p className="text-slate-400 text-[11px] mt-2">Provinsi</p>
                  <p className="font-medium text-slate-700">Jawa Barat</p>
                </div>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-[11px] border border-slate-200">
                  <thead className="bg-slate-100 font-bold text-slate-700 border-b border-slate-200">
                    <tr>
                      <th className="p-2">No</th>
                      <th className="p-2">Nama Lengkap</th>
                      <th className="p-2">NIK</th>
                      <th className="p-2">Jenis Kelamin</th>
                      <th className="p-2">Hubungan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <tr>
                      <td className="p-2 font-bold">1</td>
                      <td className="p-2 font-bold">{fatherName}</td>
                      <td className="p-2 font-mono">3271041206860001</td>
                      <td className="p-2">Laki-laki</td>
                      <td className="p-2">Kepala Keluarga</td>
                    </tr>
                    <tr>
                      <td className="p-2 font-bold">2</td>
                      <td className="p-2 font-bold">{motherName}</td>
                      <td className="p-2 font-mono">3271042009890004</td>
                      <td className="p-2">Perempuan</td>
                      <td className="p-2">Istri</td>
                    </tr>
                    <tr className="bg-emerald-50/70 font-bold text-emerald-950">
                      <td className="p-2">3</td>
                      <td className="p-2 uppercase">{childName}</td>
                      <td className="p-2 font-mono">{childNik}</td>
                      <td className="p-2">{applicant.gender || 'Perempuan'}</td>
                      <td className="p-2">Anak Kandung</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="mt-4 flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-100">
                <span>File: <strong className="text-slate-600 font-mono">{getDocName('kk', 'kartu_keluarga_asli.pdf')}</strong></span>
                <span className="font-bold text-emerald-700 flex items-center gap-1">
                  <CheckCircle2 size={13} /> Sesuai dengan data calon murid
                </span>
              </div>
            </div>
          )}

          {/* ─── 3. PAS FOTO ANAK ─── */}
          {activeDoc === 'foto' && (
            <div className="mx-auto max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-md text-center">
              <p className="text-xs font-black uppercase tracking-wider text-slate-400">
                PAS FOTO CALON SISWA
              </p>
              <p className="text-[11px] text-slate-500 mb-4">
                Standar pendaftaran PAUD: Ukuran 3 x 4 cm
              </p>

              {/* Foto Mockup Frame */}
              <div className="mx-auto relative h-56 w-44 rounded-xl border-4 border-white shadow-xl overflow-hidden bg-gradient-to-b from-red-600 to-red-700 flex flex-col items-center justify-center text-white">
                <div className="h-24 w-24 rounded-full border-2 border-white/60 bg-white/20 grid place-items-center mb-2">
                  <User size={50} className="text-white drop-shadow" />
                </div>
                <div className="bg-black/30 px-3 py-1 rounded-full backdrop-blur-sm text-[11px] font-black tracking-wide">
                  {applicant.gender === 'Laki-laki' ? '👦 Calon Murid' : '👧 Calon Murid'}
                </div>
                <span className="absolute bottom-2 text-[10px] text-white/80 font-mono">
                  3 x 4 cm
                </span>
              </div>

              <div className="mt-5 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                <p className="font-extrabold text-slate-900">{childName}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Tahun Ajaran {applicant.schoolYear || '2027/2028'}
                </p>
                <p className="font-mono text-[10px] text-slate-400 mt-1">
                  File: {getDocName('foto', 'pas_foto_3x4.jpg')}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-100 bg-white px-6 py-4">
          <span className="text-xs text-slate-400">
            Pratinjau digital purwarupa PPDB SPS Qurrota A'yun
          </span>
          <button
            onClick={onClose}
            className="rounded-xl bg-emerald-800 px-5 py-2.5 text-xs font-bold text-white shadow-md hover:bg-emerald-900 transition-all"
          >
            Selesai / Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
