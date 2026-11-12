// =============================================================================
// Habitus Web — Pengaturan & Manajemen Data (Settings & Data Controller)
// Mengatur penggantian tema tampilan (Dark, AMOLED, Light), opsi visibilitas
// tugas selesai, ekspor berkas JSON, impor cadangan data, dan reset total aplikasi.
// =============================================================================

// Mengimpor state store global dan klien REST API
import { state } from './state.js';
import { api } from './api.js';

/**
 * Menerapkan tema visual baru ke seluruh dokumen web.
 * Mengubah state memori, atribut data-theme pada tag <html>, dan kelas aktif kartu tema.
 * @param {string} theme - Nama tema yang dipilih ('dark', 'amoled', atau 'light').
 */
export function applyTheme(theme) {
  // Memperbarui properti tema pada state store
  state.theme = theme;

  // Menyetel atribut data-theme pada elemen root HTML untuk memicu variabel CSS yang sesuai
  document.documentElement.setAttribute('data-theme', theme);

  // Menandai kartu tema yang dipilih dengan kelas CSS '.active'
  document.querySelectorAll('.theme-card').forEach((card) => {
    card.classList.toggle('active', card.dataset.themeChoice === theme);
  });
}

/**
 * Membuka modal dialog Pengaturan (Settings Modal).
 * Menyinkronkan status checkbox 'showCompletedCheckbox' dengan nilai state aktif.
 */
export function openSettingsDialog() {
  const modal = document.getElementById('settingsModal');
  const checkbox = document.getElementById('showCompletedCheckbox');

  // Menyelaraskan status centang checkbox dengan state store saat ini
  if (checkbox) checkbox.checked = state.showCompleted;

  // Menampilkan modal dialog ke layar
  if (modal) modal.style.display = 'flex';
}

/**
 * Menutup modal dialog Pengaturan.
 */
export function closeSettingsDialog() {
  const modal = document.getElementById('settingsModal');
  if (modal) modal.style.display = 'none';
}

/**
 * Menginisialisasi seluruh event listener pada elemen-elemen dialog Pengaturan:
 * 1. Pemilih tema visual (Dark, AMOLED, Light).
 * 2. Toggle visibilitas tugas yang sudah selesai.
 * 3. Tombol konfirmasi reset pabrik seluruh data.
 * @param {Object} [callbacks={}] - Handler callback (`onReload`, `onRender`).
 */
export function initSettingsDialog(callbacks = {}) {
  // 1. Event listener kartu pilihan tema
  document.querySelectorAll('.theme-card').forEach((card) => {
    card.addEventListener('click', async () => {
      const newTheme = card.dataset.themeChoice; // Mengambil nama tema dari atribut data
      applyTheme(newTheme); // Menerapkan tema secara visual instan
      await api.savePreference('app_theme', newTheme); // Menyimpan preferensi ke database
    });
  });

  // 2. Event listener checkbox 'Show Completed Tasks'
  const checkbox = document.getElementById('showCompletedCheckbox');
  if (checkbox) {
    checkbox.addEventListener('change', async (e) => {
      state.showCompleted = e.target.checked; // Mengubah state di memori
      await api.savePreference('show_completed', state.showCompleted); // Menyimpan preferensi ke database
      if (callbacks.onRender) callbacks.onRender(); // Merender ulang tampilan antarmuka
    });
  }

  // 3. Event listener tombol pembersihan seluruh data (Factory Reset)
  const clearBtn = document.getElementById('clearDataBtn');
  if (clearBtn) {
    clearBtn.addEventListener('click', async () => {
      // Menampilkan dialog konfirmasi keamanan browser
      if (confirm('Are you sure you want to permanently delete ALL tasks and settings?')) {
        await api.clearAllData(); // Memanggil endpoint pembersihan database
        state.setTasks([]); // Mengosongkan data tugas di memori klien
        closeSettingsDialog(); // Menutup dialog pengaturan
        if (callbacks.onReload) await callbacks.onReload(); // Memuat ulang data
      }
    });
  }
}
