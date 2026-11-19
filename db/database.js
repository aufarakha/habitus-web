// =============================================================================
// Habitus Web — Koneksi Basis Data SQLite (Data Access Layer)
// Mengelola pembuatan tabel, nilai pengaturan awal, dan query SQL (CRUD).
// =============================================================================

import Database from 'better-sqlite3'; // Library SQLite synchronous untuk Node.js
import path from 'node:path'; // Utilitas pengelola path folder
import { fileURLToPath } from 'node:url'; // Konversi URL module ke path file

// Menentukan lokasi folder saat ini dan lokasi file database habitus.db
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const dbPath = path.resolve(__dirname, '..', 'habitus.db');

// Membuka koneksi database SQLite dan mengaktifkan mode WAL agar cepat
export const db = new Database(dbPath);
db.pragma('journal_mode = WAL');

// -----------------------------------------------------------------------------
// 1. Pembuatan Tabel Database (DDL)
// -----------------------------------------------------------------------------
db.exec(`
  -- Tabel utama untuk menyimpan data tugas (tasks)
  CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    quadrant TEXT NOT NULL,
    notes TEXT,
    due_date TEXT,
    is_completed INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  -- Tabel untuk menyimpan pengaturan aplikasi (key-value)
  CREATE TABLE IF NOT EXISTS preferences (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`);

// Mengisi pengaturan bawaan (default) jika belum ada di database
const insertDefaultPref = db.prepare('INSERT OR IGNORE INTO preferences (key, value) VALUES (?, ?)');
insertDefaultPref.run('app_theme', 'dark'); // Tema awal: dark
insertDefaultPref.run('show_completed', 'false'); // Sembunyikan tugas selesai

// -----------------------------------------------------------------------------
// 2. Kumpulan Query SQL (Prepared Statements)
// -----------------------------------------------------------------------------
export const stmts = {
  // Query CRUD Tabel Tasks
  getTasks: db.prepare('SELECT * FROM tasks ORDER BY created_at DESC'),
  getTaskById: db.prepare('SELECT * FROM tasks WHERE id = ?'),
  insertTask: db.prepare(`
    INSERT INTO tasks (id, title, quadrant, notes, due_date, is_completed, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `),
  updateTask: db.prepare(`
    UPDATE tasks SET title = ?, quadrant = ?, notes = ?, due_date = ?, is_completed = ?, updated_at = ?
    WHERE id = ?
  `),
  toggleTask: db.prepare('UPDATE tasks SET is_completed = ?, updated_at = ? WHERE id = ?'),
  moveTask: db.prepare('UPDATE tasks SET quadrant = ?, updated_at = ? WHERE id = ?'),
  deleteTask: db.prepare('DELETE FROM tasks WHERE id = ?'),
  clearCompleted: db.prepare('DELETE FROM tasks WHERE is_completed = 1'),
  deleteAllTasks: db.prepare('DELETE FROM tasks'),

  // Query Tabel Preferences
  getPrefs: db.prepare('SELECT * FROM preferences'),
  setPref: db.prepare('INSERT OR REPLACE INTO preferences (key, value) VALUES (?, ?)'),
  deleteAllPrefs: db.prepare('DELETE FROM preferences'),
};

// -----------------------------------------------------------------------------
// 3. Fungsi Helper Konversi Format Data
// -----------------------------------------------------------------------------
/**
 * Mengubah format baris database (snake_case) menjadi objek JS (camelCase).
 */
export function formatTask(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    quadrant: row.quadrant,
    notes: row.notes,
    dueDate: row.due_date,
    isCompleted: row.is_completed === 1, // Ubah angka 1/0 menjadi boolean true/false
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
