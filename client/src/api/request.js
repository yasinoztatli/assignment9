const API_BASE = (
  import.meta.env.VITE_API_URL || 'http://localhost:3000'
).replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message, status, details = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = Array.isArray(details) ? details : [];
  }
}

export async function request(path, options = {}) {
  const { method = 'GET', body, signal, withMeta = false } = options;

  const headers = {};
  const fetchOptions = {
    method,
    headers,
    signal,
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    fetchOptions.body = JSON.stringify(body);
  }

  const response = await fetch(`${API_BASE}${path}`, fetchOptions);

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    let details = [];

    try {
      const errorData = await response.json();
      if (errorData?.error) {
        message = errorData.error;
      }
      if (Array.isArray(errorData?.details)) {
        details = errorData.details;
      }
    } catch {
      // Response body was not valid JSON
    }

    throw new ApiError(message, response.status, details);
  }

  if (response.status === 204) {
    return withMeta
      ? { data: null, headers: response.headers, status: response.status }
      : null;
  }

  const data = await response.json();

  if (withMeta) {
    return {
      data,
      headers: response.headers,
      status: response.status,
    };
  }

  return data;
}