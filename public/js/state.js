// =============================================================================
// Habitus Web — Konstanta Kuadran & Fungsi Helper Tanggal
// Berisi daftar 4 kuadran Eisenhower serta fungsi pembanding waktu.
// =============================================================================

// 1. Konfigurasi 4 Kuadran Matriks Eisenhower
export const QUADRANTS = [
  { key: 'urgentImportant', name: 'Do First', subtitle: 'Urgent & Important', color: '#FF4757' },
  { key: 'notUrgentImportant', name: 'Schedule', subtitle: 'Not Urgent & Important', color: '#2ED573' },
  { key: 'urgentNotImportant', name: 'Delegate', subtitle: 'Urgent & Not Important', color: '#FFA726' },
  { key: 'notUrgentNotImportant', name: 'Eliminate', subtitle: 'Not Urgent & Not Important', color: '#747D8C' },
];

// 2. Kamus Nama Kuadran untuk Tampilan UI
export const QUADRANT_NAMES = {
  urgentImportant: 'Do First',
  notUrgentImportant: 'Schedule',
  urgentNotImportant: 'Delegate',
  notUrgentNotImportant: 'Eliminate',
};

// 3. Urutan Perpindahan Kuadran Berikutnya (Siklus Q1 -> Q2 -> Q3 -> Q4 -> Q1)
export const NEXT_QUADRANT = {
  urgentImportant: 'notUrgentImportant',
  notUrgentImportant: 'urgentNotImportant',
  urgentNotImportant: 'notUrgentNotImportant',
  notUrgentNotImportant: 'urgentImportant',
};

// 4. Formatter Tanggal Standar (Contoh: "Nov 15, 6:00 PM")
export const dueDateFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});

// 5. Mengecek apakah dua tanggal berada di hari yang sama
export function isSameDay(d1, d2) {
  return d1 instanceof Date && d2 instanceof Date && !Number.isNaN(d1.getTime()) && d1.toDateString() === d2.toDateString();
}

// 6. Mengecek apakah tanggal d1 berada di minggu yang sama dengan d2
export function isSameWeek(d1, d2) {
  if (!d1 || !d2) return false;
  const start = new Date(d2);
  start.setDate(d2.getDate() - d2.getDay()); // Hari Minggu pukul 00:00
  start.setHours(0, 0, 0, 0);

  const end = new Date(start);
  end.setDate(start.getDate() + 7);
  return d1 >= start && d1 < end;
}

// 7. Mengecek apakah tanggal d1 berada di bulan dan tahun yang sama dengan d2
export function isSameMonth(d1, d2) {
  if (!d1 || !d2) return false;
  return d1.getFullYear() === d2.getFullYear() && d1.getMonth() === d2.getMonth();
}
