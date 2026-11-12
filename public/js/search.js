// =============================================================================
// Habitus Web — Pencarian Tugas & Command Palette (Ctrl+K)
// Mengatur modal pencarian cepat, filtering real-time judul dan catatan tugas,
// serta daftar perintah pintasan sistem (New Task, Focus Mode, Settings, dll.).
// =============================================================================

// Mengimpor state singleton dan kamus nama kuadran
import { state, QUADRANT_NAMES } from './state.js';

// Menyimpan referensi callback aksi yang didaftarkan saat inisialisasi modul
let activeCallbacks = {};

/**
 * Membuka modal dialog Command Palette (Search Modal).
 * Mengosongkan input pencarian sebelumnya dan otomatis memfokuskan kursor.
 */
export function openSearchDialog() {
  const modal = document.getElementById('commandPaletteModal');
  const input = document.getElementById('commandSearchInput');

  // Mengosongkan teks query pencarian
  if (input) input.value = '';

  // Merender daftar perintah bawaan tanpa filter kata kunci
  renderSearchList('');

  // Menampilkan modal dengan display flex
  if (modal) modal.style.display = 'flex';

  // Memfokuskan input agar pengguna bisa langsung mengetik
  if (input) input.focus();
}

/**
 * Menutup modal dialog Command Palette.
 */
export function closeSearchDialog() {
  const modal = document.getElementById('commandPaletteModal');
  if (modal) modal.style.display = 'none';
}

/**
 * Merender daftar hasil pencarian tugas dan perintah cepat berdasarkan kata kunci query.
 * @param {string} query - Teks yang diketikkan pengguna pada input pencarian.
 */
export function renderSearchList(query) {
  const list = document.getElementById('commandList');
  if (!list) return;

  // Mengosongkan seluruh elemen anak sebelumnya
  list.replaceChildren();

  // Menormalkan kata kunci pencarian (trim spasi dan jadikan huruf kecil)
  const q = (query || '').trim().toLowerCase();

  // 1. Menyaring tugas yang judul atau catatannya memuat kata kunci query
  const matchedTasks = q
    ? state.tasks.filter((t) => t.title.toLowerCase().includes(q) || (t.notes && t.notes.toLowerCase().includes(q)))
    : [];

  // Jika ada tugas yang cocok, tampilkan seksi "Matching Tasks"
  if (matchedTasks.length > 0) {
    const taskHeader = document.createElement('div');
    taskHeader.className = 'command-group-title';
    taskHeader.textContent = `Matching Tasks (${matchedTasks.length})`;
    list.appendChild(taskHeader);

    // Iterasi setiap tugas yang cocok dan buat elemen barisnya
    matchedTasks.forEach((t) => {
      const item = document.createElement('div');
      item.className = 'command-item';

      const left = document.createElement('div');
      left.className = 'flex-center';
      left.style.gap = '10px';

      // Lingkaran dot indikator
      const dot = document.createElement('div');
      dot.style.cssText = 'width: 14px; height: 14px; border-radius: 50%; border: 1.5px solid var(--border-color);';

      // Judul tugas (coret teks jika tugas sudah berstatus selesai)
      const titleSpan = document.createElement('span');
      if (t.isCompleted) {
        titleSpan.style.cssText = 'text-decoration: line-through; color: var(--text-muted);';
      }
      titleSpan.textContent = t.title;

      left.appendChild(dot);
      left.appendChild(titleSpan);

      // Badge nama kuadran
      const badge = document.createElement('span');
      badge.className = 'command-badge';
      badge.textContent = QUADRANT_NAMES[t.quadrant] || t.quadrant;

      item.appendChild(left);
      item.appendChild(badge);

      // Klik pada tugas akan menutup dialog dan membuka modal edit tugas tersebut
      item.addEventListener('click', () => {
        closeSearchDialog();
        if (activeCallbacks.onEditTask) activeCallbacks.onEditTask(t);
      });

      list.appendChild(item);
    });
  }

  // 2. Daftar Perintah Sistem Tersedia (Command Actions)
  const commands = [
    {
      label: 'New Task',
      shortcut: 'Ctrl+N',
      action: () => {
        closeSearchDialog();
        if (activeCallbacks.onAddTask) activeCallbacks.onAddTask();
      },
    },
    {
      label: 'Toggle Focus Mode',
      shortcut: 'Ctrl+F',
      action: () => {
        closeSearchDialog();
        if (activeCallbacks.onToggleFocus) activeCallbacks.onToggleFocus();
      },
    },
    {
      label: 'Toggle Show Completed',
      shortcut: 'Ctrl+H',
      action: () => {
        closeSearchDialog();
        if (activeCallbacks.onToggleShowCompleted) activeCallbacks.onToggleShowCompleted();
      },
    },
    {
      label: 'Open Settings',
      shortcut: 'Ctrl+,',
      action: () => {
        closeSearchDialog();
        if (activeCallbacks.onOpenSettings) activeCallbacks.onOpenSettings();
      },
    },
    {
      label: 'Clear Completed Tasks',
      shortcut: '',
      action: async () => {
        closeSearchDialog();
        if (activeCallbacks.onClearCompleted) await activeCallbacks.onClearCompleted();
      },
    },
  ];

  // Menyaring perintah yang namanya sesuai dengan query pencarian
  const filteredCommands = q ? commands.filter((c) => c.label.toLowerCase().includes(q)) : commands;

  // Jika ada perintah yang cocok, tampilkan seksi "Commands"
  if (filteredCommands.length > 0) {
    const cmdHeader = document.createElement('div');
    cmdHeader.className = 'command-group-title';
    cmdHeader.textContent = 'Commands';
    list.appendChild(cmdHeader);

    // Iterasi setiap perintah dan buat elemen barisnya
    filteredCommands.forEach((cmd) => {
      const item = document.createElement('div');
      item.className = 'command-item';
      item.innerHTML = `
        <span>${cmd.label}</span>
        ${cmd.shortcut ? `<span class="command-badge">${cmd.shortcut}</span>` : ''}
      `;
      // Memasang event listener aksi perintah
      item.addEventListener('click', cmd.action);
      list.appendChild(item);
    });
  }
}

/**
 * Menginisialisasi event listener modul Command Palette / Search Dialog.
 * @param {Object} [callbacks={}] - Kumpulan callback handler (onEditTask, onAddTask, onToggleFocus, dll.).
 */
export function initSearchDialog(callbacks = {}) {
  // Menyimpan callback aksi
  activeCallbacks = callbacks;

  const input = document.getElementById('commandSearchInput');
  if (input) {
    // Saat pengguna mengetik, perbarui daftar hasil pencarian secara responsif
    input.addEventListener('input', (e) => {
      renderSearchList(e.target.value);
    });
  }
}
