// =============================================================================
// Habitus Web — Rute Backup & Restore Data (Backup REST Router)
// Mengatur ekspor data ke format JSON terstruktur (kompatibel 1:1 dengan format Flutter),
// impor backup menggunakan transaksi atomik SQLite (ACID compliant),
// serta pembersihan total seluruh data (factory reset).
// =============================================================================

// Mengimpor modul Router Express dan instance database SQLite
import { Router } from 'express'; // Router modular Express
import { db, stmts, formatTask } from '../db/database.js'; // Koneksi DB, prepared statements, dan helper

// Membuat instance router Express untuk operasi backup
const router = Router();

// Daftar kuadran valid untuk validasi normalisasi data impor
const VALID_QUADRANTS = [
  'urgentImportant',
  'notUrgentImportant',
  'urgentNotImportant',
  'notUrgentNotImportant',
];

// -----------------------------------------------------------------------------
// GET /api/backup/export — Ekspor Cadangan Data (JSON File Download)
// -----------------------------------------------------------------------------
router.get('/export', (req, res) => {
  try {
    // Mengambil seluruh baris data tugas dan memformatnya menjadi camelCase
    const tasks = stmts.getTasks.all().map(formatTask);

    // Mengambil seluruh riwayat event penyelesaian tugas
    const events = stmts.getEvents.all().map((e) => ({
      id: e.id, // ID unik event
      taskId: e.task_id, // ID tugas terkait
      completedAt: e.completed_at, // Waktu selesai
      quadrantAtCompletion: e.quadrant_at_completion, // Kuadran saat selesai
      titleSnapshot: e.title_snapshot, // Judul tugas snapshot
    }));

    // Menyusun objek struktur data cadangan standar versi 2
    const data = {
      version: 2, // Versi skema cadangan
      exportedAt: new Date().toISOString(), // Waktu pembuatan ekspor
      tasks, // Koleksi array seluruh tugas
      completionEvents: events, // Koleksi array seluruh event penyelesaian
    };

    // Mengatur header HTTP agar peramban mengunduh sebagai berkas attachment JSON
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="habitus_backup_${Date.now()}.json"`);

    // Mengirimkan data JSON yang di-format rapi (indentasi 2 spasi)
    res.send(JSON.stringify(data, null, 2));
  } catch (err) {
    // Mengembalikan status 500 jika terjadi kegagalan sistem saat ekspor
    res.status(500).json({ error: err.message });
  }
});

// -----------------------------------------------------------------------------
// POST /api/backup/import — Impor Cadangan Data (Atomic Transaction)
// -----------------------------------------------------------------------------
router.post('/import', (req, res) => {
  // Mengekstrak array tasks dan completionEvents dari body request
  const { tasks = [], completionEvents = [] } = req.body || {};

  // Validasi: pastikan tasks dan completionEvents adalah array
  if (!Array.isArray(tasks) || !Array.isArray(completionEvents)) {
    return res.status(400).json({ error: 'Invalid backup format: tasks must be an array' });
  }

  // Validasi: pastikan cadangan tidak kosong sepenuhnya
  if (tasks.length === 0 && completionEvents.length === 0) {
    return res.status(400).json({ error: 'Backup is empty: no tasks or events found' });
  }

  // Menjalankan transaksi atomik SQLite (ACID):
  // Jika terjadi error pada salah satu record, seluruh operasi otomatis di-rollback
  const importTx = db.transaction(() => {
    // 1. Bersihkan data tugas dan riwayat event lama sebelum mengisi data cadangan baru
    stmts.deleteAllTasks.run();
    stmts.deleteAllEvents.run();

    // 2. Sisipkan seluruh tugas dari berkas cadangan
    let taskCount = 0;
    for (const t of tasks) {
      // Lewati record jika tidak memiliki ID atau judul
      if (!t.id || !t.title) continue;

      stmts.insertTask.run(
        t.id,
        t.title,
        // Normalisasi kuadran: jika format tidak dikenal, gunakan kuadran default urgentImportant
        VALID_QUADRANTS.includes(t.quadrant) ? t.quadrant : 'urgentImportant',
        t.notes || null,
        t.dueDate || null,
        t.isCompleted ? 1 : 0,
        t.createdAt || new Date().toISOString(),
        t.updatedAt || new Date().toISOString()
      );
      taskCount++;
    }

    // 3. Sisipkan seluruh completion events dari berkas cadangan
    let eventCount = 0;
    for (const e of completionEvents) {
      if (!e.id || !e.taskId) continue;

      stmts.insertEvent.run(
        e.id,
        e.taskId,
        e.completedAt || new Date().toISOString(),
        VALID_QUADRANTS.includes(e.quadrantAtCompletion) ? e.quadrantAtCompletion : 'urgentImportant',
        e.titleSnapshot || ''
      );
      eventCount++;
    }

    // Mengembalikan jumlah record yang berhasil diimpor
    return { taskCount, eventCount };
  });

  try {
    // Menjalankan fungsi transaksi
    const result = importTx();
    // Mengembalikan hasil respon sukses dengan total data yang diimpor
    res.json(result);
  } catch (err) {
    // Mengembalikan status 500 jika transaksi gagal dieksekusi
    res.status(500).json({ error: err.message });
  }
});

// -----------------------------------------------------------------------------
// POST /api/backup/clear-all — Reset Total Seluruh Data (Factory Reset)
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

// Mengekspor router backup sebagai default export
export default router;
