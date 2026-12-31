import express from 'express';
import prisma from '../lib/prisma.js';
import { authenticateToken, requireAdmin, optionalToken } from '../middleware/auth.js';
import { sendWhatsAppNotification } from '../services/whatsapp.js';

const router = express.Router();

// Unified formatter ensuring all fields expected by front-end are always present
function formatApplicant(a) {
  if (!a) return null;
  const docs = a.documents || [];
  const docsMap = docs.reduce((acc, doc) => {
    acc[doc.docType] = {
      name: doc.fileName,
      url: doc.fileUrl,
      isValid: doc.isValid,
    };
    return acc;
  }, {});

  const filesMap = docs.reduce((acc, doc) => {
    acc[doc.docType] = doc.fileName;
    return acc;
  }, {});

  return {
    id: a.id,
    userId: a.userId,
    name: a.name,
    nik: a.nik || '',
    nickname: a.nickname || a.name.split(' ')[0],
    birthPlace: a.birthPlace || 'Bogor',
    birthDate: a.birthDate || '',
    birth: a.birth || `${a.birthPlace ? a.birthPlace + ', ' : ''}${a.birthDate || ''}`,
    gender: a.gender,
    childOrder: a.childOrder || '1',
    totalSiblings: a.totalSiblings || '1',
    height: a.height || '',
    weight: a.weight || '',
    hobby: a.hobby || '—',
    medicalHistory: a.medicalHistory || 'Tidak ada',
    schoolYear: a.schoolYear || '2027/2028',
    father: {
      name: a.fatherName || '—',
      birthPlace: a.fatherBirthPlace || '—',
      birthDate: a.fatherBirthDate || '—',
      job: a.fatherJob || '—',
      education: a.fatherEducation || '—',
      address: a.fatherAddress || a.address || '—',
      phone: a.fatherPhone || '—',
    },
    mother: {
      name: a.motherName || '—',
      birthPlace: a.motherBirthPlace || '—',
      birthDate: a.motherBirthDate || '—',
      job: a.motherJob || '—',
      education: a.motherEducation || '—',
      address: a.motherAddress || a.address || '—',
      phone: a.motherPhone || '—',
    },
    parent: a.parent || a.motherName || a.fatherName || 'Orang Tua / Wali',
    phone: a.phone || a.motherPhone || a.fatherPhone || '—',
    email: a.email || '—',
    address: a.address || 'Kota Bogor',
    status: a.status,
    verificationNote: a.verificationNote || '',
    createdAt: a.createdAt,
    date: a.createdAt
      ? new Date(a.createdAt).toLocaleDateString('id-ID', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        })
      : 'Baru saja',
    age: '4 tahun',
    files: filesMap,
    docs: docs.length >= 2 ? 'Lengkap' : 'Belum lengkap',
    docDetails: docsMap,
  };
}

// Public-safe formatter (hides NIK, address, phone, email, and file paths)
function formatPublicApplicant(a) {
  if (!a) return null;
  return {
    id: a.id,
    name: a.name,
    nickname: a.nickname || a.name.split(' ')[0],
    gender: a.gender,
    parent: a.parent || a.motherName || a.fatherName || 'Orang Tua / Wali',
    schoolYear: a.schoolYear || '2027/2028',
    status: a.status,
    verificationNote: a.verificationNote || '',
    date: a.createdAt
      ? new Date(a.createdAt).toLocaleDateString('id-ID', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        })
      : 'Baru saja',
  };
}

// Helper generate unique ID: QA-2027-001
async function generateRegistrationNumber() {
  const existing = await prisma.applicant.findMany({
    select: { id: true },
    orderBy: { createdAt: 'desc' },
  });
  let maxNum = existing.length;
  for (const row of existing) {
    const match = row.id.match(/QA-\d{4}-(\d+)/);
    if (match) {
      const n = Number(match[1]);
      if (n > maxNum) maxNum = n;
    }
  }
  return 'QA-2027-' + String(maxNum + 1).padStart(3, '0');
}

