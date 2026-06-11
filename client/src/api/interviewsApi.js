import api from './axios.js';

// GET /interviews -> { data, pagination }
export async function listInterviews(params = {}) {
  const res = await api.get('/interviews', { params });
  return res.data;
}

// POST /interviews -> created interview
export async function createInterview(payload) {
  const res = await api.post('/interviews', payload);
  return res.data;
}

// PUT /interviews/:id -> updated interview
export async function updateInterview(id, payload) {
  const res = await api.put(`/interviews/${id}`, payload);
  return res.data;
}

// DELETE /interviews/:id -> { message }
export async function deleteInterview(id) {
  const res = await api.delete(`/interviews/${id}`);
  return res.data;
}

// PATCH /interviews/:id/result -> updated interview
export async function updateInterviewResult(id, result) {
  const res = await api.patch(`/interviews/${id}/result`, { result });
  return res.data;
}
