import { useEffect, useState } from 'react';

const GENRES = [
  'fiction',
  'non-fiction',
  'science',
  'history',
  'fantasy',
  'other',
];

const INITIAL_STATE = {
  title: '',
  author: '',
  year: '',
  genre: 'other',
  read: false,
  rating: '',
  tagsInput: '',
};

export default function BookForm({
  authors,
  editingBook,
  onSubmit,
  onCancelEdit,
}) {
  const [form, setForm] = useState(INITIAL_STATE);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    setError(null);
    if (editingBook) {
      setForm({
        title: editingBook.title ?? '',
        author: editingBook.author?.id ?? '',
        year: editingBook.year !== undefined ? String(editingBook.year) : '',
        genre: editingBook.genre ?? 'other',
        read: Boolean(editingBook.read),
        rating:
          editingBook.rating !== null && editingBook.rating !== undefined
            ? String(editingBook.rating)
            : '',
        tagsInput: Array.isArray(editingBook.tags)
          ? editingBook.tags.join(', ')
          : '',
      });
    } else {
      setForm(INITIAL_STATE);
    }
  }, [editingBook]);

  function handleChange(event) {
    const { name, value, type, checked } = event.target;

    setForm((prev) => {
      if (type === 'checkbox') {
        return {
          ...prev,
          [name]: checked,
          rating: name === 'read' && !checked ? '' : prev.rating,
        };
      }
      return { ...prev, [name]: value };
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    const parsedTags = form.tagsInput
      .split(',')
      .map((tag) => tag.trim())
      .filter((tag) => tag.length > 0);

    const payload = {
      title: form.title.trim(),
      author: form.author,
      year: form.year.trim() === '' ? undefined : Number(form.year),
      genre: form.genre,
      read: form.read,
      rating: form.rating === '' ? null : Number(form.rating),
      tags: parsedTags,
    };

    try {
      await onSubmit(payload);
      if (!editingBook) {
        setForm(INITIAL_STATE);
      }
    } catch (err) {
      setError({
        message: err.message || 'Failed to save book',
        details: Array.isArray(err.details) ? err.details : [],
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="panel book-form-panel">
      <h2>{editingBook ? 'Edit Book' : 'Add a New Book'}</h2>

      <form className="book-form" onSubmit={handleSubmit} noValidate>
        <div className="form-grid">
          <label>
            Title *
            <input
              type="text"
              name="title"
              value={form.title}
              onChange={handleChange}
              placeholder="e.g. Dune"
              disabled={submitting}
            />
          </label>

          <label>
            Author *
            <select
              name="author"
              value={form.author}
              onChange={handleChange}
              disabled={submitting}
            >
              <option value="">-- Select an author --</option>
              {authors.map((author) => (
                <option key={author.id} value={author.id}>
                  {author.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            Year *
            <input
              type="number"
              name="year"
              value={form.year}
              onChange={handleChange}
              placeholder="e.g. 1965"
              disabled={submitting}
            />
          </label>

          <label>
            Genre
            <select
              name="genre"
              value={form.genre}
              onChange={handleChange}
              disabled={submitting}
            >
              {GENRES.map((genre) => (
                <option key={genre} value={genre}>
                  {genre}
                </option>
              ))}
            </select>
          </label>

          <label className="checkbox-label">
            <input
              type="checkbox"
              name="read"
              checked={form.read}
              onChange={handleChange}
              disabled={submitting}
            />
            Already read
          </label>

          <label>
            Rating (1–5)
            <select
              name="rating"
              value={form.rating}
              onChange={handleChange}
              disabled={submitting || !form.read}
            >
              <option value="">No rating</option>
              {[1, 2, 3, 4, 5].map((value) => (
                <option key={value} value={String(value)}>
                  {value} / 5
                </option>
              ))}
            </select>
          </label>

          <label className="full-width">
            Tags (comma-separated, max 5)
            <input
              type="text"
              name="tagsInput"
              value={form.tagsInput}
              onChange={handleChange}
              placeholder="e.g. classic, sci-fi, desert"
              disabled={submitting}
            />
          </label>
        </div>

        {error && (
          <div className="error-box" role="alert">
            <p>{error.message}</p>
            {error.details.length > 0 && (
              <ul className="error-details">
                {error.details.map((detail, index) => (
                  <li key={index}>{detail}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="form-actions">
          <button type="submit" disabled={submitting}>
            {submitting
              ? editingBook
                ? 'Saving...'
                : 'Adding...'
              : editingBook
                ? 'Save Changes'
                : 'Add Book'}
          </button>

          {editingBook && (
            <button
              type="button"
              className="btn-secondary"
              onClick={onCancelEdit}
              disabled={submitting}
            >
              Cancel
            </button>
          )}
        </div>
      </form>
    </section>
  );
}