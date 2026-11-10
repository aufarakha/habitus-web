// Habitus Web — Task Logic & Rendering

import { QUADRANTS, NEXT_QUADRANT, state, isSameDay, formatDueDate, checkOverdue, checkDueSoon } from './state.js';

let activeQuadrantChoice = 'urgentImportant';

// Render Sidebar Stats & "Done Today"
export function renderStats() {
  const openTasks = state.tasks.filter((t) => !t.isCompleted);
  const overdueTasks = openTasks.filter((t) => checkOverdue(t.dueDate, false));

  const now = new Date();
  const taskIds = new Set(state.tasks.map((t) => t.id));

  // Active tasks completed today
  const completedTasksToday = state.tasks.filter((t) => {
    if (!t.isCompleted || !t.updatedAt) return false;
    const d = new Date(t.updatedAt);
    if (Number.isNaN(d.getTime())) return false;
    return isSameDay(d, now) || (now - d >= 0 && now - d <= 24 * 60 * 60 * 1000);
  }).length;

  // Cleared/archived events completed today
  const clearedEventsToday = (state.events || []).filter((e) => {
    if (taskIds.has(e.taskId)) return false;
    if (!e.completedAt) return false;
    const d = new Date(e.completedAt);
    if (Number.isNaN(d.getTime())) return false;
    return isSameDay(d, now) || (now - d >= 0 && now - d <= 24 * 60 * 60 * 1000);
  }).length;

  const totalDoneToday = completedTasksToday + clearedEventsToday;

  const elDoneToday = document.getElementById('statsDoneToday');
  const elOpen = document.getElementById('statsOpen');
  const elCountAll = document.getElementById('countAll');
  const elCountQ1 = document.getElementById('countQ1');
  const elCountQ2 = document.getElementById('countQ2');
  const elCountQ3 = document.getElementById('countQ3');
  const elCountQ4 = document.getElementById('countQ4');
  const elOverdueAlert = document.getElementById('statsOverdueAlert');
  const elOverdueCount = document.getElementById('statsOverdueCount');

  if (elDoneToday) elDoneToday.textContent = totalDoneToday;
  if (elOpen) elOpen.textContent = openTasks.length;
  if (elCountAll) elCountAll.textContent = openTasks.length;

  if (elCountQ1) elCountQ1.textContent = openTasks.filter((t) => t.quadrant === 'urgentImportant').length;
  if (elCountQ2) elCountQ2.textContent = openTasks.filter((t) => t.quadrant === 'notUrgentImportant').length;
  if (elCountQ3) elCountQ3.textContent = openTasks.filter((t) => t.quadrant === 'urgentNotImportant').length;
  if (elCountQ4) elCountQ4.textContent = openTasks.filter((t) => t.quadrant === 'notUrgentNotImportant').length;

  if (elOverdueAlert && elOverdueCount) {
    if (overdueTasks.length > 0) {
      elOverdueAlert.style.display = 'flex';
      elOverdueCount.textContent = `${overdueTasks.length} task${overdueTasks.length > 1 ? 's' : ''} overdue`;
    } else {
      elOverdueAlert.style.display = 'none';
    }
  }
}

