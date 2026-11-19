// =============================================================================
// Habitus Web — Rute Bootstrap (Memuat Data Awal Aplikasi)
// Mengambil seluruh daftar tugas dan pengaturan pengguna saat aplikasi dibuka.
// =============================================================================

import { Router } from 'express';
import { stmts, formatTask } from '../db/database.js';

const router = Router();

// GET /api/bootstrap — Mengambil daftar tugas dan preferensi dari SQLite
router.get('/', (req, res) => {
  try {
    // 1. Ambil seluruh baris tugas dan ubah ke format camelCase
    const tasks = stmts.getTasks.all().map(formatTask);

    // 2. Ambil seluruh baris pengaturan dan ubah menjadi objek { key: value }
    const prefRows = stmts.getPrefs.all();
    const preferences = Object.fromEntries(prefRows.map((p) => [p.key, p.value]));

    // 3. Kirim response JSON ke frontend
    res.json({ tasks, preferences });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
