// Habitus Web — TaskStore State Management (OOP)

import { Task } from './task.js';
import { isSameDay, isSameWeek, isSameMonth } from './state.js';

export class TaskStore {
  constructor() {
    this.tasks = [];
    this.events = [];
    this.theme = 'dark';
    this.showCompleted = false;
    this.viewMode = 'card';
    this.dateFilter = 'all';
    this.activeQuadrant = 'all';
    this.isFocusMode = false;
    this.undoTask = null;
    this.undoTimer = null;
  }

  setTasks(rawTasks = []) {
    this.tasks = rawTasks.map((t) => (t instanceof Task ? t : new Task(t)));
  }

  setEvents(events = []) {
    this.events = events || [];
  }

  findTask(id) {
    return this.tasks.find((t) => t.id === id);
  }

  upsertTask(taskData) {
    const task = taskData instanceof Task ? taskData : new Task(taskData);
    const idx = this.tasks.findIndex((t) => t.id === task.id);
    if (idx !== -1) {
      this.tasks[idx] = task;
    } else {
      this.tasks.unshift(task);
    }
    return task;
  }

  removeTask(id) {
    const target = this.findTask(id);
    this.tasks = this.tasks.filter((t) => t.id !== id);
    this.events = this.events.filter((e) => e.taskId !== id);
    return target;
  }

  getFilteredTasks() {
    let result = this.tasks;

    if (!this.showCompleted) {
      result = result.filter((t) => !t.isCompleted);
    }

    if (this.activeQuadrant !== 'all') {
      result = result.filter((t) => t.quadrant === this.activeQuadrant);
    }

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

  getStats() {
    const openTasks = this.tasks.filter((t) => !t.isCompleted);
    const overdueTasks = openTasks.filter((t) => t.isOverdue);
    const now = new Date();
    const taskIds = new Set(this.tasks.map((t) => t.id));

    // Active tasks completed today
    const completedTasksToday = this.tasks.filter((t) => {
      if (!t.isCompleted || !t.updatedAt) return false;
      const d = new Date(t.updatedAt);
      return !Number.isNaN(d.getTime()) && isSameDay(d, now);
    }).length;

    // Cleared/archived events completed today
    const clearedEventsToday = this.events.filter((e) => {
      if (taskIds.has(e.taskId) || !e.completedAt) return false;
      const d = new Date(e.completedAt);
      return !Number.isNaN(d.getTime()) && isSameDay(d, now);
    }).length;

    return {
      openCount: openTasks.length,
      doneTodayCount: completedTasksToday + clearedEventsToday,
      overdueCount: overdueTasks.length,
      q1Count: openTasks.filter((t) => t.quadrant === 'urgentImportant').length,
      q2Count: openTasks.filter((t) => t.quadrant === 'notUrgentImportant').length,
      q3Count: openTasks.filter((t) => t.quadrant === 'urgentNotImportant').length,
      q4Count: openTasks.filter((t) => t.quadrant === 'notUrgentNotImportant').length,
    };
  }
}

export const store = new TaskStore();
