// =============================================================================
// Habitus Web — Klien REST API Backend (HTTP Client Service)
// Abstraksi pemanggilan HTTP berbasis Fetch API yang mengelola header,
// serialisasi data JSON, serta penanganan error terpusat.
// =============================================================================

/**
 * Fungsi privat wrapper untuk pemanggilan HTTP fetch standar.
 * Menyediakan header JSON otomatis dan ekstraksi pesan error.
 * @param {string} path - Endpoint URL relatif yang dipanggil (misal: '/api/tasks').
 * @param {Object} [options={}] - Opsi Fetch API (method, headers, body, dll.).
 * @returns {Promise<any>} Data hasil parsing JSON dari respons backend.
 * @throws {Error} Jika status HTTP respons bukan 2xx (res.ok == false).
 */
async function request(path, options = {}) {
  try {
    // Menjalankan HTTP request dengan fetch
    const res = await fetch(path, {
      headers: { 'Content-Type': 'application/json' }, // Header standar untuk payload JSON
      ...options, // Meneruskan opsi tambahan lainnya
    });

    // Memeriksa jika respons HTTP mengindikasikan kegagalan (status bukan 200-299)
    if (!res.ok) {
      // Mencoba membaca pesan error dari respons JSON backend
      const err = await res.json().catch(() => ({}));
      // Melempar Error dengan pesan dari backend atau fallback status code
      throw new Error(err.error || `Request failed with status ${res.status}`);
    }

    // Mengurai dan mengembalikan payload JSON sukses
    return await res.json();
  } catch (err) {
    // Mencetak log kesalahan pemanggilan API ke konsol pengembang
    console.error(`API Error [${options.method || 'GET'} ${path}]:`, err);
    throw err; // Meneruskan error ke caller
  }
}

/**
 * Objek layanan API klien (API Service Client)
 * Kumpulan metode pemanggil endpoint backend yang digunakan oleh modul antarmuka.
 */
export const api = {
  /**
   * Mengambil data inisial aplikasi (tasks, preferences, completion events).
   * @returns {Promise<{tasks: Array, preferences: Object, events: Array, stats: Object}>}
   */
  getBootstrap: () => request('/api/bootstrap'),

  /**
   * Membuat tugas baru di basis data backend.
   * @param {Object} data - Objek tugas baru ({ title, quadrant, notes, dueDate }).
   * @returns {Promise<Object>} Data tugas yang berhasil dibuat.
   */
  createTask: (data) =>
    request('/api/tasks', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  /**
   * Memperbarui atribut tugas yang sudah ada berdasarkan ID.
   * @param {string} id - UUID tugas yang diperbarui.
   * @param {Object} data - Objek field yang diubah ({ title, quadrant, notes, dueDate, isCompleted }).
   * @returns {Promise<Object>} Data tugas terbaru.
   */
  updateTask: (id, data) =>
    request(`/api/tasks/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  /**
   * Mengubah status penyelesaian tugas (toggle selesai / belum).
   * @param {string} id - UUID tugas.
   * @returns {Promise<{task: Object, events: Array}>} Tugas dan riwayat event terbaru.
   */
  toggleTask: (id) =>
    request(`/api/tasks/${id}/toggle`, {
      method: 'PATCH',
    }),

  /**
   * Memindahkan kuadran tugas.
   * @param {string} id - UUID tugas.
   * @param {string} quadrant - Kuadran baru.
   * @returns {Promise<Object>} Data tugas terbaru.
   */
  moveTask: (id, quadrant) =>
    request(`/api/tasks/${id}/move`, {
      method: 'PATCH',
      body: JSON.stringify({ quadrant }),
    }),

  /**
   * Menghapus tugas dari basis data berdasarkan ID.
   * @param {string} id - UUID tugas.
   * @returns {Promise<{success: boolean}>}
   */
  deleteTask: (id) =>
    request(`/api/tasks/${id}`, {
      method: 'DELETE',
    }),

  /**
   * Menghapus seluruh tugas yang sudah selesai secara massal.
   * @returns {Promise<{success: boolean}>}
   */
  clearCompleted: () =>
    request('/api/tasks/clear-completed', {
      method: 'POST',
    }),

  /**
   * Menyimpan preferensi pengguna (seperti tema atau visibilitas tugas selesai).
   * @param {string} key - Kunci preferensi (contoh: 'app_theme').
   * @param {any} value - Nilai konfigurasi.
   * @returns {Promise<{success: boolean}>}
   */
  savePreference: (key, value) =>
    request('/api/preferences', {
      method: 'PUT',
      body: JSON.stringify({ key, value }),
    }),

  /**
   * Mengirimkan data JSON cadangan untuk diimpor ke dalam basis data.
   * @param {Object} data - Payload cadangan ({ tasks, completionEvents }).
   * @returns {Promise<{taskCount: number, eventCount: number}>}
   */
  importBackup: (data) =>
    request('/api/backup/import', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  /**
   * Menghapus seluruh data dari basis data (reset ke pengaturan awal).
   * @returns {Promise<{success: boolean}>}
   */
  clearAllData: () =>
    request('/api/backup/clear-all', {
      method: 'POST',
    }),
};
