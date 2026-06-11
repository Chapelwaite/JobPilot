import api from './axios.js';

// GET /analytics/dashboard
export async function getDashboard() {
  const res = await api.get('/analytics/dashboard');
  return res.data;
}

// GET /analytics/charts
export async function getCharts() {
  const res = await api.get('/analytics/charts');
  return res.data;
}

// GET /analytics/insights
export async function getInsights() {
  const res = await api.get('/analytics/insights');
  return res.data;
}
