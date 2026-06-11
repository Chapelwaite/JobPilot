import api from './axios.js';

// GET /applications -> { data, pagination }
export async function listApplications(params = {}) {
  const res = await api.get('/applications', { params });
  return res.data;
}

// GET /applications/:id -> application object (with relations)
export async function getApplication(id) {
  const res = await api.get(`/applications/${id}`);
  return res.data;
}

// POST /applications -> created application
export async function createApplication(payload) {
  const res = await api.post('/applications', payload);
  return res.data;
}

// PUT /applications/:id -> updated application
export async function updateApplication(id, payload) {
  const res = await api.put(`/applications/${id}`, payload);
  return res.data;
}

// DELETE /applications/:id -> { message }
export async function deleteApplication(id) {
  const res = await api.delete(`/applications/${id}`);
  return res.data;
}

// PATCH /applications/:id/status -> updated application
export async function updateApplicationStatus(id, status) {
  const res = await api.patch(`/applications/${id}/status`, { status });
  return res.data;
}