// GET /api/applicants (Admin only - protects private NIK, phone, address)
router.get('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { search, status, gender } = req.query;
    const where = {};

    if (status && status !== 'Semua status') {
      where.status = status;
    }

    if (gender && gender !== 'Semua') {
      where.gender = gender;
    }

    if (search) {
      const q = search.trim();
      where.OR = [
        { id: { contains: q, mode: 'insensitive' } },
        { name: { contains: q, mode: 'insensitive' } },
        { parent: { contains: q, mode: 'insensitive' } },
        { motherName: { contains: q, mode: 'insensitive' } },
        { fatherName: { contains: q, mode: 'insensitive' } },
      ];
    }

    const applicants = await prisma.applicant.findMany({
      where,
      include: { documents: true },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({ applicants: applicants.map(formatApplicant) });
  } catch (error) {
    console.error('Error get applicants:', error);
    return res.status(500).json({ message: 'Gagal mengambil data pendaftar.' });
  }
});

// GET /api/applicants/public-accepted (Public announcement list without private data)
router.get('/public-accepted', async (req, res) => {
  try {
    const setting = await prisma.announcementSetting.findUnique({
      where: { id: 1 },
    });

    if (setting && setting.isPublished === false) {
      return res.json({ isPublished: false, applicants: [] });
    }

    const accepted = await prisma.applicant.findMany({
      where: { status: 'Diterima' },
      orderBy: { createdAt: 'asc' },
    });

    return res.json({
      isPublished: true,
      applicants: accepted.map(formatPublicApplicant),
    });
  } catch (error) {
    console.error('Error get public accepted:', error);
    return res.status(500).json({ message: 'Gagal memuat daftar pengumuman seleksi.' });
  }
});

