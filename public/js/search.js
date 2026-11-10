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
