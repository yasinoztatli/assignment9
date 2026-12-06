import { request, requestWithResponse } from './request.js';

export async function getBooks(params = {}, { signal } = {}) {
  const search = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value));
    }
  }

  const qs = search.toString();
  const path = qs ? `/api/books?${qs}` : '/api/books';
  const { data, response } = await requestWithResponse(path, { signal });

  const headerTotal = response.headers.get('X-Total-Count');
  const totalCount =
    headerTotal !== null ? Number(headerTotal) : Array.isArray(data) ? data.length : 0;

  return {
    books: Array.isArray(data) ? data : [],
    totalCount,
  };
}

export function createBook(payload) {
  return request('/api/books', {
    method: 'POST',
    body: payload,
  });
}

export function replaceBook(id, payload) {
  return request(`/api/books/${id}`, {
    method: 'PUT',
    body: payload,
  });
}

export function updateBook(id, patch) {
  return request(`/api/books/${id}`, {
    method: 'PATCH',
    body: patch,
  });
}

export function deleteBook(id) {
  return request(`/api/books/${id}`, {
    method: 'DELETE',
  });
}

export function getStats({ signal } = {}) {
  return request('/api/stats', { signal });
}