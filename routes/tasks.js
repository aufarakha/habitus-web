// =============================================================================
// Habitus Web — Rute CRUD Tugas (Tasks Router)
// Menangani pembuatan, pengeditan, penyelesaian, pemindahan, dan penghapusan tugas.
// =============================================================================

import { Router } from 'express';
import crypto from 'node:crypto'; // Untuk membuat ID unik (UUID)
import { stmts, formatTask } from '../db/database.js';

const router = Router();

// Daftar 4 kuadran Eisenhower yang valid
const VALID_QUADRANTS = [
  'urgentImportant', // Kuadran 1: Do First
  'notUrgentImportant', // Kuadran 2: Schedule
  'urgentNotImportant', // Kuadran 3: Delegate
  'notUrgentNotImportant', // Kuadran 4: Eliminate
];

// 1. POST /api/tasks — Menambah tugas baru
router.post('/', (req, res) => {
  const { title, quadrant, notes, dueDate } = req.body || {};

  // Validasi judul dan kuadran
  if (!title?.trim() || !VALID_QUADRANTS.includes(quadrant)) {
    return res.status(400).json({ error: 'Valid title and quadrant required' });
  }

  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  // Simpan tugas baru ke SQLite
  stmts.insertTask.run(id, title.trim(), quadrant, notes?.trim() || null, dueDate || null, 0, now, now);
  res.json(formatTask(stmts.getTaskById.get(id)));
});

// 2. PUT /api/tasks/:id — Mengubah data tugas yang sudah ada
router.put('/:id', (req, res) => {
  const { id } = req.params;
  const current = stmts.getTaskById.get(id);
  if (!current) return res.status(404).json({ error: 'Task not found' });

  const { title, quadrant, notes, dueDate, isCompleted } = req.body || {};

  // Validasi jika judul atau kuadran dikirim
  if (title !== undefined && !title.trim()) {
    return res.status(400).json({ error: 'Title cannot be blank' });
  }
  if (quadrant && !VALID_QUADRANTS.includes(quadrant)) {
    return res.status(400).json({ error: 'Invalid quadrant' });
  }

  const now = new Date().toISOString();
  const completedVal = isCompleted !== undefined ? (isCompleted ? 1 : 0) : current.is_completed;

  // Update baris di SQLite
  stmts.updateTask.run(
    title !== undefined ? title.trim() : current.title,
    quadrant || current.quadrant,
    notes !== undefined ? (notes?.trim() || null) : current.notes,
    dueDate !== undefined ? (dueDate || null) : current.due_date,
    completedVal,
    now,
    id
  );

  res.json(formatTask(stmts.getTaskById.get(id)));
});

// 3. PATCH /api/tasks/:id/toggle — Mengubah status selesai / belum selesai
router.patch('/:id/toggle', (req, res) => {
  const { id } = req.params;
  const current = stmts.getTaskById.get(id);
  if (!current) return res.status(404).json({ error: 'Task not found' });

  // Balikkan status (1 jadi 0, 0 jadi 1)
  const newStatus = current.is_completed === 1 ? 0 : 1;
  stmts.toggleTask.run(newStatus, new Date().toISOString(), id);

  res.json(formatTask(stmts.getTaskById.get(id)));
});

// 4. PATCH /api/tasks/:id/move — Memindahkan tugas ke kuadran lain
router.patch('/:id/move', (req, res) => {
  const { id } = req.params;
  const { quadrant } = req.body || {};

  if (!VALID_QUADRANTS.includes(quadrant)) {
    return res.status(400).json({ error: 'Invalid quadrant' });
  }

  const current = stmts.getTaskById.get(id);
  if (!current) return res.status(404).json({ error: 'Task not found' });

  stmts.moveTask.run(quadrant, new Date().toISOString(), id);
  res.json(formatTask(stmts.getTaskById.get(id)));
});

// 5. DELETE /api/tasks/:id — Menghapus satu tugas
router.delete('/:id', (req, res) => {
  stmts.deleteTask.run(req.params.id);
  res.json({ success: true });
});

// 6. POST /api/tasks/clear-completed — Menghapus semua tugas yang sudah selesai
router.post('/clear-completed', (req, res) => {
  stmts.clearCompleted.run();
  res.json({ success: true });
});

// 7. POST /api/tasks/clear-all — Menghapus seluruh data aplikasi (Reset)
router.post('/clear-all', (req, res) => {
  stmts.deleteAllTasks.run();
  stmts.deleteAllPrefs.run();
  res.json({ success: true });
});

export default router;
