import { loadSession } from '../auth/storage.js';

// Empty in dev: the Vite proxy forwards /api to the server.
const API_URL = import.meta.env.VITE_API_URL ?? '';

let onUnauthorized = () => {};

// AuthContext registers this, so a 401 anywhere signs the user out.
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

async function request(method, path, body) {
  const token = loadSession()?.token;
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    // A wrong password on the login form is a normal 401, not an expired session.
    if (response.status === 401 && path !== '/api/auth/login') onUnauthorized();
    const error = new Error(payload?.error?.message ?? `Request failed (${response.status})`);
    error.status = response.status; // pages use this to tell "not found" from other failures
    throw error;
  }
  return payload;
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body ?? {}),
  put: (path, body) => request('PUT', path, body),
};
