// =============================================================================
// Habitus Web — Render Tampilan Tugas & Modal Form (Tasks UI Layer)
// Mengatur tampilan statistik sidebar, kartu Matrix 2x2, List View, dan Form Tugas.
// =============================================================================

import { QUADRANTS, NEXT_QUADRANT } from './state.js';
import { store } from './store.js';

// Kuadran yang sedang dipilih di dalam form modal tambah/edit tugas
let activeQuadrantChoice = 'urgentImportant';

// Helper untuk mengubah objek Date ke format input datetime-local (YYYY-MM-DDTHH:mm)
function toLocalIsoString(date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

// -----------------------------------------------------------------------------
// 1. Render Angka Statistik di Sidebar
// -----------------------------------------------------------------------------
export function renderStats() {
  const stats = store.getStats();

  const setText = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };

  setText('statsDoneToday', stats.doneTodayCount);
  setText('statsOpen', stats.openCount);
  setText('countAll', stats.openCount);
  setText('countQ1', stats.q1Count);
  setText('countQ2', stats.q2Count);
  setText('countQ3', stats.q3Count);
  setText('countQ4', stats.q4Count);

  // Tampilkan peringatan merah jika ada tugas yang sudah lewat tenggat (overdue)
  const alertEl = document.getElementById('statsOverdueAlert');
  if (alertEl) {
    alertEl.style.display = stats.overdueCount > 0 ? 'flex' : 'none';
    setText('statsOverdueCount', `${stats.overdueCount} task${stats.overdueCount > 1 ? 's' : ''} overdue`);
  }
}

// -----------------------------------------------------------------------------
// 2. Membuat Elemen DOM Kartu Item Tugas (Task Tile)
// -----------------------------------------------------------------------------
export function createTaskTile(task, callbacks = {}) {
  const { isOverdue, isDueSoon } = task;

  const tile = document.createElement('div');
  tile.className = `task-tile ${task.isCompleted ? 'completed' : ''} ${isOverdue ? 'overdue' : ''}`;
  tile.draggable = true;
  tile.dataset.id = task.id;

  // Event drag-and-drop untuk memindahkan tugas antar kotak kuadran
  tile.addEventListener('dragstart', (e) => {
    e.dataTransfer.setData('text/plain', task.id);
    e.dataTransfer.effectAllowed = 'move';
  });

  // Klik kartu tugas untuk membuka form edit
  tile.addEventListener('click', () => callbacks.onEditTask?.(task));

  // Struktur HTML kartu tugas
  tile.innerHTML = `
    <div class="task-checkbox-container">
      <div class="custom-checkbox ${task.isCompleted ? 'checked' : ''}">
        ${task.isCompleted ? '<svg class="icon" viewBox="0 0 24 24" style="width:12px;height:12px;stroke-width:3;"><polyline points="20 6 9 17 4 12"/></svg>' : ''}
      </div>
    </div>
    <div class="task-content">
      <span class="task-title"></span>
      ${task.notes ? '<p class="task-notes"></p>' : ''}
      ${
        task.dueDate
          ? `<div class="task-meta">
              <span class="due-chip ${isOverdue ? 'overdue' : ''} ${isDueSoon ? 'due-soon' : ''}">
                <svg class="icon" viewBox="0 0 24 24" style="width:11px;height:11px;"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                ${task.formattedDueDate} ${isOverdue ? '(Overdue)' : ''} ${isDueSoon ? '(Due soon)' : ''}
              </span>
            </div>`
          : ''
      }
    </div>
    <div class="task-actions-strip">
      <button class="action-strip-btn" title="Move to next quadrant" data-action="move">
        <svg class="icon" viewBox="0 0 24 24" style="width:13px;height:13px;"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>
      </button>
      <button class="action-strip-btn" title="Edit" data-action="edit">
        <svg class="icon" viewBox="0 0 24 24" style="width:13px;height:13px;"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
      </button>
      <button class="action-strip-btn delete" title="Delete" data-action="delete">
        <svg class="icon" viewBox="0 0 24 24" style="width:13px;height:13px;"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
      </button>
    </div>
  `;

  // Isi teks judul dan catatan menggunakan textContent agar aman dari XSS
  tile.querySelector('.task-title').textContent = task.title;
  if (task.notes) tile.querySelector('.task-notes').textContent = task.notes;

  // Event klik checkbox selesai / belum selesai
  tile.querySelector('.task-checkbox-container').addEventListener('click', (e) => {
    e.stopPropagation();
    callbacks.onToggleTask?.(task.id);
  });

  // Event tombol aksi cepat (Move, Edit, Delete)
  const actions = tile.querySelector('.task-actions-strip');
  actions.addEventListener('click', (e) => e.stopPropagation());
  actions.querySelector('[data-action="move"]').addEventListener('click', () => {
    callbacks.onMoveTask?.(task.id, NEXT_QUADRANT[task.quadrant]);
  });
  actions.querySelector('[data-action="edit"]').addEventListener('click', () => {
    callbacks.onEditTask?.(task);
  });
  actions.querySelector('[data-action="delete"]').addEventListener('click', () => {
    callbacks.onDeleteTask?.(task.id);
  });

  return tile;
}

