const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(
  /\/$/,
  ''
);

const TOKEN_STORAGE_KEY = 'readinglist_token';

let unauthorizedHandler = null;

export function getStoredToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token) {
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
}

export function clearStoredToken() {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
}

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export async function requestWithResponse(path, options = {}) {
  const {
    method = 'GET',
    body,
    signal,
    auth = true,
    headers: customHeaders = {},
  } = options;

  const headers = { ...customHeaders };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (auth) {
    const token = getStoredToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal,
  });

  if (response.status === 204) {
    return { data: null, response };
  }

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    if (response.status === 401 && auth && typeof unauthorizedHandler === 'function') {
      unauthorizedHandler();
    }

    const err = new Error(data?.error || `Request failed (${response.status})`);
    err.status = response.status;
    err.details = Array.isArray(data?.details) ? data.details : [];
    throw err;
  }

  return { data, response };
}

export async function request(path, options = {}) {
  const { data } = await requestWithResponse(path, options);
  return data;
}