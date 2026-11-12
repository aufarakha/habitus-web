// =============================================================================
// Habitus Web — Rute Preferensi Pengguna (Preferences REST Router)
// Mengatur penyimpanan preferensi pengguna (seperti tema tampilan, opsi filter)
// ke dalam tabel 'preferences' basis data SQLite.
// =============================================================================

// Mengimpor kelas Router dari Express
import { Router } from 'express'; // Router modular Express
import { stmts } from '../db/database.js'; // Statement pre-compiled setPref

// Membuat instance router Express untuk preferensi
const router = Router();

// -----------------------------------------------------------------------------
// PUT /api/preferences — Menyimpan atau Memperbarui Nilai Preferensi
// -----------------------------------------------------------------------------
router.put('/', (req, res) => {
  // Mengekstrak key (kunci) dan value (nilai) dari payload body request
  const { key, value } = req.body || {};

  // Validasi: parameter key wajib disediakan
  if (!key) {
    return res.status(400).json({ error: 'Key required' });
  }

  // Jika value adalah objek/array, ubah menjadi string JSON; jika tipe primitif, ubah ke String
  const serializedValue = typeof value === 'object' ? JSON.stringify(value) : String(value);

  // Menyimpan atau menimpa pasangan key-value pada tabel SQLite preferences (INSERT OR REPLACE)
  stmts.setPref.run(key, serializedValue);

  // Mengembalikan konfirmasi keberhasilan penyimpanan
  res.json({ success: true });
});

// Mengekspor router preferensi sebagai default export
export default router;
