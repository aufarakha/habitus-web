// =============================================================================
// Habitus Web — Konstanta & Utilitas State (Constants & Helpers)
// Menyediakan konfigurasi tetap kuadran Eisenhower, kamus penamaan,
// state machine siklus perpindahan kuadran, serta fungsi komparasi tanggal.
// =============================================================================

// Mengimpor instance singleton TaskStore
import { store } from './store.js';

// -----------------------------------------------------------------------------
// Definisi 4 Kuadran Matriks Eisenhower (Identik 1:1 dengan versi Flutter)
// -----------------------------------------------------------------------------
export const QUADRANTS = [
  // Kuadran 1: Mendesak & Penting (Do First) — Warna Merah Karang
  { key: 'urgentImportant', name: 'Do First', subtitle: 'Urgent & Important', color: '#FF4757' },

  // Kuadran 2: Tidak Mendesak & Penting (Schedule) — Warna Hijau Mint
  { key: 'notUrgentImportant', name: 'Schedule', subtitle: 'Not Urgent & Important', color: '#2ED573' },

  // Kuadran 3: Mendesak & Tidak Penting (Delegate) — Warna Oranye Cerah
  { key: 'urgentNotImportant', name: 'Delegate', subtitle: 'Urgent & Not Important', color: '#FFA726' },

  // Kuadran 4: Tidak Mendesak & Tidak Penting (Eliminate) — Warna Abu-Abu Slate
  { key: 'notUrgentNotImportant', name: 'Eliminate', subtitle: 'Not Urgent & Not Important', color: '#747D8C' },
];

// -----------------------------------------------------------------------------
// Kamus Nama Tampilan Kuadran
// -----------------------------------------------------------------------------
// Memetakan key teknis kuadran ke label teks yang tampil di antarmuka pengguna
export const QUADRANT_NAMES = {
  urgentImportant: 'Do First',
  notUrgentImportant: 'Schedule',
  urgentNotImportant: 'Delegate',
  notUrgentNotImportant: 'Eliminate',
};

// -----------------------------------------------------------------------------
// State Machine Perpindahan Kuadran (Circular Transition)
// -----------------------------------------------------------------------------
// Menentukan kuadran berikutnya saat tombol 'Move' ditekan pada kartu tugas
export const NEXT_QUADRANT = {
  urgentImportant: 'notUrgentImportant', // Q1 pindah ke Q2
  notUrgentImportant: 'urgentNotImportant', // Q2 pindah ke Q3
  urgentNotImportant: 'notUrgentNotImportant', // Q3 pindah ke Q4
  notUrgentNotImportant: 'urgentImportant', // Q4 kembali ke Q1
};

// Menyediakan alias 'state' yang merujuk langsung ke singleton 'store'
export const state = store;

// -----------------------------------------------------------------------------
// Fungsi Helper Perbandingan Tanggal & Waktu (Standard Library)
// -----------------------------------------------------------------------------

/**
 * Mengevaluasi apakah dua objek Date merujuk pada hari kalender yang sama.
 * @param {Date} d1 - Tanggal pertama yang dibandingkan.
 * @param {Date} d2 - Tanggal kedua yang dibandingkan.
 * @returns {boolean} True jika tanggal, bulan, dan tahun sama.
 */
export function isSameDay(d1, d2) {
  return (
    d1 instanceof Date &&
    d2 instanceof Date &&
    !Number.isNaN(d1.getTime()) &&
    !Number.isNaN(d2.getTime()) &&
    d1.toDateString() === d2.toDateString()
  );
}

/**
 * Mengevaluasi apakah tanggal d1 berada dalam minggu kalender yang sama dengan d2.
 * Awal minggu dihitung dari hari Minggu pukul 00:00:00 hingga Sabtu 23:59:59.
 * @param {Date} d1 - Tanggal yang diperiksa.
 * @param {Date} d2 - Tanggal acuan (biasanya waktu sekarang).
 * @returns {boolean} True jika d1 berada dalam rentang minggu d2.
 */
export function isSameWeek(d1, d2) {
  if (!d1 || !d2) return false;

  // Mencari awal minggu (hari Minggu pukul 00:00:00)
  const startOfWeek = new Date(d2);
  startOfWeek.setDate(d2.getDate() - d2.getDay());
  startOfWeek.setHours(0, 0, 0, 0);

  // Menentukan akhir minggu (+7 hari)
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 7);

  // True jika d1 berada di antara startOfWeek dan endOfWeek
  return d1 >= startOfWeek && d1 < endOfWeek;
}

/**
 * Mengevaluasi apakah tanggal d1 berada pada bulan dan tahun yang sama dengan d2.
 * @param {Date} d1 - Tanggal yang diperiksa.
 * @param {Date} d2 - Tanggal acuan.
 * @returns {boolean} True jika tahun dan indeks bulan identik.
 */
export function isSameMonth(d1, d2) {
  if (!d1 || !d2) return false;
  return (
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth()
  );
}

// -----------------------------------------------------------------------------
// Formatter Tanggal Internasionalisasi (Intl)
// -----------------------------------------------------------------------------
// Dikonfigurasi untuk format ringkas: nama bulan singkat, tanggal, jam, menit, dan format 12 jam (AM/PM)
export const dueDateFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short', // Contoh: "Nov"
  day: 'numeric', // Contoh: "15"
  hour: 'numeric', // Contoh: "6"
  minute: '2-digit', // Contoh: "30"
  hour12: true, // Format 12-hour dengan penanda AM/PM
});

/**
 * Memformat string tanggal ISO menjadi representasi teks lokal.
 * @param {string|null} isoString - String tanggal ISO 8601.
 * @returns {string} String tanggal terformat atau string kosong jika invalid.
 */
export function formatDueDate(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  return Number.isNaN(d.getTime()) ? '' : dueDateFormatter.format(d);
}

/**
 * Helper komparasi evaluasi status overdue (versi helper mandiri).
 * @param {string|null} isoString - Tanggal tenggat waktu.
 * @param {boolean} isCompleted - Status penyelesaian tugas.
 * @returns {boolean} True jika overdue.
 */
export function checkOverdue(isoString, isCompleted) {
  if (!isoString || isCompleted) return false;
  const now = new Date();
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return false;
  return d < now && !isSameDay(d, now);
}

/**
 * Helper komparasi evaluasi status due soon (dalam rentang 60 menit).
 * @param {string|null} isoString - Tanggal tenggat waktu.
 * @param {boolean} isCompleted - Status penyelesaian tugas.
 * @returns {boolean} True jika deadline dalam 60 menit ke depan.
 */
export function checkDueSoon(isoString, isCompleted) {
  if (!isoString || isCompleted) return false;
  const now = new Date();
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return false;
  const diffMin = (d - now) / 60000;
  return diffMin >= 0 && diffMin <= 60;
}
