import { Router } from 'express';
import { db, stmts, formatTask } from '../db/database.js';

const router = Router();
const VALID_QUADRANTS = ['urgentImportant', 'notUrgentImportant', 'urgentNotImportant', 'notUrgentNotImportant'];

// Backup Export (1:1 Flutter format)
router.get('/export', (req, res) => {
  try {
    const tasks = stmts.getTasks.all().map(formatTask);
    const events = stmts.getEvents.all().map((e) => ({
      id: e.id,
      taskId: e.task_id,
      completedAt: e.completed_at,
      quadrantAtCompletion: e.quadrant_at_completion,
      titleSnapshot: e.title_snapshot,
    }));

    const data = {
      version: 2,
      exportedAt: new Date().toISOString(),
      tasks,
      completionEvents: events,
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="habitus_backup_${Date.now()}.json"`);
    res.send(JSON.stringify(data, null, 2));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Backup Import
router.post('/import', (req, res) => {
  const { tasks = [], completionEvents = [] } = req.body || {};

  if (!Array.isArray(tasks) || !Array.isArray(completionEvents)) {
    return res.status(400).json({ error: 'Invalid backup format: tasks must be an array' });
  }

  if (tasks.length === 0 && completionEvents.length === 0) {
    return res.status(400).json({ error: 'Backup is empty: no tasks or events found' });
  }

  const importTx = db.transaction(() => {
    stmts.deleteAllTasks.run();
    stmts.deleteAllEvents.run();

    let taskCount = 0;
    for (const t of tasks) {
      if (!t.id || !t.title) continue;
      stmts.insertTask.run(
        t.id,
        t.title,
        VALID_QUADRANTS.includes(t.quadrant) ? t.quadrant : 'urgentImportant',
        t.notes || null,
        t.dueDate || null,
        t.isCompleted ? 1 : 0,
        t.createdAt || new Date().toISOString(),
        t.updatedAt || new Date().toISOString()
      );
      taskCount++;
    }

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

    return { taskCount, eventCount };
  });

  try {
    const result = importTx();
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Clear All Data
router.post('/clear-all', (req, res) => {
  try {
    stmts.deleteAllTasks.run();
    stmts.deleteAllEvents.run();
    stmts.deleteAllPrefs.run();
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
