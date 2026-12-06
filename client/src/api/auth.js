import { request } from './request.js';

export function registerUser({ email, password }) {
  return request('/api/auth/register', {
    method: 'POST',
    body: { email, password },
    auth: false,
  });
}

export function loginUser({ email, password }) {
  return request('/api/auth/login', {
    method: 'POST',
    body: { email, password },
    auth: false,
  });
}

export function getCurrentUser({ signal } = {}) {
  return request('/api/me', { signal });
}