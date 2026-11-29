import { request } from './request.js';

export async function getBooks(params = {}, { signal } = {}) {
  const searchParams = new URLSearchParams();

  const keys = [
    'q',
    'genre',
    'read',
    'author',
    'tag',
    'sort',
    'order',
    'page',
    'limit',
  ];

  for (const key of keys) {
    const rawValue = params[key];
    if (rawValue === undefined || rawValue === null) continue;

    const value =
      typeof rawValue === 'string' ? rawValue.trim() : String(rawValue);
    if (value === '') continue;

    searchParams.set(key, value);
  }

  const queryString = searchParams.toString();
  const path = queryString ? `/api/books?${queryString}` : '/api/books';

  const { data, headers } = await request(path, { signal, withMeta: true });
  const headerTotal = headers.get('X-Total-Count');
  const totalCount =
    headerTotal !== null ? Number(headerTotal) : data.length;

  return {
    books: data,
    totalCount,
  };
}

export function getBook(id, { signal } = {}) {
  return request(`/api/books/${encodeURIComponent(id)}`, { signal });
}

export function createBook(bookData) {
  return request('/api/books', {
    method: 'POST',
    body: bookData,
  });
}

export function replaceBook(id, bookData) {
  return request(`/api/books/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: bookData,
  });
}

export function updateBook(id, patchData) {
  return request(`/api/books/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: patchData,
  });
}

export function deleteBook(id) {
  return request(`/api/books/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function getStats({ signal } = {}) {
  return request('/api/stats', { signal });
}