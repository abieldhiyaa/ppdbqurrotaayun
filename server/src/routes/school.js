import express from 'express';
import prisma from '../lib/prisma.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// GET /api/school-info
router.get('/', async (req, res) => {
  try {
    const school = await prisma.schoolInfo.findUnique({
      where: { id: 1 },
    });
    return res.json({ school });
  } catch (error) {
    console.error('Error get school info:', error);
    return res.status(500).json({ message: 'Gagal mengambil informasi sekolah.' });
  }
});

// PATCH /api/school-info (Admin update)
router.patch('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { foundation, name, level, address, skYayasan, operationalLicense, npsn, email, phone, city } = req.body;

    const updated = await prisma.schoolInfo.upsert({
      where: { id: 1 },
      update: {
        foundation: foundation || undefined,
        name: name || undefined,
        level: level || undefined,
        address: address || undefined,
        skYayasan: skYayasan || undefined,
        operationalLicense: operationalLicense || undefined,
        npsn: npsn || undefined,
        email: email || undefined,
        phone: phone || undefined,
        city: city || undefined,
      },
      create: {
        id: 1,
        foundation: foundation || 'YAYASAN BIRU MADANI',
        name: name || 'SPS QURROTA A\'YUN',
        level: level || 'Satuan PAUD Sejenis (SPS)',
        address: address || 'Jl. K.H. Sholeh Iskandar, Perum Griya Cimanggu Indah C-14',
        skYayasan: skYayasan || 'AHU-5234.AH.01.04.Tahun 2012',
        operationalLicense: operationalLicense || '425.74-BPPTPM-X/2012',
        npsn: npsn || '69908898',
        email: email || 'spsqurrotaayun6@gmail.com',
        phone: phone || '0812-3456-7890',
        city: city || 'Kota Bogor',
      },
    });

    return res.json({
      message: 'Profil lembaga berhasil diperbarui.',
      school: updated,
    });
  } catch (error) {
    console.error('Error update school info:', error);
    return res.status(500).json({ message: 'Gagal memperbarui profil sekolah.' });
  }
});

export default router;
