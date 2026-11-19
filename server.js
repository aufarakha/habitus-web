// =============================================================================
// Habitus Web — Server Utama Express.js
// Mengatur middleware, rute REST API, dan penyediaan file statis frontend.
// =============================================================================

import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';

import { dbPath } from './db/database.js';
import bootstrapRouter from './routes/bootstrap.js';
import tasksRouter from './routes/tasks.js';
import preferencesRouter from './routes/preferences.js';

// Menentukan path folder project saat ini
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware pembaca body JSON dan penyedia file statis dari folder 'public'
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Pendaftaran rute REST API
app.use('/api/bootstrap', bootstrapRouter);
app.use('/api/tasks', tasksRouter);
app.use('/api/preferences', preferencesRouter);

// Handler 404 jika ada endpoint /api/* yang tidak ditemukan
app.all('/api/*', (req, res) => {
  res.status(404).json({ error: `Endpoint not found: ${req.method} ${req.originalUrl}` });
});

// Fallback halaman utama (SPA): kirim index.html untuk rute selain API
app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Menjalankan server HTTP
app.listen(PORT, () => {
  console.log(`\n  ⚡ Habitus Web running at: http://localhost:${PORT}\n  📁 SQLite database: ${dbPath}\n`);
});
