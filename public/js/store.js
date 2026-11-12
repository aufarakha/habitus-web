// =============================================================================
// Habitus Web — TaskStore State Management (OOP Singleton)
// Pusat pengelola state memori di sisi klien. Menyimpan koleksi tugas,
// riwayat completion events, preferensi aktif, opsi filter, serta komputasi
// analitik statistik harian dan kuadran.
// =============================================================================

// Mengimpor kelas Domain Model Task dan fungsi helper tanggal
import { Task } from './task.js'; // Model domain representasi tugas
import { isSameDay, isSameWeek, isSameMonth } from './state.js'; // Helper filter waktu

/**
 * Kelas TaskStore
 * Mengatur seluruh state reaktif di memori frontend aplikasi Habitus.
 */
export class TaskStore {
  /**
   * Konstruktor inisialisasi state awal store.
   */
  constructor() {
    // Array instance Task aktif yang dimuat dalam aplikasi
    this.tasks = [];

    // Array riwayat event penyelesaian tugas
    this.events = [];

    // Tema visual antarmuka aktif ('dark', 'amoled', atau 'light')
    this.theme = 'dark';

    // Opsi penentu apakah tugas yang sudah selesai ditampilkan di daftar
    this.showCompleted = false;

    // Mode tampilan utama: 'card' (Matriks 2x2) atau 'list' (Daftar Linier)
    this.viewMode = 'card';

    // Filter tanggal yang aktif ('all', 'daily', 'weekly', atau 'monthly')
    this.dateFilter = 'all';

    // Kuadran yang aktif disaring ('all' atau salah satu dari 4 kuadran)
    this.activeQuadrant = 'all';

    // Status apakah aplikasi sedang dalam Focus Mode
    this.isFocusMode = false;

    // Menyimpan snapshot sementara tugas yang dihapus untuk fitur 'Undo'
    this.undoTask = null;

    // Menyimpan ID timer hitung mundur undo toast (5 detik)
    this.undoTimer = null;
  }

  /**
   * Mengisi dan menormalisasi koleksi tugas dari data mentah backend.
   * Setiap elemen diubah menjadi instance kelas Task jika belum berbentuk instance.
   * @param {Array<Object>} [rawTasks=[]] - Array data tugas mentah.
   */
  setTasks(rawTasks = []) {
    this.tasks = rawTasks.map((t) => (t instanceof Task ? t : new Task(t)));
  }

  /**
   * Menyimpan array riwayat event penyelesaian tugas.
   * @param {Array<Object>} [events=[]] - Array event completion.
   */
  setEvents(events = []) {
    this.events = events || [];
  }

  /**
   * Mencari satu instance tugas di dalam store berdasarkan UUID.
   * @param {string} id - UUID tugas yang dicari.
   * @returns {Task|undefined} Instance tugas yang ditemukan, atau undefined.
   */
  findTask(id) {
    return this.tasks.find((t) => t.id === id);
  }

  /**
   * Menyisipkan tugas baru atau memperbarui tugas yang sudah ada (Upsert).
   * Jika ID sudah ada, tugas diperbarui di posisinya. Jika belum ada, ditaruh paling depan.
   * @param {Object|Task} taskData - Data tugas yang akan disimpan.
   * @returns {Task} Instance tugas yang tersimpan di store.
   */
  upsertTask(taskData) {
    // Memastikan objek adalah instance Task
    const task = taskData instanceof Task ? taskData : new Task(taskData);

    // Mencari indeks posisi tugas berdasarkan ID
    const idx = this.tasks.findIndex((t) => t.id === task.id);

    if (idx !== -1) {
      // Jika ditemukan, timpa tugas lama pada indeks tersebut
      this.tasks[idx] = task;
    } else {
      // Jika baru, sisipkan ke posisi paling atas (indeks 0)
      this.tasks.unshift(task);
    }

    return task;
  }