// GET /api/applicants/my (Authenticated User's own applicants)
router.get('/my', authenticateToken, async (req, res) => {
  try {
    const applicants = await prisma.applicant.findMany({
      where: {
        OR: [
          { userId: req.user.id },
          ...(req.user.email ? [{ email: req.user.email }] : []),
        ],
      },
      include: { documents: true },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({ applicants: applicants.map(formatApplicant) });
  } catch (error) {
    console.error('Error get my applicants:', error);
    return res.status(500).json({ message: 'Gagal memuat data pendaftar Anda.' });
  }
});

// GET /api/applicants/:id (Status check by registration number or name)
router.get('/:id', optionalToken, async (req, res) => {
  try {
    const query = req.params.id.trim();
    let applicant = await prisma.applicant.findUnique({
      where: { id: query.toUpperCase() },
      include: { documents: true },
    });

    if (!applicant) {
      applicant = await prisma.applicant.findFirst({
        where: { name: { contains: query, mode: 'insensitive' } },
        include: { documents: true },
      });
    }

    if (!applicant) {
      return res.status(404).json({
        message: `Pendaftar dengan nomor registrasi atau nama "${query}" tidak ditemukan.`,
      });
    }

    const isOwnerOrAdmin =
      req.user?.role === 'admin' ||
      (req.user &&
        (applicant.userId === req.user.id ||
          (req.user.email &&
            applicant.email &&
            applicant.email.toLowerCase() === req.user.email.toLowerCase())));

    return res.json({
      applicant: isOwnerOrAdmin
        ? formatApplicant(applicant)
        : formatPublicApplicant(applicant),
    });
  } catch (error) {
    console.error('Error get applicant by id:', error);
    return res.status(500).json({ message: 'Gagal mengambil detail pendaftar.' });
  }
});

// POST /api/applicants (Create new applicant)
router.post('/', optionalToken, async (req, res) => {
  try {
    const { form, files } = req.body;

    if (!form || !form.name || !form.birthDate) {
      return res.status(400).json({ message: 'Nama lengkap dan tanggal lahir anak wajib diisi.' });
    }

    const regId = await generateRegistrationNumber();
    const mainParent = form.motherName || form.fatherName || form.parent || 'Orang Tua / Wali';
    const mainPhone = form.motherPhone || form.fatherPhone || form.phone || '—';
    const mainAddress = form.motherAddress || form.fatherAddress || form.address || 'Kota Bogor';
    const userId = req.user?.id || form.userId || null;

    const applicant = await prisma.applicant.create({
      data: {
        id: regId,
        userId,
        name: form.name.trim(),
        nik: form.nik ? form.nik.trim() : null,
        nickname: form.nickname ? form.nickname.trim() : form.name.split(' ')[0],
        birthPlace: form.birthPlace || 'Bogor',
        birthDate: form.birthDate,
        birth: `${form.birthPlace ? form.birthPlace + ', ' : ''}${form.birthDate}`,
        gender: form.gender || 'Perempuan',
        childOrder: form.childOrder || '1',
        totalSiblings: form.totalSiblings || '1',
        height: form.height ? String(form.height) : null,
        weight: form.weight ? String(form.weight) : null,
        hobby: form.hobby || '—',
        medicalHistory: form.medicalHistory || 'Tidak ada',
        schoolYear: form.schoolYear || '2027/2028',

        fatherName: form.fatherName || null,
        fatherBirthPlace: form.fatherBirthPlace || null,
        fatherBirthDate: form.fatherBirthDate || null,
        fatherJob: form.fatherJob || null,
        fatherEducation: form.fatherEducation || null,
        fatherAddress: form.fatherAddress || mainAddress,
        fatherPhone: form.fatherPhone || null,

        motherName: form.motherName || null,
        motherBirthPlace: form.motherBirthPlace || null,
        motherBirthDate: form.motherBirthDate || null,
        motherJob: form.motherJob || null,
        motherEducation: form.motherEducation || null,
        motherAddress: form.motherAddress || mainAddress,
        motherPhone: form.motherPhone || null,

        parent: mainParent,
        phone: mainPhone,
        email: form.email || req.user?.email || null,
        address: mainAddress,
        status: 'Menunggu verifikasi',
      },
    });

    // Save attached documents if present
    if (files && typeof files === 'object') {
      for (const [docType, docData] of Object.entries(files)) {
        if (docData && (docData.name || typeof docData === 'string')) {
          const fileName = typeof docData === 'string' ? docData : docData.name || `${docType}-berkas`;
          const fileUrl = docData.url || `/uploads/${fileName}`;
          await prisma.document.create({
            data: {
              applicantId: applicant.id,
              docType,
              fileName,
              fileUrl,
            },
          });
        }
      }
    }

    const complete = await prisma.applicant.findUnique({
      where: { id: applicant.id },
      include: { documents: true },
    });

    return res.status(201).json({
      message: 'Pendaftaran berhasil dikirim!',
      applicant: formatApplicant(complete),
    });
  } catch (error) {
    console.error('Error create applicant:', error);
    return res.status(500).json({ message: 'Gagal menyimpan pendaftaran.' });
  }
});

// PUT /api/applicants/:id (Admin edit applicant data)
router.put('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const id = req.params.id.trim().toUpperCase();
    const body = req.body || {};

    const updated = await prisma.applicant.update({
      where: { id },
      data: {
        name: body.name !== undefined ? body.name : undefined,
        nik: body.nik !== undefined ? body.nik : undefined,
        nickname: body.nickname !== undefined ? body.nickname : undefined,
        birth: body.birth !== undefined ? body.birth : undefined,
        gender: body.gender !== undefined ? body.gender : undefined,
        address: body.address !== undefined ? body.address : undefined,
        fatherName: body.father?.name !== undefined ? body.father.name : undefined,
        fatherPhone: body.father?.phone !== undefined ? body.father.phone : undefined,
        motherName: body.mother?.name !== undefined ? body.mother.name : undefined,
        motherPhone: body.mother?.phone !== undefined ? body.mother.phone : undefined,
        parent: body.parent !== undefined ? body.parent : undefined,
        phone: body.phone !== undefined ? body.phone : undefined,
      },
      include: { documents: true },
    });

    return res.json({
      message: `Data pendaftar ${id} berhasil diperbarui.`,
      applicant: formatApplicant(updated),
    });
  } catch (error) {
    console.error('Error update applicant:', error);
    return res.status(500).json({ message: 'Gagal memperbarui data pendaftar.' });
  }
});

