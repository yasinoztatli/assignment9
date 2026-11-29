import { useState } from 'react';

export default function AuthorsPanel({ authors, onAddAuthor, onDeleteAuthor }) {
  const [name, setName] = useState('');
  const [born, setBorn] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    const payload = { name: name.trim() };
    if (born.trim() !== '') {
      payload.born = Number(born);
    }

    try {
      await onAddAuthor(payload);
      setName('');
      setBorn('');
    } catch (err) {
      setError({
        message: err.message || 'Failed to add author',
        details: Array.isArray(err.details) ? err.details : [],
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(author) {
    setError(null);
    setDeletingId(author.id);

    try {
      await onDeleteAuthor(author.id);
    } catch (err) {
      setError({
        message: err.message || 'Failed to delete author',
        details: Array.isArray(err.details) ? err.details : [],
      });
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="panel authors-panel">
      <h2>Authors ({authors.length})</h2>

      <form className="author-form" onSubmit={handleSubmit}>
        <div className="author-form-fields">
          <label>
            Name *
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Isaac Asimov"
              disabled={submitting}
            />
          </label>

          <label>
            Born (optional)
            <input
              type="number"
              value={born}
              onChange={(e) => setBorn(e.target.value)}
              placeholder="e.g. 1920"
              disabled={submitting}
            />
          </label>

          <button type="submit" disabled={submitting}>
            {submitting ? 'Adding...' : 'Add Author'}
          </button>
        </div>
      </form>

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

      {authors.length === 0 ? (
        <p className="empty-text">No authors yet. Add one above.</p>
      ) : (
        <ul className="authors-list">
          {authors.map((author) => (
            <li key={author.id} className="author-item">
              <span>
                <strong>{author.name}</strong>
                {author.born !== undefined && author.born !== null
                  ? ` (b. ${author.born})`
                  : ''}
              </span>
              <button
                type="button"
                className="btn-danger btn-small"
                onClick={() => handleDelete(author)}
                disabled={deletingId === author.id}
              >
                {deletingId === author.id ? 'Deleting...' : 'Delete'}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}