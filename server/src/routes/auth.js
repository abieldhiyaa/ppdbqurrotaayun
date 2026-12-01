import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../lib/prisma.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'ppdb_qurrota_ayun_super_secret_key_2027_secure';

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Nama, email, dan kata sandi wajib diisi.' });
    }

    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });

    if (existingUser) {
      return res.status(400).json({ message: 'Email sudah terdaftar. Silakan gunakan email lain atau masuk.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: email.toLowerCase().trim(),
        password: hashedPassword,
        role: 'user',
        phone: phone ? phone.trim() : null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        phone: true,
        createdAt: true,
      },
    });

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role, name: user.name },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.status(201).json({
      message: 'Pendaftaran akun berhasil.',
      user,
      token,
    });
  } catch (error) {
    console.error('Error register:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan pada server saat registrasi.' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email dan kata sandi wajib diisi.' });
    }

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });

    if (!user) {
      return res.status(401).json({ message: 'Email atau kata sandi tidak sesuai.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Email atau kata sandi tidak sesuai.' });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role, name: user.name },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({
      message: 'Berhasil masuk ke sistem.',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
      },
      token,
    });
  } catch (error) {
    console.error('Error login:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan pada server saat masuk.' });
  }
});

// GET /api/auth/me
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        phone: true,
        createdAt: true,
      },
    });

    if (!user) {
      return res.status(404).json({ message: 'Pengguna tidak ditemukan.' });
    }

    return res.json({ user });
  } catch (error) {
    console.error('Error /me:', error);
    return res.status(500).json({ message: 'Gagal mengambil data profil pengguna.' });
  }
});

// PATCH /api/auth/profile
router.patch('/profile', authenticateToken, async (req, res) => {
  try {
    const { name, phone, email } = req.body;
    const trimmedEmail = email ? email.toLowerCase().trim() : undefined;

    if (trimmedEmail && trimmedEmail !== req.user.email) {
      const exists = await prisma.user.findUnique({
        where: { email: trimmedEmail },
      });
      if (exists && exists.id !== req.user.id) {
        return res.status(400).json({ message: 'Email tersebut sudah digunakan oleh akun lain.' });
      }
    }

    const updatedUser = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        name: name ? name.trim() : undefined,
        phone: phone !== undefined ? (phone ? phone.trim() : null) : undefined,
        email: trimmedEmail,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        phone: true,
        createdAt: true,
      },
    });

    // Sinkronkan kontak wali pada pendaftar terkait milik user ini
    await prisma.applicant.updateMany({
      where: { userId: req.user.id },
      data: {
        parent: updatedUser.name,
        phone: updatedUser.phone || undefined,
        email: updatedUser.email,
      },
    });

    const token = jwt.sign(
      {
        id: updatedUser.id,
        email: updatedUser.email,
        role: updatedUser.role,
        name: updatedUser.name,
      },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({
      message: 'Profil akun berhasil diperbarui.',
      user: updatedUser,
      token,
    });
  } catch (error) {
    console.error('Error update profile:', error);
    return res.status(500).json({ message: 'Gagal memperbarui profil pengguna.' });
  }
});

// POST /api/auth/forgot-password (reset demo)
router.post('/forgot-password', async (req, res) => {
  try {
    const { email, newPassword } = req.body;
    if (!email || !newPassword) {
      return res.status(400).json({ message: 'Email dan kata sandi baru wajib diisi.' });
    }

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });

    if (!user) {
      return res.status(404).json({ message: 'Akun dengan email tersebut tidak ditemukan.' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: user.id },
      data: { password: hashedPassword },
    });

    return res.json({ message: 'Kata sandi berhasil diperbarui. Silakan masuk kembali.' });
  } catch (error) {
    console.error('Error forgot-password:', error);
    return res.status(500).json({ message: 'Gagal memperbarui kata sandi.' });
  }
});

export default router;
