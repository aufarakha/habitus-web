// =============================================================================
// Habitus Web — Basis Data SQLite & Lapisan Akses Data (Data Access Layer)
// Mengelola koneksi SQLite (better-sqlite3), migrasi otomatis nama basis data,
// inisialisasi skema tabel & indeks, serta penyusunan prepared SQL statements.
// =============================================================================

// Mengimpor modul koneksi SQLite dan utilitas sistem berkas Node.js
import Database from 'better-sqlite3'; // Driver SQLite synchronous berkecepatan tinggi
import path from 'node:path'; // Utilitas manipulasi path direktori
import { fileURLToPath } from 'node:url'; // Konversi file URL ke path string
import fs from 'node:fs'; // Modul manipulasi sistem berkas lokal

// Menentukan direktori berkas database.js saat ini
const __filename = fileURLToPath(import.meta.url); // Path lengkap berkas database.js
const __dirname = path.dirname(__filename); // Direktori folder /db

// Menentukan path berkas basis data lama (focus.db) dan baru (habitus.db)
const oldDbPath = path.resolve(__dirname, '..', 'focus.db'); // Berkas legacy jika ada
const newDbPath = path.resolve(__dirname, '..', 'habitus.db'); // Berkas database aktif standar

// -----------------------------------------------------------------------------
// Migrasi Otomatis Berkas Basis Data (Seamless Database Migration)
// -----------------------------------------------------------------------------
// Memeriksa jika ada berkas lama focus.db sementara habitus.db belum ada:
// Ubah nama berkas lama beserta file pendukung (-wal dan -shm) agar data pengguna tidak hilang.
if (fs.existsSync(oldDbPath) && !fs.existsSync(newDbPath)) {
  try {
    fs.renameSync(oldDbPath, newDbPath); // Mengganti nama berkas basis data utama
    if (fs.existsSync(oldDbPath + '-wal')) fs.renameSync(oldDbPath + '-wal', newDbPath + '-wal'); // Ganti file Write-Ahead Log
    if (fs.existsSync(oldDbPath + '-shm')) fs.renameSync(oldDbPath + '-shm', newDbPath + '-shm'); // Ganti file Shared Memory
  } catch (err) {
    console.warn('DB rename warning:', err.message); // Mencatat peringatan jika gagal rename
  }
}

// Menentukan path absolut basis data yang akan dibuka
export const dbPath = fs.existsSync(newDbPath) ? newDbPath : oldDbPath;

// Membuka atau membuat berkas koneksi basis data SQLite
export const db = new Database(dbPath);

// Mengaktifkan mode WAL (Write-Ahead Logging) untuk transaksi bersamaan berkecepatan tinggi
db.pragma('journal_mode = WAL');

// -----------------------------------------------------------------------------
// Inisialisasi Skema Tabel & Indeks SQLite
// -----------------------------------------------------------------------------
db.exec(`
-- Tabel 'tasks': Menyimpan seluruh entitas tugas utama
CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY, -- UUID unik v4 sebagai identitas tugas
    title TEXT NOT NULL, -- Judul tugas (wajib diisi, tidak boleh kosong)
    quadrant TEXT NOT NULL CHECK(quadrant IN ('urgentImportant', 'notUrgentImportant', 'urgentNotImportant', 'notUrgentNotImportant')), -- Validasi kuadran
    notes TEXT, -- Catatan tambahan atau deskripsi panjang
    due_date TEXT, -- Tenggat waktu dalam format string ISO 8601 (opsional)
    is_completed INTEGER NOT NULL DEFAULT 0, -- Status selesai (0 = belum selesai/aktif, 1 = sudah selesai)
    created_at TEXT NOT NULL, -- Waktu pembuatan tugas (ISO string)
    updated_at TEXT NOT NULL  -- Waktu terakhir tugas diubah (ISO string)
);

-- Indeks kolom kuadran untuk mempercepat query filtering per kuadran
CREATE INDEX IF NOT EXISTS idx_tasks_quadrant ON tasks(quadrant);

-- Indeks kolom status selesai untuk mempercepat pemisahan tugas aktif vs tugas selesai
CREATE INDEX IF NOT EXISTS idx_tasks_completed ON tasks(is_completed);

-- Tabel 'habitus_completion_events': Menyimpan riwayat penyelesaian tugas untuk analitik
CREATE TABLE IF NOT EXISTS habitus_completion_events (
    id TEXT PRIMARY KEY, -- Pengenal unik event (format: \${task_id}_\${timestamp})
    task_id TEXT NOT NULL, -- Referensi ID tugas yang diselesaikan
    completed_at TEXT NOT NULL, -- Waktu pencatatan selesai (ISO string)
    quadrant_at_completion TEXT NOT NULL, -- Kuadran posisi tugas saat diselesaikan
    title_snapshot TEXT NOT NULL -- Snapshot judul tugas saat diselesaikan
);

-- Tabel 'preferences': Menyimpan pengaturan pengguna dalam format pasangan key-value
CREATE TABLE IF NOT EXISTS preferences (
    key TEXT PRIMARY KEY, -- Kunci pengaturan (contoh: 'app_theme', 'show_completed')
    value TEXT NOT NULL   -- Nilai pengaturan (string teks atau JSON string)
);
`);

// Migrasi backward-compatibility jika tabel legacy 'focus_completion_events' masih ada
try {
  db.exec(`
    INSERT OR IGNORE INTO habitus_completion_events
    SELECT * FROM focus_completion_events;
  `);
} catch {}

