import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';

import { dbPath } from './db/database.js';
import bootstrapRouter from './routes/bootstrap.js';
import tasksRouter from './routes/tasks.js';
import preferencesRouter from './routes/preferences.js';
import backupRouter from './routes/backup.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// API Routes
app.use('/api/bootstrap', bootstrapRouter);
app.use('/api/tasks', tasksRouter);
app.use('/api/preferences', preferencesRouter);
app.use('/api/backup', backupRouter);

// 404 handler for unknown API routes
app.all('/api/*', (req, res) => {
  res.status(404).json({ error: `API endpoint not found: ${req.method} ${req.originalUrl}` });
});

// Fallback to index.html for SPA
app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(PORT, () => {
  console.log(`\n  ⚡ Habitus Web running at: http://localhost:${PORT}\n  📁 SQLite database: ${dbPath}\n`);
});
