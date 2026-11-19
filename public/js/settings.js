// =============================================================================
// Habitus Web — Pengaturan Aplikasi (Settings Controller)
// Mengatur tema tampilan (Dark, AMOLED, Light), filter selesai, dan reset data.
// =============================================================================

import { store } from './store.js';
import { api } from './api.js';

// Mengubah tema warna pada tag <html> dan tombol kartu pilihan tema
export function applyTheme(theme) {
  store.theme = theme;
  document.documentElement.setAttribute('data-theme', theme);

  document.querySelectorAll('.theme-card').forEach((card) => {
    card.classList.toggle('active', card.dataset.themeChoice === theme);
  });
}

// Membuka modal dialog Settings
export function openSettingsDialog() {
  const modal = document.getElementById('settingsModal');
  const checkbox = document.getElementById('showCompletedCheckbox');
  if (checkbox) checkbox.checked = store.showCompleted;
  if (modal) modal.style.display = 'flex';
}

// Menutup modal dialog Settings
export function closeSettingsDialog() {
  const modal = document.getElementById('settingsModal');
  if (modal) modal.style.display = 'none';
}

// Memasang event listener pada tombol-tombol di dalam dialog Settings
export function initSettingsDialog(callbacks = {}) {
  // 1. Klik pilihan tema (Dark, AMOLED, Light)
  document.querySelectorAll('.theme-card').forEach((card) => {
    card.addEventListener('click', async () => {
      const newTheme = card.dataset.themeChoice;
      applyTheme(newTheme);
      await api.savePreference('app_theme', newTheme);
    });
  });

  // 2. Klik checkbox "Show Completed Tasks"
  const checkbox = document.getElementById('showCompletedCheckbox');
  if (checkbox) {
    checkbox.addEventListener('change', async (e) => {
      store.showCompleted = e.target.checked;
      await api.savePreference('show_completed', store.showCompleted);
      if (callbacks.onRender) callbacks.onRender();
    });
  }

  // 3. Klik tombol "Clear All Data" (Reset semua data)
  const clearBtn = document.getElementById('clearDataBtn');
  if (clearBtn) {
    clearBtn.addEventListener('click', async () => {
      if (confirm('Are you sure you want to permanently delete ALL tasks and settings?')) {
        await api.clearAllData();
        store.setTasks([]);
        closeSettingsDialog();
        if (callbacks.onReload) await callbacks.onReload();
      }
    });
  }
}
