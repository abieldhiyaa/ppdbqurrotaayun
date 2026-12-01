import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  initialUsers,
  initialApplicants,
  defaultAnnouncement,
  defaultAnnouncementSettings,
  generateId,
  schoolProfile,
} from '../data/dummyData';
import { api } from '../services/api';

const AppContext = createContext(null);

const initialFormState = {
  // ─── DATA ANAK ───
  name: '',
  nik: '',
  nickname: '',
  birthPlace: 'Bogor',
  birthDate: '',
  gender: 'Perempuan',
  childOrder: '1',
  totalSiblings: '1',
  height: '',
  weight: '',
  hobby: '',
  medicalHistory: '',
  schoolYear: '2027/2028',

  // ─── DATA AYAH ───
  fatherName: '',
  fatherBirthPlace: '',
  fatherBirthDate: '',
  fatherJob: '',
  fatherEducation: 'SMA/SMK',
  fatherAddress: '',
  fatherPhone: '',

  // ─── DATA IBU ───
  motherName: '',
  motherBirthPlace: '',
  motherBirthDate: '',
  motherJob: '',
  motherEducation: 'SMA/SMK',
  motherAddress: '',
  motherPhone: '',

  // Ringkasan / Kontak
  email: '',
  parent: '',
  phone: '',
  address: '',
};

