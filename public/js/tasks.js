// =============================================================================
// Habitus Web — Logika Render Tugas & Dialog Modal (Tasks UI & View Layer)
// Mengatur pembuatan elemen DOM tugas, tampilan Matriks 2x2, tampilan Daftar Linier,
// interaksi drag-and-drop antar kuadran, serta formulir modal pembuatan & pengeditan tugas.
// =============================================================================

// Mengimpor konfigurasi kuadran dan state machine transisi
import { QUADRANTS, NEXT_QUADRANT } from './state.js';
// Mengimpor instance singleton TaskStore
import { store } from './store.js';

// Menyimpan kuadran yang sedang dipilih oleh pengguna di dalam modal formulir tugas
let activeQuadrantChoice = 'urgentImportant';

// -----------------------------------------------------------------------------
// 1. Render Statistik Sidebar & Ringkasan Harian
// -----------------------------------------------------------------------------
/**
 * Memperbarui angka-angka metrik pada sidebar secara real-time:
 * jumlah selesai hari ini, jumlah tugas terbuka, badge per kuadran, dan peringatan overdue.
 */
export function renderStats() {
  // Mengambil komputasi metrik terbaru dari store
  const stats = store.getStats();

  // Mengambil referensi elemen DOM target di sidebar
  const elDoneToday = document.getElementById('statsDoneToday');
  const elOpen = document.getElementById('statsOpen');
  const elCountAll = document.getElementById('countAll');
  const elCountQ1 = document.getElementById('countQ1');
  const elCountQ2 = document.getElementById('countQ2');
  const elCountQ3 = document.getElementById('countQ3');
  const elCountQ4 = document.getElementById('countQ4');
  const elOverdueAlert = document.getElementById('statsOverdueAlert');
  const elOverdueCount = document.getElementById('statsOverdueCount');

  // Menuliskan nilai metrik ke dalam teks elemen DOM
  if (elDoneToday) elDoneToday.textContent = stats.doneTodayCount; // Tugas selesai hari ini
  if (elOpen) elOpen.textContent = stats.openCount; // Total tugas terbuka
  if (elCountAll) elCountAll.textContent = stats.openCount; // Badge navigasi 'All Quadrants'

  if (elCountQ1) elCountQ1.textContent = stats.q1Count; // Badge Kuadran 1 (Do First)
  if (elCountQ2) elCountQ2.textContent = stats.q2Count; // Badge Kuadran 2 (Schedule)
  if (elCountQ3) elCountQ3.textContent = stats.q3Count; // Badge Kuadran 3 (Delegate)
  if (elCountQ4) elCountQ4.textContent = stats.q4Count; // Badge Kuadran 4 (Eliminate)

  // Mengatur visibilitas kotak peringatan tugas kedaluwarsa (overdue)
  if (elOverdueAlert && elOverdueCount) {
    if (stats.overdueCount > 0) {
      // Tampilkan banner peringatan merah jika terdapat tugas overdue
      elOverdueAlert.style.display = 'flex';
      elOverdueCount.textContent = `${stats.overdueCount} task${stats.overdueCount > 1 ? 's' : ''} overdue`;
    } else {
      // Sembunyikan jika tidak ada tugas yang terlambat
      elOverdueAlert.style.display = 'none';
    }
  }
}

// -----------------------------------------------------------------------------
// 2. Pembuatan Elemen DOM Task Tile
// -----------------------------------------------------------------------------
/**
 * Membangun sebuah node elemen DOM '.task-tile' interaktif untuk satu tugas.
 * Menyediakan dukungan drag-and-drop, custom checkbox, badge due date, dan action buttons.
 * @param {Task} task - Instance model tugas yang akan dirender.
 * @param {Object} [callbacks={}] - Kumpulan fungsi callback interaksi pengguna.
 * @returns {HTMLElement} Elemen DOM task-tile yang siap dimasukkan ke dalam DOM tree.
 */
