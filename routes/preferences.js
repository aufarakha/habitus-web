// =============================================================================
// Habitus Web — Rute Pengaturan Pengguna (Preferences Router)
// Menyimpan pilihan tema tampilan dan opsi filter ke database SQLite.
// =============================================================================

import { Router } from 'express';
import { stmts } from '../db/database.js';

const router = Router();

// PUT /api/preferences — Menyimpan pasangan key dan value ke tabel preferences
router.put('/', (req, res) => {
  const { key, value } = req.body || {};

  // Validasi input: key tidak boleh kosong
  if (!key) {
    return res.status(400).json({ error: 'Key required' });
  }

  // Simpan nilai sebagai string ke database
  stmts.setPref.run(key, String(value));
  res.json({ success: true });
});

export default router;
