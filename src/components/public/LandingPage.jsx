import React from 'react';
import {
  ArrowRight,
  ShieldCheck,
  CalendarDays,
  Users,
  FileCheck2,
  LogIn,
} from 'lucide-react';
import { Card } from '../ui/SharedComponents';
import { useApp } from '../../context/AppContext';

export default function LandingPage() {
  const { setRole, setAuthMode, startRegistration, announcement, schoolProfile } = useApp();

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
              PPDB Online • TA 2027/2028
            </div>

            <h1 className="mt-5 text-3xl font-black tracking-tight text-white sm:text-4xl lg:text-5xl leading-[1.14]">
              Langkah Awal Ceria &amp; Islami di{' '}
              <span className="text-lime-300">SPS Qurrota A'yun</span>
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-emerald-50/85 md:text-base">
              Lingkungan belajar anak usia dini yang ramah, aman, dan penuh kasih sayang. Daftar lebih praktis dan pantau perkembangan seleksi ananda secara daring.
            </p>

            {/* Tombol CTA Utama */}
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                onClick={startRegistration}
                className="inline-flex items-center gap-2 rounded-2xl bg-lime-300 px-6 py-3.5 text-xs font-black text-emerald-950 shadow-xl shadow-black/20 transition-all hover:bg-lime-200 active:scale-95"
              >
                Daftar Murid Baru <ArrowRight size={16} />
              </button>

              <button
                onClick={() => {
                  setAuthMode('login');
                  setRole('login');
                }}
                className="inline-flex items-center gap-2 rounded-2xl border border-white/30 bg-white/10 px-5 py-3.5 text-xs font-bold text-white backdrop-blur-md transition-all hover:bg-white/20"
              >
                <LogIn size={15} /> Masuk ke Akun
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
              <span>Kota Bogor</span>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Informasi Pendaftaran ─── */}
      <section id="informasi" className="mx-auto max-w-7xl px-5 py-14 md:px-12 md:py-16">
        <div className="text-center sm:text-left">
          <p className="text-xs font-extrabold uppercase tracking-widest text-emerald-700">
            Informasi Pendaftaran
          </p>
          <h2 className="mt-2 text-2xl font-black text-slate-900 sm:text-3xl">
            Tahun Ajaran 2027/2028
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Ringkasan penting pelaksanaan pendaftaran murid baru.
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
              Akta Kelahiran, KK &amp; Foto
            </h3>
          </Card>
        </div>
      </section>

      {/* ─── Alur Pendaftaran ─── */}
      <section id="alur" className="border-t border-emerald-100 bg-white py-14 md:py-16">
        <div className="mx-auto max-w-7xl px-5 md:px-12">
          <div className="text-center sm:text-left">
            <p className="text-xs font-extrabold uppercase tracking-widest text-emerald-700">
              Alur Pendaftaran
            </p>
            <h2 className="mt-2 text-2xl font-black text-slate-900 sm:text-3xl">
              Empat Langkah Mudah
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Tahapan pendaftaran dari awal hingga selesai.
            </p>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ['01', 'Buat Akun', 'Daftarkan akun orang tua/wali murid untuk memulai.'],
              ['02', 'Isi Formulir', 'Lengkapi data calon murid dan orang tua sesuai berkas resmi.'],
              ['03', 'Unggah Berkas', 'Lampirkan Akta Kelahiran, Kartu Keluarga, dan pas foto.'],
              ['04', 'Pantau Status', 'Hasil verifikasi dan pengumuman dapat dipantau di akun Anda.'],
            ].map(([num, title, desc]) => (
              <div
                key={num}
                className="rounded-2xl border border-slate-100 bg-[#f9fbf9] p-5"
              >
                <span className="text-2xl font-black text-emerald-300">{num}</span>
                <h3 className="mt-2 text-sm font-extrabold text-slate-900">{title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">{desc}</p>
              </div>
            ))}
          </div>

          {/* Bottom Clean CTA */}
          <div className="mt-12 rounded-3xl bg-emerald-900 p-6 text-white md:flex md:items-center md:justify-between md:p-8">
            <div>
              <h3 className="text-lg font-extrabold md:text-xl">
                Siap Mendaftarkan Ananda?
              </h3>
              <p className="mt-1 text-xs text-emerald-100/80">
                Pendaftaran wajib membuat akun orang tua terlebih dahulu.
              </p>
            </div>
            <button
              onClick={startRegistration}
              className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-lime-400 px-6 py-3 text-xs font-black text-emerald-950 transition-all hover:bg-lime-300 md:mt-0"
            >
              Mulai Pendaftaran <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
