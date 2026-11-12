// =============================================================================
// Habitus Web — Rute Bootstrap Inisial (Bootstrap REST Router)
// Mengambil seluruh data awal yang dibutuhkan oleh klien frontend (tasks,
// preferences, riwayat completion events, dan statistik) dalam 1 round-trip HTTP
// untuk mengoptimalkan kecepatan First Contentful Paint aplikasi.
// =============================================================================

// Mengimpor Router Express dan akses prepared statements basis data
import { Router } from 'express'; // Router modular Express
import { stmts, formatTask } from '../db/database.js'; // Statement pre-compiled dan formatter tugas

// Membuat instance router Express untuk rute bootstrap
const router = Router();

// -----------------------------------------------------------------------------
// GET /api/bootstrap — Mengambil Kumpulan Data Inisial Aplikasi
// -----------------------------------------------------------------------------
router.get('/', (req, res) => {
  try {
    // 1. Mengambil seluruh baris data tugas dari database
    const taskRows = stmts.getTasks.all();

    // 2. Mengambil seluruh pasangan key-value preferensi pengguna
    const prefRows = stmts.getPrefs.all();

    // 3. Mengambil seluruh riwayat event penyelesaian tugas
    const eventRows = stmts.getEvents.all();

    // Mengonversi array baris preferensi [{key, value}] menjadi objek kamus { key: value }
    const preferences = Object.fromEntries(prefRows.map((p) => [p.key, p.value]));

    // Mengembalikan seluruh data agregasi dalam format JSON
    res.json({
      // Mengubah baris SQLite tugas menjadi format camelCase
      tasks: taskRows.map(formatTask),

      // Objek preferensi pengguna (app_theme, show_completed, dll.)
      preferences,

      // Riwayat event penyelesaian tugas untuk grafik atau analitik harian
      events: eventRows.map((e) => ({
        id: e.id, // ID unik event
        taskId: e.task_id, // ID tugas terkait
        completedAt: e.completed_at, // Timestamp penyelesaian
        quadrant: e.quadrant_at_completion, // Kuadran saat diselesaikan
        title: e.title_snapshot, // Judul tugas snapshot
      })),

      // Ringkasan metrik statistik dasar
      stats: {
        totalCompleted: eventRows.length, // Total seluruh tugas yang pernah diselesaikan
      },
    });
  } catch (err) {
    // Menangani error tak terduga dengan status 500
    res.status(500).json({ error: err.message });
  }
});

// Mengekspor router bootstrap sebagai default export
export default router;
