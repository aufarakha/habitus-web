import { Router } from 'express';
import crypto from 'node:crypto';
import { stmts, formatTask } from '../db/database.js';

const router = Router();
const VALID_QUADRANTS = ['urgentImportant', 'notUrgentImportant', 'urgentNotImportant', 'notUrgentNotImportant'];

// Create new task
router.post('/', (req, res) => {
  const { title, quadrant, notes, dueDate } = req.body || {};
  if (!title?.trim() || !quadrant || !VALID_QUADRANTS.includes(quadrant)) {
    return res.status(400).json({ error: 'Valid title and quadrant required' });
  }

  const now = new Date().toISOString();
  const id = crypto.randomUUID();

  stmts.insertTask.run(id, title.trim(), quadrant, notes ? notes.trim() : null, dueDate || null, 0, now, now);
  const created = stmts.getTaskById.get(id);
  res.json(formatTask(created));
});

// Update task
router.put('/:id', (req, res) => {
  const { id } = req.params;
  const current = stmts.getTaskById.get(id);
  if (!current) return res.status(404).json({ error: 'Task not found' });

  const { title, quadrant, notes, dueDate, isCompleted } = req.body || {};
  if (title !== undefined && !title.trim()) {
    return res.status(400).json({ error: 'Title cannot be blank' });
  }
  if (quadrant && !VALID_QUADRANTS.includes(quadrant)) {
    return res.status(400).json({ error: 'Invalid quadrant' });
  }
  const now = new Date().toISOString();
  const completedVal = isCompleted !== undefined ? (isCompleted ? 1 : 0) : current.is_completed;

  stmts.updateTask.run(
    title !== undefined ? title.trim() : current.title,
    quadrant || current.quadrant,
    notes !== undefined ? (notes ? notes.trim() : null) : current.notes,
    dueDate !== undefined ? (dueDate || null) : current.due_date,
    completedVal,
    now,
    id
  );

  const updated = stmts.getTaskById.get(id);
  res.json(formatTask(updated));
});

// Toggle task completion
router.patch('/:id/toggle', (req, res) => {
  const { id } = req.params;
  const current = stmts.getTaskById.get(id);
  if (!current) return res.status(404).json({ error: 'Task not found' });

  const newCompleted = current.is_completed === 1 ? 0 : 1;
  const now = new Date().toISOString();

  stmts.toggleTask.run(newCompleted, now, id);

  if (newCompleted === 1) {
    stmts.insertEvent.run(`${id}_${Date.now()}`, id, now, current.quadrant, current.title);
  } else {
    stmts.deleteLatestEventForTask.run(id);
  }

  const updated = stmts.getTaskById.get(id);
  const eventRows = stmts.getEvents.all();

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

// Move task quadrant
router.patch('/:id/move', (req, res) => {
  const { id } = req.params;
  const { quadrant } = req.body || {};
  if (!quadrant || !VALID_QUADRANTS.includes(quadrant)) {
    return res.status(400).json({ error: 'Invalid quadrant' });
  }

  const current = stmts.getTaskById.get(id);
  if (!current) return res.status(404).json({ error: 'Task not found' });

  const now = new Date().toISOString();
  stmts.moveTask.run(quadrant, now, id);
  const updated = stmts.getTaskById.get(id);
  res.json(formatTask(updated));
});

// Delete single task
router.delete('/:id', (req, res) => {
  const { id } = req.params;
  stmts.deleteTask.run(id);
  stmts.deleteEventsForTask.run(id);
  res.json({ success: true });
});

// Clear all completed tasks
router.post('/clear-completed', (req, res) => {
  stmts.clearCompleted.run();
  res.json({ success: true });
});

export default router;
