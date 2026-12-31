import React from 'react';
import {
  ArrowRight,
  ShieldCheck,
  CalendarDays,
  Users,
  FileCheck2,
  LogIn,
  MapPin,
  Phone,
  Mail,
  ExternalLink,
  MessageCircle,
} from 'lucide-react';
import { Card } from '../ui/SharedComponents';
import { useApp } from '../../context/AppContext';
import { defaultLandingContent } from '../../data/dummyData';
import { normalizePhoneNumber } from '../../utils/whatsapp';

export default function LandingPage() {
  const { setRole, setAuthMode, startRegistration, announcement, schoolProfile } = useApp();

  const lc = {
    ...defaultLandingContent,
    ...(announcement?.landingContent || {}),
  };

  const flowSteps =
    Array.isArray(lc.flowSteps) && lc.flowSteps.length > 0
      ? lc.flowSteps
      : defaultLandingContent.flowSteps;

  const mapQuery = (lc.mapsQuery && lc.mapsQuery.trim()) || schoolProfile?.address || 'Kota Bogor';
  const mapEmbedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&t=&z=16&ie=UTF8&iwloc=&output=embed`;
  const mapOpenUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`;
  const adminWaDigits = normalizePhoneNumber(schoolProfile?.phone || '0895401588510');
  const adminWaLink = adminWaDigits
    ? `https://wa.me/${adminWaDigits}?text=${encodeURIComponent("Assalamu'alaikum, saya ingin bertanya mengenai informasi PPDB SPS Qurrota A'yun.")}`
    : null;

  return (
    <>
      {/* ─── Hero Section ─── */}
      <section className="relative overflow-hidden border-b border-emerald-900/20 bg-emerald-950">
        {/* Background Foto Sekolah */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-center bg-no-repeat scale-105"
          style={{ backgroundImage: "url('/school-bg.jpg')" }}
        />
        {/* Overlay Gradasi Directional (Tegas di Kiri, Lebih Transparan di Kanan) */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-emerald-950/95 via-emerald-950/80 to-emerald-900/35"
        />
        <div
          aria-hidden="true"
          className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-lime-300/10 blur-3xl"
        />

        <div className="relative z-10 mx-auto max-w-7xl px-5 py-16 md:px-12 md:py-24">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-bold text-lime-200 backdrop-blur-md">
              <span className="h-2 w-2 animate-pulse rounded-full bg-lime-300" />
              {lc.heroBadge}
            </div>

            <h1 className="mt-5 text-3xl font-black tracking-tight text-white sm:text-4xl lg:text-5xl leading-[1.14]">
              {lc.heroTitle}{' '}
              <span className="text-lime-300">{lc.heroHighlight}</span>
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-emerald-50/85 md:text-base">
              {announcement.description}
            </p>

            {/* Tombol CTA Utama */}
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                onClick={startRegistration}
                className="inline-flex items-center gap-2 rounded-2xl bg-lime-300 px-6 py-3.5 text-xs font-black text-emerald-950 shadow-xl shadow-black/20 transition-all hover:bg-lime-200 active:scale-95"
              >
                {lc.ctaPrimaryLabel} <ArrowRight size={16} />
              </button>

              <button
                onClick={() => {
                  setAuthMode('login');
                  setRole('login');
                }}
                className="inline-flex items-center gap-2 rounded-2xl border border-white/30 bg-white/10 px-5 py-3.5 text-xs font-bold text-white backdrop-blur-md transition-all hover:bg-white/20"
              >
                <LogIn size={15} /> {lc.ctaSecondaryLabel}
              </button>
            </div>

            {/* Trust Badge */}
            <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/15 pt-5 text-xs text-emerald-100/80">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck size={15} className="text-lime-300 shrink-0" />
                {schoolProfile.foundation}
              </span>
              <span className="text-white/30">•</span>
              <span>NPSN: {schoolProfile.npsn}</span>
              <span className="text-white/30">•</span>
              <span>{schoolProfile.city || 'Kota Bogor'}</span>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Informasi Pendaftaran ─── */}
      <section id="informasi" className="mx-auto max-w-7xl px-5 py-14 md:px-12 md:py-16">
        <div className="text-center sm:text-left">
          <p className="text-xs font-extrabold uppercase tracking-widest text-emerald-700">
            {lc.infoEyebrow}
          </p>
          <h2 className="mt-2 text-2xl font-black text-slate-900 sm:text-3xl">
            {lc.infoTitle}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {lc.infoSubtitle}
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <Card className="p-6">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-100 text-emerald-800 mb-3">
              <CalendarDays size={20} />
            </div>
            <p className="text-xs text-slate-400">Periode Pendaftaran</p>
            <h3 className="mt-1 text-sm font-extrabold text-slate-900">
              {announcement.period}
            </h3>
          </Card>

          <Card className="p-6">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-lime-100 text-lime-800 mb-3">
              <Users size={20} />
            </div>
            <p className="text-xs text-slate-400">Daya Tampung</p>
            <h3 className="mt-1 text-sm font-extrabold text-slate-900">
              {announcement.quota}
            </h3>
          </Card>

          <Card className="p-6">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-sky-100 text-sky-800 mb-3">
              <FileCheck2 size={20} />
            </div>
            <p className="text-xs text-slate-400">Syarat Berkas</p>
            <h3 className="mt-1 text-sm font-extrabold text-slate-900">
              {lc.docsSummary}
            </h3>
          </Card>
        </div>
      </section>

      {/* ─── Alur Pendaftaran ─── */}
      <section id="alur" className="border-t border-emerald-100 bg-white py-14 md:py-16">
        <div className="mx-auto max-w-7xl px-5 md:px-12">
          <div className="text-center sm:text-left">
            <p className="text-xs font-extrabold uppercase tracking-widest text-emerald-700">
              {lc.flowEyebrow}
            </p>
            <h2 className="mt-2 text-2xl font-black text-slate-900 sm:text-3xl">
              {lc.flowTitle}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {lc.flowSubtitle}
            </p>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {flowSteps.map((step, index) => (
              <div
                key={step.num || index}
                className="rounded-2xl border border-slate-100 bg-[#f9fbf9] p-5"
              >
                <span className="text-2xl font-black text-emerald-300">
                  {step.num || String(index + 1).padStart(2, '0')}
                </span>
                <h3 className="mt-2 text-sm font-extrabold text-slate-900">{step.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Lokasi & Google Maps ─── */}
      <section id="lokasi" className="border-t border-emerald-100 bg-[#f7fbf7] py-14 md:py-16">
        <div className="mx-auto max-w-7xl px-5 md:px-12">
          <div className="text-center sm:text-left">
            <p className="text-xs font-extrabold uppercase tracking-widest text-emerald-700">
              {lc.locationEyebrow}
            </p>
            <h2 className="mt-2 text-2xl font-black text-slate-900 sm:text-3xl">
              {lc.locationTitle}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {lc.locationSubtitle}
            </p>
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
            <Card className="overflow-hidden p-0">
              <iframe
                title={`Peta Lokasi ${schoolProfile.name}`}
                src={mapEmbedUrl}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="h-[320px] w-full border-0 md:h-[380px]"
                allowFullScreen
              />
            </Card>

            <Card className="flex flex-col justify-between p-6">
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-100 text-emerald-800">
                    <MapPin size={18} />
                  </div>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Alamat Lengkap
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-700">
                      {schoolProfile.address}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-lime-100 text-lime-800">
                    <Phone size={18} />
                  </div>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Telepon / WhatsApp Admin
                    </p>
                    <a
                      href={`tel:${schoolProfile.phone}`}
                      className="mt-1 block text-xs font-extrabold text-emerald-800 hover:underline"
                    >
                      {schoolProfile.phone}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-sky-100 text-sky-800">
                    <Mail size={18} />
                  </div>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Email Resmi
                    </p>
                    <a
                      href={`mailto:${schoolProfile.email}`}
                      className="mt-1 block break-all text-xs font-semibold text-slate-700 hover:text-emerald-800"
                    >
                      {schoolProfile.email}
                    </a>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-2.5">
                {adminWaLink && (
                  <a
                    href={adminWaLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-emerald-700"
                  >
                    <MessageCircle size={15} /> Hubungi Admin via WhatsApp
                  </a>
                )}
                <a
                  href={mapOpenUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-2.5 text-xs font-bold text-emerald-800 transition-colors hover:bg-emerald-50"
                >
                  <ExternalLink size={14} /> Buka di Google Maps
                </a>
              </div>
            </Card>
          </div>

          {/* Bottom Clean CTA */}
          <div className="mt-12 rounded-3xl bg-emerald-900 p-6 text-white md:flex md:items-center md:justify-between md:p-8">
            <div>
              <h3 className="text-lg font-extrabold md:text-xl">
                {lc.bottomCtaTitle}
              </h3>
              <p className="mt-1 text-xs text-emerald-100/80">
                {lc.bottomCtaSubtitle}
              </p>
            </div>
            <button
              onClick={startRegistration}
              className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-lime-400 px-6 py-3 text-xs font-black text-emerald-950 transition-all hover:bg-lime-300 md:mt-0"
            >
              {lc.bottomCtaButton} <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
