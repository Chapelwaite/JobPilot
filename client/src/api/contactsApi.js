import api from './axios.js';

// GET /contacts -> { data, pagination }
export async function listContacts(params = {}) {
  const res = await api.get('/contacts', { params });
  return res.data;
}

// POST /contacts -> created contact
export async function createContact(payload) {
  const res = await api.post('/contacts', payload);
  return res.data;
}

// PUT /contacts/:id -> updated contact
export async function updateContact(id, payload) {
  const res = await api.put(`/contacts/${id}`, payload);
  return res.data;
}

// DELETE /contacts/:id -> { message }
export async function deleteContact(id) {
  const res = await api.delete(`/contacts/${id}`);
  return res.data;
}
