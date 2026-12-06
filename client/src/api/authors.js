import { request } from './request.js';

export function getAuthors({ signal } = {}) {
  return request('/api/authors', { signal });
}

export function createAuthor(payload) {
  return request('/api/authors', {
    method: 'POST',
    body: payload,
  });
}

export function updateAuthor(id, payload) {
  return request(`/api/authors/${id}`, {
    method: 'PATCH',
    body: payload,
  });
}

export function deleteAuthor(id) {
  return request(`/api/authors/${id}`, {
    method: 'DELETE',
  });
}