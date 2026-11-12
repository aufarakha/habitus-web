// =============================================================================
// Habitus Web — Koordinator Utama Aplikasi (Main Application Coordinator)
// Entrypoint logika frontend yang menyatukan seluruh modul: state management,
// REST API client, rendering tampilan (Matrix & List), Optimistic UI updates,
// pintasan keyboard global, serta sinkronisasi status overdue secara real-time.
// =============================================================================

// Mengimpor kamus nama kuadran dari modul state
import { QUADRANT_NAMES } from './state.js';
// Mengimpor instance singleton TaskStore
import { store } from './store.js';
// Mengimpor objek layanan REST API client
import { api } from './api.js';

// Mengimpor fungsi-fungsi render tugas dan dialog formulir
import {
  renderStats,
  renderMatrix,
  renderList,
  openTaskDialog,
  closeTaskDialog,
  initTaskDialog,
} from './tasks.js';

// Mengimpor fungsi-fungsi dialog pengaturan dan pengubah tema
import {
  openSettingsDialog,
  closeSettingsDialog,
  initSettingsDialog,
  applyTheme,
} from './settings.js';

// Mengimpor fungsi-fungsi Command Palette dan pencarian tugas
import {
  openSearchDialog,
  closeSearchDialog,
  initSearchDialog,
} from './search.js';

// -----------------------------------------------------------------------------
// 1. Utilitas Navigasi & Delegasi Data
// -----------------------------------------------------------------------------

/**
 * Menutup seluruh modal dialog yang sedang terbuka di layar
 * (Task Dialog, Settings Dialog, dan Command Palette).
 */
export function closeAllModals() {
  closeTaskDialog();
  closeSettingsDialog();
  closeSearchDialog();
}

/**
 * Mengambil daftar tugas yang telah disaring dari TaskStore berdasarkan filter aktif.
 * @returns {Array<Task>} Koleksi tugas siap render.
 */
export function getFilteredTasks() {
  return store.getFilteredTasks();
}

// -----------------------------------------------------------------------------
// 2. Master Render Loop (Siklus Pembaruan Antarmuka Utama)
// -----------------------------------------------------------------------------
/**
 * Siklus render utama aplikasi:
 * 1. Memperbarui angka statistik di sidebar (`renderStats`).
 * 2. Mengambil tugas tersaring (`getFilteredTasks`).
 * 3. Menyesuaikan banner dan tombol Focus Mode.
 * 4. Memilih tampilan aktif antara Matrix View (2x2) atau List View (Linier).
 */
export function render() {
  // 1. Perbarui metrik statistik pada sidebar
  renderStats();

  // 2. Ambil daftar tugas yang telah disaring
  const filtered = getFilteredTasks();

  // 3. Kontrol visibilitas dan teks banner Focus Mode
  const banner = document.getElementById('focusBanner');
  const bannerText = document.getElementById('focusBannerText');
  const focusBtnLabel = document.getElementById('focusBtnLabel');
  const toggleFocusBtn = document.getElementById('toggleFocusBtn');

  if (store.isFocusMode) {
    // Jika Focus Mode aktif: tampilkan banner atas
    if (banner) banner.style.display = 'flex';
    if (bannerText) {
      bannerText.textContent = `Focus Mode: ${
        store.activeQuadrant === 'all'
          ? 'All Quadrants'
          : QUADRANT_NAMES[store.activeQuadrant] || store.activeQuadrant
      }`;
    }
    if (focusBtnLabel) focusBtnLabel.textContent = 'Exit Focus Mode';
    if (toggleFocusBtn) toggleFocusBtn.classList.add('active');
  } else {
    // Jika Focus Mode tidak aktif: sembunyikan banner
    if (banner) banner.style.display = 'none';
    if (focusBtnLabel) focusBtnLabel.textContent = 'Focus Mode (Ctrl+F)';
    if (toggleFocusBtn) toggleFocusBtn.classList.remove('active');
  }

  // 4. Kumpulan fungsi callback interaksi pengguna
  const callbacks = {
    onToggleTask: toggleTaskCompletion, // Klik checkbox selesai/belum
    onEditTask: openTaskDialog, // Klik kartu untuk mengedit tugas
    onMoveTask: moveTaskQuadrant, // Pindah kuadran (tombol atau drag-and-drop)
    onDeleteTask: deleteTaskWithUndo, // Hapus tugas dengan toast undo
    onAddTask: openTaskDialog, // Tambah tugas baru
  };

  const matrixContainer = document.getElementById('matrixContainer');
  const listContainer = document.getElementById('listContainer');

  // 5. Pemilihan Tampilan: Matrix View vs List View
  if (store.viewMode === 'card' && !store.isFocusMode) {
    // Mode Matriks 2x2 aktif
    if (matrixContainer) matrixContainer.style.display = 'grid';
    if (listContainer) listContainer.style.display = 'none';
    renderMatrix(filtered, callbacks);
  } else {
    // Mode Daftar Linier aktif (atau saat dalam Focus Mode)
    if (matrixContainer) matrixContainer.style.display = 'none';
    if (listContainer) listContainer.style.display = 'flex';
    renderList(filtered, callbacks);
  }
}

