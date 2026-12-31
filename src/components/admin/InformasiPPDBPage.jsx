import React, { useEffect, useState } from 'react';
import { BookOpen, Eye, MapPin, Save, Sparkles, ListChecks } from 'lucide-react';
import { Card } from '../ui/SharedComponents';
import { useApp } from '../../context/AppContext';
import { defaultLandingContent } from '../../data/dummyData';

const TABS = [
  { key: 'hero', label: 'Hero & CTA', icon: Sparkles },
  { key: 'info', label: 'Info & Alur', icon: ListChecks },
  { key: 'location', label: 'Profil, Kontak & Peta', icon: MapPin },
];

export default function InformasiPPDBPage() {
  const { announcement, schoolProfile, saveLandingInfo, setRole } = useApp();
  const [activeTab, setActiveTab] = useState('hero');
  const [saving, setSaving] = useState(false);

  const [infoForm, setInfoForm] = useState({
    title: announcement.title || '',
    period: announcement.period || '',
    quota: announcement.quota || '',
    quotaLimit: announcement.quotaLimit ?? 60,
    description: announcement.description || '',
    landingContent: {
      ...defaultLandingContent,
      ...(announcement.landingContent || {}),
    },
  });

  const [schoolForm, setSchoolForm] = useState({
    foundation: schoolProfile.foundation || '',
    name: schoolProfile.name || '',
    address: schoolProfile.address || '',
    city: schoolProfile.city || '',
    npsn: schoolProfile.npsn || '',
    operationalLicense: schoolProfile.operationalLicense || '',
    email: schoolProfile.email || '',
    phone: schoolProfile.phone || '',
  });

  useEffect(() => {
    setInfoForm({
      title: announcement.title || '',
      period: announcement.period || '',
      quota: announcement.quota || '',
      quotaLimit: announcement.quotaLimit ?? 60,
      description: announcement.description || '',
      landingContent: {
        ...defaultLandingContent,
        ...(announcement.landingContent || {}),
      },
    });
  }, [announcement]);

  useEffect(() => {
    setSchoolForm({
      foundation: schoolProfile.foundation || '',
      name: schoolProfile.name || '',
      address: schoolProfile.address || '',
      city: schoolProfile.city || '',
      npsn: schoolProfile.npsn || '',
      operationalLicense: schoolProfile.operationalLicense || '',
      email: schoolProfile.email || '',
      phone: schoolProfile.phone || '',
    });
  }, [schoolProfile]);

  const lc = infoForm.landingContent;
  const flowSteps =
    Array.isArray(lc.flowSteps) && lc.flowSteps.length > 0
      ? lc.flowSteps
      : defaultLandingContent.flowSteps;

  function updateInfoField(key, value) {
    setInfoForm((prev) => ({ ...prev, [key]: value }));
  }

  function updateLandingField(key, value) {
    setInfoForm((prev) => ({
      ...prev,
      landingContent: { ...prev.landingContent, [key]: value },
    }));
  }

  function updateFlowStep(index, field, value) {
    const nextSteps = flowSteps.map((step, i) =>
      i === index ? { ...step, [field]: value } : step
    );
    updateLandingField('flowSteps', nextSteps);
  }

  function updateSchoolField(key, value) {
    setSchoolForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await saveLandingInfo(
        {
          ...infoForm,
          quotaLimit: Number(infoForm.quotaLimit) || 60,
          landingContent: {
            ...infoForm.landingContent,
            flowSteps,
          },
        },
        schoolForm
      );
    } finally {
      setSaving(false);
    }
  }

  const mapQuery =
    (lc.mapsQuery && lc.mapsQuery.trim()) || schoolForm.address || 'Kota Bogor';
  const mapPreviewUrl = `https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&t=&z=16&ie=UTF8&iwloc=&output=embed`;

  const inputClass =
    'w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs outline-none transition-all duration-200 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50 hover:border-slate-300';

  return (
    <>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-black text-slate-900">
            Informasi PPDB &amp; Pengaturan Landing Page
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Atur seluruh teks, periode, kuota, alur pendaftaran, kontak admin, alamat, dan peta Google Maps di halaman utama.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setRole('home')}
          className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-2.5 text-xs font-bold text-emerald-800 transition-colors hover:bg-emerald-50"
        >
          <Eye size={15} /> Pratinjau Landing Page
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            className={
              'inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all ' +
              (activeTab === key
                ? 'bg-emerald-800 text-white shadow-md'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-emerald-50 hover:text-emerald-900')
            }
          >
            <Icon size={15} /> {label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSave}>
        <Card className="animate-fade-in-up p-6">
          {/* ─── TAB 1: HERO & CTA ─── */}
          {activeTab === 'hero' && (
            <div className="space-y-5">
              <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                <div className="rounded-xl bg-emerald-100 p-2.5 text-emerald-800">
                  <BookOpen size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    Bagian Hero &amp; Tombol Ajakan (CTA)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Tampilan paling atas dan banner ajakan di bagian bawah Landing Page.
                  </p>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <label className="block md:col-span-2">
                  <span className="mb-1.5 block text-xs font-bold text-slate-700">
                    Judul Informasi PPDB (Internal/Header)
                  </span>
                  <input
                    value={infoForm.title}
                    onChange={(e) => updateInfoField('title', e.target.value)}
                    className={inputClass}
                  />
                </label>

                <label className="block md:col-span-2">
                  <span className="mb-1.5 block text-xs font-bold text-slate-700">
                    Badge Hero (teks di atas judul)
                  </span>
                  <input
                    value={lc.heroBadge}
                    onChange={(e) => updateLandingField('heroBadge', e.target.value)}
                    className={inputClass}
                  />
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-bold text-slate-700">
                    Judul Utama Hero
                  </span>
                  <input
                    value={lc.heroTitle}
                    onChange={(e) => updateLandingField('heroTitle', e.target.value)}
                    className={inputClass}
                  />
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-bold text-slate-700">
                    Teks Sorotan Hero (warna hijau limau)
                  </span>
                  <input
                    value={lc.heroHighlight}
                    onChange={(e) => updateLandingField('heroHighlight', e.target.value)}
                    className={inputClass}
                  />
                </label>

                <label className="block md:col-span-2">
                  <span className="mb-1.5 block text-xs font-bold text-slate-700">
                    Deskripsi Hero
                  </span>
                  <textarea
                    rows="3"
                    value={infoForm.description}
                    onChange={(e) => updateInfoField('description', e.target.value)}
                    className={inputClass}
                  />
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-bold text-slate-700">
                    Label Tombol Utama Hero
                  </span>
                  <input
                    value={lc.ctaPrimaryLabel}
                    onChange={(e) => updateLandingField('ctaPrimaryLabel', e.target.value)}
                    className={inputClass}
                  />
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-bold text-slate-700">
                    Label Tombol Sekunder Hero
                  </span>
                  <input
                    value={lc.ctaSecondaryLabel}
                    onChange={(e) => updateLandingField('ctaSecondaryLabel', e.target.value)}
                    className={inputClass}
                  />
                </label>
              </div>

              <div className="border-t border-slate-100 pt-5">
                <h4 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Banner CTA Bagian Bawah
                </h4>
                <div className="grid gap-4 md:grid-cols-3">
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-700">
                      Judul Banner
                    </span>
                    <input
                      value={lc.bottomCtaTitle}
                      onChange={(e) => updateLandingField('bottomCtaTitle', e.target.value)}
                      className={inputClass}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-700">
                      Subjudul Banner
                    </span>
                    <input
                      value={lc.bottomCtaSubtitle}
                      onChange={(e) => updateLandingField('bottomCtaSubtitle', e.target.value)}
                      className={inputClass}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-700">
                      Teks Tombol Banner
                    </span>
                    <input
                      value={lc.bottomCtaButton}
                      onChange={(e) => updateLandingField('bottomCtaButton', e.target.value)}
                      className={inputClass}
                    />
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* ─── TAB 2: INFO & ALUR ─── */}
          {activeTab === 'info' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  Bagian Ringkasan Informasi Pendaftaran
                </h3>
                <div className="mt-4 grid gap-4 md:grid-cols-3">
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-700">
                      Label Atas (Eyebrow)
                    </span>
                    <input
                      value={lc.infoEyebrow}
                      onChange={(e) => updateLandingField('infoEyebrow', e.target.value)}
                      className={inputClass}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-700">
                      Judul Section
                    </span>
                    <input
                      value={lc.infoTitle}
                      onChange={(e) => updateLandingField('infoTitle', e.target.value)}
                      className={inputClass}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-700">
                      Subjudul Section
                    </span>
                    <input
                      value={lc.infoSubtitle}
                      onChange={(e) => updateLandingField('infoSubtitle', e.target.value)}
                      className={inputClass}
                    />
                  </label>
                </div>

                <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-700">
                      Periode Pendaftaran
                    </span>
                    <input
                      value={infoForm.period}
                      onChange={(e) => updateInfoField('period', e.target.value)}
                      className={inputClass}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-700">
                      Teks Daya Tampung / Kuota
                    </span>
                    <input
                      value={infoForm.quota}
                      onChange={(e) => updateInfoField('quota', e.target.value)}
                      className={inputClass}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-700">
                      Batas Kuota (Angka)
                    </span>
                    <input
                      type="number"
                      min="1"
                      value={infoForm.quotaLimit}
                      onChange={(e) => updateInfoField('quotaLimit', e.target.value)}
                      className={inputClass}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-700">
                      Ringkasan Syarat Berkas
                    </span>
                    <input
                      value={lc.docsSummary}
                      onChange={(e) => updateLandingField('docsSummary', e.target.value)}
                      className={inputClass}
                    />
                  </label>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-5">
                <h3 className="text-sm font-extrabold text-slate-900">
                  Bagian Alur Pendaftaran (4 Langkah)
                </h3>
                <div className="mt-4 grid gap-4 md:grid-cols-3">
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-700">
                      Label Atas (Eyebrow)
                    </span>
                    <input
                      value={lc.flowEyebrow}
                      onChange={(e) => updateLandingField('flowEyebrow', e.target.value)}
                      className={inputClass}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-700">
                      Judul Alur
                    </span>
                    <input
                      value={lc.flowTitle}
                      onChange={(e) => updateLandingField('flowTitle', e.target.value)}
                      className={inputClass}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-700">
                      Subjudul Alur
                    </span>
                    <input
                      value={lc.flowSubtitle}
                      onChange={(e) => updateLandingField('flowSubtitle', e.target.value)}
                      className={inputClass}
                    />
                  </label>
                </div>

                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  {flowSteps.map((step, idx) => (
                    <div
                      key={idx}
                      className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          value={step.num || String(idx + 1).padStart(2, '0')}
                          onChange={(e) => updateFlowStep(idx, 'num', e.target.value)}
                          className="w-14 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-center text-xs font-black text-emerald-800 outline-none focus:border-emerald-500"
                          aria-label={`Nomor langkah ${idx + 1}`}
                        />
                        <input
                          value={step.title}
                          onChange={(e) => updateFlowStep(idx, 'title', e.target.value)}
                          placeholder="Judul langkah"
                          className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold outline-none focus:border-emerald-500"
                        />
                      </div>
                      <textarea
                        rows="2"
                        value={step.desc}
                        onChange={(e) => updateFlowStep(idx, 'desc', e.target.value)}
                        placeholder="Deskripsi langkah"
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-500"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ─── TAB 3: PROFIL, KONTAK & PETA ─── */}
          {activeTab === 'location' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  Profil Lembaga &amp; Kontak Admin (Hero, Footer, &amp; Lokasi)
                </h3>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-700">
                      Nama Yayasan
                    </span>
                    <input
                      value={schoolForm.foundation}
                      onChange={(e) => updateSchoolField('foundation', e.target.value)}
                      className={inputClass}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-700">
                      Nama Lembaga / Sekolah
                    </span>
                    <input
                      value={schoolForm.name}
                      onChange={(e) => updateSchoolField('name', e.target.value)}
                      className={inputClass}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-700">
                      NPSN
                    </span>
                    <input
                      value={schoolForm.npsn}
                      onChange={(e) => updateSchoolField('npsn', e.target.value)}
                      className={inputClass}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-700">
                      Ijin Operasional
                    </span>
                    <input
                      value={schoolForm.operationalLicense}
                      onChange={(e) => updateSchoolField('operationalLicense', e.target.value)}
                      className={inputClass}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-700">
                      Nomor Telepon / WhatsApp Admin
                    </span>
                    <input
                      value={schoolForm.phone}
                      onChange={(e) => updateSchoolField('phone', e.target.value)}
                      placeholder="0895401588510"
                      className={inputClass}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-700">
                      Email Resmi
                    </span>
                    <input
                      value={schoolForm.email}
                      onChange={(e) => updateSchoolField('email', e.target.value)}
                      className={inputClass}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-700">
                      Kota
                    </span>
                    <input
                      value={schoolForm.city}
                      onChange={(e) => updateSchoolField('city', e.target.value)}
                      className={inputClass}
                    />
                  </label>
                  <label className="block md:col-span-2">
                    <span className="mb-1.5 block text-xs font-bold text-slate-700">
                      Alamat Lengkap Sekolah (dipakai di Footer &amp; Google Maps)
                    </span>
                    <textarea
                      rows="2"
                      value={schoolForm.address}
                      onChange={(e) => updateSchoolField('address', e.target.value)}
                      className={inputClass}
                    />
                  </label>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-5">
                <h3 className="text-sm font-extrabold text-slate-900">
                  Bagian Peta Google Maps
                </h3>
                <div className="mt-4 grid gap-4 md:grid-cols-3">
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-700">
                      Label Atas (Eyebrow)
                    </span>
                    <input
                      value={lc.locationEyebrow}
                      onChange={(e) => updateLandingField('locationEyebrow', e.target.value)}
                      className={inputClass}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-700">
                      Judul Lokasi
                    </span>
                    <input
                      value={lc.locationTitle}
                      onChange={(e) => updateLandingField('locationTitle', e.target.value)}
                      className={inputClass}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold text-slate-700">
                      Subjudul Lokasi
                    </span>
                    <input
                      value={lc.locationSubtitle}
                      onChange={(e) => updateLandingField('locationSubtitle', e.target.value)}
                      className={inputClass}
                    />
                  </label>
                  <label className="block md:col-span-3">
                    <span className="mb-1.5 block text-xs font-bold text-slate-700">
                      Query Lokasi Google Maps (opsional — kosongkan untuk otomatis mengikuti alamat lengkap)
                    </span>
                    <input
                      value={lc.mapsQuery}
                      onChange={(e) => updateLandingField('mapsQuery', e.target.value)}
                      placeholder="Contoh: -6.5653, 106.7921 atau SPS Qurrota A'yun Bogor"
                      className={inputClass}
                    />
                  </label>
                </div>

                <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200">
                  <iframe
                    title="Pratinjau Google Maps"
                    src={mapPreviewUrl}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    className="h-60 w-full border-0"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Save bar */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
            <p className="text-[11px] text-slate-400">
              Semua perubahan pada ketiga tab akan disimpan sekaligus ke database.
            </p>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-5 py-2.5 text-xs font-bold text-white shadow-md transition-all hover:bg-emerald-900 disabled:opacity-60"
            >
              <Save size={15} /> {saving ? 'Menyimpan...' : 'Simpan Semua Perubahan'}
            </button>
          </div>
        </Card>
      </form>
    </>
  );
}
