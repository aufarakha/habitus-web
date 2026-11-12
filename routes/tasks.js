// =============================================================================
// Habitus Web — Rute Operasi Tugas (Tasks REST Router)
// Mengatur endpoint CRUD (Create, Read, Update, Delete) untuk entitas tugas,
// perubahan status penyelesaian (toggle), serta pemindahan kuadran.
// =============================================================================

// Mengimpor kelas Router dari Express dan modul kriptografi Node.js
import { Router } from 'express'; // Router modular Express
import crypto from 'node:crypto'; // Penghasil UUID v4 acak kriptografis
import { stmts, formatTask } from '../db/database.js'; // Prepared statements dan helper formatting tugas

// Membuat instance router Express untuk grup rute tugas
const router = Router();

// Daftar kuadran valid yang diizinkan untuk verifikasi data masuk
const VALID_QUADRANTS = [
  'urgentImportant', // Kuadran 1: Do First (Mendesak & Penting)
  'notUrgentImportant', // Kuadran 2: Schedule (Tidak Mendesak & Penting)
  'urgentNotImportant', // Kuadran 3: Delegate (Mendesak & Tidak Penting)
  'notUrgentNotImportant', // Kuadran 4: Eliminate (Tidak Mendesak & Tidak Penting)
];

// -----------------------------------------------------------------------------
// POST /api/tasks — Membuat Tugas Baru
// -----------------------------------------------------------------------------
router.post('/', (req, res) => {
  // Mengekstrak properti dari body request (dengan fallback objek kosong jika undefined)
  const { title, quadrant, notes, dueDate } = req.body || {};

  // Validasi: judul tidak boleh kosong (setelah di-trim) dan kuadran harus termasuk dalam whitelist
  if (!title?.trim() || !quadrant || !VALID_QUADRANTS.includes(quadrant)) {
    return res.status(400).json({ error: 'Valid title and quadrant required' });
  }

  // Menentukan timestamp saat ini dalam format ISO 8601
  const now = new Date().toISOString();

  // Menghasilkan identifier unik (UUID v4) untuk tugas baru
  const id = crypto.randomUUID();

  // Menyimpan data tugas baru ke dalam basis data SQLite
  stmts.insertTask.run(
    id, // UUID tugas
    title.trim(), // Judul yang telah dibersihkan dari spasi berlebih
    quadrant, // Kuadran tujuan
    notes ? notes.trim() : null, // Catatan detail (atau null jika kosong)
    dueDate || null, // Tenggat waktu ISO (atau null)
    0, // is_completed awal (0 = aktif / belum selesai)
    now, // created_at
    now // updated_at
  );

  // Mengambil baris tugas yang baru saja dibuat dari basis data
  const created = stmts.getTaskById.get(id);

  // Mengembalikan objek tugas terformat camelCase dengan status 200 OK
  res.json(formatTask(created));
});

// -----------------------------------------------------------------------------
// PUT /api/tasks/:id — Memperbarui Data Tugas
// -----------------------------------------------------------------------------
router.put('/:id', (req, res) => {
  // Mengambil ID tugas dari parameter rute URL
  const { id } = req.params;

  // Mencari data tugas yang ada saat ini di basis data
  const current = stmts.getTaskById.get(id);

  // Jika tugas tidak ditemukan di database, kembalikan status HTTP 404
  if (!current) return res.status(404).json({ error: 'Task not found' });

  // Mengekstrak nilai yang ingin diubah dari body request
  const { title, quadrant, notes, dueDate, isCompleted } = req.body || {};

  // Validasi: jika judul dikirimkan, tidak boleh berupa string kosong/spasi saja
  if (title !== undefined && !title.trim()) {
    return res.status(400).json({ error: 'Title cannot be blank' });
  }

  // Validasi: jika kuadran dikirimkan, harus merupakan salah satu dari 4 kuadran yang sah
  if (quadrant && !VALID_QUADRANTS.includes(quadrant)) {
    return res.status(400).json({ error: 'Invalid quadrant' });
  }

  // Timestamp pembaruan data
  const now = new Date().toISOString();

  // Menentukan nilai kolom is_completed (konversi boolean ke 1 atau 0, atau pertahankan nilai lama)
  const completedVal = isCompleted !== undefined ? (isCompleted ? 1 : 0) : current.is_completed;

  // Menjalankan query update pada SQLite dengan fallback ke nilai lama jika parameter undefined
  stmts.updateTask.run(
    title !== undefined ? title.trim() : current.title, // Judul baru atau judul lama
    quadrant || current.quadrant, // Kuadran baru atau kuadran lama
    notes !== undefined ? (notes ? notes.trim() : null) : current.notes, // Catatan baru atau catatan lama
    dueDate !== undefined ? (dueDate || null) : current.due_date, // Deadline baru atau deadline lama
    completedVal, // Status selesai baru atau lama
    now, // Waktu update terbaru
    id // UUID tugas target
  );

  // Mengambil data tugas terbaru setelah diperbarui
  const updated = stmts.getTaskById.get(id);

  // Mengembalikan data tugas yang sudah dimutasi
  res.json(formatTask(updated));
});