// -----------------------------------------------------------------------------
// 3. Render Tampilan Matriks 2x2 (Matrix Grid View)
// -----------------------------------------------------------------------------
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

    // Event drop target untuk menerima kartu tugas yang ditarik (drag & drop)
    card.addEventListener('dragover', (e) => {
      e.preventDefault();
      card.classList.add('drag-over');
    });
    card.addEventListener('dragleave', () => card.classList.remove('drag-over'));
    card.addEventListener('drop', (e) => {
      e.preventDefault();
      card.classList.remove('drag-over');
      const taskId = e.dataTransfer.getData('text/plain');
      if (taskId) callbacks.onMoveTask?.(taskId, q.key);
    });

    card.innerHTML = `
      <div class="quadrant-header">
        <div class="quadrant-header-left">
          <div class="quadrant-color-bar"></div>
          <div>
            <div class="quadrant-title"><span>${q.name}</span></div>
            <div class="quadrant-subtitle">${q.subtitle}</div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;">
          <span class="quadrant-count-badge">${quadTasks.length}</span>
          <button class="icon-btn add-btn" title="Add task to ${q.name}">
            <svg class="icon" viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          </button>
        </div>
      </div>
      <div class="quadrant-task-list"></div>
    `;

    card.querySelector('.add-btn').addEventListener('click', () => callbacks.onAddTask?.(q.key));
    const list = card.querySelector('.quadrant-task-list');

    if (quadTasks.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'quadrant-empty';
      empty.innerHTML = `
        <div class="quadrant-empty-icon">
          <svg class="icon" viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        </div>
        <span style="font-size:13px;font-weight:500;">No tasks in ${q.name}</span>
        <span style="font-size:11px;">Click to add a task</span>
      `;
      empty.addEventListener('click', () => callbacks.onAddTask?.(q.key));
      list.appendChild(empty);
    } else {
      quadTasks.forEach((t) => list.appendChild(createTaskTile(t, callbacks)));
    }

    container.appendChild(card);
  });
}

// -----------------------------------------------------------------------------
// 4. Render Tampilan Daftar Vertikal (List View)
// -----------------------------------------------------------------------------
export function renderList(filteredTasks, callbacks = {}) {
  const container = document.getElementById('listContainer');
  if (!container) return;
  container.replaceChildren();

  const completedTasks = filteredTasks.filter((t) => t.isCompleted);
  const openTasks = filteredTasks.filter((t) => !t.isCompleted);

  // Helper pembuat grup seksi di dalam List View
  const appendSection = (headerHtml, tasks) => {
    const section = document.createElement('div');
    section.className = 'list-section';
    section.innerHTML = `
      <div class="list-section-header">${headerHtml}</div>
      <div class="list-task-box" style="display:flex;flex-direction:column;gap:8px;"></div>
    `;
    const box = section.querySelector('.list-task-box');
    tasks.forEach((t) => box.appendChild(createTaskTile(t, callbacks)));
    container.appendChild(section);
  };

  // 1. Seksi tugas yang sudah selesai (jika showCompleted aktif)
  if (store.showCompleted && completedTasks.length > 0) {
    appendSection(
      `<div style="display:flex;align-items:center;gap:8px;">
        <svg class="icon" viewBox="0 0 24 24" style="color:#2ED573;"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
        <span style="font-weight:600;font-size:15px;">Completed Tasks</span>
      </div>
      <span class="sidebar-badge">${completedTasks.length}</span>`,
      completedTasks
    );
  }

  // 2. Seksi per kuadran untuk tugas yang belum selesai
  QUADRANTS.forEach((q) => {
    const quadTasks = openTasks.filter((t) => t.quadrant === q.key);
    if (quadTasks.length === 0) return;

    appendSection(
      `<div style="display:flex;align-items:center;gap:10px;">
        <div style="width:4px;height:18px;border-radius:2px;background-color:${q.color};"></div>
        <span style="font-weight:700;font-size:15px;">${q.name}</span>
        <span style="font-size:12px;color:var(--text-muted);">(${q.subtitle})</span>
      </div>
      <span class="sidebar-badge">${quadTasks.length}</span>`,
      quadTasks
    );
  });

  // 3. Pesan kosong jika tidak ada tugas sama sekali
  if (openTasks.length === 0 && (!store.showCompleted || completedTasks.length === 0)) {
    container.innerHTML = `
      <div style="text-align:center;padding:60px 20px;color:var(--text-muted);">
        <p style="font-size:16px;font-weight:600;margin-bottom:6px;">No tasks found</p>
        <p style="font-size:13px;">Create your first task or change your current filter.</p>
      </div>
    `;
  }
}

