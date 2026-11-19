// =============================================================================
// Habitus Web — Model Tugas (Class OOP Task)
// Merepresentasikan objek satu tugas beserta pengecekan tenggat waktu (overdue).
// =============================================================================

import { dueDateFormatter } from './state.js';

export class Task {
  constructor(data = {}) {
    this.id = data.id || null; // ID unik tugas (UUID)
    this.title = data.title || ''; // Judul tugas
    this.quadrant = data.quadrant || 'urgentImportant'; // Kuadran prioritas
    this.notes = data.notes || ''; // Catatan deskripsi
    this.dueDate = data.dueDate || null; // Batas waktu (ISO string)
    this.isCompleted = Boolean(data.isCompleted); // Status selesai (true/false)
    this.createdAt = data.createdAt || new Date().toISOString();
    this.updatedAt = data.updatedAt || new Date().toISOString();
  }

  // Mengecek apakah tugas sudah melewati batas waktu (Overdue)
  get isOverdue() {
    if (!this.dueDate || this.isCompleted) return false;
    const due = new Date(this.dueDate);
    return !Number.isNaN(due.getTime()) && due < new Date();
  }

  // Mengecek apakah batas waktu tugas tinggal <= 60 menit lagi (Due Soon)
  get isDueSoon() {
    if (!this.dueDate || this.isCompleted) return false;
    const diffMinutes = (new Date(this.dueDate) - new Date()) / 60000;
    return diffMinutes >= 0 && diffMinutes <= 60;
  }

  // Menghasilkan teks tanggal yang rapi untuk ditampilkan di layar
  get formattedDueDate() {
    if (!this.dueDate) return '';
    const due = new Date(this.dueDate);
    return Number.isNaN(due.getTime()) ? '' : dueDateFormatter.format(due);
  }
}
