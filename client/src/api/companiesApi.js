import api from './axios.js';

// GET /companies -> { data, pagination }
export async function listCompanies(params = {}) {
  const res = await api.get('/companies', { params });
  return res.data;
}

// GET /companies/:id -> company object
export async function getCompany(id) {
  const res = await api.get(`/companies/${id}`);
  return res.data;
}

// POST /companies -> created company
export async function createCompany(payload) {
  const res = await api.post('/companies', payload);
  return res.data;
}

// PUT /companies/:id -> updated company
export async function updateCompany(id, payload) {
  const res = await api.put(`/companies/${id}`, payload);
  return res.data;
}

// DELETE /companies/:id -> { message }
export async function deleteCompany(id) {
  const res = await api.delete(`/companies/${id}`);
  return res.data;
}
