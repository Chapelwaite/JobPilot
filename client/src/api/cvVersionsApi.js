import api from './axios.js';

// GET /cv-versions -> { data, pagination }
export async function listCVVersions() {
  const res = await api.get('/cv-versions');
  return res.data;
}

// POST /cv-versions -> created CV version
export async function createCVVersion(payload) {
  const res = await api.post('/cv-versions', payload);
  return res.data;
}

// PUT /cv-versions/:id -> updated CV version
export async function updateCVVersion(id, payload) {
  const res = await api.put(`/cv-versions/${id}`, payload);
  return res.data;
}

// DELETE /cv-versions/:id -> { message }
export async function deleteCVVersion(id) {
  const res = await api.delete(`/cv-versions/${id}`);
  return res.data;
}

// PATCH /cv-versions/:id/default -> updated CV version
export async function setDefaultCVVersion(id) {
  const res = await api.patch(`/cv-versions/${id}/default`);
  return res.data;
}
