import React, { useEffect, useState } from 'react';
import {
  MessageCircle,
  RefreshCw,
  Send,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Wifi,
  WifiOff,
  Clock,
} from 'lucide-react';
import { Card } from '../ui/SharedComponents';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';

const EVENT_LABELS = {
  REGISTRATION_CREATED: 'Pendaftaran Baru',
  VERIFICATION_UPDATED: 'Update Verifikasi',
  REVISION_SUBMITTED: 'Revisi Berkas',
  MANUAL_TEST: 'Tes Kirim Manual',
};

function DeliveryBadge({ status }) {
  if (status === 'sent') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-black text-emerald-800">
        <CheckCircle2 size={11} /> Terkirim
      </span>
    );
  }
  if (status === 'failed') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[10px] font-black text-rose-800">
        <XCircle size={11} /> Gagal
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-black text-amber-800">
      <AlertTriangle size={11} /> Dilewati
    </span>
  );
}

export default function WhatsAppGatewayPage() {
  const { schoolProfile, setNotice } = useApp();

  const [statusData, setStatusData] = useState(null);
  const [statusError, setStatusError] = useState('');
  const [loadingStatus, setLoadingStatus] = useState(false);

  const [logs, setLogs] = useState([]);
  const [logsError, setLogsError] = useState('');
  const [loadingLogs, setLoadingLogs] = useState(false);

  const [target, setTarget] = useState(schoolProfile?.phone || '0895401588510');
  const [message, setMessage] = useState(
    "Assalamu'alaikum Wr. Wb. Ini adalah pesan uji coba koneksi WhatsApp Gateway (Fonnte) dari Panel Admin PPDB SPS Qurrota A'yun."
  );
  const [delay, setDelay] = useState('');
  const [sending, setSending] = useState(false);
  const [sendFeedback, setSendFeedback] = useState(null);

  async function fetchStatus() {
    setLoadingStatus(true);
    setStatusError('');
    try {
      const data = await api.admin.getWhatsappStatus();
      setStatusData(data);
    } catch (err) {
      setStatusData(null);
      setStatusError(err.message || 'Gagal memuat status WhatsApp Gateway.');
    } finally {
      setLoadingStatus(false);
    }
  }

  async function fetchLogs() {
    setLoadingLogs(true);
    setLogsError('');
    try {
      const data = await api.admin.getWhatsappLogs(50);
      setLogs(Array.isArray(data) ? data : []);
    } catch (err) {
      setLogsError(err.message || 'Gagal memuat riwayat pengiriman WhatsApp.');
    } finally {
      setLoadingLogs(false);
    }
  }

  useEffect(() => {
    fetchStatus();
    fetchLogs();
  }, []);

  async function handleTestSend(e) {
    e.preventDefault();
    setSending(true);
    setSendFeedback(null);
    try {
      const res = await api.admin.sendWhatsappMessage({
        target,
        message,
        delay,
      });
      setSendFeedback({
        ok: true,
        text: res.message || 'Pesan uji coba berhasil dikirim melalui Fonnte.',
      });
      setNotice('Pesan uji coba WhatsApp berhasil dikirim.');
      await fetchLogs();
    } catch (err) {
      setSendFeedback({
        ok: false,
        text: err.message || 'Gagal mengirim pesan uji coba.',
      });
      await fetchLogs();
    } finally {
      setSending(false);
    }
  }

  const isConnected = Boolean(statusData?.connected);

  return (
    <>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-black text-slate-900">
            WhatsApp Gateway (Fonnte)
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Pantau status koneksi perangkat, sisa kuota pesan, uji kirim manual, dan riwayat pengiriman notifikasi.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            fetchStatus();
            fetchLogs();
          }}
          disabled={loadingStatus || loadingLogs}
          className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-2.5 text-xs font-bold text-emerald-800 transition-colors hover:bg-emerald-50 disabled:opacity-60"
        >
          <RefreshCw size={14} className={loadingStatus || loadingLogs ? 'animate-spin' : ''} />
          Muat Ulang Data
        </button>
      </div>

      {/* Status & Quota Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">Status Perangkat</span>
            {isConnected ? (
              <Wifi size={18} className="text-emerald-600" />
            ) : (
              <WifiOff size={18} className="text-rose-500" />
            )}
          </div>
          <p className="mt-2 text-lg font-black text-slate-900">
            {loadingStatus
              ? 'Memeriksa...'
              : statusError
                ? 'Tidak Aktif'
                : isConnected
                  ? 'Terhubung'
                  : 'Terputus'}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            {statusError || statusData?.device || statusData?.name || 'Fonnte API'}
          </p>
        </Card>

        <Card className="p-5">
          <span className="text-xs font-bold text-slate-500">Sisa Kuota Pesan</span>
          <p className="mt-2 text-2xl font-black text-emerald-800">
            {statusData?.quota !== null && statusData?.quota !== undefined
              ? statusData.quota.toLocaleString('id-ID')
              : '—'}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Paket: {statusData?.package || '—'}
          </p>
        </Card>

        <Card className="p-5">
          <span className="text-xs font-bold text-slate-500">Total Pesan Keluar</span>
          <p className="mt-2 text-2xl font-black text-slate-900">
            {statusData?.messages !== null && statusData?.messages !== undefined
              ? statusData.messages.toLocaleString('id-ID')
              : '—'}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Tercatat di perangkat Fonnte
          </p>
        </Card>

        <Card className="p-5">
          <span className="text-xs font-bold text-slate-500">Masa Aktif / Kontak Admin</span>
          <p className="mt-2 text-sm font-black text-slate-900">
            {statusData?.expired || '—'}
          </p>
          <p className="mt-1 text-[11px] text-emerald-800 font-semibold">
            Admin: {schoolProfile?.phone || '0895401588510'}
          </p>
        </Card>
      </div>

      {/* Test Send Form */}
      <Card className="p-6">
        <div className="mb-4 flex items-center gap-3">
          <div className="rounded-xl bg-emerald-100 p-2.5 text-emerald-800">
            <MessageCircle size={18} />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">
              Uji Kirim Pesan Manual
            </h3>
            <p className="text-[11px] text-slate-500">
              Gunakan nomor uji Anda sendiri untuk memastikan Fonnte aktif sebelum mengirim ke orang tua.
            </p>
          </div>
        </div>

        <form onSubmit={handleTestSend} className="grid gap-4 md:grid-cols-2 text-xs">
          <label className="block">
            <span className="mb-1.5 block font-bold text-slate-700">
              Nomor WhatsApp Tujuan
            </span>
            <input
              type="text"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              placeholder="0895401588510"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block font-bold text-slate-700">
              Jeda Pengiriman / Delay (opsional, detik)
            </span>
            <input
              type="text"
              value={delay}
              onChange={(e) => setDelay(e.target.value)}
              placeholder="Contoh: 2 atau 1-5"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50"
            />
          </label>
          <label className="block md:col-span-2">
            <span className="mb-1.5 block font-bold text-slate-700">
              Isi Pesan Uji Coba
            </span>
            <textarea
              rows="3"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50"
            />
          </label>

          {sendFeedback && (
            <div
              className={
                'md:col-span-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold ' +
                (sendFeedback.ok
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-rose-200 bg-rose-50 text-rose-700')
              }
            >
              {sendFeedback.text}
            </div>
          )}

          <div className="md:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={sending}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-5 py-2.5 text-xs font-bold text-white shadow-md transition-all hover:bg-emerald-900 disabled:opacity-60"
            >
              <Send size={14} /> {sending ? 'Mengirim...' : 'Kirim Pesan Uji Coba'}
            </button>
          </div>
        </form>
      </Card>

      {/* Delivery Logs Table */}
      <Card className="p-6">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">
              Riwayat Pengiriman WhatsApp ({logs.length})
            </h3>
            <p className="text-[11px] text-slate-500">
              Mencatat 50 pengiriman terakhir (otomatis &amp; tes manual).
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-600">
            <Clock size={12} /> Terbaru di atas
          </span>
        </div>

        {logsError && (
          <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
            {logsError}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 uppercase tracking-wider text-slate-400">
              <tr>
                <th className="py-2.5 px-3 font-bold">Waktu</th>
                <th className="py-2.5 px-3 font-bold">Event</th>
                <th className="py-2.5 px-3 font-bold">No. Reg</th>
                <th className="py-2.5 px-3 font-bold">Tujuan</th>
                <th className="py-2.5 px-3 font-bold">Status</th>
                <th className="py-2.5 px-3 font-bold">Keterangan / ID Gateway</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-emerald-50/40">
                  <td className="whitespace-nowrap py-2.5 px-3 font-mono text-[11px] text-slate-500">
                    {log.createdAt}
                  </td>
                  <td className="py-2.5 px-3 font-bold text-slate-800">
                    {EVENT_LABELS[log.eventType] || log.eventType}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-[11px] text-emerald-800">
                    {log.applicantId || '—'}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600">
                    {log.targetPhone || '—'}
                  </td>
                  <td className="py-2.5 px-3">
                    <DeliveryBadge status={log.deliveryStatus} />
                  </td>
                  <td className="max-w-xs py-2.5 px-3 text-[11px] text-slate-600">
                    {log.deliveryStatus === 'sent'
                      ? `ID: ${log.gatewayMessageId || 'OK'}`
                      : log.errorReason || log.gatewayMode || '—'}
                  </td>
                </tr>
              ))}
              {!loadingLogs && logs.length === 0 && (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-xs text-slate-400">
                    Belum ada riwayat pengiriman WhatsApp tercatat.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
