// =============================================================================
// Habitus Web — Task Domain Model (OOP)
// Kelas entitas domain utama yang merepresentasikan tugas dalam aplikasi.
// Mengenkapsulasi data tugas serta komputasi dinamis status overdue dan format tanggal.
// =============================================================================

// Mengimpor konfigurasi formatter tanggal lokal
import { dueDateFormatter } from './state.js';

/**
 * Kelas Model Tugas (Task Entity)
 * Merepresentasikan sebuah tugas pada metodologi Eisenhower Matrix.
 */
export class Task {
  /**
   * Konstruktor untuk membuat instance model tugas baru.
   * @param {Object} [data={}] - Objek data mentah tugas.
   */
  constructor(data = {}) {
    // ID unik tugas (UUID v4), default null jika belum disimpan
    this.id = data.id || null;

    // Judul atau ringkasan tugas yang harus dikerjakan
    this.title = data.title || '';

    // Kuadran prioritas tugas (default: 'urgentImportant' / Do First)
    this.quadrant = data.quadrant || 'urgentImportant';

    // Catatan tambahan, instruksi, atau uraian deskripsi tugas
    this.notes = data.notes || '';

    // Tanggal dan waktu tenggat penyelesaian dalam format string ISO 8601 (opsional)
    this.dueDate = data.dueDate || null;

    // Status penyelesaian tugas (dikonversi tegas menjadi boolean true/false)
    this.isCompleted = Boolean(data.isCompleted);

    // Timestamp penciptaan tugas (ISO 8601 string)
    this.createdAt = data.createdAt || new Date().toISOString();

    // Timestamp terakhir kali data tugas diubah (ISO 8601 string)
    this.updatedAt = data.updatedAt || new Date().toISOString();
  }

  /**
   * Mengevaluasi apakah tugas ini telah melewati tenggat waktu (Overdue).
   * Dihitung secara real-time setiap kali properti diakses terhadap jam saat ini.
   * @returns {boolean} True jika tugas memiliki dueDate, belum selesai, dan waktunya sudah lewat.
   */
  get isOverdue() {
    // Jika tidak memiliki tenggat waktu atau tugas sudah selesai, bukan overdue
    if (!this.dueDate || this.isCompleted) return false;

    const now = new Date(); // Waktu saat ini
    const d = new Date(this.dueDate); // Waktu batas tenggat

    // Jika format tanggal di dueDate tidak valid, kembalikan false
    if (Number.isNaN(d.getTime())) return false;

    // True jika waktu tenggat lebih lampau daripada waktu sekarang
    return d < now;
  }

  /**
   * Mengevaluasi apakah batas waktu tugas sudah mendekati (Due Soon).
   * Tenggat waktu dianggap mendekati jika berada dalam rentang 0 hingga 60 menit ke depan.
   * @returns {boolean} True jika sisa waktu berada di antara 0 hingga 60 menit.
   */
  get isDueSoon() {
    // Jika tidak ada dueDate atau sudah selesai, abaikan
    if (!this.dueDate || this.isCompleted) return false;

    const now = new Date();
    const d = new Date(this.dueDate);

    // Abaikan jika tanggal tidak valid
    if (Number.isNaN(d.getTime())) return false;

    // Menghitung selisih waktu dalam satuan menit
    const diffMin = (d - now) / 60000;

    // Mengembalikan true jika sisa menit antara 0 sampai 60 menit
    return diffMin >= 0 && diffMin <= 60;
  }

  /**
   * Menghasilkan teks representasi tanggal tenggat yang sudah diformat ramah pengguna.
   * Contoh hasil: "Nov 15, 6:00 PM".
   * @returns {string} String teks tanggal terformat lokal, atau string kosong jika tanpa dueDate.
   */
  get formattedDueDate() {
    // Jika tanpa tanggal, kembalikan string kosong
    if (!this.dueDate) return '';

    const d = new Date(this.dueDate);

    // Kembalikan format teks jika tanggal valid, atau string kosong jika corrupt
    return Number.isNaN(d.getTime()) ? '' : dueDateFormatter.format(d);
  }
}
