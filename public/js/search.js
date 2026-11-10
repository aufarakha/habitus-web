// Habitus Web — Task Search & Command Palette (Ctrl+K)

import { state, QUADRANT_NAMES } from './state.js';

let activeCallbacks = {};

export function openSearchDialog() {
  const modal = document.getElementById('commandPaletteModal');
  const input = document.getElementById('commandSearchInput');
  if (input) input.value = '';
  renderSearchList('');
  if (modal) modal.style.display = 'flex';
  if (input) input.focus();
}

export function closeSearchDialog() {
  const modal = document.getElementById('commandPaletteModal');
  if (modal) modal.style.display = 'none';
}

export function renderSearchList(query) {
  const list = document.getElementById('commandList');
  if (!list) return;
  list.replaceChildren();
  const q = (query || '').trim().toLowerCase();

  const matchedTasks = q
    ? state.tasks.filter((t) => t.title.toLowerCase().includes(q) || (t.notes && t.notes.toLowerCase().includes(q)))
    : [];

  if (matchedTasks.length > 0) {
    const taskHeader = document.createElement('div');
    taskHeader.className = 'command-group-title';
    taskHeader.textContent = `Matching Tasks (${matchedTasks.length})`;
    list.appendChild(taskHeader);

    matchedTasks.forEach((t) => {
      const item = document.createElement('div');
      item.className = 'command-item';

      const left = document.createElement('div');
      left.className = 'flex-center';
      left.style.gap = '10px';

      const dot = document.createElement('div');
      dot.style.cssText = 'width: 14px; height: 14px; border-radius: 50%; border: 1.5px solid var(--border-color);';

      const titleSpan = document.createElement('span');
      if (t.isCompleted) {
        titleSpan.style.cssText = 'text-decoration: line-through; color: var(--text-muted);';
      }
      titleSpan.textContent = t.title;

      left.appendChild(dot);
      left.appendChild(titleSpan);

      const badge = document.createElement('span');
      badge.className = 'command-badge';
      badge.textContent = QUADRANT_NAMES[t.quadrant] || t.quadrant;

      item.appendChild(left);
      item.appendChild(badge);

      item.addEventListener('click', () => {
        closeSearchDialog();
        if (activeCallbacks.onEditTask) activeCallbacks.onEditTask(t);
      });
      list.appendChild(item);
    });
  }

  const commands = [
    {
      label: 'New Task',
      shortcut: 'Ctrl+N',
      icon: `<svg class="icon" viewBox="0 0 24 24" style="width: 15px; height: 15px;"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>`,
      action: () => {
        closeSearchDialog();
        if (activeCallbacks.onAddTask) activeCallbacks.onAddTask();
      },
    },
    {
      label: 'Toggle Focus Mode',
      shortcut: 'Ctrl+F',
      icon: `<svg class="icon" viewBox="0 0 24 24" style="width: 15px; height: 15px;"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>`,
      action: () => {
        closeSearchDialog();
        if (activeCallbacks.onToggleFocus) activeCallbacks.onToggleFocus();
      },
    },
    {
      label: 'Toggle Show Completed',
      shortcut: 'Ctrl+H',
      icon: `<svg class="icon" viewBox="0 0 24 24" style="width: 15px; height: 15px;"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`,
      action: () => {
        closeSearchDialog();
        if (activeCallbacks.onToggleShowCompleted) activeCallbacks.onToggleShowCompleted();
      },
    },
    {
      label: 'Open Settings',
      shortcut: 'Ctrl+,',
      icon: `<svg class="icon" viewBox="0 0 24 24" style="width: 15px; height: 15px;"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
      action: () => {
        closeSearchDialog();
        if (activeCallbacks.onOpenSettings) activeCallbacks.onOpenSettings();
      },
    },
    {
      label: 'Clear Completed Tasks',
      shortcut: '',
      icon: `<svg class="icon" viewBox="0 0 24 24" style="width: 15px; height: 15px; color: var(--danger-color);"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`,
      action: async () => {
        closeSearchDialog();
        if (activeCallbacks.onClearCompleted) await activeCallbacks.onClearCompleted();
      },
    },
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
        <div class="flex-center" style="gap: 10px;">
          ${cmd.icon || ''}
          <span>${cmd.label}</span>
        </div>
        ${cmd.shortcut ? `<span class="command-badge">${cmd.shortcut}</span>` : ''}
      `;
      item.addEventListener('click', cmd.action);
      list.appendChild(item);
    });
  }
}

// Initialize Search Dialog Event Listeners
export function initSearchDialog(callbacks = {}) {
  activeCallbacks = callbacks;

  const input = document.getElementById('commandSearchInput');
  if (input) {
    input.addEventListener('input', (e) => {
      renderSearchList(e.target.value);
    });
  }
}