// -----------------------------------------------------------------------------
// 3. Aksi Pengguna Berbasis Optimistic UI Updates
// -----------------------------------------------------------------------------

/**
 * Mengubah status penyelesaian tugas (selesai / belum selesai).
 * Menggunakan Optimistic UI Update untuk feedback visual instan (< 16ms).
 * Jika opsi 'showCompleted' mati, memberikan jeda 250ms agar animasi centang terlihat sebelum menghilang.
 * @param {string} id - UUID tugas yang statusnya diubah.
 */
export async function toggleTaskCompletion(id) {
  const currentTask = store.findTask(id);
  if (!currentTask) return;

  const willBeCompleted = !currentTask.isCompleted;
  const now = new Date().toISOString();

  // Kasus khusus: jika tugas diselesaikan tapi opsi showCompleted dimatikan,
  // beri jeda animasi visual 250ms agar pengguna melihat checkbox tercentang sebelum kartu hilang
  const tile = document.querySelector(`.task-tile[data-id="${id}"]`);
  if (tile && willBeCompleted && !store.showCompleted) {
    tile.classList.add('completed');
    const cb = tile.querySelector('.custom-checkbox');
    if (cb) {
      cb.classList.add('checked');
      cb.innerHTML = `<svg class="icon" viewBox="0 0 24 24" style="width: 12px; height: 12px; stroke-width: 3;"><polyline points="20 6 9 17 4 12"/></svg>`;
    }
    currentTask.isCompleted = true;
    currentTask.updatedAt = now;
    renderStats(); // Perbarui angka di sidebar segera

    // Eksekusi API setelah animasi singkat
    setTimeout(async () => {
      try {
        const res = await api.toggleTask(id);
        const taskData = res.task || res;
        if (res.events) store.setEvents(res.events);
        store.upsertTask(taskData);
        render();
      } catch (err) {
        console.error('Failed to toggle task:', err);
        // Rollback state jika permintaan API gagal
        currentTask.isCompleted = false;
        render();
      }
    }, 250);
    return;
  }

  // Pembaruan optimistik instan untuk kasus normal
  currentTask.isCompleted = willBeCompleted;
  currentTask.updatedAt = now;
  render();

  try {
    const res = await api.toggleTask(id);
    const taskData = res.task || res;
    if (res.events) store.setEvents(res.events);
    store.upsertTask(taskData);
    render();
  } catch (err) {
    console.error('Failed to toggle task:', err);
    // Rollback status ke kondisi semula jika gagal
    currentTask.isCompleted = !willBeCompleted;
    render();
  }
}

/**
 * Memindahkan kuadran tugas secara optimistik.
 * @param {string} id - UUID tugas.
 * @param {string} newQuadrant - Kuadran tujuan baru.
 */
export async function moveTaskQuadrant(id, newQuadrant) {
  try {
    // Memanggil API backend untuk memindahkan tugas
    const res = await api.moveTask(id, newQuadrant);
    const taskData = res.task || res;
    // Perbarui tugas di store memori dan render ulang
    store.upsertTask(taskData);
    render();
  } catch (err) {
    console.error('Failed to move task:', err);
  }
}