  /**
   * Menghapus tugas dan seluruh riwayat event terkait dari memori store.
   * @param {string} id - UUID tugas yang akan dihapus.
   * @returns {Task|undefined} Instance tugas yang dihapus.
   */
  removeTask(id) {
    const target = this.findTask(id);

    // Menyaring tugas dan membuang yang ID-nya cocok
    this.tasks = this.tasks.filter((t) => t.id !== id);

    // Menyaring dan membuang event yang taskId-nya cocok
    this.events = this.events.filter((e) => e.taskId !== id);

    return target;
  }

  /**
   * Mengambil daftar tugas yang telah disaring berdasarkan kriteria filter aktif:
   * 1. Status selesai (jika showCompleted bernilai false).
   * 2. Kuadran aktif (jika activeQuadrant bukan 'all').
   * 3. Filter tanggal (daily, weekly, monthly).
   * @returns {Array<Task>} Array tugas yang lolos seluruh kriteria filter.
   */
  getFilteredTasks() {
    let result = this.tasks;

    // 1. Filter tugas yang belum selesai jika showCompleted bernilai false
    if (!this.showCompleted) {
      result = result.filter((t) => !t.isCompleted);
    }

    // 2. Filter kuadran spesifik jika bukan 'all'
    if (this.activeQuadrant !== 'all') {
      result = result.filter((t) => t.quadrant === this.activeQuadrant);
    }

    // 3. Filter berdasarkan batas tanggal (due date)
    const now = new Date();
    if (this.dateFilter === 'daily') {
      // Hari ini
      result = result.filter((t) => t.dueDate && isSameDay(new Date(t.dueDate), now));
    } else if (this.dateFilter === 'weekly') {
      // Minggu ini
      result = result.filter((t) => t.dueDate && isSameWeek(new Date(t.dueDate), now));
    } else if (this.dateFilter === 'monthly') {
      // Bulan ini
      result = result.filter((t) => t.dueDate && isSameMonth(new Date(t.dueDate), now));
    }

    return result;
  }

  /**
   * Menghitung metrik analitik aplikasi secara real-time.
   * @returns {Object} Kumpulan metrik: openCount, doneTodayCount, overdueCount, dan kuadran count.
   */
  getStats() {
    // Seluruh tugas aktif yang belum selesai
    const openTasks = this.tasks.filter((t) => !t.isCompleted);

    // Seluruh tugas terbuka yang telah melewati tenggat waktu (overdue)
    const overdueTasks = openTasks.filter((t) => t.isOverdue);

    const now = new Date();
    const taskIds = new Set(this.tasks.map((t) => t.id));

    // Menghitung tugas aktif yang diselesaikan hari ini (berdasarkan updatedAt)
    const completedTasksToday = this.tasks.filter((t) => {
      if (!t.isCompleted || !t.updatedAt) return false;
      const d = new Date(t.updatedAt);
      return !Number.isNaN(d.getTime()) && isSameDay(d, now);
    }).length;

    // Menghitung riwayat tugas selesai hari ini yang mungkin sudah dihapus dari daftar aktif
    const clearedEventsToday = this.events.filter((e) => {
      if (taskIds.has(e.taskId) || !e.completedAt) return false;
      const d = new Date(e.completedAt);
      return !Number.isNaN(d.getTime()) && isSameDay(d, now);
    }).length;

    // Mengembalikan objek metrik statistik lengkap
    return {
      openCount: openTasks.length, // Total tugas terbuka aktif
      doneTodayCount: completedTasksToday + clearedEventsToday, // Total tugas selesai hari ini
      overdueCount: overdueTasks.length, // Total tugas overdue saat ini
      q1Count: openTasks.filter((t) => t.quadrant === 'urgentImportant').length, // Jumlah tugas terbuka di Q1
      q2Count: openTasks.filter((t) => t.quadrant === 'notUrgentImportant').length, // Jumlah tugas terbuka di Q2
      q3Count: openTasks.filter((t) => t.quadrant === 'urgentNotImportant').length, // Jumlah tugas terbuka di Q3
      q4Count: openTasks.filter((t) => t.quadrant === 'notUrgentNotImportant').length, // Jumlah tugas terbuka di Q4
    };
  }
}

// Mengekspor instance tunggal (Singleton) TaskStore untuk dipakai bersama di seluruh aplikasi
export const store = new TaskStore();
