const BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000';

export function getToken() {
  return localStorage.getItem('token');
}

export function setToken(token) {
  if (token) localStorage.setItem('token', token);
  else localStorage.removeItem('token');
}

async function request(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${BASE}${path}`, { ...options, headers });
  if (res.status === 204) return null;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(body?.error?.message || 'Ошибка запроса');
    err.code = body?.error?.code;
    err.fields = body?.error?.fields;
    err.status = res.status;
    throw err;
  }
  return body;
}

export const api = {
  register: (data) => request('/api/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  login: (data) => request('/api/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  rooms: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request(`/api/rooms${q ? `?${q}` : ''}`);
  },
  room: (id) => request(`/api/rooms/${id}`),
  createRoom: (data) => request('/api/rooms', { method: 'POST', body: JSON.stringify(data) }),
  updateRoom: (id, data) => request(`/api/rooms/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteRoom: (id) => request(`/api/rooms/${id}`, { method: 'DELETE' }),
  bookings: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request(`/api/bookings${q ? `?${q}` : ''}`);
  },
  createBooking: (data) => request('/api/bookings', { method: 'POST', body: JSON.stringify(data) }),
  cancelBooking: (id) => request(`/api/bookings/${id}`, { method: 'DELETE' }),
};
