const API_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? '/api' : 'http://localhost:5000/api');

function getAuthHeaders() {
  const token = localStorage.getItem('ppdb_token');
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

async function request(path, options = {}, fallbackError = 'Terjadi kesalahan pada server.') {
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, options);
  } catch (err) {
    throw new Error(
      'Tidak dapat terhubung ke server backend. Pastikan backend berjalan di port 5000 (jalankan npm run dev dari folder utama atau cd server && npm start).'
    );
  }

  let data = null;
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await res.json();
  } else {
    const text = await res.text();
    if (!res.ok) {
      throw new Error(
        res.status >= 500
          ? 'Server backend belum aktif atau sedang bermasalah (port 5000).'
          : text || fallbackError
      );
    }
  }

  if (!res.ok) {
    throw new Error(data?.message || fallbackError);
  }

  return data;
}

export const api = {
  // Auth
  auth: {
    login: (email, password) =>
      request(
        '/auth/login',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        },
        'Gagal masuk'
      ),
    register: (form) =>
      request(
        '/auth/register',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        },
        'Gagal mendaftar'
      ),
    getMe: () =>
      request(
        '/auth/me',
        { headers: getAuthHeaders() },
        'Gagal memuat profil'
      ),
    updateProfile: (profileData) =>
      request(
        '/auth/profile',
        {
          method: 'PATCH',
          headers: getAuthHeaders(),
          body: JSON.stringify(profileData),
        },
        'Gagal memperbarui profil akun'
      ),
    forgotPassword: (email, newPassword) =>
      request(
        '/auth/forgot-password',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, newPassword }),
        },
        'Gagal mereset kata sandi'
      ),
  },

  // Applicants
  applicants: {
    getAll: async (params = {}) => {
      const query = new URLSearchParams();
      if (params.search) query.append('search', params.search);
      if (params.status && params.status !== 'Semua status') query.append('status', params.status);
      if (params.gender && params.gender !== 'Semua') query.append('gender', params.gender);

      const data = await request(
        `/applicants?${query.toString()}`,
        { headers: getAuthHeaders() },
        'Gagal memuat data pendaftar'
      );
      return data.applicants;
    },
    getMy: async () => {
      const data = await request(
        '/applicants/my',
        { headers: getAuthHeaders() },
        'Gagal memuat data pendaftar Anda'
      );
      return data.applicants;
    },
    getPublicAccepted: () =>
      request(
        '/applicants/public-accepted',
        {},
        'Gagal memuat daftar pengumuman seleksi'
      ),
    getById: async (id) => {
      const data = await request(
        `/applicants/${encodeURIComponent(id)}`,
        { headers: getAuthHeaders() },
        'Pendaftar tidak ditemukan'
      );
      return data.applicant;
    },
    create: async (form, files = {}) => {
      const data = await request(
        '/applicants',
        {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({ form, files }),
        },
        'Gagal mengirim pendaftaran'
      );
      return data.applicant;
    },
    update: async (id, updatedData) => {
      const data = await request(
        `/applicants/${encodeURIComponent(id)}`,
        {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify(updatedData),
        },
        'Gagal memperbarui data pendaftar'
      );
      return data.applicant;
    },
    resubmitDocuments: async (id, files, revisionNote) => {
      const data = await request(
        `/applicants/${encodeURIComponent(id)}/documents`,
        {
          method: 'PATCH',
          headers: getAuthHeaders(),
          body: JSON.stringify({ files, revisionNote }),
        },
        'Gagal mengirim ulang berkas perbaikan'
      );
      return data.applicant;
    },
    updateStatus: (id, status, verificationNote, sendWa = true) =>
      request(
        `/applicants/${encodeURIComponent(id)}/status`,
        {
          method: 'PATCH',
          headers: getAuthHeaders(),
          body: JSON.stringify({ status, verificationNote, sendWa }),
        },
        'Gagal memperbarui status'
      ),
    delete: (id) =>
      request(
        `/applicants/${encodeURIComponent(id)}`,
        {
          method: 'DELETE',
          headers: getAuthHeaders(),
        },
        'Gagal menghapus pendaftar'
      ),
  },

  // Upload file
  upload: {
    single: async (file) => {
      const formData = new FormData();
      formData.append('file', file);
      const token = localStorage.getItem('ppdb_token');
      const headers = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const data = await request(
        '/upload/single',
        {
          method: 'POST',
          headers,
          body: formData,
        },
        'Gagal mengunggah berkas'
      );
      return data.file;
    },
  },

  // Announcements
  announcements: {
    get: async () => {
      const data = await request('/announcements', {}, 'Gagal memuat pengumuman');
      return data.settings;
    },
    update: async (settings) => {
      const data = await request(
        '/announcements',
        {
          method: 'PATCH',
          headers: getAuthHeaders(),
          body: JSON.stringify(settings),
        },
        'Gagal memperbarui pengumuman'
      );
      return data.settings;
    },
  },

  // School profile
  school: {
    get: async () => {
      const data = await request('/school-info', {}, 'Gagal memuat profil sekolah');
      return data.school;
    },
    update: async (profile) => {
      const data = await request(
        '/school-info',
        {
          method: 'PATCH',
          headers: getAuthHeaders(),
          body: JSON.stringify(profile),
        },
        'Gagal memperbarui profil sekolah'
      );
      return data.school;
    },
  },
};
