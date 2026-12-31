const API_URL = import.meta.env.VITE_API_URL || '/api/v1';

function getAuthHeaders(isJson = true) {
  const token = localStorage.getItem('ppdb_token');
  const headers = {};
  if (isJson) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

function buildErrorMessage(payload, fallbackError) {
  const baseMessage = payload?.message || fallbackError;
  const details = payload?.meta?.details;
  if (Array.isArray(details) && details.length > 0) {
    const firstDetail = details.find((d) => d?.message)?.message;
    if (firstDetail && firstDetail !== baseMessage) {
      return `${baseMessage} ${firstDetail}`;
    }
  }
  return baseMessage;
}

async function request(path, options = {}, fallbackError = 'Terjadi kesalahan pada server.') {
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, options);
  } catch {
    throw new Error(
      'Tidak dapat terhubung ke server backend. Pastikan API aktif (di lokal jalankan npm run dev).'
    );
  }

  let payload = null;
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    payload = await res.json();
  } else {
    const text = await res.text();
    if (!res.ok) {
      throw new Error(
        res.status >= 500
          ? 'Server backend belum aktif atau sedang bermasalah (port 5000).'
          : text || fallbackError
      );
    }
    return text;
  }

  if (!res.ok || payload?.success === false) {
    throw new Error(buildErrorMessage(payload, fallbackError));
  }

  return payload;
}

function appendFormValue(formData, key, value) {
  if (value === undefined || value === null || value === '') return;
  formData.append(key, String(value));
}

function buildApplicantFormData(form = {}, files = {}) {
  const formData = new FormData();
  const fullName = (form.name || '').trim();
  const nickname = (form.nickname || '').trim() || fullName.split(/\s+/)[0] || '';

  const fatherBirthInfo = [form.fatherBirthPlace, form.fatherBirthDate]
    .filter((v) => v && String(v).trim())
    .join(', ');
  const motherBirthInfo = [form.motherBirthPlace, form.motherBirthDate]
    .filter((v) => v && String(v).trim())
    .join(', ');

  appendFormValue(formData, 'name', fullName);
  appendFormValue(formData, 'nik', form.nik);
  appendFormValue(formData, 'nickname', nickname);
  appendFormValue(formData, 'birthPlace', form.birthPlace || 'Bogor');
  appendFormValue(formData, 'birthDate', form.birthDate);
  appendFormValue(formData, 'gender', form.gender || 'Perempuan');
  appendFormValue(formData, 'childOrder', form.childOrder || '1');
  appendFormValue(formData, 'totalSiblings', form.totalSiblings || '1');
  appendFormValue(formData, 'height', form.height);
  appendFormValue(formData, 'weight', form.weight);
  appendFormValue(formData, 'hobby', form.hobby);
  appendFormValue(formData, 'medicalHistory', form.medicalHistory);
  appendFormValue(formData, 'schoolYear', form.schoolYear || '2027/2028');

  appendFormValue(formData, 'fatherName', form.fatherName);
  appendFormValue(formData, 'fatherBirthPlace', fatherBirthInfo);
  appendFormValue(formData, 'fatherJob', form.fatherJob);
  appendFormValue(formData, 'fatherEducation', form.fatherEducation);
  appendFormValue(formData, 'fatherPhone', form.fatherPhone);
  appendFormValue(formData, 'fatherAddress', form.fatherAddress);

  appendFormValue(formData, 'motherName', form.motherName);
  appendFormValue(formData, 'motherBirthPlace', motherBirthInfo);
  appendFormValue(formData, 'motherJob', form.motherJob);
  appendFormValue(formData, 'motherEducation', form.motherEducation);
  appendFormValue(formData, 'motherPhone', form.motherPhone);
  appendFormValue(formData, 'motherAddress', form.motherAddress);

  appendFormValue(formData, 'parent', form.parent);
  appendFormValue(formData, 'phone', form.phone);
  appendFormValue(formData, 'email', form.email);
  appendFormValue(formData, 'address', form.address);

  const fileMetadata = {};
  for (const key of ['akta', 'kk', 'foto']) {
    const val = files?.[key];
    if (!val) continue;
    if (typeof val === 'object' && val.file instanceof File) {
      formData.append(key, val.file);
    } else if (val instanceof File) {
      formData.append(key, val);
    } else if (typeof val === 'string') {
      fileMetadata[key] = val;
    } else if (typeof val === 'object' && val.name) {
      fileMetadata[key] = val.name;
    }
  }
  if (Object.keys(fileMetadata).length > 0) {
    formData.append('files', JSON.stringify(fileMetadata));
  }

  return formData;
}

