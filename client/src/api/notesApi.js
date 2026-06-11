import api from './axios.js';

// GET /notes -> { data, pagination }
export async function listNotes(params = {}) {
  const res = await api.get('/notes', { params });
  return res.data;
}

// POST /notes -> created note
export async function createNote(payload) {
  const res = await api.post('/notes', payload);
  return res.data;
}

// PUT /notes/:id -> updated note
export async function updateNote(id, payload) {
  const res = await api.put(`/notes/${id}`, payload);
  return res.data;
}

// DELETE /notes/:id -> { message }
export async function deleteNote(id) {
  const res = await api.delete(`/notes/${id}`);
  return res.data;
}