export function AppProvider({ children }) {
  // Routing & Session
  const [role, setRole] = useState('home');
  // 'home' | 'login' | 'register' | 'apply' | 'receipt' | 'status' | 'pengumuman' | 'user-dashboard' | 'admin'
  const [adminPage, setAdminPage] = useState('Dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Authentication State
  const [users, setUsers] = useState(initialUsers);
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(false);

  // Auth form inputs
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register' | 'forgot'
  const [authRole, setAuthRole] = useState('user');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotNewPass, setForgotNewPass] = useState('');
  const [forgotConfirmPass, setForgotConfirmPass] = useState('');
  const [registerForm, setRegisterForm] = useState({
    name: '',
    phone: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  // Data
  const [applicants, setApplicants] = useState(initialApplicants);
  const [publicAccepted, setPublicAccepted] = useState([]);
  const [announcement, setAnnouncement] = useState(defaultAnnouncement);
  const [announcementSettings, setAnnouncementSettings] = useState(
    defaultAnnouncementSettings
  );
  const [schoolData, setSchoolData] = useState(schoolProfile);

  // Search & filter
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('Semua status');
  const [filterGender, setFilterGender] = useState('Semua');

  // Notification banner
  const [notice, setNotice] = useState('');

  // Registration form
  const [formStep, setFormStep] = useState(1);
  const [form, setForm] = useState(initialFormState);
  const [files, setFiles] = useState({});
  const [createdApplicant, setCreatedApplicant] = useState(null);

  // Status check & pengumuman query
  const [statusQuery, setStatusQuery] = useState('');
  const [statusResult, setStatusResult] = useState(undefined);
  const [pengumumanQuery, setPengumumanQuery] = useState('');

  // Verification selected applicant & detail modal
  const [selectedApplicantId, setSelectedApplicantId] = useState('');
  const [activeModalApplicant, setActiveModalApplicant] = useState(null);

  async function refreshApplicantsForUser(user) {
    try {
      if (user?.role === 'admin') {
        const apps = await api.applicants.getAll();
        if (Array.isArray(apps)) {
          setApplicants(apps);
          if (apps.length > 0) setSelectedApplicantId(apps[0].id);
        }
      } else if (user?.role === 'user') {
        const apps = await api.applicants.getMy();
        if (Array.isArray(apps)) {
          setApplicants(apps);
        }
      } else {
        setApplicants([]);
      }
    } catch (err) {
      console.warn('Backend API tidak terjangkau untuk data pendaftar:', err.message);
    }

    try {
      const pub = await api.applicants.getPublicAccepted();
      if (pub && Array.isArray(pub.applicants)) {
        setPublicAccepted(pub.applicants);
      }
    } catch (err) {
      console.warn('Gagal memuat pengumuman publik:', err.message);
    }
  }

  // ─── INITIAL API DATA LOAD & TOKEN RESTORATION ───
  useEffect(() => {
    async function initData() {
      let restoredUser = null;

      // 1. Restore auth token if exists
      const token = localStorage.getItem('ppdb_token');
      if (token) {
        try {
          const res = await api.auth.getMe();
          if (res.user) {
            restoredUser = res.user;
            setCurrentUser(res.user);
          }
        } catch (err) {
          console.warn('Token expired or invalid, clearing local session:', err.message);
          localStorage.removeItem('ppdb_token');
        }
      }

      // 2. Fetch applicants scoped to role + public accepted list
      await refreshApplicantsForUser(restoredUser);

      // 3. Fetch announcements & landing info
      try {
        const settings = await api.announcements.get();
        if (settings) {
          setAnnouncementSettings((prev) => ({ ...prev, ...settings }));
          setAnnouncement((prev) => ({
            ...prev,
            title: settings.infoTitle || prev.title,
            period: settings.infoPeriod || prev.period,
            quota: settings.infoQuotaText || prev.quota,
            description: settings.infoDescription || prev.description,
          }));
        }
      } catch (err) {
        console.warn('Backend API tidak terjangkau untuk pengumuman:', err.message);
      }

      // 4. Fetch school info
      try {
        const school = await api.school.get();
        if (school) {
          setSchoolData((prev) => ({ ...prev, ...school }));
        }
      } catch (err) {
        console.warn('Backend API tidak terjangkau untuk profil sekolah:', err.message);
      }
    }

    initData();
  }, []);

  // Current user's registered applicants
  const userApplicants = useMemo(() => {
    if (!currentUser || currentUser.role !== 'user') return [];
    return applicants.filter(
      (a) =>
        a.userId === currentUser.id ||
        (currentUser.applicantIds && currentUser.applicantIds.includes(a.id)) ||
        (currentUser.applicantId && a.id === currentUser.applicantId) ||
        (currentUser.email && a.email && a.email.toLowerCase() === currentUser.email.toLowerCase()) ||
        (currentUser.phone && a.phone && a.phone === currentUser.phone)
    );
  }, [currentUser, applicants]);

  const userApplicant = userApplicants[0] || null;

  // Filtered applicants for admin table
  const filteredApplicants = useMemo(
    () =>
      applicants.filter((a) => {
        const matchesSearch =
          a.name.toLowerCase().includes(search.toLowerCase()) ||
          a.id.toLowerCase().includes(search.toLowerCase()) ||
          (a.parent && a.parent.toLowerCase().includes(search.toLowerCase())) ||
          (a.father?.name && a.father.name.toLowerCase().includes(search.toLowerCase())) ||
          (a.mother?.name && a.mother.name.toLowerCase().includes(search.toLowerCase()));
        const matchesStatus =
          filterStatus === 'Semua status' || a.status === filterStatus;
        const matchesGender =
          filterGender === 'Semua' || a.gender === filterGender;
        return matchesSearch && matchesStatus && matchesGender;
      }),
    [applicants, search, filterStatus, filterGender]
  );

  // Statistics
  const stats = useMemo(
    () => ({
      total: applicants.length,
      menunggu: applicants.filter((a) => a.status === 'Menunggu verifikasi').length,
      diterima: applicants.filter((a) => a.status === 'Diterima').length,
      perbaikan: applicants.filter((a) => a.status === 'Perlu perbaikan').length,
      ditolak: applicants.filter((a) => a.status === 'Ditolak').length,
      lakiLaki: applicants.filter((a) => a.gender === 'Laki-laki').length,
      perempuan: applicants.filter((a) => a.gender === 'Perempuan').length,
    }),
    [applicants]
  );

  // Actions
  function updateFormField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function startRegistration(keepParentData = true) {
    if (!currentUser) {
      setAuthMode('register');
      setRole('login');
      setNotice('Silakan buat akun orang tua/wali atau masuk terlebih dahulu untuk memulai pendaftaran murid baru.');
      return;
    }

    if (currentUser.role === 'admin') {
      setRole('admin');
      setAdminPage('Data Pendaftar');
      setNotice('Anda berada pada akun Admin. Kelola pendaftaran calon murid di modul Data Pendaftar.');
      return;
    }

    setForm((prev) => {
      const existingApp = userApplicants[0];
      return {
        ...initialFormState,
        fatherName: (keepParentData && existingApp?.father?.name) || prev.fatherName || '',
        fatherBirthPlace: (keepParentData && existingApp?.father?.birthPlace) || prev.fatherBirthPlace || '',
        fatherBirthDate: (keepParentData && existingApp?.father?.birthDate) || prev.fatherBirthDate || '',
        fatherJob: (keepParentData && existingApp?.father?.job) || prev.fatherJob || '',
        fatherEducation: (keepParentData && existingApp?.father?.education) || prev.fatherEducation || 'SMA/SMK',
        fatherAddress: (keepParentData && existingApp?.father?.address) || prev.fatherAddress || '',
        fatherPhone: (keepParentData && existingApp?.father?.phone) || prev.fatherPhone || '',

        motherName: (keepParentData && existingApp?.mother?.name) || prev.motherName || currentUser.name,
        motherBirthPlace: (keepParentData && existingApp?.mother?.birthPlace) || prev.motherBirthPlace || '',
        motherBirthDate: (keepParentData && existingApp?.mother?.birthDate) || prev.motherBirthDate || '',
        motherJob: (keepParentData && existingApp?.mother?.job) || prev.motherJob || '',
        motherEducation: (keepParentData && existingApp?.mother?.education) || prev.motherEducation || 'SMA/SMK',
        motherAddress: (keepParentData && existingApp?.mother?.address) || prev.motherAddress || '',
        motherPhone: (keepParentData && existingApp?.mother?.phone) || prev.motherPhone || currentUser.phone,

        parent: (keepParentData && existingApp?.parent) || prev.parent || currentUser.name,
        phone: (keepParentData && existingApp?.phone) || prev.phone || currentUser.phone,
        email: currentUser.email,
        address: (keepParentData && existingApp?.address) || prev.address || '',
      };
    });

    setFiles({});
    setFormStep(1);
    setRole('apply');
  }

  async function submitRegistration() {
    setLoading(true);
    try {
      // 1. Process files upload if real files are selected
      const uploadedFileMap = {};
      for (const [key, val] of Object.entries(files)) {
        if (val && typeof val === 'object' && val.file instanceof File) {
          try {
            const uploadRes = await api.upload.single(val.file);
            uploadedFileMap[key] = {
              name: val.file.name,
              url: uploadRes.fileUrl,
            };
          } catch (e) {
            console.warn(`Gagal upload berkas ${key}:`, e.message);
            uploadedFileMap[key] = { name: val.file.name, url: `/uploads/${val.file.name}` };
          }
        } else if (val) {
          const fileName = typeof val === 'string' ? val : val.name || `${key}-file`;
          uploadedFileMap[key] = { name: fileName, url: `/uploads/${fileName}` };
        }
      }

      // 2. Submit to Backend API
      const newApplicant = await api.applicants.create(
        { ...form, userId: currentUser?.id || null },
        uploadedFileMap
      );

      setApplicants((prev) => [newApplicant, ...prev]);
      setCreatedApplicant(newApplicant);

      if (currentUser && currentUser.role === 'user') {
        const currentIds = currentUser.applicantIds || [];
        setCurrentUser((prev) => ({
          ...prev,
          applicantId: newApplicant.id,
          applicantIds: [...currentIds, newApplicant.id],
        }));
      }

      setRole('receipt');
      setNotice(`Formulir pendaftaran murid baru berhasil dikirim dengan Nomor Registrasi: ${newApplicant.id}`);
    } catch (error) {
      console.error('Error submitRegistration:', error);
      // Fallback in-memory jika backend offline
      const id = generateId(applicants.length);
      const fallbackApp = {
        id,
        userId: currentUser?.id || null,
        name: form.name,
        nik: form.nik || '',
        nickname: form.nickname || form.name.split(' ')[0],
        birthPlace: form.birthPlace || 'Bogor',
        birthDate: form.birthDate,
        birth: `${form.birthPlace ? form.birthPlace + ', ' : ''}${form.birthDate}`,
        gender: form.gender,
        childOrder: form.childOrder || '1',
        totalSiblings: form.totalSiblings || '1',
        height: form.height,
        weight: form.weight,
        hobby: form.hobby || '—',
        medicalHistory: form.medicalHistory || 'Tidak ada',
        father: {
          name: form.fatherName || '—',
          birthPlace: form.fatherBirthPlace || '—',
          birthDate: form.fatherBirthDate || '—',
          job: form.fatherJob || '—',
          education: form.fatherEducation || '—',
          address: form.fatherAddress || form.address || '—',
          phone: form.fatherPhone || '—',
        },
        mother: {
          name: form.motherName || '—',
          birthPlace: form.motherBirthPlace || '—',
          birthDate: form.motherBirthDate || '—',
          job: form.motherJob || '—',
          education: form.motherEducation || '—',
          address: form.motherAddress || form.address || '—',
          phone: form.motherPhone || '—',
        },
        parent: form.motherName || form.fatherName || form.parent || 'Orang Tua / Wali',
        phone: form.motherPhone || form.fatherPhone || form.phone || '—',
        email: form.email || (currentUser ? currentUser.email : ''),
        address: form.address || 'Kota Bogor',
        status: 'Menunggu verifikasi',
        schoolYear: form.schoolYear || '2027/2028',
        verificationNote: 'Formulir pendaftaran murid baru telah diterima dan masuk ke antrean verifikasi berkas.',
        docs: Object.keys(files).length >= 2 ? 'Lengkap' : 'Belum lengkap',
        files: Object.entries(files).reduce((acc, [k, v]) => {
          acc[k] = typeof v === 'object' ? v?.name || '' : (v || '');
          return acc;
        }, {}),
      };
      setApplicants((prev) => [fallbackApp, ...prev]);
      setCreatedApplicant(fallbackApp);
      setRole('receipt');
      setNotice(`Pendaftaran berhasil disimpan secara lokal (${id}).`);
    } finally {
      setLoading(false);
    }
  }

  function resetForm() {
    setFormStep(1);
    setForm(initialFormState);
    setFiles({});
  }

  async function updateApplicantStatus(id, newStatus) {
    try {
      await api.applicants.updateStatus(id, newStatus);
    } catch (err) {
      console.warn('API update status gagal, memperbarui state lokal:', err.message);
    }
    setApplicants((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status: newStatus } : a))
    );
    setNotice(`Status ${id} diperbarui menjadi ${newStatus}.`);
  }

  async function updateVerification(id, newStatus, verificationNote, docsStatus, sendWa = true) {
    let waResult = null;
    try {
      const res = await api.applicants.updateStatus(id, newStatus, verificationNote, sendWa);
      waResult = res?.whatsapp || null;
    } catch (err) {
      console.warn('API update verification gagal, memperbarui state lokal:', err.message);
    }
    setApplicants((prev) =>
      prev.map((a) =>
        a.id === id
          ? {
              ...a,
              status: newStatus,
              verificationNote: verificationNote || a.verificationNote,
              docs: docsStatus || a.docs,
            }
          : a
      )
    );

    if (waResult?.sent) {
      setNotice(`Verifikasi ${id} (${newStatus}) tersimpan & notifikasi WhatsApp otomatis terkirim ke ${waResult.targetPhone}.`);
    } else {
      setNotice(`Verifikasi ${id} berhasil disimpan (${newStatus}).`);
    }

    return waResult;
  }

  async function resubmitRevisionDocuments(id, updatedFiles, revisionNote) {
    setLoading(true);
    try {
      const uploadedFileMap = {};
      for (const [key, val] of Object.entries(updatedFiles || {})) {
        if (val && typeof val === 'object' && val.file instanceof File) {
          try {
            const uploadRes = await api.upload.single(val.file);
            uploadedFileMap[key] = {
              name: val.file.name,
              url: uploadRes.fileUrl,
            };
          } catch (e) {
            console.warn(`Gagal upload ulang berkas ${key}:`, e.message);
            uploadedFileMap[key] = { name: val.file.name, url: `/uploads/${val.file.name}` };
          }
        } else if (val) {
          const fileName = typeof val === 'string' ? val : val.name;
          if (fileName) {
            uploadedFileMap[key] = { name: fileName, url: `/uploads/${fileName}` };
          }
        }
      }

      const updatedApplicant = await api.applicants.resubmitDocuments(
        id,
        uploadedFileMap,
        revisionNote
      );

      setApplicants((prev) =>
        prev.map((a) => (a.id === id ? updatedApplicant : a))
      );
      setNotice(`Berkas perbaikan untuk ${id} berhasil dikirim! Status kembali Menunggu verifikasi.`);
    } catch (err) {
      console.warn('API resubmit berkas gagal, memperbarui state lokal:', err.message);
      setApplicants((prev) =>
        prev.map((a) => {
          if (a.id === id) {
            const normalizedUpdates = Object.entries(updatedFiles || {}).reduce((acc, [k, v]) => {
              if (v) acc[k] = typeof v === 'object' ? v.name : v;
              return acc;
            }, {});
            const mergedFiles = { ...a.files, ...normalizedUpdates };
            const uploadedCount = Object.values(mergedFiles).filter(Boolean).length;
            return {
              ...a,
              files: mergedFiles,
              docs: uploadedCount >= 2 ? 'Lengkap' : 'Belum lengkap',
              status: 'Menunggu verifikasi',
              verificationNote:
                revisionNote ||
                'Berkas perbaikan telah diunggah oleh orang tua/wali dan sedang menunggu verifikasi ulang oleh panitia.',
            };
          }
          return a;
        })
      );
      setNotice(`Berkas perbaikan untuk ${id} diperbarui secara lokal.`);
    } finally {
      setLoading(false);
    }
  }

  async function deleteApplicant(id) {
    try {
      await api.applicants.delete(id);
    } catch (err) {
      console.warn('API delete applicant gagal, menghapus state lokal:', err.message);
    }
    setApplicants((prev) => prev.filter((a) => a.id !== id));
    if (selectedApplicantId === id) {
      setSelectedApplicantId(applicants[0]?.id || '');
    }
    setNotice(`Data pendaftar ${id} telah dihapus.`);
  }

  async function updateApplicant(id, updatedData) {
    try {
      const updated = await api.applicants.update(id, updatedData);
      setApplicants((prev) => prev.map((a) => (a.id === id ? updated : a)));
      setNotice(`Data pendaftar ${id} berhasil disimpan ke database.`);
      return updated;
    } catch (err) {
      console.warn('API update applicant gagal, memperbarui state lokal:', err.message);
      setApplicants((prev) =>
        prev.map((a) => {
          if (a.id === id) {
            const merged = { ...a, ...updatedData };
            if (updatedData.father || updatedData.mother) {
              merged.parent = updatedData.mother?.name || updatedData.father?.name || merged.parent;
              merged.phone = updatedData.mother?.phone || updatedData.father?.phone || merged.phone;
            }
            return merged;
          }
          return a;
        })
      );
      setNotice(`Data pendaftar ${id} diperbarui secara lokal.`);
      return null;
    }
  }

  function navigateAdmin(page) {
    setAdminPage(page);
    setRole('admin');
    setMobileMenuOpen(false);
  }

  async function updateProfile(updatedData) {
    if (!currentUser) return;
    try {
      const res = await api.auth.updateProfile(updatedData);
      if (res.token) localStorage.setItem('ppdb_token', res.token);
      if (res.user) {
        setCurrentUser((prev) => ({ ...prev, ...res.user }));
      }
      setApplicants((prev) =>
        prev.map((a) => {
          if (
            a.userId === currentUser.id ||
            (currentUser.email && a.email && a.email.toLowerCase() === currentUser.email.toLowerCase())
          ) {
            return {
              ...a,
              parent: updatedData.name || a.parent,
              phone: updatedData.phone || a.phone,
              email: updatedData.email || a.email,
            };
          }
          return a;
        })
      );
      setNotice('Profil akun berhasil diperbarui di database!');
    } catch (err) {
      setNotice(err.message || 'Gagal memperbarui profil.');
    }
  }

  async function handleForgotPassword(e) {
    e.preventDefault();
    if (!forgotEmail) {
      setNotice('Silakan masukkan alamat email akun Anda.');
      return;
    }
    if (!forgotNewPass || forgotNewPass.length < 6) {
      setNotice('Kata sandi baru minimal 6 karakter.');
      return;
    }
    if (forgotNewPass !== forgotConfirmPass) {
      setNotice('Konfirmasi kata sandi baru tidak cocok.');
      return;
    }

    try {
      await api.auth.forgotPassword(forgotEmail, forgotNewPass);
      setNotice('Kata sandi berhasil diperbarui! Silakan masuk dengan kata sandi baru.');
    } catch (err) {
      setNotice(err.message || 'Gagal memperbarui kata sandi.');
    }

    setAuthMode('login');
    setLoginEmail(forgotEmail);
    setLoginPass('');
    setForgotEmail('');
    setForgotNewPass('');
    setForgotConfirmPass('');
  }

  async function handleAuthSubmit(e) {
    e.preventDefault();
    setLoading(true);

    if (authMode === 'login') {
      try {
        const res = await api.auth.login(loginEmail, loginPass);
        localStorage.setItem('ppdb_token', res.token);
        setCurrentUser(res.user);

        // Fetch fresh applicants scoped by role
        await refreshApplicantsForUser(res.user);

        if (res.user.role === 'admin') {
          setRole('admin');
          setAdminPage('Dashboard');
        } else {
          setRole('user-dashboard');
        }
        setNotice(`Selamat datang, ${res.user.name}!`);
      } catch (err) {
        setNotice(err.message || 'Email atau kata sandi tidak sesuai.');
      } finally {
        setLoading(false);
      }
    } else {
      if (!registerForm.name || !registerForm.email || !registerForm.password) {
        setNotice('Mohon isi semua bidang yang wajib diisi.');
        setLoading(false);
        return;
      }
      if (registerForm.password !== registerForm.confirmPassword) {
        setNotice('Konfirmasi kata sandi tidak cocok.');
        setLoading(false);
        return;
      }

      try {
        const res = await api.auth.register({
          name: registerForm.name,
          email: registerForm.email,
          password: registerForm.password,
          phone: registerForm.phone,
        });

        localStorage.setItem('ppdb_token', res.token);
        setCurrentUser(res.user);

        setForm((prev) => ({
          ...prev,
          motherName: res.user.name,
          motherPhone: res.user.phone || '',
          email: res.user.email,
          parent: res.user.name,
          phone: res.user.phone || '',
        }));

        setFormStep(1);
        setRole('user-dashboard');
        setNotice('Akun berhasil dibuat! Selamat datang di dashboard orang tua/wali.');
        setRegisterForm({
          name: '',
          phone: '',
          email: '',
          password: '',
          confirmPassword: '',
        });
      } catch (err) {
        setNotice(err.message || 'Gagal mendaftarkan akun.');
      } finally {
        setLoading(false);
      }
    }
  }

  async function quickLogin(type) {
    const creds =
      type === 'admin'
        ? { email: 'admin@qurrotayun.sch.id', pass: 'demo123' }
        : { email: 'dewi.lestari@email.com', pass: 'user123' };

    setLoginEmail(creds.email);
    setLoginPass(creds.pass);

    try {
      const res = await api.auth.login(creds.email, creds.pass);
      localStorage.setItem('ppdb_token', res.token);
      setCurrentUser(res.user);

      await refreshApplicantsForUser(res.user);

      if (res.user.role === 'admin') {
        setRole('admin');
        setAdminPage('Dashboard');
        setNotice('Masuk sebagai Administrator PPDB.');
      } else {
        setRole('user-dashboard');
        setNotice(`Masuk sebagai Wali Murid (${res.user.name}).`);
      }
    } catch (err) {
      console.warn('Quick login via API fallback:', err.message);
      // Fallback
      if (type === 'admin') {
        setCurrentUser({
          id: 'u-admin',
          name: 'Administrator PPDB',
          email: 'admin@qurrotayun.sch.id',
          role: 'admin',
        });
        setRole('admin');
        setAdminPage('Dashboard');
      } else {
        setCurrentUser({
          id: 'u-dewi',
          name: 'Dewi Lestari',
          email: 'dewi.lestari@email.com',
          role: 'user',
          phone: '0812-3456-7890',
          applicantId: 'QA-2026-001',
        });
        setRole('user-dashboard');
      }
    }
  }

  function logout() {
    localStorage.removeItem('ppdb_token');
    setCurrentUser(null);
    setApplicants([]);
    setRole('home');
    setAdminPage('Dashboard');
    setMobileMenuOpen(false);
    setNotice('Anda telah keluar dari akun.');
  }

  async function checkStatus(e) {
    if (e) e.preventDefault();
    const q = statusQuery.trim().toUpperCase();
    if (!q) return;

    try {
      const applicant = await api.applicants.getById(q);
      setStatusResult(applicant || null);
    } catch (err) {
      // Local search fallback
      const found = applicants.find(
        (a) => a.id.toUpperCase() === q || a.name.toLowerCase().includes(statusQuery.trim().toLowerCase())
      );
      setStatusResult(found || null);
    }
  }

  async function toggleAnnouncementPublish() {
    const nextState = !announcementSettings.isPublished;
    setAnnouncementSettings((prev) => ({
      ...prev,
      isPublished: nextState,
    }));

    try {
      await api.announcements.update({ isPublished: nextState });
      await refreshApplicantsForUser(currentUser);
    } catch (err) {
      console.warn('Failed to persist announcement toggle:', err.message);
    }

    setNotice(
      nextState
        ? 'Pengumuman seleksi telah dipublikasikan ke publik.'
        : 'Pengumuman seleksi diset menjadi Draft / Disembunyikan.'
    );
  }

  async function saveAnnouncementSettings(settingsForm) {
    try {
      const updated = await api.announcements.update(settingsForm);
      setAnnouncementSettings((prev) => ({ ...prev, ...updated }));
      setNotice('Pengaturan pengumuman dan jadwal daftar ulang berhasil disimpan ke database.');
    } catch (err) {
      setAnnouncementSettings((prev) => ({ ...prev, ...settingsForm }));
      setNotice(err.message || 'Pengaturan disimpan secara lokal.');
    }
  }

  async function saveLandingInfo(infoData) {
    try {
      const updated = await api.announcements.update({
        infoTitle: infoData.title,
        infoPeriod: infoData.period,
        infoQuotaText: infoData.quota,
        infoDescription: infoData.description,
      });
      setAnnouncement((prev) => ({
        ...prev,
        title: updated.infoTitle || infoData.title,
        period: updated.infoPeriod || infoData.period,
        quota: updated.infoQuotaText || infoData.quota,
        description: updated.infoDescription || infoData.description,
      }));
      setNotice('Informasi PPDB berhasil disimpan ke database!');
    } catch (err) {
      setNotice(err.message || 'Gagal menyimpan informasi PPDB.');
    }
  }

  const value = {
    // Profil Sekolah
    schoolProfile: schoolData,
    setSchoolData,

    // Routing & Roles
    role, setRole,
    adminPage, setAdminPage,
    mobileMenuOpen, setMobileMenuOpen,
    currentUser, setCurrentUser,
    users, setUsers,
    loading,

    // Auth
    authMode, setAuthMode,
    authRole, setAuthRole,
    loginEmail, setLoginEmail,
    loginPass, setLoginPass,
    forgotEmail, setForgotEmail,
    forgotNewPass, setForgotNewPass,
    forgotConfirmPass, setForgotConfirmPass,
    registerForm, setRegisterForm,
    handleAuthSubmit,
    handleLogin: handleAuthSubmit,
    handleForgotPassword,
    quickLogin,
    logout,
    updateProfile,

    // Data
    applicants, setApplicants,
    publicAccepted,
    announcement, setAnnouncement,
    announcementSettings, setAnnouncementSettings,
    userApplicant,
    userApplicants,
    filteredApplicants,
    stats,

    // Search/filter
    search, setSearch,
    filterStatus, setFilterStatus,
    filterGender, setFilterGender,

    // Notification
    notice, setNotice,

    // Registration Form
    formStep, setFormStep,
    form, updateFormField,
    files, setFiles,
    createdApplicant,
    startRegistration,
    submitRegistration,
    resetForm,

    // Status & Pengumuman
    statusQuery, setStatusQuery,
    statusResult, setStatusResult,
    pengumumanQuery, setPengumumanQuery,
    checkStatus,
    toggleAnnouncementPublish,
    saveAnnouncementSettings,
    saveLandingInfo,

    // Verification & Admin Actions
    selectedApplicantId, setSelectedApplicantId,
    activeModalApplicant, setActiveModalApplicant,
    updateApplicantStatus,
    updateVerification,
    resubmitRevisionDocuments,
    updateApplicant,
    deleteApplicant,
    navigateAdmin,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be inside AppProvider');
  return ctx;
}
