import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  initialUsers,
  initialApplicants,
  defaultAnnouncement,
  defaultLandingContent,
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
        const apps = await api.admin.getApplicants({ limit: 100 });
        if (Array.isArray(apps)) {
          setApplicants(apps);
          setSelectedApplicantId((prev) =>
            prev && apps.some((a) => a.id === prev) ? prev : apps[0]?.id || ''
          );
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
      const pub = await api.public.getAnnouncements();
      if (pub?.announcementSettings) {
        setAnnouncementSettings((prev) => ({ ...prev, ...pub.announcementSettings }));
      }
      if (pub && Array.isArray(pub.acceptedApplicants)) {
        setPublicAccepted(pub.acceptedApplicants);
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
          const user = await api.auth.getMe();
          if (user?.id) {
            restoredUser = user;
            setCurrentUser(user);
          }
        } catch (err) {
          console.warn('Token expired or invalid, clearing local session:', err.message);
          localStorage.removeItem('ppdb_token');
        }
      }

      // 2. Fetch applicants scoped to role + public accepted list & announcement settings
      await refreshApplicantsForUser(restoredUser);

      // 3. Fetch public school profile & homepage PPDB info
      try {
        const portal = await api.public.getPortal();
        if (portal?.schoolProfile) {
          setSchoolData((prev) => ({ ...prev, ...portal.schoolProfile }));
        }
        if (portal?.announcement) {
          setAnnouncement((prev) => ({
            ...prev,
            title: portal.announcement.title || prev.title,
            period: portal.announcement.period || prev.period,
            quota: portal.announcement.quota || prev.quota,
            quotaLimit: portal.announcement.quotaLimit ?? prev.quotaLimit ?? 60,
            description: portal.announcement.description || prev.description,
            landingContent: {
              ...defaultLandingContent,
              ...(prev.landingContent || {}),
              ...(portal.announcement.landingContent || {}),
            },
          }));
        }
      } catch (err) {
        console.warn('Backend API tidak terjangkau untuk data portal publik:', err.message);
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
      // Submit form & files directly as multipart/form-data to /api/v1/applicants
      const created = await api.applicants.create(form, files);
      const newApplicant = await api.applicants.getById(created.id);

      setApplicants((prev) => [newApplicant, ...prev.filter((a) => a.id !== newApplicant.id)]);
      setCreatedApplicant(newApplicant);

      if (currentUser && currentUser.role === 'user') {
        const currentIds = currentUser.applicantIds || [];
        setCurrentUser((prev) => ({
          ...prev,
          applicantId: newApplicant.id,
          applicantIds: currentIds.includes(newApplicant.id)
            ? currentIds
            : [...currentIds, newApplicant.id],
        }));
      }

      setRole('receipt');
      setNotice(`Formulir pendaftaran murid baru berhasil dikirim dengan Nomor Registrasi: ${newApplicant.id}`);
    } catch (error) {
      console.error('Error submitRegistration:', error);
      setNotice(error.message || 'Gagal mengirim formulir pendaftaran ke server.');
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
      const updated = await api.admin.verifyApplicant(id, { status: newStatus });
      setApplicants((prev) =>
        prev.map((a) =>
          a.id === id
            ? { ...a, status: updated?.status || newStatus, docs: updated?.docs || a.docs }
            : a
        )
      );
      await refreshApplicantsForUser(currentUser);
      setNotice(`Status ${id} diperbarui menjadi ${newStatus}.`);
    } catch (err) {
      setNotice(err.message || `Gagal memperbarui status ${id}.`);
    }
  }

  async function updateVerification(
    id,
    newStatus,
    verificationNote,
    docsStatus,
    sendWa = true,
    docChecks
  ) {
    try {
      const updated = await api.admin.verifyApplicant(id, {
        status: newStatus,
        verificationNote,
        docChecks,
        sendWa: Boolean(sendWa),
      });

      setApplicants((prev) =>
        prev.map((a) =>
          a.id === id
            ? {
              ...a,
              status: updated?.status || newStatus,
              verificationNote:
                updated?.verificationNote !== undefined
                  ? updated.verificationNote
                  : verificationNote || a.verificationNote,
              docs: updated?.docs || docsStatus || a.docs,
            }
            : a
        )
      );

      try {
        const pub = await api.public.getAnnouncements();
        if (pub && Array.isArray(pub.acceptedApplicants)) {
          setPublicAccepted(pub.acceptedApplicants);
        }
      } catch {
        // ignore secondary refresh error
      }

      const waResult = updated?.whatsapp || null;
      if (waResult?.sent) {
        setNotice(`Verifikasi ${id} (${newStatus}) tersimpan & WhatsApp terkirim otomatis via Gateway.`);
      } else if (waResult && waResult.mode === 'gateway_error') {
        setNotice(`Verifikasi ${id} (${newStatus}) tersimpan, namun kirim WA otomatis gagal. Gunakan tombol 1-Klik.`);
      } else {
        setNotice(`Verifikasi ${id} berhasil disimpan (${newStatus}).`);
      }

      return waResult;
    } catch (err) {
      setNotice(err.message || `Gagal menyimpan verifikasi ${id}.`);
      throw err;
    }
  }

  async function resubmitRevisionDocuments(id, updatedFiles, revisionNote) {
    setLoading(true);
    try {
      await api.applicants.resubmitDocuments(id, updatedFiles, revisionNote);
      const updatedApplicant = await api.applicants.getById(id);

      setApplicants((prev) =>
        prev.map((a) => (a.id === id ? updatedApplicant : a))
      );
      setNotice(`Berkas perbaikan untuk ${id} berhasil dikirim! Status kembali Menunggu verifikasi.`);
    } catch (err) {
      setNotice(err.message || 'Gagal mengirim ulang berkas perbaikan.');
    } finally {
      setLoading(false);
    }
  }

  async function deleteApplicant(id) {
    try {
      await api.admin.deleteApplicant(id);
      setApplicants((prev) => {
        const next = prev.filter((a) => a.id !== id);
        if (selectedApplicantId === id) {
          setSelectedApplicantId(next[0]?.id || '');
        }
        return next;
      });
      setNotice(`Data pendaftar ${id} telah dihapus.`);
    } catch (err) {
      setNotice(err.message || `Gagal menghapus data pendaftar ${id}.`);
    }
  }

  async function updateApplicant(id, updatedData) {
    try {
      const payload = { ...updatedData };
      if (payload.birth && (!payload.birthPlace || !payload.birthDate)) {
        const parts = String(payload.birth).split(',');
        if (parts.length >= 2) {
          payload.birthPlace = payload.birthPlace || parts[0].trim();
          payload.birthDate = payload.birthDate || parts.slice(1).join(',').trim();
        }
        delete payload.birth;
      }

      await api.admin.updateApplicant(id, payload);
      const refreshed = await api.admin.getApplicantDetail(id);
      setApplicants((prev) => prev.map((a) => (a.id === id ? refreshed : a)));
      setNotice(`Data pendaftar ${id} berhasil disimpan ke database.`);
      return refreshed;
    } catch (err) {
      setNotice(err.message || `Gagal menyimpan perubahan data pendaftar ${id}.`);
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
      const updatedUser = await api.auth.updateProfile(updatedData);
      if (updatedUser) {
        setCurrentUser((prev) => ({ ...prev, ...updatedUser }));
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
      await api.auth.forgotPassword(forgotEmail, forgotNewPass, forgotConfirmPass);
      setNotice('Kata sandi berhasil diperbarui! Silakan masuk dengan kata sandi baru.');
      setAuthMode('login');
      setLoginEmail(forgotEmail);
      setLoginPass('');
      setForgotEmail('');
      setForgotNewPass('');
      setForgotConfirmPass('');
    } catch (err) {
      setNotice(err.message || 'Gagal memperbarui kata sandi.');
    }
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
          confirmPassword: registerForm.confirmPassword,
          phone: registerForm.phone,
        });

        localStorage.setItem('ppdb_token', res.token);
        setCurrentUser(res.user);
        setApplicants([]);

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
      console.error('Quick login gagal:', err.message);
      setNotice(err.message || 'Gagal masuk. Pastikan server backend dan MySQL aktif.');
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
    const q = statusQuery.trim();
    if (!q) return;

    try {
      const applicant = await api.public.checkStatus(q);
      setStatusResult(applicant || null);
    } catch {
      setStatusResult(null);
    }
  }

  async function toggleAnnouncementPublish() {
    const nextState = !announcementSettings.isPublished;
    try {
      const updated = await api.admin.toggleAnnouncementPublish(nextState);
      setAnnouncementSettings((prev) => ({
        ...prev,
        isPublished: updated?.isPublished ?? nextState,
      }));
      await refreshApplicantsForUser(currentUser);
      setNotice(
        (updated?.isPublished ?? nextState)
          ? 'Pengumuman seleksi telah dipublikasikan ke publik.'
          : 'Pengumuman seleksi diset menjadi Draft / Disembunyikan.'
      );
    } catch (err) {
      setNotice(err.message || 'Gagal mengubah status publikasi pengumuman.');
    }
  }

  async function saveAnnouncementSettings(settingsForm) {
    try {
      const updated = await api.admin.updateAnnouncementSettings(settingsForm);
      setAnnouncementSettings((prev) => ({ ...prev, ...updated }));
      setNotice('Pengaturan pengumuman dan jadwal daftar ulang berhasil disimpan ke database.');
    } catch (err) {
      setNotice(err.message || 'Gagal menyimpan pengaturan pengumuman.');
    }
  }

  async function saveLandingInfo(infoData, schoolProfileUpdate) {
    try {
      const payload = {
        title: infoData.title,
        period: infoData.period,
        quota: infoData.quota,
        quotaLimit: infoData.quotaLimit,
        description: infoData.description,
        landingContent: infoData.landingContent || defaultLandingContent,
      };
      if (schoolProfileUpdate) {
        payload.schoolProfile = schoolProfileUpdate;
      }
      const updated = await api.admin.updatePpdbInfo(payload);
      setAnnouncement((prev) => ({
        ...prev,
        title: updated?.title || infoData.title,
        period: updated?.period || infoData.period,
        quota: updated?.quota || infoData.quota,
        quotaLimit: updated?.quotaLimit ?? infoData.quotaLimit ?? prev.quotaLimit ?? 60,
        description: updated?.description || infoData.description,
        landingContent: {
          ...defaultLandingContent,
          ...(updated?.landingContent || infoData.landingContent || {}),
        },
      }));
      if (updated?.schoolProfile) {
        setSchoolData((prev) => ({ ...prev, ...updated.schoolProfile }));
      } else if (schoolProfileUpdate) {
        setSchoolData((prev) => ({ ...prev, ...schoolProfileUpdate }));
      }
      setNotice('Informasi PPDB & konten Landing Page berhasil disimpan ke database!');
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
