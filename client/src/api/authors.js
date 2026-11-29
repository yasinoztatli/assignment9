import { request } from './request.js';

export function getAuthors({ signal } = {}) {
  return request('/api/authors', { signal });
}

export function getAuthor(id, { signal } = {}) {
  return request(`/api/authors/${encodeURIComponent(id)}`, { signal });
}

export function createAuthor(authorData) {
  return request('/api/authors', {
    method: 'POST',
    body: authorData,
  });
}

export function updateAuthor(id, patchData) {
  return request(`/api/authors/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: patchData,
  });
}

export function deleteAuthor(id) {
  return request(`/api/authors/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}