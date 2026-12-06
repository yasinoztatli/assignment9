import { useState } from 'react';

export default function AuthorsPanel({
  authors,
  isAdmin = false,
  onAddAuthor,
  onDeleteAuthor,
}) {
  const [name, setName] = useState('');
  const [born, setBorn] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Author name is required.');
      return;
    }

    const payload = { name: trimmedName };
    if (born.trim() !== '') {
      const parsedBorn = Number(born);
      if (!Number.isInteger(parsedBorn)) {
        setError('Birth year must be a whole number.');
        return;
      }
      payload.born = parsedBorn;
    }

    setSubmitting(true);
    try {
      await onAddAuthor(payload);
      setName('');
      setBorn('');
    } catch (err) {
      const message =
        err.details?.length > 0 ? err.details.join(' ') : err.message;
      setError(message || 'Failed to add author.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(authorId) {
    setError('');
    setDeletingId(authorId);
    try {
      await onDeleteAuthor(authorId);
    } catch (err) {
      setError(err.message || 'Failed to delete author.');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="card authors-panel">
      <h2>Authors ({authors.length})</h2>

      {error && (
        <div className="error-box" role="alert">
          <p>{error}</p>
        </div>
      )}

      {isAdmin ? (
        <form className="author-form" onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-field">
              <label htmlFor="author-name">Name</label>
              <input
                id="author-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Author full name"
                disabled={submitting}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="author-born">Born (optional)</label>
              <input
                id="author-born"
                type="number"
                value={born}
                onChange={(e) => setBorn(e.target.value)}
                placeholder="e.g. 1920"
                disabled={submitting}
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting}
          >
            {submitting ? 'Adding...' : 'Add Author'}
          </button>
        </form>
      ) : (
        <p className="authors-readonly-note">
          Authors are managed by administrators.
        </p>
      )}

      {authors.length === 0 ? (
        <p className="empty-state">No authors available yet.</p>
      ) : (
        <ul className="authors-list">
          {authors.map((author) => (
            <li key={author.id} className="author-item">
              <span>
                <strong>{author.name}</strong>
                {author.born ? ` (b. ${author.born})` : ''}
              </span>

              {isAdmin && (
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  disabled={deletingId === author.id}
                  onClick={() => handleDelete(author.id)}
                >
                  {deletingId === author.id ? 'Deleting...' : 'Delete'}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}