// Create Task Tile DOM Element
export function createTaskTile(task, callbacks = {}) {
  const isOverdue = checkOverdue(task.dueDate, task.isCompleted);
  const isDueSoon = checkDueSoon(task.dueDate, task.isCompleted);

  const tile = document.createElement('div');
  tile.className = `task-tile ${task.isCompleted ? 'completed' : ''} ${isOverdue ? 'overdue' : ''}`;
  tile.draggable = true;
  tile.dataset.id = task.id;

  tile.addEventListener('dragstart', (e) => {
    e.dataTransfer.setData('text/plain', task.id);
    e.dataTransfer.effectAllowed = 'move';
  });

  tile.addEventListener('click', () => {
    if (callbacks.onEditTask) callbacks.onEditTask(task);
  });

  // Checkbox Container
  const checkContainer = document.createElement('div');
  checkContainer.className = 'task-checkbox-container';
  checkContainer.addEventListener('click', (e) => {
    e.stopPropagation();
    if (callbacks.onToggleTask) callbacks.onToggleTask(task.id);
  });

  const checkbox = document.createElement('div');
  checkbox.className = `custom-checkbox ${task.isCompleted ? 'checked' : ''}`;
  if (task.isCompleted) {
    checkbox.innerHTML = `<svg class="icon" viewBox="0 0 24 24" style="width: 12px; height: 12px; stroke-width: 3;"><polyline points="20 6 9 17 4 12"/></svg>`;
  }
  checkContainer.appendChild(checkbox);
  tile.appendChild(checkContainer);

  // Content
  const content = document.createElement('div');
  content.className = 'task-content';

  const titleEl = document.createElement('span');
  titleEl.className = 'task-title';
  titleEl.textContent = task.title;
  content.appendChild(titleEl);

  if (task.notes) {
    const notesEl = document.createElement('p');
    notesEl.className = 'task-notes';
    notesEl.textContent = task.notes;
    content.appendChild(notesEl);
  }

  if (task.dueDate) {
    const meta = document.createElement('div');
    meta.className = 'task-meta';

    const chip = document.createElement('span');
    chip.className = `due-chip ${isOverdue ? 'overdue' : ''} ${isDueSoon ? 'due-soon' : ''}`;
    chip.innerHTML = `
      <svg class="icon" viewBox="0 0 24 24" style="width: 11px; height: 11px;"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
      ${formatDueDate(task.dueDate)} ${isOverdue ? '(Overdue)' : ''} ${isDueSoon ? '(Due soon)' : ''}
    `;
    meta.appendChild(chip);
    content.appendChild(meta);
  }

  tile.appendChild(content);

  // Action Buttons Strip (Move, Edit, Delete)
  const actions = document.createElement('div');
  actions.className = 'task-actions-strip';
  actions.addEventListener('click', (e) => e.stopPropagation());

  actions.innerHTML = `
    <button class="action-strip-btn" title="Move to next quadrant" data-action="move">
      <svg class="icon" viewBox="0 0 24 24" style="width: 13px; height: 13px;"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>
    </button>
    <button class="action-strip-btn" title="Edit" data-action="edit">
      <svg class="icon" viewBox="0 0 24 24" style="width: 13px; height: 13px;"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
    </button>
    <button class="action-strip-btn delete" title="Delete" data-action="delete">
      <svg class="icon" viewBox="0 0 24 24" style="width: 13px; height: 13px;"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
    </button>
  `;

  actions.querySelector('[data-action="move"]').addEventListener('click', () => {
    if (callbacks.onMoveTask) callbacks.onMoveTask(task.id, NEXT_QUADRANT[task.quadrant]);
  });
  actions.querySelector('[data-action="edit"]').addEventListener('click', () => {
    if (callbacks.onEditTask) callbacks.onEditTask(task);
  });
  actions.querySelector('[data-action="delete"]').addEventListener('click', () => {
    if (callbacks.onDeleteTask) callbacks.onDeleteTask(task.id);
  });

  tile.appendChild(actions);
  return tile;
}

// Render 2x2 Matrix Grid
export function renderMatrix(filteredTasks, callbacks = {}) {
  const container = document.getElementById('matrixContainer');
  if (!container) return;
  container.replaceChildren();

  QUADRANTS.forEach((q) => {
    const quadTasks = filteredTasks.filter((t) => t.quadrant === q.key);

    const card = document.createElement('div');
    card.className = 'quadrant-card';
    card.dataset.quadrant = q.key;
    card.style.setProperty('--card-accent', q.color);
    card.style.setProperty('--card-bg-tint', `${q.color}15`);

    // Drag-and-drop target
    card.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      card.classList.add('drag-over');
    });

    card.addEventListener('dragleave', () => {
      card.classList.remove('drag-over');
    });

    card.addEventListener('drop', (e) => {
      e.preventDefault();
      card.classList.remove('drag-over');
      const taskId = e.dataTransfer.getData('text/plain');
      if (taskId && callbacks.onMoveTask) {
        callbacks.onMoveTask(taskId, q.key);
      }
    });

    // Card Header: Fixed names ("Do First", "Schedule", "Delegate", "Eliminate") — no rename icon!
    const header = document.createElement('div');
    header.className = 'quadrant-header';
    header.innerHTML = `
      <div class="quadrant-header-left">
        <div class="quadrant-color-bar"></div>
        <div>
          <div class="quadrant-title">
            <span>${q.name}</span>
          </div>
          <div class="quadrant-subtitle">${q.subtitle}</div>
        </div>
      </div>
      <div style="display: flex; align-items: center; gap: 8px;">
        <span class="quadrant-count-badge">${quadTasks.length}</span>
        <button class="icon-btn add-btn" title="Add task to ${q.name}">
          <svg class="icon" viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        </button>
      </div>
    `;

    header.querySelector('.add-btn').addEventListener('click', () => {
      if (callbacks.onAddTask) callbacks.onAddTask(q.key);
    });

    card.appendChild(header);

    // Tasks List in Quadrant
    const list = document.createElement('div');
    list.className = 'quadrant-task-list';

    if (quadTasks.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'quadrant-empty';
      empty.innerHTML = `
        <div class="quadrant-empty-icon">
          <svg class="icon" viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        </div>
        <span style="font-size: 13px; font-weight: 500;">No tasks in ${q.name}</span>
        <span style="font-size: 11px;">Click to add a task</span>
      `;
      empty.addEventListener('click', () => {
        if (callbacks.onAddTask) callbacks.onAddTask(q.key);
      });
      list.appendChild(empty);
    } else {
      quadTasks.forEach((t) => {
        list.appendChild(createTaskTile(t, callbacks));
      });
    }

    card.appendChild(list);
    container.appendChild(card);
  });
}

