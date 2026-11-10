// Habitus Web — Backend API Client

async function request(path, options = {}) {
  try {
    const res = await fetch(path, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Request failed with status ${res.status}`);
    }
    return await res.json();
  } catch (err) {
    console.error(`API Error [${options.method || 'GET'} ${path}]:`, err);
    throw err;
  }
}

export const api = {
  getBootstrap: () => request('/api/bootstrap'),

  createTask: (data) =>
    request('/api/tasks', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateTask: (id, data) =>
    request(`/api/tasks/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  toggleTask: (id) =>
    request(`/api/tasks/${id}/toggle`, {
      method: 'PATCH',
    }),

  moveTask: (id, quadrant) =>
    request(`/api/tasks/${id}/move`, {
      method: 'PATCH',
      body: JSON.stringify({ quadrant }),
    }),

  deleteTask: (id) =>
    request(`/api/tasks/${id}`, {
      method: 'DELETE',
    }),

  clearCompleted: () =>
    request('/api/tasks/clear-completed', {
      method: 'POST',
    }),

  savePreference: (key, value) =>
    request('/api/preferences', {
      method: 'PUT',
      body: JSON.stringify({ key, value }),
    }),

  importBackup: (data) =>
    request('/api/backup/import', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  clearAllData: () =>
    request('/api/backup/clear-all', {
      method: 'POST',
    }),
};
