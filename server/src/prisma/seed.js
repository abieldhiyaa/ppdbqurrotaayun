import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // 1. Seed School Info
  await prisma.schoolInfo.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      foundation: 'YAYASAN BIRU MADANI',
      name: 'SPS QURROTA A\'YUN',
      level: 'Satuan PAUD Sejenis (SPS)',
      address:
        'Jl. K.H. Sholeh Iskandar, Perum Griya Cimanggu Indah C-14, RT.004/003, Kelurahan Kedung Badak, Kecamatan Tanah Sareal, Kota Bogor',
      skYayasan: 'AHU-5234.AH.01.04.Tahun 2012',
      operationalLicense: '425.74-BPPTPM-X/2012',
      npsn: '69908898',
      email: 'spsqurrotaayun6@gmail.com',
      phone: '0812-3456-7890',
      city: 'Kota Bogor',
    },
  });

  // 2. Seed Announcement Settings
  await prisma.announcementSetting.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      isPublished: true,
      title: 'Pengumuman Hasil Seleksi Murid Baru TA 2027/2028',
      announcementDate: '15 Januari 2027',
      reRegistrationPeriod: '1 - 10 Februari 2027',
      reRegistrationPlace:
        'Sekretariat SPS Qurrota A\'yun, Perum Griya Cimanggu Indah C-14, RT.004/003, Kedung Badak, Tanah Sareal, Kota Bogor (Pukul 08.00 - 12.00 WIB)',
      contactPerson: 'Ustadzah / Panitia PPDB (0812-3456-7890)',
      quota: 60,
    },
  });

  // 3. Seed Admin User
  const adminPasswordHash = await bcrypt.hash('demo123', 10);
  await prisma.user.upsert({
    where: { email: 'admin@qurrotayun.sch.id' },
    update: {},
    create: {
      id: 'u-admin',
      name: 'Administrator PPDB',
      email: 'admin@qurrotayun.sch.id',
      password: adminPasswordHash,
      role: 'admin',
      phone: '0812-9988-7766',
    },
  });

  // 4. Seed User Dewi
  const dewiPasswordHash = await bcrypt.hash('user123', 10);
  await prisma.user.upsert({
    where: { email: 'dewi.lestari@email.com' },
    update: {},
    create: {
      id: 'u-dewi',
      name: 'Dewi Lestari',
      email: 'dewi.lestari@email.com',
      password: dewiPasswordHash,
      role: 'user',
      phone: '0812-3456-7890',
    },
  });

  console.log('Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
