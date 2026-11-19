// =============================================================================
// Habitus Web — Pencarian Tugas & Command Palette (Ctrl+K)
// Memfilter tugas berdasarkan kata kunci dan menjalankan perintah cepat.
// =============================================================================

import { store } from './store.js';
import { QUADRANT_NAMES } from './state.js';

let activeCallbacks = {};

// Membuka modal pencarian (Command Palette)
export function openSearchDialog() {
  const modal = document.getElementById('commandPaletteModal');
  const input = document.getElementById('commandSearchInput');
  if (input) input.value = '';
  renderSearchList('');
  if (modal) modal.style.display = 'flex';
  if (input) input.focus();
}

// Menutup modal pencarian
export function closeSearchDialog() {
  const modal = document.getElementById('commandPaletteModal');
  if (modal) modal.style.display = 'none';
}

// Merender daftar tugas dan daftar perintah yang cocok dengan kata kunci (query)
export function renderSearchList(query) {
  const list = document.getElementById('commandList');
  if (!list) return;
  list.replaceChildren();

  const q = (query || '').trim().toLowerCase();

  // 1. Cari tugas yang judul atau catatannya mengandung kata kunci
  const matchedTasks = q
    ? store.tasks.filter((t) => t.title.toLowerCase().includes(q) || t.notes?.toLowerCase().includes(q))
    : [];

  if (matchedTasks.length > 0) {
    const header = document.createElement('div');
    header.className = 'command-group-title';
    header.textContent = `Matching Tasks (${matchedTasks.length})`;
    list.appendChild(header);

    matchedTasks.forEach((t) => {
      const item = document.createElement('div');
      item.className = 'command-item';
      item.innerHTML = `
        <div class="flex-center" style="gap: 10px;">
          <div style="width: 14px; height: 14px; border-radius: 50%; border: 1.5px solid var(--border-color);"></div>
          <span class="cmd-title" style="${t.isCompleted ? 'text-decoration: line-through; color: var(--text-muted);' : ''}"></span>
        </div>
        <span class="command-badge">${QUADRANT_NAMES[t.quadrant] || t.quadrant}</span>
      `;
      item.querySelector('.cmd-title').textContent = t.title;
      item.addEventListener('click', () => {
        closeSearchDialog();
        if (activeCallbacks.onEditTask) activeCallbacks.onEditTask(t);
      });
      list.appendChild(item);
    });
  }

  // 2. Daftar perintah pintasan aplikasi
  const commands = [
    { label: 'New Task', shortcut: 'Ctrl+N', action: () => activeCallbacks.onAddTask?.() },
    { label: 'Toggle Show Completed', shortcut: 'Ctrl+H', action: () => activeCallbacks.onToggleShowCompleted?.() },
    { label: 'Open Settings', shortcut: 'Ctrl+,', action: () => activeCallbacks.onOpenSettings?.() },
    { label: 'Clear Completed Tasks', shortcut: '', action: () => activeCallbacks.onClearCompleted?.() },
  ];

  const filteredCommands = q ? commands.filter((c) => c.label.toLowerCase().includes(q)) : commands;

  if (filteredCommands.length > 0) {
    const cmdHeader = document.createElement('div');
    cmdHeader.className = 'command-group-title';
    cmdHeader.textContent = 'Commands';
    list.appendChild(cmdHeader);

    filteredCommands.forEach((cmd) => {
      const item = document.createElement('div');
      item.className = 'command-item';
      item.innerHTML = `
        <span>${cmd.label}</span>
        ${cmd.shortcut ? `<span class="command-badge">${cmd.shortcut}</span>` : ''}
      `;
      item.addEventListener('click', () => {
        closeSearchDialog();
        cmd.action();
      });
      list.appendChild(item);
    });
  }
}

// Memasang event listener ketikan pada kotak pencarian
export function initSearchDialog(callbacks = {}) {
  activeCallbacks = callbacks;
  const input = document.getElementById('commandSearchInput');
  if (input) {
    input.addEventListener('input', (e) => renderSearchList(e.target.value));
  }
}