export function createTaskTile(task, callbacks = {}) {
  // Mengevaluasi status keterlambatan dan tenggat mendekati dari getter dinamis model Task
  const isOverdue = task.isOverdue;
  const isDueSoon = task.isDueSoon;

  // 1. Elemen wadah utama tile
  const tile = document.createElement('div');
  tile.className = `task-tile ${task.isCompleted ? 'completed' : ''} ${isOverdue ? 'overdue' : ''}`;
  tile.draggable = true; // Mengizinkan elemen ditarik (HTML5 Drag and Drop)
  tile.dataset.id = task.id; // Menyimpan UUID pada dataset atribut

  // Event saat elemen mulai ditarik
  tile.addEventListener('dragstart', (e) => {
    e.dataTransfer.setData('text/plain', task.id); // Menyimpan ID tugas ke transfer buffer
    e.dataTransfer.effectAllowed = 'move'; // Efek kursor pemindahan
  });

  // Klik pada tile akan membuka dialog edit tugas
  tile.addEventListener('click', () => {
    if (callbacks.onEditTask) callbacks.onEditTask(task);
  });

  // 2. Wadah Checkbox Kustom
  const checkContainer = document.createElement('div');
  checkContainer.className = 'task-checkbox-container';
  checkContainer.addEventListener('click', (e) => {
    e.stopPropagation(); // Mencegah event bubbling ke klik tile utama
    if (callbacks.onToggleTask) callbacks.onToggleTask(task.id); // Pemicu toggle status selesai
  });

  const checkbox = document.createElement('div');
  checkbox.className = `custom-checkbox ${task.isCompleted ? 'checked' : ''}`;
  if (task.isCompleted) {
    // Sisipkan ikon centang SVG jika tugas sudah selesai
    checkbox.innerHTML = `<svg class="icon" viewBox="0 0 24 24" style="width: 12px; height: 12px; stroke-width: 3;"><polyline points="20 6 9 17 4 12"/></svg>`;
  }
  checkContainer.appendChild(checkbox);
  tile.appendChild(checkContainer);

  // 3. Wadah Konten Utama (Judul, Catatan, Due Date Chip)
  const content = document.createElement('div');
  content.className = 'task-content';

  // Elemen judul tugas
  const titleEl = document.createElement('span');
  titleEl.className = 'task-title';
  titleEl.textContent = task.title;
  content.appendChild(titleEl);

  // Elemen catatan tugas (jika ada)
  if (task.notes) {
    const notesEl = document.createElement('p');
    notesEl.className = 'task-notes';
    notesEl.textContent = task.notes;
    content.appendChild(notesEl);
  }

  // Elemen metadata tenggat waktu (due date chip)
  if (task.dueDate) {
    const meta = document.createElement('div');
    meta.className = 'task-meta';

    const chip = document.createElement('span');
    chip.className = `due-chip ${isOverdue ? 'overdue' : ''} ${isDueSoon ? 'due-soon' : ''}`;
    chip.innerHTML = `
      <svg class="icon" viewBox="0 0 24 24" style="width: 11px; height: 11px;"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
      ${task.formattedDueDate} ${isOverdue ? '(Overdue)' : ''} ${isDueSoon ? '(Due soon)' : ''}
    `;
    meta.appendChild(chip);
    content.appendChild(meta);
  }

  tile.appendChild(content);

  // 4. Baris Tombol Aksi Cepat (Hover Actions: Move, Edit, Delete)
  const actions = document.createElement('div');
  actions.className = 'task-actions-strip';
  actions.addEventListener('click', (e) => e.stopPropagation()); // Hindari klik edit tile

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

  // Listener tombol pindah kuadran (memindahkan ke siklus NEXT_QUADRANT berikutnya)
  actions.querySelector('[data-action="move"]').addEventListener('click', () => {
    if (callbacks.onMoveTask) callbacks.onMoveTask(task.id, NEXT_QUADRANT[task.quadrant]);
  });

  // Listener tombol edit
  actions.querySelector('[data-action="edit"]').addEventListener('click', () => {
    if (callbacks.onEditTask) callbacks.onEditTask(task);
  });

  // Listener tombol hapus (dengan jendela pembatalan undo)
  actions.querySelector('[data-action="delete"]').addEventListener('click', () => {
    if (callbacks.onDeleteTask) callbacks.onDeleteTask(task.id);
  });

  tile.appendChild(actions);
  return tile;
}

