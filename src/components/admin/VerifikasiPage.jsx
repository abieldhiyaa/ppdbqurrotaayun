import React, { useState, useEffect } from 'react';
import {
  ChevronRight,
  CheckCircle2,
  FileCheck2,
  AlertCircle,
  FileText,
  Clock,
  Save,
  User,
  Eye,
  MessageCircle,
  Copy,
  Check,
  ExternalLink,
} from 'lucide-react';
import { Badge, Card, EmptyState } from '../ui/SharedComponents';
import { statuses, requiredDocs } from '../../data/dummyData';
import { useApp } from '../../context/AppContext';
import DocumentPreviewModal from '../ui/DocumentPreviewModal';
import { buildLocalWhatsAppNotification } from '../../utils/whatsapp';

export default function VerifikasiPage() {
  const {
    applicants,
    selectedApplicantId,
    setSelectedApplicantId,
    updateVerification,
    announcementSettings,
    schoolProfile,
  } = useApp();

  const [filterVerif, setFilterVerif] = useState('Semua');
  const selected = applicants.find((a) => a.id === selectedApplicantId) || applicants[0];

  const [currentStatus, setCurrentStatus] = useState('Menunggu verifikasi');
  const [note, setNote] = useState('');
  const [docChecks, setDocChecks] = useState({
    akta: true,
    kk: true,
    foto: true,
  });
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [previewDoc, setPreviewDoc] = useState('akta');
  const [sendWaOnSave, setSendWaOnSave] = useState(true);
  const [waFeedback, setWaFeedback] = useState(null);
  const [copiedWa, setCopiedWa] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Sync state when selected applicant changes
  useEffect(() => {
    if (selected) {
      setCurrentStatus(selected.status);
      setNote(selected.verificationNote || '');
      setDocChecks({
        akta: Boolean(selected.files?.akta),
        kk: Boolean(selected.files?.kk),
        foto: Boolean(selected.files?.foto),
      });
    }
  }, [selectedApplicantId, selected]);

  useEffect(() => {
    setWaFeedback(null);
    setCopiedWa(false);
  }, [selectedApplicantId]);

  async function handleSaveVerification() {
    if (!selected || isSaving) return;
    setIsSaving(true);
    try {
      const allDocsValid = docChecks.akta && docChecks.kk && docChecks.foto;
      const docsStatus = allDocsValid ? 'Lengkap' : 'Belum lengkap';
      const waResult = await updateVerification(
        selected.id,
        currentStatus,
        note,
        docsStatus,
        sendWaOnSave,
        docChecks
      );

      if (sendWaOnSave && currentStatus !== 'Menunggu verifikasi') {
        const localFallback = buildLocalWhatsAppNotification({
          applicant: selected,
          status: currentStatus,
          note,
          announcementSettings,
          schoolProfile,
        });
        setWaFeedback(waResult || localFallback);
      } else {
        setWaFeedback(null);
      }
    } finally {
      setIsSaving(false);
    }
  }

  async function handleCopyMessage(text) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedWa(true);
      setTimeout(() => setCopiedWa(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  }

  const filteredList = applicants.filter((a) => {
    if (filterVerif === 'Menunggu') return a.status === 'Menunggu verifikasi';
    if (filterVerif === 'Perlu Perbaikan') return a.status === 'Perlu perbaikan';
    if (filterVerif === 'Diterima') return a.status === 'Diterima';
    return true;
  });

  return (
    <>
      <div>
        <h2 className="text-xl font-black text-slate-900">
          Verifikasi Data &amp; Dokumen Pendaftar
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Periksa keabsahan berkas fisik/digital, beri catatan perbaikan, dan tetapkan keputusan seleksi.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[.9fr_1.1fr]">
        {/* Left: Applicant List */}
        <Card className="animate-fade-in-up p-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <span className="text-xs font-bold text-slate-700">Daftar Antrean Berkas</span>
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-800">
              {filteredList.length} Pendaftar
            </span>
          </div>

          {/* Quick tab filter */}
          <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1 text-xs">
            {['Semua', 'Menunggu', 'Perlu Perbaikan', 'Diterima'].map((tab) => (
              <button
                key={tab}
                onClick={() => setFilterVerif(tab)}
                className={
                  'whitespace-nowrap rounded-lg px-2.5 py-1 font-bold transition-colors ' +
                  (filterVerif === tab
                    ? 'bg-emerald-800 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200')
                }
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="mt-3 max-h-[460px] space-y-2.5 overflow-y-auto pr-1">
            {filteredList.map((a) => (
              <button
                key={a.id}
                onClick={() => setSelectedApplicantId(a.id)}
                className={
                  'flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition-all duration-200 ' +
                  (selected?.id === a.id
                    ? 'border-emerald-400 bg-emerald-50/70 shadow-sm'
                    : 'border-slate-100 bg-white hover:bg-slate-50')
                }
              >
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-100 font-black text-emerald-800">
                  {a.name[0]}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <p className="truncate text-xs font-bold text-slate-900">{a.name}</p>
                    <Badge status={a.status} />
                  </div>
                  <p className="font-mono text-[11px] text-slate-400">{a.id} · Wali: {a.parent}</p>
                </div>
                <ChevronRight size={15} className="shrink-0 text-slate-300" />
              </button>
            ))}

            {filteredList.length === 0 && (
              <div className="py-8 text-center text-xs text-slate-400">
                Tidak ada pendaftar pada filter ini.
              </div>
            )}
          </div>
        </Card>

        {/* Right: Verification Workplace Panel */}
        <Card className="animate-slide-in-right p-6">
          {selected ? (
            <>
              {/* Header */}
              <div className="flex items-start justify-between border-b border-slate-100 pb-5">
                <div>
                  <span className="font-mono text-xs font-bold text-emerald-800">
                    {selected.id}
                  </span>
                  <h3 className="mt-1 text-xl font-black text-slate-900">
                    {selected.name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Terdaftar: {selected.date} · Usia: {selected.age || '4 tahun'}
                  </p>
                </div>
                <Badge status={currentStatus} />
              </div>

              {/* Data Summary Grid */}
              <div className="my-5 grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-xl bg-slate-50 p-2.5">
                  <p className="text-slate-400">Nama Panggilan</p>
                  <p className="mt-0.5 font-bold text-slate-800">{selected.nickname || selected.name}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-2.5">
                  <p className="text-slate-400">Tempat &amp; Tanggal Lahir</p>
                  <p className="mt-0.5 font-bold text-slate-800">{selected.birth || '—'}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-2.5">
                  <p className="text-slate-400">Tinggi / Berat Badan</p>
                  <p className="mt-0.5 font-bold text-slate-800">
                    {selected.height ? `${selected.height} cm` : '—'} / {selected.weight ? `${selected.weight} kg` : '—'}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-2.5">
                  <p className="text-slate-400">Riwayat Penyakit Berat</p>
                  <p className="mt-0.5 font-bold text-slate-800">{selected.medicalHistory || 'Tidak ada'}</p>
                </div>
                <div className="col-span-2 rounded-xl bg-slate-50 p-2.5">
                  <p className="text-slate-400">Orang Tua (Ayah / Ibu)</p>
                  <p className="mt-0.5 font-bold text-slate-800">
                    {selected.father?.name ? `Ayah: ${selected.father.name}` : ''} {selected.mother?.name ? `• Ibu: ${selected.mother.name}` : `• Wali: ${selected.parent}`}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Kontak: {selected.phone}</p>
                </div>
                <div className="col-span-2 rounded-xl bg-slate-50 p-2.5">
                  <p className="text-slate-400">Alamat Tempat Tinggal</p>
                  <p className="mt-0.5 font-medium text-slate-700">{selected.address}</p>
                </div>
              </div>

              {/* Document Checklist & Inspection */}
              <div className="rounded-2xl border border-slate-100 p-4">
                <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Checklist Verifikasi Dokumen:
                </p>
                <div className="mt-3 space-y-2 text-xs">
                  {[
                    { key: 'akta', label: 'Akta Kelahiran' },
                    { key: 'kk', label: 'Kartu Keluarga (KK)' },
                    { key: 'foto', label: 'Pas Foto Anak' },
                  ].map((doc) => {
                    const rawFile = selected.files && selected.files[doc.key];
                    const hasFile = typeof rawFile === 'object' ? rawFile?.name : rawFile;
                    const isChecked = docChecks[doc.key];
                    return (
                      <div
                        key={doc.key}
                        className="flex items-center justify-between rounded-xl bg-slate-50 p-3"
                      >
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) =>
                              setDocChecks({
                                ...docChecks,
                                [doc.key]: e.target.checked,
                              })
                            }
                            className="h-4 w-4 rounded text-emerald-700 focus:ring-emerald-500"
                          />
                          <div>
                            <span className="font-bold text-slate-800">{doc.label}</span>
                            <span className="ml-2 font-mono text-[11px] text-slate-400">
                              ({hasFile || 'tidak ada berkas'})
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setPreviewDoc(doc.key);
                              setIsPreviewOpen(true);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-50 transition-colors shadow-sm"
                            title="Buka pratinjau dokumen digital"
                          >
                            <Eye size={12} /> Pratinjau
                          </button>
                          <span
                            className={
                              'font-bold text-[11px] ' +
                              (isChecked ? 'text-emerald-700' : 'text-amber-700')
                            }
                          >
                            {isChecked ? 'Terverifikasi' : 'Perlu Diperbaiki'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Status Update & Decision */}
              <div className="mt-5 rounded-2xl border border-emerald-100 bg-emerald-50/40 p-4">
                <p className="text-xs font-extrabold text-emerald-950">
                  Keputusan Status Pendaftaran:
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {statuses.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setCurrentStatus(s)}
                      className={
                        'rounded-xl py-2 px-2 text-xs font-bold transition-all ' +
                        (currentStatus === s
                          ? 'bg-emerald-800 text-white shadow-md'
                          : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50')
                      }
                    >
                      {s}
                    </button>
                  ))}
                </div>

                {/* Verifier Note */}
                <div className="mt-4">
                  <label htmlFor="verif-note" className="block text-xs font-bold text-slate-700">
                    Catatan Verifikator untuk Orang Tua / Wali:
                  </label>
                  <textarea
                    id="verif-note"
                    rows="3"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Contoh: Seluruh berkas lengkap / Mohon unggah ulang KK yang lebih jelas..."
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white p-3 text-xs outline-none transition-all focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50"
                  />
                  <p className="mt-1 text-[11px] text-slate-400">
                    Catatan ini akan langsung tampil pada Dashboard User dan halaman pengumuman seleksi.
                  </p>
                </div>

                <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-emerald-950">
                    <input
                      type="checkbox"
                      checked={sendWaOnSave}
                      onChange={(e) => setSendWaOnSave(e.target.checked)}
                      className="h-4 w-4 rounded text-emerald-700 focus:ring-emerald-500"
                    />
                    <span>Siapkan / kirim notifikasi WhatsApp otomatis ke orang tua</span>
                  </label>

                  <button
                    onClick={handleSaveVerification}
                    disabled={isSaving}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-800 px-5 py-2.5 text-xs font-bold text-white shadow-md transition-all hover:bg-emerald-900 disabled:opacity-60"
                  >
                    <Save size={15} /> {isSaving ? 'Menyimpan...' : 'Simpan Hasil Verifikasi'}
                  </button>
                </div>

                {/* Panel Notifikasi WhatsApp */}
                {waFeedback && (
                  <div
                    className={
                      'mt-4 rounded-2xl border bg-white p-4 text-xs shadow-sm ' +
                      (waFeedback.sent
                        ? 'border-emerald-200'
                        : waFeedback.mode === 'gateway_error'
                        ? 'border-rose-200'
                        : 'border-amber-200')
                    }
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <div className="flex items-center gap-2">
                        <div
                          className={
                            'grid h-8 w-8 place-items-center rounded-xl ' +
                            (waFeedback.sent
                              ? 'bg-emerald-100 text-emerald-700'
                              : waFeedback.mode === 'gateway_error'
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-amber-100 text-amber-700')
                          }
                        >
                          <MessageCircle size={16} />
                        </div>
                        <div>
                          <p className="font-extrabold text-slate-900">
                            {waFeedback.sent
                              ? 'Notifikasi WhatsApp Terkirim Otomatis'
                              : waFeedback.mode === 'gateway_error'
                              ? 'Pengiriman Otomatis Gagal — Gunakan 1-Klik'
                              : 'Surat Pengumuman WhatsApp Siap Dikirim'}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Tujuan: {waFeedback.targetPhone ? `+${waFeedback.targetPhone}` : 'Nomor WA belum tersedia'}
                            {waFeedback.sent && waFeedback.id
                              ? ` · ID Gateway: ${Array.isArray(waFeedback.id) ? waFeedback.id.join(', ') : waFeedback.id}`
                              : ''}
                          </p>
                        </div>
                      </div>
                      <span
                        className={
                          'rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ' +
                          (waFeedback.sent
                            ? 'bg-emerald-100 text-emerald-800'
                            : waFeedback.mode === 'gateway_error'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800')
                        }
                      >
                        {waFeedback.sent
                          ? '✓ Terkirim via Gateway'
                          : waFeedback.mode === 'gateway_error'
                          ? 'Gagal Gateway'
                          : 'Mode 1-Klik WhatsApp'}
                      </span>
                    </div>

                    {waFeedback.sent ? (
                      <p className="mt-2.5 text-[11px] text-emerald-700">
                        Pesan telah dikirim otomatis ke orang tua melalui Fonnte Gateway. Tombol kirim manual disembunyikan agar tidak terjadi pesan ganda.
                      </p>
                    ) : (
                      waFeedback.reason && (
                        <p
                          className={
                            'mt-2.5 text-[11px] ' +
                            (waFeedback.mode === 'gateway_error'
                              ? 'text-rose-700'
                              : 'text-slate-500')
                          }
                        >
                          {waFeedback.reason}
                        </p>
                      )
                    )}

                    <pre className="mt-3 max-h-48 overflow-y-auto whitespace-pre-wrap rounded-xl border border-slate-100 bg-slate-50 p-3 font-sans text-[11px] leading-relaxed text-slate-700">
                      {waFeedback.message}
                    </pre>

                    <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopyMessage(waFeedback.message)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                      >
                        {copiedWa ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                        {copiedWa ? 'Tersalin!' : 'Salin Teks Surat'}
                      </button>

                      {!waFeedback.sent && waFeedback.waLink && (
                        <a
                          href={waFeedback.waLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-emerald-700"
                        >
                          <MessageCircle size={13} /> Kirim ke WhatsApp Orang Tua <ExternalLink size={12} />
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <EmptyState
              icon={FileCheck2}
              title="Pilih pendaftar untuk diverifikasi"
              description="Pilih salah satu calon peserta didik dari antrean sebelah kiri."
            />
          )}
        </Card>
      </div>

      {/* Modal Pratinjau Dokumen */}
      <DocumentPreviewModal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        initialDoc={previewDoc}
        applicant={selected}
      />
    </>
  );
}