export const api = {
  // Health check
  health: {
    check: async () => {
      const payload = await request('/health', {}, 'Gagal memeriksa kesehatan server');
      return payload.data;
    },
  },

  // Auth & Profile (/api/v1/auth)
  auth: {
    login: async (email, password) => {
      const payload = await request(
        '/auth/login',
        {
          method: 'POST',
          headers: getAuthHeaders(true),
          body: JSON.stringify({ email, password }),
        },
        'Gagal masuk'
      );
      return payload.data; // { token, user }
    },
    register: async (form) => {
      const payload = await request(
        '/auth/register',
        {
          method: 'POST',
          headers: getAuthHeaders(true),
          body: JSON.stringify({
            name: form.name,
            phone: form.phone,
            email: form.email,
            password: form.password,
            confirmPassword: form.confirmPassword,
          }),
        },
        'Gagal mendaftar'
      );
      return payload.data; // { token, user }
    },
    getMe: async () => {
      const payload = await request(
        '/auth/me',
        { headers: getAuthHeaders(false) },
        'Gagal memuat profil'
      );
      return payload.data; // user object
    },
    updateProfile: async (profileData) => {
      const payload = await request(
        '/auth/profile',
        {
          method: 'PUT',
          headers: getAuthHeaders(true),
          body: JSON.stringify(profileData),
        },
        'Gagal memperbarui profil akun'
      );
      return payload.data; // updated user object
    },
    forgotPassword: async (email, newPassword, confirmPassword) => {
      const payload = await request(
        '/auth/forgot-password',
        {
          method: 'POST',
          headers: getAuthHeaders(true),
          body: JSON.stringify({ email, newPassword, confirmPassword }),
        },
        'Gagal mereset kata sandi'
      );
      return payload;
    },
  },

  // Public Portal (/api/v1/public)
  public: {
    getPortal: async () => {
      const payload = await request('/public/portal', {}, 'Gagal memuat informasi portal PPDB');
      return payload.data; // { schoolProfile, announcement, requiredDocs }
    },
    checkStatus: async (query) => {
      const params = new URLSearchParams({ q: query });
      const payload = await request(
        `/public/status?${params.toString()}`,
        {},
        'Status pendaftaran tidak ditemukan'
      );
      return payload.data;
    },
    getAnnouncements: async (query = '') => {
      const params = new URLSearchParams();
      if (query) params.set('q', query);
      const suffix = params.toString() ? `?${params.toString()}` : '';
      const payload = await request(
        `/public/announcements${suffix}`,
        {},
        'Gagal memuat pengumuman seleksi'
      );
      return payload.data; // { announcementSettings, acceptedApplicants, searchResult }
    },
  },

  // Guardian Applicants (/api/v1/applicants)
  applicants: {
    getMy: async () => {
      const payload = await request(
        '/applicants/mine',
        { headers: getAuthHeaders(false) },
        'Gagal memuat data pendaftar Anda'
      );
      return payload.data;
    },
    getById: async (id) => {
      const payload = await request(
        `/applicants/${encodeURIComponent(id)}`,
        { headers: getAuthHeaders(false) },
        'Pendaftar tidak ditemukan'
      );
      return payload.data;
    },
    create: async (form, files = {}) => {
      const formData = buildApplicantFormData(form, files);
      const payload = await request(
        '/applicants',
        {
          method: 'POST',
          headers: getAuthHeaders(false),
          body: formData,
        },
        'Gagal mengirim pendaftaran'
      );
      return payload.data; // { id, status, docs, registrationDate, applicant }
    },
    resubmitDocuments: async (id, files = {}, revisionNote = '') => {
      const formData = new FormData();
      if (revisionNote) {
        formData.append('revisionNote', revisionNote);
      }

      const fileMetadata = {};
      for (const key of ['akta', 'kk', 'foto']) {
        const val = files?.[key];
        if (!val) continue;
        if (typeof val === 'object' && val.file instanceof File) {
          formData.append(key, val.file);
        } else if (val instanceof File) {
          formData.append(key, val);
        } else if (typeof val === 'string') {
          fileMetadata[key] = val;
        } else if (typeof val === 'object' && val.name) {
          fileMetadata[key] = val.name;
        }
      }
      if (Object.keys(fileMetadata).length > 0) {
        formData.append('files', JSON.stringify(fileMetadata));
      }

      const payload = await request(
        `/applicants/${encodeURIComponent(id)}/revision`,
        {
          method: 'PUT',
          headers: getAuthHeaders(false),
          body: formData,
        },
        'Gagal mengirim ulang berkas perbaikan'
      );
      return payload.data; // { id, status, docs, verificationNote }
    },
  },

  // Admin Portal (/api/v1/admin)
  admin: {
    getDashboard: async () => {
      const payload = await request(
        '/admin/dashboard',
        { headers: getAuthHeaders(false) },
        'Gagal memuat ringkasan dashboard admin'
      );
      return payload.data;
    },
    getApplicants: async (params = {}) => {
      const query = new URLSearchParams();
      if (params.search) query.append('search', params.search);
      if (params.status && params.status !== 'Semua status') query.append('status', params.status);
      if (params.gender && params.gender !== 'Semua') query.append('gender', params.gender);
      query.append('page', String(params.page || 1));
      query.append('limit', String(params.limit || 100));

      const payload = await request(
        `/admin/applicants?${query.toString()}`,
        { headers: getAuthHeaders(false) },
        'Gagal memuat data pendaftar'
      );
      return payload.data; // array of applicants
    },
    getApplicantDetail: async (id) => {
      const payload = await request(
        `/admin/applicants/${encodeURIComponent(id)}`,
        { headers: getAuthHeaders(false) },
        'Gagal memuat detail pendaftar'
      );
      return payload.data;
    },
    updateApplicant: async (id, updatedData) => {
      const payload = await request(
        `/admin/applicants/${encodeURIComponent(id)}`,
        {
          method: 'PUT',
          headers: getAuthHeaders(true),
          body: JSON.stringify(updatedData),
        },
        'Gagal memperbarui data pendaftar'
      );
      return payload.data;
    },
    deleteApplicant: async (id) => {
      const payload = await request(
        `/admin/applicants/${encodeURIComponent(id)}`,
        {
          method: 'DELETE',
          headers: getAuthHeaders(false),
        },
        'Gagal menghapus pendaftar'
      );
      return payload;
    },
    verifyApplicant: async (id, { status, verificationNote, docChecks, sendWa }) => {
      const body = { status };
      if (verificationNote !== undefined) body.verificationNote = verificationNote;
      if (docChecks !== undefined) body.docChecks = docChecks;
      if (typeof sendWa === 'boolean') body.sendWa = sendWa;

      const payload = await request(
        `/admin/applicants/${encodeURIComponent(id)}/verify`,
        {
          method: 'PATCH',
          headers: getAuthHeaders(true),
          body: JSON.stringify(body),
        },
        'Gagal menyimpan hasil verifikasi'
      );
      return payload.data;
    },
    getApplicantLogs: async (id) => {
      const payload = await request(
        `/admin/applicants/${encodeURIComponent(id)}/logs`,
        { headers: getAuthHeaders(false) },
        'Gagal memuat riwayat verifikasi'
      );
      return payload.data;
    },
    updatePpdbInfo: async (info) => {
      const payload = await request(
        '/admin/ppdb-info',
        {
          method: 'PUT',
          headers: getAuthHeaders(true),
          body: JSON.stringify(info),
        },
        'Gagal memperbarui informasi PPDB'
      );
      return payload.data;
    },
    updateAnnouncementSettings: async (settings) => {
      const payload = await request(
        '/admin/announcement-settings',
        {
          method: 'PATCH',
          headers: getAuthHeaders(true),
          body: JSON.stringify(settings),
        },
        'Gagal memperbarui pengaturan pengumuman'
      );
      return payload.data;
    },
    toggleAnnouncementPublish: async (isPublished) => {
      const body = typeof isPublished === 'boolean' ? { isPublished } : {};
      const payload = await request(
        '/admin/announcement-settings/publish',
        {
          method: 'PATCH',
          headers: getAuthHeaders(true),
          body: JSON.stringify(body),
        },
        'Gagal memperbarui status publikasi pengumuman'
      );
      return payload.data;
    },
    getReports: async (status = 'Semua') => {
      const query = new URLSearchParams({ status });
      const payload = await request(
        `/admin/reports?${query.toString()}`,
        { headers: getAuthHeaders(false) },
        'Gagal memuat laporan PPDB'
      );
      return payload.data;
    },
    getWhatsappStatus: async () => {
      const payload = await request(
        '/admin/whatsapp/status',
        { headers: getAuthHeaders(false) },
        'Gagal memeriksa status WhatsApp Gateway'
      );
      return payload.data;
    },
    sendWhatsappMessage: async ({ target, message, delay }) => {
      const body = { target, message };
      if (delay !== undefined && delay !== null && String(delay).trim() !== '') {
        body.delay = String(delay).trim();
      }
      const payload = await request(
        '/admin/whatsapp/send',
        {
          method: 'POST',
          headers: getAuthHeaders(true),
          body: JSON.stringify(body),
        },
        'Gagal mengirim pesan WhatsApp melalui gateway'
      );
      return payload;
    },
    getWhatsappLogs: async (limit = 30) => {
      const query = new URLSearchParams({ limit: String(limit) });
      const payload = await request(
        `/admin/whatsapp/logs?${query.toString()}`,
        { headers: getAuthHeaders(false) },
        'Gagal memuat riwayat pengiriman WhatsApp'
      );
      return payload.data;
    },
  },
};