// -----------------------------------------------------------------------------
// 5. Kontrol Modal Dialog Tambah & Edit Tugas
// -----------------------------------------------------------------------------
export function selectTaskQuadrant(quadrant) {
  activeQuadrantChoice = quadrant;
  document.querySelectorAll('.quadrant-choice-btn').forEach((btn) => {
    btn.classList.toggle('selected', btn.dataset.quadrant === quadrant);
  });
}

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

  const isEdit = typeof taskOrQuadrant === 'object' && taskOrQuadrant !== null;
  const task = isEdit ? taskOrQuadrant : null;

  titleEl.textContent = isEdit ? 'Edit Task' : 'New Task';
  idInput.value = isEdit ? task.id : '';
  titleInput.value = isEdit ? task.title : '';
  notesInput.value = isEdit ? task.notes || '' : '';
  deleteBtn.style.display = isEdit ? 'inline-flex' : 'none';
  submitBtn.textContent = isEdit ? 'Save Changes' : 'Create Task';

  if (isEdit && task.dueDate && !Number.isNaN(new Date(task.dueDate).getTime())) {
    dueInput.value = toLocalIsoString(new Date(task.dueDate));
    clearDueBtn.style.display = 'inline-block';
  } else {
    dueInput.value = '';
    clearDueBtn.style.display = 'none';
  }

  selectTaskQuadrant(isEdit ? task.quadrant : typeof taskOrQuadrant === 'string' ? taskOrQuadrant : 'urgentImportant');
  modal.style.display = 'flex';
  titleInput.focus();
}

export function closeTaskDialog() {
  const modal = document.getElementById('taskModal');
  if (modal) modal.style.display = 'none';
}

export function initTaskDialog(callbacks = {}) {
  // 1. Klik pilihan kuadran di dalam form
  document.querySelectorAll('.quadrant-choice-btn').forEach((btn) => {
    btn.addEventListener('click', () => selectTaskQuadrant(btn.dataset.quadrant));
  });

  const dueInput = document.getElementById('taskDueDateInput');
  const clearDueBtn = document.getElementById('clearDueDateBtn');
  const openPickerBtn = document.getElementById('openPickerBtn');

  // 2. Buka kalender pemilih tanggal bawaan browser
  const openNativePicker = () => dueInput?.showPicker?.() || dueInput?.focus();
  openPickerBtn?.addEventListener('click', openNativePicker);
  dueInput?.addEventListener('click', openNativePicker);

  dueInput?.addEventListener('change', () => {
    if (clearDueBtn) clearDueBtn.style.display = dueInput.value ? 'inline-block' : 'none';
  });

  clearDueBtn?.addEventListener('click', () => {
    dueInput.value = '';
    clearDueBtn.style.display = 'none';
  });

  // 3. Tombol preset tanggal cepat (Today, Tomorrow, Weekend, Next Monday)
  document.querySelectorAll('.quick-date-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = new Date();
      const preset = btn.dataset.preset;

      if (preset === 'today') {
        target.setHours(18, 0, 0, 0);
      } else if (preset === 'tomorrow') {
        target.setDate(target.getDate() + 1);
        target.setHours(9, 0, 0, 0);
      } else if (preset === 'weekend') {
        target.setDate(target.getDate() + ((6 - target.getDay() + 7) % 7 || 7));
        target.setHours(12, 0, 0, 0);
      } else if (preset === 'nextweek') {
        target.setDate(target.getDate() + ((8 - target.getDay()) % 7 || 7));
        target.setHours(9, 0, 0, 0);
      }

      if (dueInput) dueInput.value = toLocalIsoString(target);
      if (clearDueBtn) clearDueBtn.style.display = 'inline-block';
    });
  });

  // 4. Submit form simpan tugas (baru atau edit)
  document.getElementById('taskForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('taskIdInput')?.value || null;
    const title = document.getElementById('taskTitleInput')?.value.trim() || '';
    const notes = document.getElementById('taskNotesInput')?.value.trim() || '';
    const dueVal = dueInput?.value || '';
    if (!title) return;

    await callbacks.onSaveTask?.({
      id,
      title,
      notes,
      dueDate: dueVal ? new Date(dueVal).toISOString() : null,
      quadrant: activeQuadrantChoice,
    });
    closeTaskDialog();
  });

  // 5. Tombol hapus tugas di dalam modal edit
  document.getElementById('modalDeleteBtn')?.addEventListener('click', () => {
    const id = document.getElementById('taskIdInput')?.value;
    if (id) {
      closeTaskDialog();
      callbacks.onDeleteTask?.(id);
    }
  });
}