// -----------------------------------------------------------------------------
// PATCH /api/tasks/:id/toggle — Mengubah Status Penyelesaian Tugas
// -----------------------------------------------------------------------------
router.patch('/:id/toggle', (req, res) => {
  // Mengambil ID tugas dari URL
  const { id } = req.params;

  // Mengambil kondisi tugas saat ini
  const current = stmts.getTaskById.get(id);

  // Jika tidak ditemukan, kembalikan 404
  if (!current) return res.status(404).json({ error: 'Task not found' });

  // Membalikkan status: jika sebelumnya 1 (selesai) ubah ke 0, jika 0 ubah ke 1
  const newCompleted = current.is_completed === 1 ? 0 : 1;
  const now = new Date().toISOString();

  // Memperbarui status selesai tugas di tabel 'tasks'
  stmts.toggleTask.run(newCompleted, now, id);

  // Sinkronisasi riwayat analitik:
  if (newCompleted === 1) {
    // Jika tugas ditandai selesai, catat riwayat event penyelesaian baru
    stmts.insertEvent.run(`${id}_${Date.now()}`, id, now, current.quadrant, current.title);
  } else {
    // Jika tugas di-uncheck (kembali belum selesai), hapus event penyelesaian terakhirnya
    stmts.deleteLatestEventForTask.run(id);
  }

  // Mengambil data tugas yang telah diperbarui
  const updated = stmts.getTaskById.get(id);

  // Mengambil seluruh daftar event penyelesaian terbaru
  const eventRows = stmts.getEvents.all();

  // Mengembalikan data tugas dan daftar event terbaru untuk sinkronisasi state klien
  res.json({
    task: formatTask(updated),
    events: eventRows.map((e) => ({
      id: e.id,
      taskId: e.task_id,
      completedAt: e.completed_at,
      quadrant: e.quadrant_at_completion,
      title: e.title_snapshot,
    })),
  });
});

// -----------------------------------------------------------------------------
// PATCH /api/tasks/:id/move — Memindahkan Tugas ke Kuadran Lain
// -----------------------------------------------------------------------------
router.patch('/:id/move', (req, res) => {
  // Mengambil ID tugas
  const { id } = req.params;

  // Mengambil kuadran baru tujuan pemindahan
  const { quadrant } = req.body || {};

  // Validasi: kuadran tujuan harus sah
  if (!quadrant || !VALID_QUADRANTS.includes(quadrant)) {
    return res.status(400).json({ error: 'Invalid quadrant' });
  }

  // Memeriksa keberadaan tugas
  const current = stmts.getTaskById.get(id);
  if (!current) return res.status(404).json({ error: 'Task not found' });

  // Memperbarui kolom kuadran dan updated_at pada basis data
  const now = new Date().toISOString();
  stmts.moveTask.run(quadrant, now, id);

  // Mengambil dan mengembalikan data tugas terbaru
  const updated = stmts.getTaskById.get(id);
  res.json(formatTask(updated));
});

// -----------------------------------------------------------------------------
// DELETE /api/tasks/:id — Menghapus Satu Tugas
// -----------------------------------------------------------------------------
router.delete('/:id', (req, res) => {
  const { id } = req.params;

  // Menghapus data tugas dari tabel 'tasks'
  stmts.deleteTask.run(id);

  // Menghapus seluruh riwayat event penyelesaian yang terikat dengan ID tugas tersebut
  stmts.deleteEventsForTask.run(id);

  // Mengembalikan konfirmasi keberhasilan
  res.json({ success: true });
});

// -----------------------------------------------------------------------------
// POST /api/tasks/clear-completed — Menghapus Seluruh Tugas yang Sudah Selesai
// -----------------------------------------------------------------------------
router.post('/clear-completed', (req, res) => {
  // Menghapus semua tugas yang memiliki is_completed = 1 secara massal
  stmts.clearCompleted.run();

  // Mengembalikan konfirmasi keberhasilan
  res.json({ success: true });
});

// -----------------------------------------------------------------------------
// POST /api/tasks/clear-all — Reset Total Seluruh Data (Factory Reset)
// -----------------------------------------------------------------------------
router.post('/clear-all', (req, res) => {
  try {
    // Mengosongkan seluruh tabel tasks, completion events, dan preferensi pengguna
    stmts.deleteAllTasks.run();
    stmts.deleteAllEvents.run();
    stmts.deleteAllPrefs.run();

    // Mengembalikan status berhasil
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Mengekspor router tugas sebagai default export
export default router;
