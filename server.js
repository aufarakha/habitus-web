// =============================================================================
// Habitus Web — Entrypoint Server HTTP Express
// Berkas utama untuk inisialisasi server, konfigurasi middleware,
// pendaftaran rute API, dan penyediaan berkas statis antarmuka web.
// =============================================================================

// Mengimpor modul pihak ketiga dan pustaka bawaan Node.js
import express from 'express'; // Framework web HTTP untuk Node.js
import path from 'node:path'; // Utilitas manipulasi path berkas dan direktori
import { fileURLToPath } from 'node:url'; // Konversi URL format ES Module ke sistem path lokal
import process from 'node:process'; // Akses ke variabel lingkungan sistem operasi

// Mengimpor konfigurasi basis data dan modul rute API
import { dbPath } from './db/database.js'; // Lokasi berkas SQLite aktif untuk logging startup
import bootstrapRouter from './routes/bootstrap.js'; // Router untuk mengambil data awal aplikasi secara batch
import tasksRouter from './routes/tasks.js'; // Router operasi CRUD tugas (Create, Read, Update, Delete)
import preferencesRouter from './routes/preferences.js'; // Router penyimpanan preferensi pengguna (tema, filter)
import backupRouter from './routes/backup.js'; // Router ekspor, impor, dan reset basis data (JSON)

// Mendapatkan path berkas dan direktori saat ini (pengganti __dirname pada ES Modules)
const __filename = fileURLToPath(import.meta.url); // Mengambil path absolut berkas server.js
const __dirname = path.dirname(__filename); // Mengambil path absolut direktori root server

// Inisialisasi aplikasi Express
const app = express();

// Menentukan port jaringan server (mengambil dari process.env.PORT atau default port 3000)
const PORT = process.env.PORT || 3000;

// -----------------------------------------------------------------------------
// Middleware Global
// -----------------------------------------------------------------------------

// Mengurai body request masuk dengan payload bertipe format JSON
app.use(express.json());

// Melayani berkas statis frontend (HTML, CSS, JS, Icon) dari folder 'public'
app.use(express.static(path.join(__dirname, 'public')));

// -----------------------------------------------------------------------------
// Pendaftaran Rute API (RESTful Endpoints)
// -----------------------------------------------------------------------------

// Rute inisialisasi awal (memuat tasks, preferences, dan completion events dalam satu request)
app.use('/api/bootstrap', bootstrapRouter);

// Rute manajemen tugas (buat baru, update, toggle status selesai, pindah kuadran, hapus)
app.use('/api/tasks', tasksRouter);

// Rute pengaturan pengguna (menyimpan preferensi tema tampilan dan opsi tampilkan tugas selesai)
app.use('/api/preferences', preferencesRouter);

// Rute pencadangan data (ekspor file JSON, impor backup atomic, serta pembersihan data)
app.use('/api/backup', backupRouter);

// -----------------------------------------------------------------------------
// Error Handling & SPA Routing Fallback
// -----------------------------------------------------------------------------

// Handler 404 khusus untuk endpoint API /api/* yang tidak terdaftar
app.all('/api/*', (req, res) => {
  // Mengembalikan status HTTP 404 dengan pesan error deskriptif dalam format JSON
  res.status(404).json({ error: `API endpoint not found: ${req.method} ${req.originalUrl}` });
});

// Fallback untuk Single Page Application (SPA):
// Mengarahkan seluruh request non-API ke berkas index.html agar peramban dapat menangani rute di sisi klien
app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// -----------------------------------------------------------------------------
// Menjalankan Listener Server
// -----------------------------------------------------------------------------

// Memulai server pada port yang ditentukan dan mencetak informasi status ke konsol terminal
app.listen(PORT, () => {
  console.log(`\n  ⚡ Habitus Web running at: http://localhost:${PORT}\n  📁 SQLite database: ${dbPath}\n`);
});
