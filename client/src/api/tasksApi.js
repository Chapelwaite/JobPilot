import api from './axios.js';

// GET /tasks -> { data, pagination }
export async function listTasks(params = {}) {
  const res = await api.get('/tasks', { params });
  return res.data;
}

// POST /tasks -> created task
export async function createTask(payload) {
  const res = await api.post('/tasks', payload);
  return res.data;
}

// PUT /tasks/:id -> updated task
export async function updateTask(id, payload) {
  const res = await api.put(`/tasks/${id}`, payload);
  return res.data;
}

// DELETE /tasks/:id -> { message }
export async function deleteTask(id) {
  const res = await api.delete(`/tasks/${id}`);
  return res.data;
}

// PATCH /tasks/:id/complete -> updated task. Body { isCompleted } optional (default toggle to true).
export async function toggleTask(id, isCompleted) {
  const body = typeof isCompleted === 'boolean' ? { isCompleted } : {};
  const res = await api.patch(`/tasks/${id}/complete`, body);
  return res.data;
}
