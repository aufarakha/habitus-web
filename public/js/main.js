// =============================================================================
// Habitus Web — Koordinator Utama Aplikasi (Main Entrypoint)
// Menghubungkan state store, REST API, render tampilan, dan event listener.
// =============================================================================

import { store } from './store.js';
import { api } from './api.js';
import {
  renderStats,
  renderMatrix,
  renderList,
  openTaskDialog,
  closeTaskDialog,
  initTaskDialog,
} from './tasks.js';
import {
  openSettingsDialog,
  closeSettingsDialog,
  initSettingsDialog,
  applyTheme,
} from './settings.js';
import {
  openSearchDialog,
  closeSearchDialog,
  initSearchDialog,
} from './search.js';

// Menutup semua dialog modal yang sedang terbuka
export function closeAllModals() {
  closeTaskDialog();
  closeSettingsDialog();
  closeSearchDialog();
}

// -----------------------------------------------------------------------------
// 1. Fungsi Render Utama (Master Render)
// -----------------------------------------------------------------------------
export function render() {
  // 1. Perbarui angka statistik di sidebar
  renderStats();

  // 2. Ambil daftar tugas yang sudah difilter
  const filtered = store.getFilteredTasks();

  // 3. Kumpulan fungsi callback untuk interaksi pada kartu tugas
  const callbacks = {
    onToggleTask: toggleTaskCompletion,
    onEditTask: openTaskDialog,
    onMoveTask: moveTaskQuadrant,
    onDeleteTask: deleteTaskWithUndo,
    onAddTask: openTaskDialog,
  };

  const matrixContainer = document.getElementById('matrixContainer');
  const listContainer = document.getElementById('listContainer');

  // 4. Tampilkan Matrix 2x2 atau List View sesuai pilihan viewMode
  if (store.viewMode === 'card') {
    if (matrixContainer) matrixContainer.style.display = 'grid';
    if (listContainer) listContainer.style.display = 'none';
    renderMatrix(filtered, callbacks);
  } else {
    if (matrixContainer) matrixContainer.style.display = 'none';
    if (listContainer) listContainer.style.display = 'flex';
    renderList(filtered, callbacks);
  }
}

// -----------------------------------------------------------------------------
// 2. Fungsi Aksi Pengguna (CRUD & Interaksi Tugas)
// -----------------------------------------------------------------------------

// Mengubah status selesai / belum selesai pada tugas
export async function toggleTaskCompletion(id) {
  const task = store.findTask(id);
  if (!task) return;

  try {
    const updated = await api.toggleTask(id);
    store.upsertTask(updated);
    render();
  } catch (err) {
    console.error('Failed to toggle task:', err);
  }
}

// Memindahkan tugas ke kuadran lain
export async function moveTaskQuadrant(id, newQuadrant) {
  try {
    const updated = await api.moveTask(id, newQuadrant);
    store.upsertTask(updated);
    render();
  } catch (err) {
    console.error('Failed to move task:', err);
  }
}

// Menghapus tugas disertai tombol Undo selama 5 detik
export async function deleteTaskWithUndo(id) {
  const target = store.removeTask(id);
  if (!target) return;

  if (store.undoTimer) clearTimeout(store.undoTimer);
  render();

  try {
    await api.deleteTask(id);
  } catch (err) {
    console.error('Failed to delete task:', err);
  }

  // Tampilkan notifikasi toast Undo di bawah layar
  store.undoTask = target;
  const toast = document.getElementById('undoToast');
  const toastText = document.getElementById('undoToastText');
  if (toastText) toastText.textContent = `Task deleted: "${target.title}"`;
  if (toast) toast.style.display = 'flex';

  store.undoTimer = setTimeout(() => {
    if (toast) toast.style.display = 'none';
    store.undoTask = null;
  }, 5000);
}

// Mengembalikan tugas yang baru dihapus saat tombol Undo diklik
export async function restoreDeletedTask() {
  if (!store.undoTask) return;
  const taskToRestore = store.undoTask;

  clearTimeout(store.undoTimer);
  const toast = document.getElementById('undoToast');
  if (toast) toast.style.display = 'none';
  store.undoTask = null;

  try {
    const created = await api.createTask(taskToRestore);
    store.upsertTask(created);
    render();
  } catch (err) {
    console.error('Failed to restore task:', err);
  }
}

// Mengubah opsi tampilkan / sembunyikan tugas yang sudah selesai
export async function toggleShowCompleted() {
  store.showCompleted = !store.showCompleted;
  const checkbox = document.getElementById('showCompletedCheckbox');
  if (checkbox) checkbox.checked = store.showCompleted;
  await api.savePreference('show_completed', store.showCompleted);
  render();
}

// Menyimpan tugas dari form modal (tambah baru atau update)
export async function handleSaveTask({ id, title, notes, dueDate, quadrant }) {
  try {
    if (id) {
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
      const created = await api.createTask({ title, quadrant, notes, dueDate });
      store.upsertTask(created);
    }
    render();
  } catch (err) {
    console.error('Failed to save task:', err);
  }
}

// Menghapus seluruh tugas yang sudah selesai
export async function handleClearCompleted() {
  try {
    await api.clearCompleted();
    await bootstrap();
  } catch (err) {
    console.error('Failed to clear completed tasks:', err);
  }
}