// -------------------------------------------------------------
// 3. Render Tampilan Matriks 2x2 (Matrix Grid View)
// -------------------------------------------------------------
/**
 * Merender antarmuka grid 2x2 yang membagi tugas ke dalam 4 kuadran Eisenhower.
 * @param {Array<Task>} filteredTasks - Daftar tugas yang telah disaring.
 * @param {Object} [callbacks={}] - Handler callback aksi antarmuka.
 */
export function renderMatrix(filteredTasks, callbacks = {}) {
  const container = document.getElementById('matrixContainer');
  if (!container) return;

  // Bersihkan seluruh kartu lama
  container.replaceChildren();

  // Melakukan iterasi pada masing-masing 4 kuadran
  QUADRANTS.forEach((q) => {
    // Saring tugas yang tergolong dalam kuadran ini
    const quadTasks = filteredTasks.filter((t) => t.quadrant === q.key);

    // Membuat elemen kartu kuadran
    const card = document.createElement('div');
    card.className = 'quadrant-card';
    card.dataset.quadrant = q.key;
    card.style.setProperty('--card-accent', q.color); // Variabel warna aksen kuadran
    card.style.setProperty('--card-bg-tint', `${q.color}15`); // Tint latar belakang tipis

    // Memasang target drag-and-drop pada kartu kuadran:
    card.addEventListener('dragover', (e) => {
      e.preventDefault(); // Izinkan drop
      e.dataTransfer.dropEffect = 'move';
      card.classList.add('drag-over'); // Beri highlight visual
    });

    card.addEventListener('dragleave', () => {
      card.classList.remove('drag-over'); // Hapus highlight visual saat kursor keluar
    });

    card.addEventListener('drop', (e) => {
      e.preventDefault();
      card.classList.remove('drag-over');
      const taskId = e.dataTransfer.getData('text/plain'); // Ambil ID tugas yang dijatuhkan
      if (taskId && callbacks.onMoveTask) {
        // Pindahkan tugas ke kuadran ini
        callbacks.onMoveTask(taskId, q.key);
      }
    });

    // Header Kartu Kuadran (Color bar, Judul, Subtitle, Badge Jumlah, Tombol Tambah Cepat)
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

    // Tombol tambah cepat di header kuadran
    header.querySelector('.add-btn').addEventListener('click', () => {
      if (callbacks.onAddTask) callbacks.onAddTask(q.key);
    });

    card.appendChild(header);

    // Wadah daftar tugas di dalam kuadran
    const list = document.createElement('div');
    list.className = 'quadrant-task-list';

    if (quadTasks.length === 0) {
      // Jika tidak ada tugas, tampilkan elemen Empty State yang dapat diklik
      const empty = document.createElement('div');
      empty.className = 'quadrant-empty';
      empty.innerHTML = `
        <div class="quadrant-empty-icon">
          <svg class="icon" viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        </div>
        <span style="font-size: 13px; font-weight: 500;">No tasks in ${q.name}</span>
        <span style="font-size: 11px;">Click to add a task</span>
      `;
      // Klik pada empty state akan membuka modal tambah tugas baru
      empty.addEventListener('click', () => {
        if (callbacks.onAddTask) callbacks.onAddTask(q.key);
      });
      list.appendChild(empty);
    } else {
      // Jika ada tugas, buat tile untuk masing-masing tugas
      quadTasks.forEach((t) => {
        list.appendChild(createTaskTile(t, callbacks));
      });
    }

    card.appendChild(list);
    container.appendChild(card);
  });
}

// -------------------------------------------------------------
// 4. Render Tampilan Daftar Linier (List View)
// -------------------------------------------------------------
/**
 * Merender antarmuka daftar linier terbagi per seksi kuadran dan seksi tugas selesai.
 * @param {Array<Task>} filteredTasks - Daftar tugas yang telah disaring.
 * @param {Object} [callbacks={}] - Handler callback aksi antarmuka.
 */