// -----------------------------------------------------------------------------
// Preferensi Awal (Default Preferences)
// -----------------------------------------------------------------------------
// Kumpulan preferensi default jika basis data baru pertama kali diinisialisasi
const defaultPrefs = {
  app_theme: 'dark', // Tema visual bawaan: dark mode
  show_completed: 'false', // Sembunyikan tugas selesai secara default
  app_locale: 'en_US', // Bahasa bawaan aplikasi
};

// Menyiapkan prepared statement untuk menyisipkan preferensi jika belum ada
const insertPrefStmt = db.prepare('INSERT OR IGNORE INTO preferences (key, value) VALUES (?, ?)');
// Melakukan iterasi dan mengeksekusi penyimpanan preferensi default
for (const [k, v] of Object.entries(defaultPrefs)) {
  insertPrefStmt.run(k, v);
}

// -----------------------------------------------------------------------------
// Kumpulan Prepared Statements (Pre-compiled SQL Queries)
// -----------------------------------------------------------------------------
// Menyiapkan statement query sebelumnya untuk performa eksekusi maksimal dan proteksi SQL Injection
export const stmts = {
  // Mengambil seluruh tugas terurut dari yang paling baru dibuat
  getTasks: db.prepare('SELECT * FROM tasks ORDER BY created_at DESC'),

  // Mengambil satu tugas spesifik berdasarkan ID
  getTaskById: db.prepare('SELECT * FROM tasks WHERE id = ?'),

  // Menyisipkan tugas baru ke dalam tabel 'tasks'
  insertTask: db.prepare(`
    INSERT INTO tasks (id, title, quadrant, notes, due_date, is_completed, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `),

  // Memperbarui atribut tugas (judul, kuadran, catatan, tanggal tenggat, status selesai, waktu update)
  updateTask: db.prepare(`
    UPDATE tasks SET title = ?, quadrant = ?, notes = ?, due_date = ?, is_completed = ?, updated_at = ?
    WHERE id = ?
  `),

  // Mengubah status penyelesaian tugas (toggle is_completed) beserta waktu pembaruan
  toggleTask: db.prepare('UPDATE tasks SET is_completed = ?, updated_at = ? WHERE id = ?'),

  // Memindahkan tugas ke kuadran lain beserta waktu pembaruan
  moveTask: db.prepare('UPDATE tasks SET quadrant = ?, updated_at = ? WHERE id = ?'),

  // Menghapus satu tugas berdasarkan ID
  deleteTask: db.prepare('DELETE FROM tasks WHERE id = ?'),

  // Menghapus seluruh tugas yang berstatus sudah selesai (is_completed = 1)
  clearCompleted: db.prepare('DELETE FROM tasks WHERE is_completed = 1'),

  // Mengosongkan seluruh isi tabel 'tasks' (reset)
  deleteAllTasks: db.prepare('DELETE FROM tasks'),

  // Mengambil seluruh riwayat event penyelesaian terurut dari yang terbaru
  getEvents: db.prepare('SELECT * FROM habitus_completion_events ORDER BY completed_at DESC'),

  // Menyisipkan catatan event penyelesaian baru saat tugas di-checklist
  insertEvent: db.prepare(`
    INSERT INTO habitus_completion_events (id, task_id, completed_at, quadrant_at_completion, title_snapshot)
    VALUES (?, ?, ?, ?, ?)
  `),

  // Menghapus event penyelesaian terakhir jika tugas di-uncheck (kembali belum selesai)
  deleteLatestEventForTask: db.prepare(`
    DELETE FROM habitus_completion_events WHERE id = (
      SELECT id FROM habitus_completion_events WHERE task_id = ? ORDER BY completed_at DESC LIMIT 1
    )
  `),

  // Menghapus seluruh riwayat event penyelesaian yang terikat dengan ID tugas tertentu
  deleteEventsForTask: db.prepare('DELETE FROM habitus_completion_events WHERE task_id = ?'),

  // Mengosongkan seluruh riwayat event penyelesaian (reset)
  deleteAllEvents: db.prepare('DELETE FROM habitus_completion_events'),

  // Mengambil seluruh pasangan key-value preferensi
  getPrefs: db.prepare('SELECT * FROM preferences'),

  // Menyimpan atau menimpa nilai preferensi (upsert)
  setPref: db.prepare('INSERT OR REPLACE INTO preferences (key, value) VALUES (?, ?)'),

  // Mengosongkan seluruh preferensi pengguna (reset)
  deleteAllPrefs: db.prepare('DELETE FROM preferences'),
};

// -----------------------------------------------------------------------------
// Fungsi Helper Pemetaan Baris Basis Data ke Objek Klien
// -----------------------------------------------------------------------------
/**
 * Mengonversi baris mentah tabel SQLite (snake_case) menjadi objek Task JavaScript standar (camelCase).
 * @param {Object|null} row - Baris data mentah dari hasil query database SQLite.
 * @returns {Object|null} Objek terformat camelCase untuk dikonsumsi sisi frontend.
 */
export function formatTask(row) {
  // Jika baris data tidak ditemukan atau bernilai falsy, kembalikan null
  if (!row) return null;

  // Mengembalikan objek representasi tugas dengan penamaan properti camelCase
  return {
    id: row.id, // UUID tugas
    title: row.title, // Judul tugas
    quadrant: row.quadrant, // Kuadran prioritas
    notes: row.notes, // Catatan detail tugas
    dueDate: row.due_date, // Tanggal tenggat waktu ISO
    isCompleted: row.is_completed === 1, // Konversi integer (1/0) ke boolean murni
    createdAt: row.created_at, // Waktu pembuatan
    updatedAt: row.updated_at, // Waktu terakhir diubah
  };
}