/**
 * Menghapus tugas dengan mekanisme jendela pembatalan 'Undo' selama 5 detik.
 * Menghapus dari memori & DOM secara instan dan memunculkan toast notification.
 * @param {string} id - UUID tugas yang dihapus.
 */
export async function deleteTaskWithUndo(id) {
  // Hapus tugas dari store dan simpan snapshot-nya
  const target = store.removeTask(id);
  if (!target) return;

  // Bersihkan timer undo lama jika masih berjalan
  if (store.undoTimer) {
    clearTimeout(store.undoTimer);
  }
  render(); // Render ulang antarmuka tanpa tugas tersebut

  // Kirimkan permintaan penghapusan ke basis data backend
  try {
    await api.deleteTask(id);
  } catch (err) {
    console.error('Failed to delete task:', err);
  }

  // Simpan data tugas di properti undoTask untuk kemungkinan pemulihan
  store.undoTask = target;
  const toast = document.getElementById('undoToast');
  const toastText = document.getElementById('undoToastText');
  if (toastText) toastText.textContent = `Task deleted: "${target.title}"`;
  if (toast) toast.style.display = 'flex'; // Tampilkan toast

  // Pasang timer 5 detik untuk menutup toast dan membuang snapshot undo
  store.undoTimer = setTimeout(() => {
    if (toast) toast.style.display = 'none';
    store.undoTask = null;
  }, 5000);
}

/**
 * Memulihkan tugas yang baru saja dihapus jika pengguna menekan tombol 'Undo'.
 */
export async function restoreDeletedTask() {
  if (!store.undoTask) return;
  const taskToRestore = store.undoTask;

  // Hentikan timer dan sembunyikan toast
  clearTimeout(store.undoTimer);
  const toast = document.getElementById('undoToast');
  if (toast) toast.style.display = 'none';
  store.undoTask = null;

  try {
    // Buat kembali tugas tersebut di backend
    const created = await api.createTask(taskToRestore);
    // Masukkan kembali ke store dan render ulang antarmuka
    store.upsertTask(created);
    render();
  } catch (err) {
    console.error('Failed to restore task:', err);
  }
}

/**
 * Mengaktifkan atau menonaktifkan Focus Mode.
 */
export function toggleFocusMode() {
  store.isFocusMode = !store.isFocusMode;
  render();
}

/**
 * Membalikkan opsi visibilitas tugas yang sudah selesai dan menyimpannya ke preferensi.
 */
export async function toggleShowCompleted() {
  store.showCompleted = !store.showCompleted;
  const checkbox = document.getElementById('showCompletedCheckbox');
  if (checkbox) checkbox.checked = store.showCompleted;
  await api.savePreference('show_completed', store.showCompleted);
  render();
}

/**
 * Menyimpan data tugas dari formulir modal (Membuat baru jika tanpa ID, atau Update jika ada ID).
 * @param {Object} payload - Objek { id, title, notes, dueDate, quadrant }.
 */
export async function handleSaveTask({ id, title, notes, dueDate, quadrant }) {
  try {
    if (id) {
      // Pembaruan tugas lama
      const existing = store.findTask(id);
      const updated = await api.updateTask(id, {
        title,
        quadrant,
        notes,
        dueDate,
        isCompleted: existing ? existing.isCompleted : false,
      });
      store.upsertTask(updated);
    } else {
      // Pembuatan tugas baru
      const created = await api.createTask({
        title,
        quadrant,
        notes,
        dueDate,
      });
      store.upsertTask(created);
    }
    render();
  } catch (err) {
    console.error('Failed to save task:', err);
  }
}

/**
 * Menghapus seluruh tugas yang sudah selesai secara massal dari basis data.
 */
export async function handleClearCompleted() {
  try {
    await api.clearCompleted();
    await bootstrap(); // Muat ulang data bersih dari database
  } catch (err) {
    console.error('Failed to clear completed tasks:', err);
  }
}

// -----------------------------------------------------------------------------
// 4. Inisialisasi Startup Aplikasi (Bootstrap)
// -----------------------------------------------------------------------------
/**
 * Memuat data awal dari backend SQLite saat aplikasi pertama kali dibuka di peramban:
 * Mengambil daftar tugas, riwayat event, preferensi tema, visibilitas selesai, dan merender antarmuka.
 */
