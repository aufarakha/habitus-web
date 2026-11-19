// =============================================================================
// Habitus Web — Klien REST API (Fetch Wrapper)
// Menghubungkan tampilan frontend dengan server backend Express & SQLite.
// =============================================================================

// Fungsi pembantu untuk mengirim request HTTP dengan format JSON
async function request(path, options = {}) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  // Jika terjadi error dari server, tampilkan pesannya
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Request failed: ${res.status}`);
  }

  return res.json();
}

// Kumpulan fungsi pemanggil endpoint REST API backend
export const api = {
  getBootstrap: () => request('/api/bootstrap'),
  createTask: (data) => request('/api/tasks', { method: 'POST', body: JSON.stringify(data) }),
  updateTask: (id, data) => request(`/api/tasks/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  toggleTask: (id) => request(`/api/tasks/${id}/toggle`, { method: 'PATCH' }),
  moveTask: (id, quadrant) => request(`/api/tasks/${id}/move`, { method: 'PATCH', body: JSON.stringify({ quadrant }) }),
  deleteTask: (id) => request(`/api/tasks/${id}`, { method: 'DELETE' }),
  clearCompleted: () => request('/api/tasks/clear-completed', { method: 'POST' }),
  clearAllData: () => request('/api/tasks/clear-all', { method: 'POST' }),
  savePreference: (key, value) => request('/api/preferences', { method: 'PUT', body: JSON.stringify({ key, value }) }),
};
