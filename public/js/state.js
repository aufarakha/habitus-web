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

// Date helper functions using Standard Library methods
export function isSameDay(d1, d2) {
  return (
    d1 instanceof Date &&
    d2 instanceof Date &&
    !Number.isNaN(d1.getTime()) &&
    !Number.isNaN(d2.getTime()) &&
    d1.toDateString() === d2.toDateString()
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

const dueDateFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});

export function formatDueDate(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  return Number.isNaN(d.getTime()) ? '' : dueDateFormatter.format(d);
}

export function checkOverdue(isoString, isCompleted) {
  if (!isoString || isCompleted) return false;
  const now = new Date();
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return false;
  return d < now && !isSameDay(d, now);
}

export function checkDueSoon(isoString, isCompleted) {
  if (!isoString || isCompleted) return false;
  const now = new Date();
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return false;
  const diffMin = (d - now) / 60000;
  return diffMin >= 0 && diffMin <= 60;
}