export function renderList(filteredTasks, callbacks = {}) {
  const container = document.getElementById('listContainer');
  if (!container) return;

  // Bersihkan daftar linier sebelumnya
  container.replaceChildren();

  // Pisahkan antara tugas yang sudah selesai dan tugas yang masih terbuka
  const completedTasks = filteredTasks.filter((t) => t.isCompleted);
  const openTasks = filteredTasks.filter((t) => !t.isCompleted);

  // 1. Seksi Tugas yang Sudah Selesai (Completed Tasks)
  if (store.showCompleted && completedTasks.length > 0) {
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

    // Buat tile untuk setiap tugas selesai
    completedTasks.forEach((t) => taskBox.appendChild(createTaskTile(t, callbacks)));
    section.appendChild(taskBox);
    container.appendChild(section);
  }

  // 2. Seksi Per Kuadran untuk Tugas yang Masih Terbuka
  QUADRANTS.forEach((q) => {
    const quadTasks = openTasks.filter((t) => t.quadrant === q.key);
    if (quadTasks.length === 0) return; // Lewati seksi jika tidak ada tugas terbuka di kuadran ini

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

  // 3. Tampilan jika sama sekali tidak ada tugas yang ditemukan
  if (openTasks.length === 0 && (!store.showCompleted || completedTasks.length === 0)) {
    container.innerHTML = `
      <div style="text-align: center; padding: 60px 20px; color: var(--text-muted);">
        <p style="font-size: 16px; font-weight: 600; margin-bottom: 6px;">No tasks found</p>
        <p style="font-size: 13px;">Create your first task or change your current filter.</p>
      </div>
    `;
  }
}

// -------------------------------------------------------------
// 5. Kontrol Modal Dialog Tugas (Task Modal Controller)
// -------------------------------------------------------------
/**
 * Mengubah pilihan kuadran di dalam modal dialog tugas.
 * @param {string} quadrant - Kuadran yang dipilih.
 */
export function selectTaskQuadrant(quadrant) {
  activeQuadrantChoice = quadrant;
  document.querySelectorAll('.quadrant-choice-btn').forEach((btn) => {
    btn.classList.toggle('selected', btn.dataset.quadrant === quadrant);
  });
}

/**
 * Membuka dialog modal tugas (untuk membuat tugas baru atau mengedit tugas yang sudah ada).
 * @param {Task|string} [taskOrQuadrant='urgentImportant'] - Instance tugas yang diedit atau string kuadran awal tugas baru.
 */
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
    // Mode EDIT: Mengisi data tugas yang sudah ada ke dalam formulir
    const task = taskOrQuadrant;
    titleEl.textContent = 'Edit Task';
    idInput.value = task.id;
    titleInput.value = task.title;
    notesInput.value = task.notes || '';

    // Menangani format input datetime-local (YYYY-MM-DDTHH:mm) sesuai timezone lokal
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

    deleteBtn.style.display = 'inline-flex'; // Tampilkan tombol hapus pada mode edit
    submitBtn.textContent = 'Save Changes';
    selectTaskQuadrant(task.quadrant); // Pilih tombol kuadran sesuai data tugas
  } else {
    // Mode BARU: Mengosongkan formulir untuk entri tugas baru
    const quad = typeof taskOrQuadrant === 'string' ? taskOrQuadrant : 'urgentImportant';
    titleEl.textContent = 'New Task';
    idInput.value = '';
    titleInput.value = '';
    notesInput.value = '';
    dueInput.value = '';
    clearDueBtn.style.display = 'none';
    deleteBtn.style.display = 'none'; // Sembunyikan tombol hapus pada mode buat baru
    submitBtn.textContent = 'Create Task';
    selectTaskQuadrant(quad);
  }

  // Tampilkan modal dan fokuskan kursor ke input judul
  modal.style.display = 'flex';
  titleInput.focus();
}

/**
 * Menutup dialog modal tugas.
 */
export function closeTaskDialog() {
  const modal = document.getElementById('taskModal');
  if (modal) modal.style.display = 'none';
}

/**
 * Menginisialisasi seluruh event listener pada elemen-elemen dialog formulir tugas:
 * 1. Tombol pemilih kuadran.
 * 2. Tombol pemicu pemilih kalender native (showPicker).
 * 3. Tombol preset tanggal cepat (Today 6 PM, Tomorrow 9 AM, Weekend, Next Monday).
 * 4. Submit formulir penyimpanan tugas.
 * 5. Tombol hapus tugas di dalam modal edit.
 * @param {Object} [callbacks={}] - Handler callback (`onSaveTask`, `onDeleteTask`).
 */
