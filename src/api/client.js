const TOKEN_KEY = 'sales_auth_token';
const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

async function request(endpoint, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : null;

  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }

  return data;
}

function buildSalesQuery(params) {
  if (!params) return '';
  const normalized = typeof params === 'string' ? { date: params } : params;
  const search = new URLSearchParams();

  Object.entries(normalized).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '' || value === false) return;
    if ((key === 'status' || key === 'unit') && value === 'all') return;
    search.set(key, String(value));
  });

  const query = search.toString();
  return query ? `?${query}` : '';
}

export const api = {
  register: (email, password) =>
    request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  login: (email, password) =>
    request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  demoLogin: () =>
    request('/api/auth/demo', {
      method: 'POST',
    }),
  me: () => request('/api/auth/me'),

  getSales: (params) => request(`/api/sales${buildSalesQuery(params)}`),
  createSale: (payload) =>
    request('/api/sales', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateSale: (id, payload) =>
    request(`/api/sales/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteSale: (id) =>
    request(`/api/sales/${id}`, {
      method: 'DELETE',
    }),
};