// Render Linear List View
export function renderList(filteredTasks, callbacks = {}) {
  const container = document.getElementById('listContainer');
  if (!container) return;
  container.replaceChildren();

  const completedTasks = filteredTasks.filter((t) => t.isCompleted);
  const openTasks = filteredTasks.filter((t) => !t.isCompleted);

  // Completed section
  if (state.showCompleted && completedTasks.length > 0) {
    const section = document.createElement('div');
    section.className = 'list-section';
    section.innerHTML = `
      <div class="list-section-header">
        <div style="display: flex; align-items: center; gap: 8px;">
          <svg class="icon" viewBox="0 0 24 24" style="color: #2ED573;"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
          <span style="font-weight: 600; font-size: 15px;">Completed Tasks</span>
        </div>
        <span class="sidebar-badge">${completedTasks.length}</span>
      </div>
    `;

    const taskBox = document.createElement('div');
    taskBox.style.display = 'flex';
    taskBox.style.flexDirection = 'column';
    taskBox.style.gap = '8px';

    completedTasks.forEach((t) => taskBox.appendChild(createTaskTile(t, callbacks)));
    section.appendChild(taskBox);
    container.appendChild(section);
  }

  // 4 Quadrants
  QUADRANTS.forEach((q) => {
    const quadTasks = openTasks.filter((t) => t.quadrant === q.key);
    if (quadTasks.length === 0) return;

    const section = document.createElement('div');
    section.className = 'list-section';
    section.innerHTML = `
      <div class="list-section-header">
        <div style="display: flex; align-items: center; gap: 10px;">
          <div style="width: 4px; height: 18px; border-radius: 2px; background-color: ${q.color};"></div>
          <span style="font-weight: 700; font-size: 15px;">${q.name}</span>
          <span style="font-size: 12px; color: var(--text-muted);">(${q.subtitle})</span>
        </div>
        <span class="sidebar-badge">${quadTasks.length}</span>
      </div>
    `;

    const taskBox = document.createElement('div');
    taskBox.style.display = 'flex';
    taskBox.style.flexDirection = 'column';
    taskBox.style.gap = '8px';

    quadTasks.forEach((t) => taskBox.appendChild(createTaskTile(t, callbacks)));
    section.appendChild(taskBox);
    container.appendChild(section);
  });

  if (openTasks.length === 0 && (!state.showCompleted || completedTasks.length === 0)) {
    container.innerHTML = `
      <div style="text-align: center; padding: 60px 20px; color: var(--text-muted);">
        <p style="font-size: 16px; font-weight: 600; margin-bottom: 6px;">No tasks found</p>
        <p style="font-size: 13px;">Create your first task or change your current filter.</p>
      </div>
    `;
  }
}

// Select quadrant inside task modal
export function selectTaskQuadrant(quadrant) {
  activeQuadrantChoice = quadrant;
  document.querySelectorAll('.quadrant-choice-btn').forEach((btn) => {
    btn.classList.toggle('selected', btn.dataset.quadrant === quadrant);
  });
}

