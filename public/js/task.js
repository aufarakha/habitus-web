// Habitus Web — Task Domain Model (OOP)

import { dueDateFormatter, isSameDay } from './state.js';

export class Task {
  constructor(data = {}) {
    this.id = data.id || null;
    this.title = data.title || '';
    this.quadrant = data.quadrant || 'urgentImportant';
    this.notes = data.notes || '';
    this.dueDate = data.dueDate || null;
    this.isCompleted = Boolean(data.isCompleted);
    this.createdAt = data.createdAt || new Date().toISOString();
    this.updatedAt = data.updatedAt || new Date().toISOString();
  }

  get isOverdue() {
    if (!this.dueDate || this.isCompleted) return false;
    const now = new Date();
    const d = new Date(this.dueDate);
    if (Number.isNaN(d.getTime())) return false;
    return d < now && !isSameDay(d, now);
  }

  get isDueSoon() {
    if (!this.dueDate || this.isCompleted) return false;
    const now = new Date();
    const d = new Date(this.dueDate);
    if (Number.isNaN(d.getTime())) return false;
    const diffMin = (d - now) / 60000;
    return diffMin >= 0 && diffMin <= 60;
  }

  get formattedDueDate() {
    if (!this.dueDate) return '';
    const d = new Date(this.dueDate);
    return Number.isNaN(d.getTime()) ? '' : dueDateFormatter.format(d);
  }
}