// PATCH /api/applicants/:id/documents (User resubmit revised documents)
router.patch('/:id/documents', authenticateToken, async (req, res) => {
  try {
    const id = req.params.id.trim().toUpperCase();
    const { files, revisionNote } = req.body;

    const existing = await prisma.applicant.findUnique({
      where: { id },
      include: { documents: true },
    });

    if (!existing) {
      return res.status(404).json({ message: 'Data pendaftar tidak ditemukan.' });
    }

    const isOwner =
      req.user.role === 'admin' ||
      existing.userId === req.user.id ||
      (req.user.email && existing.email && existing.email.toLowerCase() === req.user.email.toLowerCase());

    if (!isOwner) {
      return res.status(403).json({ message: 'Anda tidak memiliki akses untuk mengubah berkas ini.' });
    }

    if (files && typeof files === 'object') {
      for (const [docType, docData] of Object.entries(files)) {
        if (!docData) continue;
        const fileName = typeof docData === 'string' ? docData : docData.name;
        if (!fileName) continue;
        const fileUrl = typeof docData === 'object' && docData.url ? docData.url : `/uploads/${fileName}`;

        const prevDoc = existing.documents.find((d) => d.docType === docType);
        if (prevDoc) {
          await prisma.document.update({
            where: { id: prevDoc.id },
            data: { fileName, fileUrl },
          });
        } else {
          await prisma.document.create({
            data: {
              applicantId: id,
              docType,
              fileName,
              fileUrl,
            },
          });
        }
      }
    }

    const updated = await prisma.applicant.update({
      where: { id },
      data: {
        status: 'Menunggu verifikasi',
        verificationNote:
          revisionNote?.trim() ||
          'Berkas perbaikan telah diunggah oleh orang tua/wali dan sedang menunggu verifikasi ulang oleh panitia.',
      },
      include: { documents: true },
    });

    return res.json({
      message: `Berkas perbaikan untuk ${id} berhasil dikirim.`,
      applicant: formatApplicant(updated),
    });
  } catch (error) {
    console.error('Error resubmit documents:', error);
    return res.status(500).json({ message: 'Gagal mengunggah ulang berkas perbaikan.' });
  }
});

// PATCH /api/applicants/:id/status (Admin change verification status + optional WA notification)
router.patch('/:id/status', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { status, verificationNote, sendWa = true } = req.body;

    if (!status) {
      return res.status(400).json({ message: 'Status wajib ditentukan.' });
    }

    const updated = await prisma.applicant.update({
      where: { id: id.trim().toUpperCase() },
      data: {
        status,
        verificationNote: verificationNote !== undefined ? verificationNote : undefined,
        verifiedAt: new Date(),
      },
      include: { documents: true },
    });

    let whatsapp = null;
    if (sendWa && (status === 'Diterima' || status === 'Perlu perbaikan' || status === 'Ditolak')) {
      const [announcementSetting, schoolInfo] = await Promise.all([
        prisma.announcementSetting.findUnique({ where: { id: 1 } }),
        prisma.schoolInfo.findUnique({ where: { id: 1 } }),
      ]);
      whatsapp = await sendWhatsAppNotification({
        applicant: updated,
        status,
        announcementSetting,
        schoolInfo,
      });
    }

    return res.json({
      message: `Status pendaftaran ${id} berhasil diperbarui menjadi "${status}".`,
      applicant: formatApplicant(updated),
      whatsapp,
    });
  } catch (error) {
    console.error('Error update status:', error);
    return res.status(500).json({ message: 'Gagal memperbarui status pendaftar.' });
  }
});

// DELETE /api/applicants/:id (Admin delete applicant)
router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.applicant.delete({
      where: { id: id.trim().toUpperCase() },
    });

    return res.json({ message: `Data pendaftar ${id} berhasil dihapus.` });
  } catch (error) {
    console.error('Error delete applicant:', error);
    return res.status(500).json({ message: 'Gagal menghapus data pendaftar.' });
  }
});

export default router;