// Open Task Dialog (for Add or Edit)
export function openTaskDialog(taskOrQuadrant = 'urgentImportant') {
  const modal = document.getElementById('taskModal');
  const titleEl = document.getElementById('taskModalTitle');
  const idInput = document.getElementById('taskIdInput');
  const titleInput = document.getElementById('taskTitleInput');
  const notesInput = document.getElementById('taskNotesInput');
  const dueInput = document.getElementById('taskDueDateInput');
  const clearDueBtn = document.getElementById('clearDueDateBtn');
  const deleteBtn = document.getElementById('modalDeleteBtn');
  const submitBtn = document.getElementById('modalSubmitBtn');

  if (typeof taskOrQuadrant === 'object' && taskOrQuadrant !== null) {
    // Edit existing task
    const task = taskOrQuadrant;
    titleEl.textContent = 'Edit Task';
    idInput.value = task.id;
    titleInput.value = task.title;
    notesInput.value = task.notes || '';

    if (task.dueDate) {
      try {
        const d = new Date(task.dueDate);
        const localIso = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
        dueInput.value = localIso;
        clearDueBtn.style.display = 'inline-block';
      } catch {
        dueInput.value = '';
        clearDueBtn.style.display = 'none';
      }
    } else {
      dueInput.value = '';
      clearDueBtn.style.display = 'none';
    }

    deleteBtn.style.display = 'inline-flex';
    submitBtn.textContent = 'Save Changes';
    selectTaskQuadrant(task.quadrant);
  } else {
    // New task
    const quad = typeof taskOrQuadrant === 'string' ? taskOrQuadrant : 'urgentImportant';
    titleEl.textContent = 'New Task';
    idInput.value = '';
    titleInput.value = '';
    notesInput.value = '';
    dueInput.value = '';
    clearDueBtn.style.display = 'none';
    deleteBtn.style.display = 'none';
    submitBtn.textContent = 'Create Task';
    selectTaskQuadrant(quad);
  }

  modal.style.display = 'flex';
  titleInput.focus();
}

export function closeTaskDialog() {
  const modal = document.getElementById('taskModal');
  if (modal) modal.style.display = 'none';
}

// Initialize Task Dialog Event Listeners
export function initTaskDialog(callbacks = {}) {
  // Quadrant picker buttons
  document.querySelectorAll('.quadrant-choice-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectTaskQuadrant(btn.dataset.quadrant);
    });
  });

  // Quick date buttons
  document.querySelectorAll('.quick-date-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const days = Number.parseInt(btn.dataset.days, 10);
      const target = new Date();
      target.setDate(target.getDate() + days);
      target.setHours(18, 0, 0, 0); // 6:00 PM
      const localIso = new Date(target.getTime() - target.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
      const dueInput = document.getElementById('taskDueDateInput');
      const clearBtn = document.getElementById('clearDueDateBtn');
      if (dueInput) dueInput.value = localIso;
      if (clearBtn) clearBtn.style.display = 'inline-block';
    });
  });

  const dueInput = document.getElementById('taskDueDateInput');
  const clearDueBtn = document.getElementById('clearDueDateBtn');
  if (dueInput && clearDueBtn) {
    dueInput.addEventListener('change', () => {
      clearDueBtn.style.display = dueInput.value ? 'inline-block' : 'none';
    });

    clearDueBtn.addEventListener('click', () => {
      dueInput.value = '';
      clearDueBtn.style.display = 'none';
    });
  }

  // Form submit
  const form = document.getElementById('taskForm');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const idInput = document.getElementById('taskIdInput');
      const titleInput = document.getElementById('taskTitleInput');
      const notesInput = document.getElementById('taskNotesInput');
      const dueInput = document.getElementById('taskDueDateInput');

      const id = idInput ? idInput.value : '';
      const title = titleInput ? titleInput.value.trim() : '';
      const notes = notesInput ? notesInput.value.trim() : '';
      const dueDateVal = dueInput ? dueInput.value : '';
      const dueDate = dueDateVal ? new Date(dueDateVal).toISOString() : null;

      if (!title) return;

      if (callbacks.onSaveTask) {
        await callbacks.onSaveTask({
          id: id || null,
          title,
          notes,
          dueDate,
          quadrant: activeQuadrantChoice,
        });
      }

      closeTaskDialog();
    });
  }

  // Delete button inside edit modal
  const deleteBtn = document.getElementById('modalDeleteBtn');
  if (deleteBtn) {
    deleteBtn.addEventListener('click', () => {
      const idInput = document.getElementById('taskIdInput');
      const id = idInput ? idInput.value : '';
      if (id && callbacks.onDeleteTask) {
        closeTaskDialog();
        callbacks.onDeleteTask(id);
      }
    });
  }
}
