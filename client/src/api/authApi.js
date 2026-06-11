import api from './axios.js';

// POST /auth/register -> { token, user }
export async function register(payload) {
  const res = await api.post('/auth/register', payload);
  return res.data;
}

// POST /auth/login -> { token, user }
export async function login(payload) {
  const res = await api.post('/auth/login', payload);
  return res.data;
}

// GET /auth/me -> { user }
export async function getMe() {
  const res = await api.get('/auth/me');
  return res.data;
}

// PUT /user/profile -> updated user object
export async function updateProfile(payload) {
  const res = await api.put('/user/profile', payload);
  return res.data;
}

// PUT /user/password -> { message }
export async function updatePassword(payload) {
  const res = await api.put('/user/password', payload);
  return res.data;
}