// -----------------------------------------------------------------------------
// 3. Memuat Data Awal dari Server (Bootstrap)
// -----------------------------------------------------------------------------
export async function bootstrap() {
  try {
    const data = await api.getBootstrap();
    store.setTasks(data.tasks || []);

    if (data.preferences) {
      if (data.preferences.app_theme) {
        applyTheme(data.preferences.app_theme);
      }
      if (data.preferences.show_completed !== undefined) {
        store.showCompleted = data.preferences.show_completed === 'true';
        const checkbox = document.getElementById('showCompletedCheckbox');
        if (checkbox) checkbox.checked = store.showCompleted;
      }
    }

    render();
  } catch (err) {
    console.error('Failed to load application data:', err);
  }
}

// -----------------------------------------------------------------------------
// 4. Pendaftaran Event Listener & Shortcut Keyboard
// -----------------------------------------------------------------------------
function setupEvents() {
  // 1. Tombol ganti mode tampilan (Matrix vs List)
  const cardBtn = document.getElementById('viewModeCardBtn');
  const listBtn = document.getElementById('viewModeListBtn');

  cardBtn?.addEventListener('click', () => {
    store.viewMode = 'card';
    cardBtn.classList.add('active');
    listBtn?.classList.remove('active');
    render();
  });

  listBtn?.addEventListener('click', () => {
    store.viewMode = 'list';
    listBtn.classList.add('active');
    cardBtn?.classList.remove('active');
    render();
  });

  // 2. Klik filter Kuadran di Sidebar
  document.querySelectorAll('.sidebar-nav-item[data-quadrant]').forEach((item) => {
    item.addEventListener('click', () => {
      document.querySelectorAll('.sidebar-nav-item[data-quadrant]').forEach((i) => i.classList.remove('active'));
      item.classList.add('active');
      store.activeQuadrant = item.dataset.quadrant;
      render();
    });
  });

  // 3. Klik filter Tanggal di Sidebar (All, Today, This Week, This Month)
  document.querySelectorAll('.sidebar-nav-item[data-date-filter]').forEach((item) => {
    item.addEventListener('click', () => {
      document.querySelectorAll('.sidebar-nav-item[data-date-filter]').forEach((i) => i.classList.remove('active'));
      item.classList.add('active');
      store.dateFilter = item.dataset.dateFilter;
      render();
    });
  });

  // 4. Tombol Header & Undo Toast
  document.getElementById('openNewTaskBtn')?.addEventListener('click', () => openTaskDialog());
  document.getElementById('mobileFabBtn')?.addEventListener('click', () => openTaskDialog());
  document.getElementById('searchTriggerBtn')?.addEventListener('click', openSearchDialog);
  document.getElementById('openSettingsBtn')?.addEventListener('click', openSettingsDialog);
  document.getElementById('undoToastBtn')?.addEventListener('click', restoreDeletedTask);

  // 5. Tombol tutup modal ('X' dan klik latar belakang)
  document.querySelectorAll('.close-modal-btn').forEach((btn) => btn.addEventListener('click', closeAllModals));
  document.querySelectorAll('.dialog-backdrop, .modal-backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeAllModals();
    });
  });

  // 6. Inisialisasi modul dialog (Form Tugas, Settings, dan Search)
  initTaskDialog({ onSaveTask: handleSaveTask, onDeleteTask: deleteTaskWithUndo });
  initSettingsDialog({ onReload: bootstrap, onRender: render });
  initSearchDialog({
    onEditTask: openTaskDialog,
    onAddTask: openTaskDialog,
    onToggleShowCompleted: toggleShowCompleted,
    onOpenSettings: openSettingsDialog,
    onClearCompleted: handleClearCompleted,
  });

  // 7. Shortcut Keyboard Global (Ctrl+K, Ctrl+N, Ctrl+H, Ctrl+,, 1-4, Esc)
  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
      if (e.key === 'Escape') closeAllModals();
      return;
    }

    const key = e.key.toLowerCase();
    if (e.ctrlKey || e.metaKey) {
      if (key === 'k') { e.preventDefault(); openSearchDialog(); }
      else if (key === 'n') { e.preventDefault(); openTaskDialog(); }
      else if (key === 'h') { e.preventDefault(); toggleShowCompleted(); }
      else if (e.key === ',') { e.preventDefault(); openSettingsDialog(); }
      return;
    }

    if (['1', '2', '3', '4'].includes(e.key)) {
      const keys = ['urgentImportant', 'notUrgentImportant', 'urgentNotImportant', 'notUrgentNotImportant'];
      store.activeQuadrant = keys[Number(e.key) - 1];
      document.querySelectorAll('.sidebar-nav-item[data-quadrant]').forEach((i) => {
        i.classList.toggle('active', i.dataset.quadrant === store.activeQuadrant);
      });
      render();
    } else if (e.key === 'Escape') {
      closeAllModals();
    }
  });

  // 8. Sinkronisasi status Overdue otomatis setiap 30 detik
  setInterval(() => {
    const isModalOpen = document.querySelector('.dialog-backdrop[style*="display: flex"]');
    if (!isModalOpen) render();
    else renderStats();
  }, 30000);
}

// Jalankan aplikasi
setupEvents();
bootstrap();
