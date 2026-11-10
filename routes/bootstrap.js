import { Router } from 'express';
import { stmts, formatTask } from '../db/database.js';

const router = Router();

router.get('/', (req, res) => {
  try {
    const taskRows = stmts.getTasks.all();
    const prefRows = stmts.getPrefs.all();
    const eventRows = stmts.getEvents.all();

    const preferences = {};
    for (const p of prefRows) {
      preferences[p.key] = p.value;
    }

    const today = new Date().toISOString().slice(0, 10);
    const completedToday = eventRows.filter((e) => (e.completed_at || '').startsWith(today)).length;

    res.json({
      tasks: taskRows.map(formatTask),
      preferences,
      events: eventRows.map((e) => ({
        id: e.id,
        taskId: e.task_id,
        completedAt: e.completed_at,
        quadrant: e.quadrant_at_completion,
        title: e.title_snapshot,
      })),
      stats: {
        completedToday,
        totalCompleted: eventRows.length,
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
