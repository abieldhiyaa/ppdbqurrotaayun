import React, { useEffect, useState } from 'react';
import { X, FileText, CheckCircle2, User, Eye, ExternalLink, Download } from 'lucide-react';
import { getUploadedDocName, getUploadedDocUrl } from '../../utils/documents';

function detectFileKind({ fileObj, mimeType, fileName, url }) {
  const mime = (fileObj?.type || mimeType || '').toLowerCase();
  if (mime === 'application/pdf') return 'pdf';
  if (mime.startsWith('image/')) return 'image';

  const source = (fileName || url || '').split('?')[0].toLowerCase();
  if (source.endsWith('.pdf')) return 'pdf';
  if (/\.(jpg|jpeg|png|webp|gif)$/.test(source)) return 'image';
  return 'unknown';
}

function getLocalFileObj(raw) {
  if (!raw) return null;
  if (raw instanceof File) return raw;
  if (typeof raw === 'object' && raw.file instanceof File) return raw.file;
  return null;
}

export default function DocumentPreviewModal({
  isOpen,
  onClose,
  initialDoc = 'akta',
  applicant,
}) {
  const [activeDoc, setActiveDoc] = useState(initialDoc);
  const [loadErrors, setLoadErrors] = useState({});
  const [localUrls, setLocalUrls] = useState({ akta: '', kk: '', foto: '' });

  useEffect(() => {
    setActiveDoc(initialDoc);
    setLoadErrors({});
  }, [initialDoc, applicant?.id, isOpen]);

  useEffect(() => {
    const keys = ['akta', 'kk', 'foto'];
    const created = {};
    const nextUrls = { akta: '', kk: '', foto: '' };

    for (const key of keys) {
      const fileObj = getLocalFileObj(applicant?.files?.[key]);
      if (fileObj) {
        const objectUrl = URL.createObjectURL(fileObj);
        created[key] = objectUrl;
        nextUrls[key] = objectUrl;
      }
    }

    setLocalUrls(nextUrls);
    return () => {
      for (const url of Object.values(created)) {
        URL.revokeObjectURL(url);
      }
    };
  }, [applicant?.files?.akta, applicant?.files?.kk, applicant?.files?.foto]);

  if (!isOpen || !applicant) return null;

  const childName = applicant.name || 'Calon Siswa';
  const childNik = applicant.nik || '3271046508210002';
  const birthInfo =
    applicant.birth ||
    `${applicant.birthPlace || 'Bogor'}, ${applicant.birthDate || '12 Agustus 2022'}`;
  const fatherName = applicant.father?.name || applicant.parent || 'Bapak Rahmat Hidayat';
  const motherName = applicant.mother?.name || 'Ibu Dewi Lestari';
  const address =
    applicant.address ||
    'Perum Griya Cimanggu Indah C-14, Kedung Badak, Tanah Sareal, Kota Bogor';
  const regId = applicant.id || 'QA-2027-001';

  const getDocName = (key, fallback) => getUploadedDocName(applicant, key) || fallback;

  function resolveDocPreview(key) {
    const fileObj = getLocalFileObj(applicant?.files?.[key]);
    const url = localUrls[key] || getUploadedDocUrl(applicant, key);
    const fileName = getUploadedDocName(applicant, key) || fileObj?.name || '';
    const mimeType = applicant?.docDetails?.[key]?.mimeType || '';
    const kind = detectFileKind({ fileObj, mimeType, fileName, url });
    const hasError = Boolean(loadErrors[key]);
    return {
      url,
      fileName,
      kind,
      canRenderReal: Boolean(url) && !hasError,
    };
  }

  function renderRealDocHeader(label, docPreview, fallbackName) {
    return (
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs">
        <div className="min-w-0">
          <p className="font-extrabold text-emerald-950">{label} (Berkas Asli)</p>
          <p className="truncate font-mono text-[11px] text-emerald-800/80">
            {docPreview.fileName || fallbackName}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <a
            href={docPreview.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1.5 text-[11px] font-bold text-emerald-800 hover:bg-emerald-50"
          >
            <ExternalLink size={12} /> Buka di Tab Baru
          </a>
          <a
            href={docPreview.url}
            download={docPreview.fileName || fallbackName}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-800 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-900"
          >
            <Download size={12} /> Unduh
          </a>
        </div>
      </div>
    );
  }

  function renderRealDocViewer(key, label, fallbackName) {
    const docPreview = resolveDocPreview(key);
    if (!docPreview.canRenderReal) return null;

    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-4 shadow-md">
        {renderRealDocHeader(label, docPreview, fallbackName)}

        {docPreview.kind === 'pdf' ? (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
            <iframe
              title={`Pratinjau ${label} ${childName}`}
              src={docPreview.url}
              className="h-[460px] w-full border-0 bg-white"
              onError={() => setLoadErrors((prev) => ({ ...prev, [key]: true }))}
            />
          </div>
        ) : docPreview.kind === 'image' ? (
          <div className="flex justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2">
            <img
              src={docPreview.url}
              alt={`${label} ${childName}`}
              className="max-h-[460px] w-auto rounded-lg object-contain"
              onError={() => setLoadErrors((prev) => ({ ...prev, [key]: true }))}
            />
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-8 text-center text-xs text-slate-600">
            <FileText size={32} className="mx-auto mb-2 text-emerald-700" />
            <p className="font-bold text-slate-800">
              Format berkas tidak dapat dipratinjau langsung di dalam kotak ini.
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Klik tombol <strong>Buka di Tab Baru</strong> atau <strong>Unduh</strong> di atas untuk melihat file asli.
            </p>
          </div>
        )}
      </div>
    );
  }

  const aktaReal = renderRealDocViewer('akta', 'Akta Kelahiran', 'akta_kelahiran_resmi.pdf');
  const kkReal = renderRealDocViewer('kk', 'Kartu Keluarga (KK)', 'kartu_keluarga_asli.pdf');
  const fotoPreview = resolveDocPreview('foto');
  const showRealPhoto = fotoPreview.canRenderReal;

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
                {childName} • No. Registrasi:{' '}
                <span className="font-mono font-bold text-emerald-700">{regId}</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Tutup pratinjau"
            className="rounded-xl p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
          >
            <X size={20} />
          </button>
        </div>

        {/* Tab selection */}
        <div className="flex overflow-x-auto border-b border-slate-100 bg-slate-50/80 px-6 pt-3">
          {[
            { key: 'akta', label: 'Akta Kelahiran' },
            { key: 'kk', label: 'Kartu Keluarga (KK)' },
            { key: 'foto', label: 'Pas Foto Anak (3x4)' },
          ].map((tab) => {
            const tabPreview = resolveDocPreview(tab.key);
            return (
              <button
                key={tab.key}
                onClick={() => setActiveDoc(tab.key)}
                className={
                  'flex shrink-0 items-center gap-2 border-b-2 px-5 py-3 text-xs font-extrabold transition-all ' +
                  (activeDoc === tab.key
                    ? 'rounded-t-xl border-emerald-800 bg-white text-emerald-900 shadow-sm'
                    : 'border-transparent text-slate-500 hover:text-slate-800')
                }
              >
                <FileText size={14} /> {tab.label}
                {tabPreview.canRenderReal ? (
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                    Berkas Asli
                  </span>
                ) : getUploadedDocName(applicant, tab.key) ? (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                    Tercatat
                  </span>
                ) : (
                  <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] text-slate-600">
                    Simulasi
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Document Content Viewport */}
        <div className="flex-1 overflow-y-auto bg-slate-100/60 p-6">
          {/* ─── 1. AKTA KELAHIRAN ─── */}
          {activeDoc === 'akta' &&
            (aktaReal || (
              <div className="mx-auto max-w-xl rounded-2xl border-4 border-double border-amber-900/30 bg-[#fffdfa] p-8 font-serif text-slate-800 shadow-md">
                <div className="text-center">
                  <div className="mx-auto grid h-12 w-12 place-items-center rounded-full border border-amber-200 bg-amber-50 font-sans text-sm font-black text-amber-800">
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
                    Berdasarkan Akta Kelahiran Nomor{' '}
                    <span className="font-mono font-bold">3271-LU-12082022-0012</span> menurut
                    stbld tahun 2022 bahwa di:
                  </p>
                  <div className="space-y-1.5 rounded-xl border border-amber-200/60 bg-amber-50/50 p-4 font-sans">
                    <div className="flex justify-between">
                      <span className="text-[11px] text-slate-500">Tempat, Tanggal Lahir</span>
                      <span className="font-bold text-slate-900">{birthInfo}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[11px] text-slate-500">Telah Lahir</span>
                      <span className="text-sm font-black uppercase text-emerald-950">
                        {childName}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[11px] text-slate-500">
                        Nomor Induk Kependudukan (NIK)
                      </span>
                      <span className="font-mono font-bold text-slate-800">{childNik}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[11px] text-slate-500">Jenis Kelamin</span>
                      <span className="font-bold text-slate-800">
                        {applicant.gender || 'Perempuan'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[11px] text-slate-500">Anak ke-</span>
                      <span className="font-bold text-slate-800">
                        {applicant.childOrder || '1'} dari {applicant.totalSiblings || '1'}{' '}
                        bersaudara
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-amber-200/50 pt-1.5">
                      <span className="text-[11px] text-slate-500">Nama Orang Tua</span>
                      <span className="font-bold text-slate-900">
                        Ayah: {fatherName} • Ibu: {motherName}
                      </span>
                    </div>
                  </div>

                  <div className="mt-6 flex items-end justify-between pt-4 font-sans">
                    <div className="text-[10px] text-slate-400">
                      <p>
                        File lampiran:{' '}
                        <strong className="font-mono text-slate-600">
                          {getDocName('akta', 'akta_kelahiran_resmi.pdf')}
                        </strong>
                      </p>
                      <p className="mt-1 flex items-center gap-1 font-bold text-amber-700">
                        Pratinjau simulasi — file asli belum tersedia di server.
                      </p>
                    </div>
                    <div className="text-center text-xs">
                      <p className="text-[11px] text-slate-500">Bogor, Catatan Sipil</p>
                      <div className="mx-auto my-1 grid h-12 w-12 place-items-center rounded border border-slate-300 bg-white font-mono text-[9px] text-slate-400">
                        [QR-VALID]
                      </div>
                      <p className="text-[11px] font-bold text-slate-800">Kepala Dinas Dukcapil</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}

          {/* ─── 2. KARTU KELUARGA ─── */}
          {activeDoc === 'kk' &&
            (kkReal || (
              <div className="mx-auto max-w-2xl rounded-2xl border border-slate-300 bg-white p-6 font-sans text-slate-800 shadow-md">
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
                    <p className="text-[11px] text-slate-400">Nama Kepala Keluarga</p>
                    <p className="font-bold uppercase text-slate-800">{fatherName}</p>
                    <p className="mt-2 text-[11px] text-slate-400">Alamat Lengkap</p>
                    <p className="font-medium text-slate-700">{address}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] text-slate-400">Kecamatan / Kota</p>
                    <p className="font-bold text-slate-800">Tanah Sareal, Kota Bogor</p>
                    <p className="mt-2 text-[11px] text-slate-400">Provinsi</p>
                    <p className="font-medium text-slate-700">Jawa Barat</p>
                  </div>
                </div>

                <div className="mt-4 overflow-x-auto">
                  <table className="w-full border border-slate-200 text-left text-[11px]">
                    <thead className="border-b border-slate-200 bg-slate-100 font-bold text-slate-700">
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

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 text-[11px] text-slate-400">
                  <span>
                    File:{' '}
                    <strong className="font-mono text-slate-600">
                      {getDocName('kk', 'kartu_keluarga_asli.pdf')}
                    </strong>
                  </span>
                  <span className="flex items-center gap-1 font-bold text-amber-700">
                    Pratinjau simulasi — file asli belum tersedia di server.
                  </span>
                </div>
              </div>
            ))}

          {/* ─── 3. PAS FOTO ANAK ─── */}
          {activeDoc === 'foto' && (
            <div className="mx-auto max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-md">
              <p className="text-xs font-black uppercase tracking-wider text-slate-400">
                PAS FOTO CALON SISWA
              </p>
              <p className="mb-4 text-[11px] text-slate-500">
                Standar pendaftaran PAUD: Ukuran 3 x 4 cm
              </p>

              {showRealPhoto ? (
                <div className="relative mx-auto h-56 w-44 overflow-hidden rounded-xl border-4 border-white bg-slate-100 shadow-xl">
                  <img
                    src={fotoPreview.url}
                    alt={`Pas foto ${childName}`}
                    className="h-full w-full object-cover"
                    onError={() => setLoadErrors((prev) => ({ ...prev, foto: true }))}
                  />
                  <span className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-black/50 px-2.5 py-0.5 font-mono text-[10px] text-white backdrop-blur-sm">
                    3 x 4 cm
                  </span>
                </div>
              ) : (
                <div className="relative mx-auto flex h-56 w-44 flex-col items-center justify-center overflow-hidden rounded-xl border-4 border-white bg-gradient-to-b from-red-600 to-red-700 text-white shadow-xl">
                  <div className="mb-2 grid h-24 w-24 place-items-center rounded-full border-2 border-white/60 bg-white/20">
                    <User size={50} className="text-white drop-shadow" />
                  </div>
                  <div className="rounded-full bg-black/30 px-3 py-1 text-[11px] font-black tracking-wide backdrop-blur-sm">
                    {applicant.gender === 'Laki-laki' ? '👦 Calon Murid' : '👧 Calon Murid'}
                  </div>
                  <span className="absolute bottom-2 font-mono text-[10px] text-white/80">
                    3 x 4 cm
                  </span>
                </div>
              )}

              <div className="mt-5 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                <p className="font-extrabold text-slate-900">{childName}</p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Tahun Ajaran {applicant.schoolYear || '2027/2028'}
                </p>
                <p className="mt-1 font-mono text-[10px] text-slate-400">
                  File: {getDocName('foto', 'pas_foto_3x4.jpg')}
                </p>
                {showRealPhoto ? (
                  <div className="mt-3 flex justify-center gap-2">
                    <a
                      href={fotoPreview.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-50"
                    >
                      <ExternalLink size={11} /> Buka
                    </a>
                    <a
                      href={fotoPreview.url}
                      download={fotoPreview.fileName || 'pas_foto_3x4.jpg'}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-800 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-900"
                    >
                      <Download size={11} /> Unduh
                    </a>
                  </div>
                ) : (
                  <p className="mt-1.5 text-[10px] font-semibold text-amber-700">
                    Pratinjau simulasi — file gambar belum tersedia untuk ditampilkan.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-100 bg-white px-6 py-4">
          <span className="flex items-center gap-1.5 text-xs text-slate-500">
            <CheckCircle2 size={14} className="text-emerald-700" />
            Pratinjau dokumen PPDB SPS Qurrota A&apos;yun
          </span>
          <button
            onClick={onClose}
            className="rounded-xl bg-emerald-800 px-5 py-2.5 text-xs font-bold text-white shadow-md transition-all hover:bg-emerald-900"
          >
            Selesai / Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
