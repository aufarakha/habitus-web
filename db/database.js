import Database from 'better-sqlite3';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// SQLite database file at root of habitus-web
const oldDbPath = path.resolve(__dirname, '..', 'focus.db');
const newDbPath = path.resolve(__dirname, '..', 'habitus.db');

// Seamless migration from old focus.db to habitus.db if needed
if (fs.existsSync(oldDbPath) && !fs.existsSync(newDbPath)) {
  try {
    fs.renameSync(oldDbPath, newDbPath);
    if (fs.existsSync(oldDbPath + '-wal')) fs.renameSync(oldDbPath + '-wal', newDbPath + '-wal');
    if (fs.existsSync(oldDbPath + '-shm')) fs.renameSync(oldDbPath + '-shm', newDbPath + '-shm');
  } catch (err) {
    console.warn('DB rename warning:', err.message);
  }
}

export const dbPath = fs.existsSync(newDbPath) ? newDbPath : oldDbPath;
export const db = new Database(dbPath);

// Enable WAL mode for high performance
db.pragma('journal_mode = WAL');

// Initialize SQLite Schema
db.exec(`
CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    quadrant TEXT NOT NULL CHECK(quadrant IN ('urgentImportant', 'notUrgentImportant', 'urgentNotImportant', 'notUrgentNotImportant')),
    notes TEXT,
    due_date TEXT,
    is_completed INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_tasks_quadrant ON tasks(quadrant);
CREATE INDEX IF NOT EXISTS idx_tasks_completed ON tasks(is_completed);

CREATE TABLE IF NOT EXISTS habitus_completion_events (
    id TEXT PRIMARY KEY,
    task_id TEXT NOT NULL,
    completed_at TEXT NOT NULL,
    quadrant_at_completion TEXT NOT NULL,
    title_snapshot TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS preferences (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
);
`);

// If legacy focus_completion_events exists, copy records into habitus_completion_events
try {
  db.exec(`
    INSERT OR IGNORE INTO habitus_completion_events
    SELECT * FROM focus_completion_events;
  `);
} catch {}

// Insert default preferences if not exists
const defaultPrefs = {
  app_theme: 'dark',
  show_completed: 'false',
  app_locale: 'en_US',
};

const insertPrefStmt = db.prepare('INSERT OR IGNORE INTO preferences (key, value) VALUES (?, ?)');
for (const [k, v] of Object.entries(defaultPrefs)) {
  insertPrefStmt.run(k, v);
}

// Prepared SQL Statements
export const stmts = {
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

  getEvents: db.prepare('SELECT * FROM habitus_completion_events ORDER BY completed_at DESC'),
  insertEvent: db.prepare(`
    INSERT INTO habitus_completion_events (id, task_id, completed_at, quadrant_at_completion, title_snapshot)
    VALUES (?, ?, ?, ?, ?)
  `),
  deleteLatestEventForTask: db.prepare(`
    DELETE FROM habitus_completion_events WHERE id = (
      SELECT id FROM habitus_completion_events WHERE task_id = ? ORDER BY completed_at DESC LIMIT 1
    )
  `),
  deleteEventsForTask: db.prepare('DELETE FROM habitus_completion_events WHERE task_id = ?'),
  deleteAllEvents: db.prepare('DELETE FROM habitus_completion_events'),

  getPrefs: db.prepare('SELECT * FROM preferences'),
  setPref: db.prepare('INSERT OR REPLACE INTO preferences (key, value) VALUES (?, ?)'),
  deleteAllPrefs: db.prepare('DELETE FROM preferences'),
};

// Helper: map DB row to client format
export function formatTask(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    quadrant: row.quadrant,
    notes: row.notes,
    dueDate: row.due_date,
    isCompleted: row.is_completed === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
