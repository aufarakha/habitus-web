// Habitus Web — State & Constants

// Fixed Eisenhower Matrix Quadrants (1:1 with Flutter version)
export const QUADRANTS = [
  { key: 'urgentImportant', name: 'Do First', subtitle: 'Urgent & Important', color: '#FF4757' },
  { key: 'notUrgentImportant', name: 'Schedule', subtitle: 'Not Urgent & Important', color: '#2ED573' },
  { key: 'urgentNotImportant', name: 'Delegate', subtitle: 'Urgent & Not Important', color: '#FFA726' },
  { key: 'notUrgentNotImportant', name: 'Eliminate', subtitle: 'Not Urgent & Not Important', color: '#747D8C' },
];

export const QUADRANT_NAMES = {
  urgentImportant: 'Do First',
  notUrgentImportant: 'Schedule',
  urgentNotImportant: 'Delegate',
  notUrgentNotImportant: 'Eliminate',
};

export const NEXT_QUADRANT = {
  urgentImportant: 'notUrgentImportant',
  notUrgentImportant: 'urgentNotImportant',
  urgentNotImportant: 'notUrgentNotImportant',
  notUrgentNotImportant: 'urgentImportant',
};

// Application State
export const state = {
  tasks: [],
  events: [],
  theme: 'dark',
  showCompleted: false,
  viewMode: 'card', // 'card' or 'list'
  dateFilter: 'all', // 'all', 'daily', 'weekly', 'monthly'
  activeQuadrant: 'all',
  isFocusMode: false,
  undoTask: null,
  undoTimer: null,
};

// Date helper functions
export function isSameDay(d1, d2) {
  if (!d1 || !d2) return false;
  return (
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate()
  );
}

export function isSameWeek(d1, d2) {
  if (!d1 || !d2) return false;
  const startOfWeek = new Date(d2);
  startOfWeek.setDate(d2.getDate() - d2.getDay());
  startOfWeek.setHours(0, 0, 0, 0);

  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 7);

  return d1 >= startOfWeek && d1 < endOfWeek;
}

export function isSameMonth(d1, d2) {
  if (!d1 || !d2) return false;
  return (
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth()
  );
}

export function formatDueDate(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (isNaN(d.getTime())) return '';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  let hours = d.getHours();
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  return `${months[d.getMonth()]} ${d.getDate()}, ${hours}:${minutes} ${ampm}`;
}

export function checkOverdue(isoString, isCompleted) {
  if (!isoString || isCompleted) return false;
  const now = new Date();
  const d = new Date(isoString);
  if (isNaN(d.getTime())) return false;
  return d < now && !isSameDay(d, now);
}

export function checkDueSoon(isoString, isCompleted) {
  if (!isoString || isCompleted) return false;
  const now = new Date();
  const d = new Date(isoString);
  if (isNaN(d.getTime())) return false;
  const diffMin = (d - now) / 60000;
  return diffMin >= 0 && diffMin <= 60;
}