export async function bootstrap() {
  try {
    // Mengambil payload bootstrap batch dari endpoint GET /api/bootstrap
    const data = await api.getBootstrap();

    // Mengisi data ke dalam singleton store
    store.setTasks(data.tasks || []);
    store.setEvents(data.events || []);

    // Menerapkan preferensi tersimpan
    if (data.preferences) {
      // 1. Terapkan tema visual pengguna (dark, amoled, light)
      if (data.preferences.app_theme) {
        store.theme = data.preferences.app_theme;
        applyTheme(store.theme);
      }
      // 2. Terapkan pengaturan visibilitas tugas selesai
      if (data.preferences.show_completed !== undefined) {
        store.showCompleted = data.preferences.show_completed === 'true';
        const checkbox = document.getElementById('showCompletedCheckbox');
        if (checkbox) checkbox.checked = store.showCompleted;
      }
    }

    // Jalankan render awal
    render();
  } catch (err) {
    console.error('Failed to load application data:', err);
  }
}

// -----------------------------------------------------------------------------
// 5. Pendaftaran Seluruh Event Listener Global
// -----------------------------------------------------------------------------
/**
 * Memasang seluruh event listener pada elemen navigasi, tombol, shortcut keyboard,
 * dialog modular, serta ticker sinkronisasi real-time background.
 */
