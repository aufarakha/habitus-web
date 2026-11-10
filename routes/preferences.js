import { Router } from 'express';
import { stmts } from '../db/database.js';

const router = Router();

// Save or update a preference
router.put('/', (req, res) => {
  const { key, value } = req.body || {};
  if (!key) return res.status(400).json({ error: 'Key required' });
  stmts.setPref.run(key, typeof value === 'object' ? JSON.stringify(value) : String(value));
  res.json({ success: true });
});

export default router;
