// Habitus Web — Main Application Coordinator

import { state, isSameDay, isSameWeek, isSameMonth, QUADRANT_NAMES } from './state.js';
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

// Close all modal dialogs
export function closeAllModals() {
  closeTaskDialog();
  closeSettingsDialog();
  closeSearchDialog();
}

// Filter tasks according to active settings and selected filters
export function getFilteredTasks() {
  let result = state.tasks;

  if (!state.showCompleted) {
    result = result.filter((t) => !t.isCompleted);
  }

  if (state.activeQuadrant !== 'all') {
    result = result.filter((t) => t.quadrant === state.activeQuadrant);
  }

  const now = new Date();
  if (state.dateFilter === 'daily') {
    result = result.filter((t) => t.dueDate && isSameDay(new Date(t.dueDate), now));
  } else if (state.dateFilter === 'weekly') {
    result = result.filter((t) => t.dueDate && isSameWeek(new Date(t.dueDate), now));
  } else if (state.dateFilter === 'monthly') {
    result = result.filter((t) => t.dueDate && isSameMonth(new Date(t.dueDate), now));
  }

  return result;
}

// Main render routine
export function render() {
  renderStats();

  const filtered = getFilteredTasks();
  const banner = document.getElementById('focusBanner');
  const bannerText = document.getElementById('focusBannerText');
  const focusBtnLabel = document.getElementById('focusBtnLabel');
  const toggleFocusBtn = document.getElementById('toggleFocusBtn');

  if (state.isFocusMode) {
    if (banner) banner.style.display = 'flex';
    if (bannerText) {
      bannerText.textContent = `Focus Mode: ${
        state.activeQuadrant === 'all'
          ? 'All Quadrants'
          : QUADRANT_NAMES[state.activeQuadrant] || state.activeQuadrant
      }`;
    }
    if (focusBtnLabel) focusBtnLabel.textContent = 'Exit Focus Mode';
    if (toggleFocusBtn) toggleFocusBtn.classList.add('active');
  } else {
    if (banner) banner.style.display = 'none';
    if (focusBtnLabel) focusBtnLabel.textContent = 'Focus Mode (Ctrl+F)';
    if (toggleFocusBtn) toggleFocusBtn.classList.remove('active');
  }

  const callbacks = {
    onToggleTask: toggleTaskCompletion,
    onEditTask: openTaskDialog,
    onMoveTask: moveTaskQuadrant,
    onDeleteTask: deleteTaskWithUndo,
    onAddTask: openTaskDialog,
  };

  const matrixContainer = document.getElementById('matrixContainer');
  const listContainer = document.getElementById('listContainer');

  if (state.viewMode === 'card' && !state.isFocusMode) {
    if (matrixContainer) matrixContainer.style.display = 'grid';
    if (listContainer) listContainer.style.display = 'none';
    renderMatrix(filtered, callbacks);
  } else {
    if (matrixContainer) matrixContainer.style.display = 'none';
    if (listContainer) listContainer.style.display = 'flex';
    renderList(filtered, callbacks);
  }
}

// Toggle task completion (Instant optimistic update + smooth feedback)
export async function toggleTaskCompletion(id) {
  const idx = state.tasks.findIndex((t) => t.id === id);
  if (idx === -1) return;

  const currentTask = state.tasks[idx];
  const willBeCompleted = !currentTask.isCompleted;
  const now = new Date().toISOString();

  // If completing a task and completed tasks are hidden, show visual checkmark briefly
  const tile = document.querySelector(`.task-tile[data-id="${id}"]`);
  if (tile && willBeCompleted && !state.showCompleted) {
    tile.classList.add('completed');
    const cb = tile.querySelector('.custom-checkbox');
    if (cb) {
      cb.classList.add('checked');
      cb.innerHTML = `<svg class="icon" viewBox="0 0 24 24" style="width: 12px; height: 12px; stroke-width: 3;"><polyline points="20 6 9 17 4 12"/></svg>`;
    }
    currentTask.isCompleted = true;
    currentTask.updatedAt = now;
    renderStats();

    setTimeout(async () => {
      try {
        const res = await api.toggleTask(id);
        const taskData = res.task || res;
        if (res.events) state.events = res.events;
        const currentIdx = state.tasks.findIndex((t) => t.id === id);
        if (currentIdx !== -1) {
          state.tasks[currentIdx] = taskData;
        }
        render();
      } catch (err) {
        console.error('Failed to toggle task:', err);
        currentTask.isCompleted = false;
        render();
      }
    }, 250);
    return;
  }

  // Immediate optimistic update
  state.tasks[idx] = {
    ...currentTask,
    isCompleted: willBeCompleted,
    updatedAt: now,
  };
  render();

  try {
    const res = await api.toggleTask(id);
    const taskData = res.task || res;
    if (res.events) state.events = res.events;
    const currentIdx = state.tasks.findIndex((t) => t.id === id);
    if (currentIdx !== -1) {
      state.tasks[currentIdx] = taskData;
    }
    render();
  } catch (err) {
    console.error('Failed to toggle task:', err);
    state.tasks[idx] = currentTask;
    render();
  }
}