export function initTaskDialog(callbacks = {}) {
  // 1. Event listener tombol pemilih kuadran
  document.querySelectorAll('.quadrant-choice-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectTaskQuadrant(btn.dataset.quadrant);
    });
  });

  const dueInput = document.getElementById('taskDueDateInput');
  const clearDueBtn = document.getElementById('clearDueDateBtn');
  const openPickerBtn = document.getElementById('openPickerBtn');

  // 2. Memicu kalender pemilih tanggal native peramban (showPicker API)
  if (openPickerBtn && dueInput) {
    openPickerBtn.addEventListener('click', () => {
      if (typeof dueInput.showPicker === 'function') {
        dueInput.showPicker();
      } else {
        dueInput.focus();
      }
    });
  }

  if (dueInput) {
    dueInput.addEventListener('click', () => {
      if (typeof dueInput.showPicker === 'function') {
        dueInput.showPicker();
      }
    });

    if (clearDueBtn) {
      // Tampilkan tombol 'Clear Date' jika input tanggal memiliki nilai
      dueInput.addEventListener('change', () => {
        clearDueBtn.style.display = dueInput.value ? 'inline-block' : 'none';
      });

      // Bersihkan tanggal saat tombol 'Clear Date' diklik
      clearDueBtn.addEventListener('click', () => {
        dueInput.value = '';
        clearDueBtn.style.display = 'none';
      });
    }
  }

  // 3. Event listener tombol preset tanggal cepat (Quick Date Presets)
  document.querySelectorAll('.quick-date-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = btn.dataset.preset;
      const target = new Date();

      if (preset === 'today') {
        // Hari ini pukul 18:00 (6 PM)
        target.setHours(18, 0, 0, 0);
      } else if (preset === 'tomorrow') {
        // Besok pagi pukul 09:00 (9 AM)
        target.setDate(target.getDate() + 1);
        target.setHours(9, 0, 0, 0);
      } else if (preset === 'weekend') {
        // Hari Sabtu terdekat pukul 12:00 siang
        const day = target.getDay();
        const diff = (6 - day + 7) % 7 || 7;
        target.setDate(target.getDate() + diff);
        target.setHours(12, 0, 0, 0);
      } else if (preset === 'nextweek') {
        // Hari Senin pekan depan pukul 09:00 pagi
        const day = target.getDay();
        const diff = (8 - day) % 7 || 7;
        target.setDate(target.getDate() + diff);
        target.setHours(9, 0, 0, 0);
      }

      // Mengonversi waktu target menjadi format ISO lokal YYYY-MM-DDTHH:mm
      const localIso = new Date(target.getTime() - target.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
      if (dueInput) dueInput.value = localIso;
      if (clearDueBtn) clearDueBtn.style.display = 'inline-block';
    });
  });

  // 4. Event listener submit formulir tugas
  const form = document.getElementById('taskForm');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault(); // Cegah reload halaman default browser
      const idInput = document.getElementById('taskIdInput');
      const titleInput = document.getElementById('taskTitleInput');
      const notesInput = document.getElementById('taskNotesInput');
      const dueInput = document.getElementById('taskDueDateInput');

      const id = idInput ? idInput.value : '';
      const title = titleInput ? titleInput.value.trim() : '';
      const notes = notesInput ? notesInput.value.trim() : '';
      const dueDateVal = dueInput ? dueInput.value : '';
      // Mengonversi input lokal ke string ISO UTC resmi
      const dueDate = dueDateVal ? new Date(dueDateVal).toISOString() : null;

      // Jika judul kosong, batalkan submit
      if (!title) return;

      // Meneruskan payload tugas ke handler onSaveTask
      if (callbacks.onSaveTask) {
        await callbacks.onSaveTask({
          id: id || null,
          title,
          notes,
          dueDate,
          quadrant: activeQuadrantChoice,
        });
      }

      // Tutup dialog setelah berhasil
      closeTaskDialog();
    });
  }

  // 5. Event listener tombol hapus di dalam modal edit tugas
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
