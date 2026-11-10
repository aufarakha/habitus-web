// Habitus Web — Settings & Data Management

import { state } from './state.js';
import { api } from './api.js';

export function applyTheme(theme) {
  state.theme = theme;
  document.documentElement.setAttribute('data-theme', theme);
  document.querySelectorAll('.theme-card').forEach((card) => {
    card.classList.toggle('active', card.dataset.themeChoice === theme);
  });
}

export function openSettingsDialog() {
  const modal = document.getElementById('settingsModal');
  const checkbox = document.getElementById('showCompletedCheckbox');
  if (checkbox) checkbox.checked = state.showCompleted;
  if (modal) modal.style.display = 'flex';
}

export function closeSettingsDialog() {
  const modal = document.getElementById('settingsModal');
  if (modal) modal.style.display = 'none';
}

// Initialize Settings Event Listeners
export function initSettingsDialog(callbacks = {}) {
  // Theme switcher
  document.querySelectorAll('.theme-card').forEach((card) => {
    card.addEventListener('click', async () => {
      const newTheme = card.dataset.themeChoice;
      applyTheme(newTheme);
      await api.savePreference('app_theme', newTheme);
    });
  });

  // Show Completed toggle
  const checkbox = document.getElementById('showCompletedCheckbox');
  if (checkbox) {
    checkbox.addEventListener('change', async (e) => {
      state.showCompleted = e.target.checked;
      await api.savePreference('show_completed', state.showCompleted);
      if (callbacks.onRender) callbacks.onRender();
    });
  }

  // Export backup
  const exportBtn = document.getElementById('exportBackupBtn');
  if (exportBtn) {
    exportBtn.addEventListener('click', () => {
      window.location.href = '/api/backup/export';
    });
  }

  // Import backup trigger
  const importBtn = document.getElementById('importBackupBtn');
  const importInput = document.getElementById('importFileInput');
  const statusBanner = document.getElementById('importStatusBanner');

  if (importBtn && importInput) {
    importBtn.addEventListener('click', () => {
      importInput.click();
    });

    importInput.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;

      try {
        const text = await file.text();
        const json = JSON.parse(text);
        const res = await api.importBackup(json);

        if (statusBanner) {
          statusBanner.style.display = 'block';
          statusBanner.textContent = `Successfully imported ${res.taskCount} tasks!`;
        }
        if (callbacks.onReload) await callbacks.onReload();
        setTimeout(() => {
          if (statusBanner) statusBanner.style.display = 'none';
        }, 4000);
      } catch (err) {
        if (statusBanner) {
          statusBanner.style.display = 'block';
          statusBanner.textContent = `Import failed: ${err.message}`;
          setTimeout(() => {
            statusBanner.style.display = 'none';
          }, 4000);
        }
      }
    });
  }

  // Clear all data
  const clearBtn = document.getElementById('clearDataBtn');
  if (clearBtn) {
    clearBtn.addEventListener('click', async () => {
      if (confirm('Are you sure you want to permanently delete ALL tasks and settings?')) {
        await api.clearAllData();
        state.setTasks([]);
        closeSettingsDialog();
        if (callbacks.onReload) await callbacks.onReload();
      }
    });
  }
}