// Move task quadrant
export async function moveTaskQuadrant(id, newQuadrant) {
  try {
    const res = await api.moveTask(id, newQuadrant);
    const taskData = res.task || res;
    const idx = state.tasks.findIndex((t) => t.id === id);
    if (idx !== -1) {
      state.tasks[idx] = taskData;
      render();
    }
  } catch (err) {
    console.error('Failed to move task:', err);
  }
}

// Delete task with 5-second undo toast
export async function deleteTaskWithUndo(id) {
  const target = state.tasks.find((t) => t.id === id);
  if (!target) return;

  if (state.undoTimer) {
    clearTimeout(state.undoTimer);
  }

  state.tasks = state.tasks.filter((t) => t.id !== id);
  state.events = (state.events || []).filter((e) => e.taskId !== id);
  render();

  try {
    await api.deleteTask(id);
  } catch (err) {
    console.error('Failed to delete task:', err);
  }

  state.undoTask = target;
  const toast = document.getElementById('undoToast');
  const toastText = document.getElementById('undoToastText');
  if (toastText) toastText.textContent = `Task deleted: "${target.title}"`;
  if (toast) toast.style.display = 'flex';

  state.undoTimer = setTimeout(() => {
    if (toast) toast.style.display = 'none';
    state.undoTask = null;
  }, 5000);
}

// Restore deleted task from undo toast
export async function restoreDeletedTask() {
  if (!state.undoTask) return;
  const taskToRestore = state.undoTask;
  clearTimeout(state.undoTimer);
  const toast = document.getElementById('undoToast');
  if (toast) toast.style.display = 'none';
  state.undoTask = null;

  try {
    const created = await api.createTask(taskToRestore);
    state.tasks.unshift(created);
    render();
  } catch (err) {
    console.error('Failed to restore task:', err);
  }
}

// Toggle focus mode
export function toggleFocusMode() {
  state.isFocusMode = !state.isFocusMode;
  render();
}

// Toggle show completed tasks
export async function toggleShowCompleted() {
  state.showCompleted = !state.showCompleted;
  const checkbox = document.getElementById('showCompletedCheckbox');
  if (checkbox) checkbox.checked = state.showCompleted;
  await api.savePreference('show_completed', state.showCompleted);
  render();
}

// Save task (Create or Update)
export async function handleSaveTask({ id, title, notes, dueDate, quadrant }) {
  try {
    if (id) {
      const existing = state.tasks.find((t) => t.id === id);
      const updated = await api.updateTask(id, {
        title,
        quadrant,
        notes,
        dueDate,
        isCompleted: existing ? existing.isCompleted : false,
      });
      const idx = state.tasks.findIndex((t) => t.id === id);
      if (idx !== -1) state.tasks[idx] = updated;
    } else {
      const created = await api.createTask({
        title,
        quadrant,
        notes,
        dueDate,
      });
      state.tasks.unshift(created);
    }
    render();
  } catch (err) {
    console.error('Failed to save task:', err);
  }
}

// Clear all completed tasks
export async function handleClearCompleted() {
  try {
    await api.clearCompleted();
    await bootstrap();
  } catch (err) {
    console.error('Failed to clear completed tasks:', err);
  }
}

// Bootstrap application data from SQLite
export async function bootstrap() {
  try {
    const data = await api.getBootstrap();
    state.tasks = data.tasks || [];
    state.events = data.events || [];

    if (data.preferences) {
      if (data.preferences.app_theme) {
        state.theme = data.preferences.app_theme;
        applyTheme(state.theme);
      }
      if (data.preferences.show_completed !== undefined) {
        state.showCompleted = data.preferences.show_completed === 'true';
        const checkbox = document.getElementById('showCompletedCheckbox');
        if (checkbox) checkbox.checked = state.showCompleted;
      }
    }

    render();
  } catch (err) {
    console.error('Failed to load application data:', err);
  }
}

