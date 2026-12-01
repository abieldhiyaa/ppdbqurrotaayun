import express from 'express';
import prisma from '../lib/prisma.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

const DEFAULT_SETTINGS = {
  id: 1,
  isPublished: true,
  title: 'Pengumuman Hasil Seleksi Murid Baru TA 2027/2028',
  announcementDate: '15 Januari 2027',
  reRegistrationPeriod: '1 - 10 Februari 2027',
  reRegistrationPlace:
    "Sekretariat SPS Qurrota A'yun, Perum Griya Cimanggu Indah C-14, RT.004/003, Kedung Badak, Tanah Sareal, Kota Bogor (Pukul 08.00 - 12.00 WIB)",
  contactPerson: 'Ustadzah / Panitia PPDB (0812-3456-7890)',
  quota: 60,
  infoTitle: "Penerimaan Murid Baru SPS Qurrota A'yun 2027/2028",
  infoPeriod: '1 Oktober 2026 – 31 Januari 2027',
  infoQuotaText: '60 peserta didik',
  infoDescription:
    "Mari tumbuh, belajar, dan bermain bersama SPS Qurrota A'yun dalam lingkungan yang ceria, islami, aman, dan menyenangkan.",
};

// GET /api/announcements
router.get('/', async (req, res) => {
  try {
    let setting = await prisma.announcementSetting.findUnique({
      where: { id: 1 },
    });
    if (!setting) {
      setting = await prisma.announcementSetting.create({
        data: DEFAULT_SETTINGS,
      });
    }
    return res.json({ settings: setting });
  } catch (error) {
    console.error('Error get announcement:', error);
    return res.status(500).json({ message: 'Gagal mengambil informasi pengumuman.' });
  }
});

// PATCH /api/announcements (Admin update)
router.patch('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const {
      isPublished,
      title,
      announcementDate,
      reRegistrationPeriod,
      reRegistrationPlace,
      contactPerson,
      quota,
      infoTitle,
      infoPeriod,
      infoQuotaText,
      infoDescription,
    } = req.body;

    const updated = await prisma.announcementSetting.upsert({
      where: { id: 1 },
      update: {
        isPublished: isPublished !== undefined ? Boolean(isPublished) : undefined,
        title: title !== undefined ? title : undefined,
        announcementDate: announcementDate !== undefined ? announcementDate : undefined,
        reRegistrationPeriod: reRegistrationPeriod !== undefined ? reRegistrationPeriod : undefined,
        reRegistrationPlace: reRegistrationPlace !== undefined ? reRegistrationPlace : undefined,
        contactPerson: contactPerson !== undefined ? contactPerson : undefined,
        quota: quota !== undefined ? Number(quota) : undefined,
        infoTitle: infoTitle !== undefined ? infoTitle : undefined,
        infoPeriod: infoPeriod !== undefined ? infoPeriod : undefined,
        infoQuotaText: infoQuotaText !== undefined ? infoQuotaText : undefined,
        infoDescription: infoDescription !== undefined ? infoDescription : undefined,
      },
      create: {
        ...DEFAULT_SETTINGS,
        isPublished: isPublished ?? DEFAULT_SETTINGS.isPublished,
        title: title || DEFAULT_SETTINGS.title,
        announcementDate: announcementDate || DEFAULT_SETTINGS.announcementDate,
        reRegistrationPeriod: reRegistrationPeriod || DEFAULT_SETTINGS.reRegistrationPeriod,
        reRegistrationPlace: reRegistrationPlace || DEFAULT_SETTINGS.reRegistrationPlace,
        contactPerson: contactPerson || DEFAULT_SETTINGS.contactPerson,
        quota: quota ? Number(quota) : DEFAULT_SETTINGS.quota,
        infoTitle: infoTitle || DEFAULT_SETTINGS.infoTitle,
        infoPeriod: infoPeriod || DEFAULT_SETTINGS.infoPeriod,
        infoQuotaText: infoQuotaText || DEFAULT_SETTINGS.infoQuotaText,
        infoDescription: infoDescription || DEFAULT_SETTINGS.infoDescription,
      },
    });

    return res.json({
      message: 'Pengaturan pengumuman dan informasi PPDB berhasil disimpan.',
      settings: updated,
    });
  } catch (error) {
    console.error('Error update announcement:', error);
    return res.status(500).json({ message: 'Gagal memperbarui informasi pengumuman.' });
  }
});

export default router;