function setupEvents() {
  // 1. Tombol Switch Mode Tampilan (Matrix vs List)
  const cardBtn = document.getElementById('viewModeCardBtn');
  const listBtn = document.getElementById('viewModeListBtn');

  if (cardBtn && listBtn) {
    cardBtn.addEventListener('click', () => {
      store.viewMode = 'card';
      cardBtn.classList.add('active');
      listBtn.classList.remove('active');
      render();
    });

    listBtn.addEventListener('click', () => {
      store.viewMode = 'list';
      listBtn.classList.add('active');
      cardBtn.classList.remove('active');
      render();
    });
  }

  // 2. Navigasi Kuadran di Sidebar
  document.querySelectorAll('.sidebar-nav-item[data-quadrant]').forEach((item) => {
    item.addEventListener('click', () => {
      document.querySelectorAll('.sidebar-nav-item[data-quadrant]').forEach((i) => i.classList.remove('active'));
      item.classList.add('active');
      state.activeQuadrant = item.dataset.quadrant;
      render();
    });
  });

  // 3. Filter Tanggal di Sidebar (All, Today, This Week, This Month)
  document.querySelectorAll('.sidebar-nav-item[data-date-filter]').forEach((item) => {
    item.addEventListener('click', () => {
      document.querySelectorAll('.sidebar-nav-item[data-date-filter]').forEach((i) => i.classList.remove('active'));
      item.classList.add('active');
      state.dateFilter = item.dataset.dateFilter;
      render();
    });
  });

  // 4. Tombol Focus Mode
  const focusBtn = document.getElementById('toggleFocusBtn');
  const exitFocusBtn = document.getElementById('exitFocusBtn');
  if (focusBtn) focusBtn.addEventListener('click', toggleFocusMode);
  if (exitFocusBtn) {
    exitFocusBtn.addEventListener('click', () => {
      state.isFocusMode = false;
      render();
    });
  }

  // 5. Tombol Header & Mobile Action
  const newBtn = document.getElementById('openNewTaskBtn');
  const fabBtn = document.getElementById('mobileFabBtn');
  const searchBtn = document.getElementById('searchTriggerBtn');
  const settingsBtn = document.getElementById('openSettingsBtn');

  if (newBtn) newBtn.addEventListener('click', () => openTaskDialog());
  if (fabBtn) fabBtn.addEventListener('click', () => openTaskDialog());
  if (searchBtn) searchBtn.addEventListener('click', openSearchDialog);
  if (settingsBtn) settingsBtn.addEventListener('click', openSettingsDialog);

  // 6. Tombol Tutup Modal (Tombol 'X' atau klik area backdrop luar)
  document.querySelectorAll('.close-modal-btn').forEach((btn) => {
    btn.addEventListener('click', closeAllModals);
  });

  document.querySelectorAll('.dialog-backdrop, .modal-backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeAllModals();
    });
  });

  // 7. Tombol Undo pada Toast Pemberitahuan
  const undoBtn = document.getElementById('undoToastBtn');
  if (undoBtn) undoBtn.addEventListener('click', restoreDeletedTask);

  // 8. Inisialisasi Modul Dialog Modular
  initTaskDialog({
    onSaveTask: handleSaveTask,
    onDeleteTask: deleteTaskWithUndo,
  });

  initSettingsDialog({
    onReload: bootstrap,
    onRender: render,
  });

  initSearchDialog({
    onEditTask: openTaskDialog,
    onAddTask: openTaskDialog,
    onToggleFocus: toggleFocusMode,
    onToggleShowCompleted: toggleShowCompleted,
    onOpenSettings: openSettingsDialog,
    onClearCompleted: handleClearCompleted,
  });

  // 9. Pintasan Keyboard Global (Global Keyboard Shortcuts)
  window.addEventListener('keydown', (e) => {
    const target = e.target;
    // Jangan picu pintasan jika pengguna sedang mengetik di input form atau textarea
    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
      if (e.key === 'Escape') closeAllModals();
      return;
    }

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      // Ctrl+K / Cmd+K: Buka Command Palette & Search
      e.preventDefault();
      openSearchDialog();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
      // Ctrl+N / Cmd+N: Buat tugas baru
      e.preventDefault();
      openTaskDialog();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
      // Ctrl+F / Cmd+F: Toggle Focus Mode
      e.preventDefault();
      toggleFocusMode();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'h') {
      // Ctrl+H / Cmd+H: Toggle tampilkan tugas selesai
      e.preventDefault();
      toggleShowCompleted();
    } else if ((e.ctrlKey || e.metaKey) && e.key === ',') {
      // Ctrl+, / Cmd+,: Buka pengaturan
      e.preventDefault();
      openSettingsDialog();
    } else if (['1', '2', '3', '4'].includes(e.key)) {
      // Tombol Angka 1, 2, 3, 4: Ganti cepat kuadran
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (document.querySelector('.dialog-backdrop[style*="flex"], .modal-backdrop[style*="flex"]')) return;
      const quadrantKeys = ['urgentImportant', 'notUrgentImportant', 'urgentNotImportant', 'notUrgentNotImportant'];
      const idx = Number.parseInt(e.key, 10) - 1;
      store.activeQuadrant = quadrantKeys[idx];
      document.querySelectorAll('.sidebar-nav-item[data-quadrant]').forEach((i) => {
        i.classList.toggle('active', i.dataset.quadrant === store.activeQuadrant);
      });
      render();
    } else if (e.key === 'Escape') {
      // Escape: Tutup modal
      closeAllModals();
    }
  });

  // 10. Ticker Sinkronisasi Real-Time Live Overdue (Tanpa Refresh Halaman)
  const refreshOverdueLive = () => {
    // Memeriksa jika ada dialog modal yang sedang dibuka pengguna
    const isModalOpen = document.querySelector('.dialog-backdrop[style*="display: flex"]');
    if (!isModalOpen) {
      // Jika tidak ada modal terbuka, render ulang layar agar status badge overdue terupdate
      render();
    } else {
      // Jika modal sedang terbuka, cukup perbarui angka statistik sidebar agar ketikan user tidak terganggu
      renderStats();
    }
  };

  // Jalankan interval evaluasi setiap 30 detik
  setInterval(refreshOverdueLive, 30000);

  // Jalankan evaluasi seketika saat window/tab kembali mendapatkan fokus
  window.addEventListener('focus', refreshOverdueLive);

  // Jalankan evaluasi saat visibilitas dokumen kembali aktif
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') refreshOverdueLive();
  });
}

// -----------------------------------------------------------------------------
// Menjalankan Aplikasi
// -----------------------------------------------------------------------------
setupEvents(); // Pasang seluruh event listener
bootstrap(); // Ambil data inisial dari backend dan mulai aplikasi
