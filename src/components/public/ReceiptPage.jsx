import React, { useEffect, useState } from 'react';
import { CheckCircle2, Printer, LayoutDashboard, Home, User } from 'lucide-react';
import { Badge } from '../ui/SharedComponents';
import { useApp } from '../../context/AppContext';
import { requiredDocs } from '../../data/dummyData';
import { getUploadedDocName, getUploadedDocUrl } from '../../utils/documents';

export default function ReceiptPage() {
  const {
    createdApplicant,
    currentUser,
    files,
    setRole,
    setFormStep,
    setStatusQuery,
    setStatusResult,
    schoolProfile,
  } = useApp();

  const [photoLoadError, setPhotoLoadError] = useState(false);
  const [fallbackPhotoUrl, setFallbackPhotoUrl] = useState('');

  const storedPhotoUrl = getUploadedDocUrl(createdApplicant, 'foto');
  const storedPhotoName = getUploadedDocName(createdApplicant, 'foto');

  useEffect(() => {
    setPhotoLoadError(false);
  }, [createdApplicant?.id, storedPhotoUrl]);

  useEffect(() => {
    const rawLocal = files?.foto;
    const localFile =
      rawLocal?.file instanceof File
        ? rawLocal.file
        : rawLocal instanceof File
          ? rawLocal
          : null;
    if (storedPhotoUrl || !localFile || (storedPhotoName && localFile.name !== storedPhotoName)) {
      setFallbackPhotoUrl('');
      return;
    }
    const url = URL.createObjectURL(localFile);
    setFallbackPhotoUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [files?.foto, storedPhotoUrl, storedPhotoName]);

  const photoUrl = storedPhotoUrl || fallbackPhotoUrl;
  const showPhoto = Boolean(photoUrl) && !photoLoadError;

  if (!createdApplicant) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#f5faf6] p-4">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-lg">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-slate-100 text-slate-500 mb-4">
            <LayoutDashboard size={28} />
          </div>
          <h2 className="text-lg font-black text-slate-900">Belum Ada Bukti Pendaftaran</h2>
          <p className="mt-2 text-xs text-slate-500 leading-relaxed">
            Silakan lakukan pendaftaran terlebih dahulu atau buka dashboard untuk melihat data calon murid yang telah terdaftar.
          </p>
          <div className="mt-6 flex flex-col gap-2">
            {currentUser?.role === 'user' ? (
              <button
                onClick={() => setRole('user-dashboard')}
                className="rounded-xl bg-emerald-800 py-2.5 text-xs font-bold text-white transition-colors hover:bg-emerald-900"
              >
                Buka Dashboard Saya
              </button>
            ) : null}
            <button
              onClick={() => setRole('home')}
              className="rounded-xl border border-slate-200 py-2.5 text-xs font-bold text-slate-600 transition-colors hover:bg-slate-50"
            >
              Kembali ke Beranda
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid min-h-screen place-items-center bg-[#f5faf6] p-4">
      <div className="animate-scale-in w-full max-w-xl rounded-3xl border border-emerald-100 bg-white p-7 text-center shadow-lg md:p-10">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-emerald-100 text-emerald-800 shadow-inner">
          <CheckCircle2 size={36} />
        </div>

        <h1 className="mt-5 text-2xl font-black text-slate-900">
          Pendaftaran Berhasil Dikirim!
        </h1>
        <p className="mt-2 text-xs leading-6 text-slate-500">
          Simpan dan cetak bukti pendaftaran murid baru resmi SPS Qurrota A'yun berikut.
        </p>

        {/* Printable Receipt Card */}
        <div className="my-6 rounded-3xl border border-dashed border-emerald-300 bg-emerald-50/70 p-6 text-left">
          <div className="flex items-center justify-between border-b border-emerald-200/60 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="grid h-9 w-9 place-items-center rounded-xl border border-emerald-200 bg-white p-1">
                <img src="/logo.png" alt="Logo" className="h-full w-full object-contain" />
              </div>
              <div>
                <span className="block text-xs font-black text-emerald-950">
                  SPS QURROTA A'YUN
                </span>
                <span className="text-[10px] text-slate-500">
                  Yayasan Biru Madani • Kota Bogor
                </span>
              </div>
            </div>
            <span className="rounded-md bg-emerald-100 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-emerald-800">
              BUKTI PENDAFTARAN
            </span>
          </div>

          <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="flex-1">
              <p className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
                Nomor Pendaftaran
              </p>
              <p className="font-mono text-2xl font-black tracking-wide text-emerald-950">
                {createdApplicant.id}
              </p>

              <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-400">Nama Calon Murid:</span>
                  <p className="font-bold text-slate-900">
                    {createdApplicant.name} ({createdApplicant.nickname})
                  </p>
                </div>
                <div>
                  <span className="text-slate-400">Tempat, Tgl Lahir:</span>
                  <p className="font-bold text-slate-900">{createdApplicant.birth}</p>
                </div>
                <div>
                  <span className="text-slate-400">Orang Tua / Wali:</span>
                  <p className="font-bold text-slate-900">{createdApplicant.parent}</p>
                </div>
                <div>
                  <span className="text-slate-400">Tahun Ajaran:</span>
                  <p className="font-bold text-slate-900">
                    {createdApplicant.schoolYear || '2027/2028'}
                  </p>
                </div>
              </div>
            </div>

            {/* Kotak Pas Foto Anak 3x4 */}
            <div className="shrink-0 self-center sm:self-start">
              <div className="h-28 w-[84px] overflow-hidden rounded-xl border-2 border-emerald-200 bg-white shadow-sm flex flex-col items-center justify-center text-slate-400">
                {showPhoto ? (
                  <img
                    src={photoUrl}
                    alt={`Pas foto ${createdApplicant.name}`}
                    className="h-full w-full object-cover"
                    onError={() => setPhotoLoadError(true)}
                  />
                ) : (
                  <div className="px-2 text-center">
                    <User size={24} className="mx-auto text-emerald-300" />
                    <span className="mt-1 block text-[9px] font-bold leading-tight text-slate-400">
                      Pas Foto
                      <br />
                      3 x 4
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Ringkasan Berkas Persyaratan */}
          <div className="mt-4 border-t border-emerald-200/60 pt-3">
            <p className="mb-2 text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
              Berkas Persyaratan
            </p>
            <div className="space-y-1.5 text-xs">
              {requiredDocs.map((doc) => {
                const fileName = getUploadedDocName(createdApplicant, doc.key);
                return (
                  <div key={doc.key} className="flex items-center justify-between gap-2">
                    <span className="text-slate-600">{doc.label}</span>
                    <span
                      className={
                        'max-w-[55%] truncate rounded-md px-2 py-0.5 text-[10px] font-bold ' +
                        (fileName
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800')
                      }
                      title={fileName || 'Belum diunggah'}
                    >
                      {fileName ? `✓ ${fileName}` : 'Belum diunggah'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-emerald-200/60 pt-3">
            <span className="text-xs text-slate-500">Status Pendaftaran:</span>
            <Badge status={createdApplicant.status} />
          </div>
        </div>

        {/* Print-only layout (Sesuai dokumen formulir) */}
        <div className="print-only mb-6 text-left text-xs">
          <div className="flex items-center gap-4 border-b-2 border-slate-900 pb-3 text-center">
            <div className="w-20">
              <img src="/logo.png" alt="Logo" className="w-16 h-16 object-contain mx-auto" />
            </div>
            <div className="flex-1 text-center">
              <h2 className="text-sm font-black uppercase">{schoolProfile.foundation}</h2>
              <h1 className="text-base font-black uppercase tracking-wider">{schoolProfile.name}</h1>
              <p className="text-[11px] text-slate-600">RW.003 KELURAHAN KEDUNG BADAK</p>
              <p className="text-[10px] text-slate-500">
                {schoolProfile.address}
              </p>
              <p className="text-[10px] text-slate-500">
                SK Yayasan: {schoolProfile.skYayasan} • NPSN: {schoolProfile.npsn} • Email: {schoolProfile.email}
              </p>
            </div>
          </div>

          <div className="my-4 text-center">
            <h3 className="font-black text-sm uppercase underline">
              FORMULIR PENDAFTARAN MURID BARU
            </h3>
            <p className="text-[11px] font-mono mt-1">No. Registrasi: {createdApplicant.id}</p>
          </div>

          <div className="space-y-3">
            <div>
              <p className="font-bold uppercase border-b pb-0.5 mb-1.5 text-emerald-900">DATA ANAK</p>
              <table className="w-full">
                <tbody>
                  <tr><td className="w-48 py-0.5">Nama lengkap</td><td>: {createdApplicant.name}</td></tr>
                  <tr><td className="py-0.5">Nama panggilan</td><td>: {createdApplicant.nickname || '—'}</td></tr>
                  <tr><td className="py-0.5">Tempat / tanggal lahir</td><td>: {createdApplicant.birth || '—'}</td></tr>
                  <tr><td className="py-0.5">Jenis kelamin</td><td>: {createdApplicant.gender}</td></tr>
                  <tr><td className="py-0.5">Anak ke -</td><td>: {createdApplicant.childOrder} dari {createdApplicant.totalSiblings} bersaudara</td></tr>
                  <tr><td className="py-0.5">Tinggi / Berat badan</td><td>: {createdApplicant.height || '—'} cm / {createdApplicant.weight || '—'} kg</td></tr>
                  <tr><td className="py-0.5">Hobi</td><td>: {createdApplicant.hobby || '—'}</td></tr>
                  <tr><td className="py-0.5">Penyakit berat pernah diderita</td><td>: {createdApplicant.medicalHistory || 'Tidak ada'}</td></tr>
                </tbody>
              </table>
            </div>

            <div>
              <p className="font-bold uppercase border-b pb-0.5 mb-1.5 text-emerald-900">ORANG TUA / WALI</p>
              <table className="w-full">
                <tbody>
                  <tr><td className="w-48 py-0.5">Nama Ayah</td><td>: {createdApplicant.father?.name || createdApplicant.parent}</td></tr>
                  <tr><td className="py-0.5">Pekerjaan Ayah</td><td>: {createdApplicant.father?.job || '—'}</td></tr>
                  <tr><td className="py-0.5">No HP/Telp Ayah</td><td>: {createdApplicant.father?.phone || createdApplicant.phone}</td></tr>
                  <tr><td className="py-0.5">Nama Ibu</td><td>: {createdApplicant.mother?.name || '—'}</td></tr>
                  <tr><td className="py-0.5">Pekerjaan Ibu</td><td>: {createdApplicant.mother?.job || '—'}</td></tr>
                  <tr><td className="py-0.5">No HP/Telp Ibu</td><td>: {createdApplicant.mother?.phone || '—'}</td></tr>
                  <tr><td className="py-0.5">Alamat</td><td>: {createdApplicant.address}</td></tr>
                </tbody>
              </table>
            </div>

            <div>
              <p className="font-bold uppercase border-b pb-0.5 mb-1.5 text-emerald-900">KELENGKAPAN BERKAS</p>
              <table className="w-full">
                <tbody>
                  {requiredDocs.map((doc) => {
                    const fileName = getUploadedDocName(createdApplicant, doc.key);
                    return (
                      <tr key={doc.key}>
                        <td className="w-48 py-0.5">{doc.label}</td>
                        <td>: {fileName ? `${fileName} (Terlampir)` : 'Belum diunggah'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-8 flex items-end justify-between text-xs">
            <div className="h-32 w-24 border border-slate-400 bg-white flex items-center justify-center overflow-hidden text-center text-[10px] text-slate-500">
              {showPhoto ? (
                <img
                  src={photoUrl}
                  alt={`Pas foto ${createdApplicant.name}`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span>
                  Pas Foto
                  <br />
                  3 x 4 cm
                </span>
              )}
            </div>
            <div className="text-right">
              <p>Bogor, {createdApplicant.date}</p>
              <p className="mt-1">Yang bertandatangan dibawah ini,</p>
              <div className="my-8 text-slate-300 italic text-[11px]">(Tanda Tangan)</div>
              <p className="font-bold underline">({createdApplicant.parent})</p>
              <p className="text-[10px] text-slate-500">Nama dan Tanda tangan orang tua/wali</p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="no-print space-y-2">
          <button
            onClick={() => window.print()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-800 py-3 text-xs font-bold text-white shadow-lg shadow-emerald-900/10 transition-all hover:bg-emerald-900"
          >
            <Printer size={16} /> Cetak Bukti Pendaftaran (PDF)
          </button>

          <button
            onClick={() => {
              setRole(currentUser?.role === 'admin' ? 'admin' : 'user-dashboard');
              setFormStep(1);
            }}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 py-3 text-xs font-bold text-emerald-900 transition-colors hover:bg-emerald-100 shadow-sm"
          >
            <LayoutDashboard size={15} /> Buka Dashboard {currentUser?.role === 'admin' ? 'Admin' : 'Orang Tua / Wali'}
          </button>

          <button
            onClick={() => {
              setRole('status');
              if (createdApplicant?.id) {
                setStatusQuery(createdApplicant.id);
                setStatusResult(createdApplicant);
              }
            }}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white py-3 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50"
          >
            Cek Status Pendaftaran
          </button>

          <button
            onClick={() => {
              setRole('home');
              setFormStep(1);
            }}
            className="inline-flex w-full items-center justify-center gap-2 pt-2 text-xs font-semibold text-slate-400 transition-colors hover:text-slate-600"
          >
            <Home size={13} /> Kembali ke Beranda Utama
          </button>
        </div>
      </div>
    </div>
  );
}