// Setup Event Listeners
function setupEvents() {
  // View mode toggle
  const cardBtn = document.getElementById('viewModeCardBtn');
  const listBtn = document.getElementById('viewModeListBtn');

  if (cardBtn && listBtn) {
    cardBtn.addEventListener('click', () => {
      state.viewMode = 'card';
      cardBtn.classList.add('active');
      listBtn.classList.remove('active');
      render();
    });

    listBtn.addEventListener('click', () => {
      state.viewMode = 'list';
      listBtn.classList.add('active');
      cardBtn.classList.remove('active');
      render();
    });
  }

  // Sidebar quadrant navigation
  document.querySelectorAll('.sidebar-nav-item[data-quadrant]').forEach((item) => {
    item.addEventListener('click', () => {
      document.querySelectorAll('.sidebar-nav-item[data-quadrant]').forEach((i) => i.classList.remove('active'));
      item.classList.add('active');
      state.activeQuadrant = item.dataset.quadrant;
      render();
    });
  });

  // Sidebar date filters
  document.querySelectorAll('.sidebar-nav-item[data-date-filter]').forEach((item) => {
    item.addEventListener('click', () => {
      document.querySelectorAll('.sidebar-nav-item[data-date-filter]').forEach((i) => i.classList.remove('active'));
      item.classList.add('active');
      state.dateFilter = item.dataset.dateFilter;
      render();
    });
  });

  // Focus mode buttons
  const focusBtn = document.getElementById('toggleFocusBtn');
  const exitFocusBtn = document.getElementById('exitFocusBtn');
  if (focusBtn) focusBtn.addEventListener('click', toggleFocusMode);
  if (exitFocusBtn) {
    exitFocusBtn.addEventListener('click', () => {
      state.isFocusMode = false;
      render();
    });
  }

  // Action buttons
  const newBtn = document.getElementById('openNewTaskBtn');
  const fabBtn = document.getElementById('mobileFabBtn');
  const searchBtn = document.getElementById('searchTriggerBtn');
  const settingsBtn = document.getElementById('openSettingsBtn');

  if (newBtn) newBtn.addEventListener('click', () => openTaskDialog());
  if (fabBtn) fabBtn.addEventListener('click', () => openTaskDialog());
  if (searchBtn) searchBtn.addEventListener('click', openSearchDialog);
  if (settingsBtn) settingsBtn.addEventListener('click', openSettingsDialog);

  // Close modals on close-btn or backdrop click
  document.querySelectorAll('.close-modal-btn').forEach((btn) => {
    btn.addEventListener('click', closeAllModals);
  });

  document.querySelectorAll('.dialog-backdrop, .modal-backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeAllModals();
    });
  });

  // Undo button
  const undoBtn = document.getElementById('undoToastBtn');
  if (undoBtn) undoBtn.addEventListener('click', restoreDeletedTask);

  // Initialize modular dialogs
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

  // Global Keyboard Shortcuts
  window.addEventListener('keydown', (e) => {
    const target = e.target;
    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
      if (e.key === 'Escape') closeAllModals();
      return;
    }

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openSearchDialog();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
      e.preventDefault();
      openTaskDialog();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
      e.preventDefault();
      toggleFocusMode();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'h') {
      e.preventDefault();
      toggleShowCompleted();
    } else if ((e.ctrlKey || e.metaKey) && e.key === ',') {
      e.preventDefault();
      openSettingsDialog();
    } else if (['1', '2', '3', '4'].includes(e.key)) {
      const quadrantKeys = ['urgentImportant', 'notUrgentImportant', 'urgentNotImportant', 'notUrgentNotImportant'];
      const idx = Number.parseInt(e.key, 10) - 1;
      state.activeQuadrant = quadrantKeys[idx];
      document.querySelectorAll('.sidebar-nav-item[data-quadrant]').forEach((i) => {
        i.classList.toggle('active', i.dataset.quadrant === state.activeQuadrant);
      });
      render();
    } else if (e.key === 'Escape') {
      closeAllModals();
    }
  });
}

// Start application
setupEvents();
bootstrap();
