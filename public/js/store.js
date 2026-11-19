// =============================================================================
// Habitus Web — Pengelola State Aplikasi (Class OOP TaskStore)
// Menyimpan daftar tugas, pengaturan aktif, filter, dan menghitung statistik.
// =============================================================================

import { Task } from './task.js';
import { isSameDay, isSameWeek, isSameMonth } from './state.js';

export class TaskStore {
  constructor() {
    this.tasks = []; // Daftar seluruh objek Task
    this.theme = 'dark'; // Tema tampilan ('dark', 'amoled', 'light')
    this.showCompleted = false; // Tampilkan tugas selesai atau tidak
    this.viewMode = 'card'; // Mode tampilan: 'card' (Matrix) atau 'list' (Daftar)
    this.dateFilter = 'all'; // Filter waktu: 'all', 'daily', 'weekly', 'monthly'
    this.activeQuadrant = 'all'; // Filter kuadran aktif
    this.undoTask = null; // Menyimpan tugas yang baru dihapus untuk fitur Undo
    this.undoTimer = null; // Timer 5 detik untuk fitur Undo
  }

  // Mengisi daftar tugas dan mengubah setiap item menjadi instance class Task
  setTasks(rawTasks = []) {
    this.tasks = rawTasks.map((t) => (t instanceof Task ? t : new Task(t)));
  }

  // Mencari satu tugas berdasarkan ID
  findTask(id) {
    return this.tasks.find((t) => t.id === id);
  }

  // Menambah tugas baru atau memperbarui tugas lama di dalam array
  upsertTask(taskData) {
    const task = taskData instanceof Task ? taskData : new Task(taskData);
    const index = this.tasks.findIndex((t) => t.id === task.id);

    if (index !== -1) {
      this.tasks[index] = task; // Update jika sudah ada
    } else {
      this.tasks.unshift(task); // Taruh di paling atas jika tugas baru
    }
    return task;
  }

  // Menghapus tugas berdasarkan ID dari array
  removeTask(id) {
    const target = this.findTask(id);
    this.tasks = this.tasks.filter((t) => t.id !== id);
    return target;
  }

  // Menyaring daftar tugas sesuai filter yang sedang dipilih pengguna
  getFilteredTasks() {
    let result = this.tasks;

    // 1. Sembunyikan tugas selesai jika opsi showCompleted tidak dicentang
    if (!this.showCompleted) {
      result = result.filter((t) => !t.isCompleted);
    }

    // 2. Filter berdasarkan kuadran yang dipilih di sidebar
    if (this.activeQuadrant !== 'all') {
      result = result.filter((t) => t.quadrant === this.activeQuadrant);
    }

    // 3. Filter berdasarkan tanggal batas waktu (Today, This Week, This Month)
    const now = new Date();
    if (this.dateFilter === 'daily') {
      result = result.filter((t) => t.dueDate && isSameDay(new Date(t.dueDate), now));
    } else if (this.dateFilter === 'weekly') {
      result = result.filter((t) => t.dueDate && isSameWeek(new Date(t.dueDate), now));
    } else if (this.dateFilter === 'monthly') {
      result = result.filter((t) => t.dueDate && isSameMonth(new Date(t.dueDate), now));
    }

    return result;
  }

  // Menghitung angka statistik untuk ditampilkan di sidebar
  getStats() {
    const openTasks = this.tasks.filter((t) => !t.isCompleted);
    const now = new Date();

    // Hitung tugas yang diselesaikan pada hari ini
    const doneTodayCount = this.tasks.filter(
      (t) => t.isCompleted && t.updatedAt && isSameDay(new Date(t.updatedAt), now)
    ).length;

    return {
      openCount: openTasks.length,
      doneTodayCount,
      overdueCount: openTasks.filter((t) => t.isOverdue).length,
      q1Count: openTasks.filter((t) => t.quadrant === 'urgentImportant').length,
      q2Count: openTasks.filter((t) => t.quadrant === 'notUrgentImportant').length,
      q3Count: openTasks.filter((t) => t.quadrant === 'urgentNotImportant').length,
      q4Count: openTasks.filter((t) => t.quadrant === 'notUrgentNotImportant').length,
    };
  }
}

// Instance tunggal (Singleton) agar state bisa diakses dari seluruh file JS
export const store = new TaskStore();
