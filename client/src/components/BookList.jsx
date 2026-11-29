import { useState } from 'react';

export default function BookList({
  books,
  totalCount,
  page,
  limit,
  loading,
  error,
  onEdit,
  onToggleRead,
  onRate,
  onDelete,
  onPageChange,
  onTagClick,
}) {
  const [busyIds, setBusyIds] = useState([]);
  const [actionError, setActionError] = useState(null);

  const totalPages = Math.max(1, Math.ceil(totalCount / limit));

  function startBusy(id) {
    setBusyIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }

  function stopBusy(id) {
    setBusyIds((prev) => prev.filter((item) => item !== id));
  }

  async function runRowAction(bookId, actionFn) {
    setActionError(null);
    startBusy(bookId);
    try {
      await actionFn();
    } catch (err) {
      setActionError({
        message: err.message || 'Action failed',
        details: Array.isArray(err.details) ? err.details : [],
      });
    } finally {
      stopBusy(bookId);
    }
  }

  return (
    <section className="panel book-list-panel">
      <div className="list-header">
        <h2>Books ({totalCount})</h2>
        {loading && <span className="status-badge">Loading...</span>}
      </div>

      {error && (
        <div className="error-box" role="alert">
          <p>{error.message || error}</p>
          {Array.isArray(error.details) && error.details.length > 0 && (
            <ul className="error-details">
              {error.details.map((detail, index) => (
                <li key={index}>{detail}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {actionError && (
        <div className="error-box" role="alert">
          <p>{actionError.message}</p>
          {actionError.details.length > 0 && (
            <ul className="error-details">
              {actionError.details.map((detail, index) => (
                <li key={index}>{detail}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {!loading && !error && books.length === 0 ? (
        <p className="empty-text">No books match the current filters.</p>
      ) : (
        <ul className="books-list">
          {books.map((book) => {
            const isBusy = busyIds.includes(book.id);

            return (
              <li key={book.id} className="book-card">
                <div className="book-main">
                  <div className="book-title-row">
                    <h3>{book.title}</h3>
                    <span className="genre-badge">{book.genre}</span>
                    <span
                      className={`read-badge ${book.read ? 'is-read' : 'is-unread'}`}
                    >
                      {book.read ? 'Read' : 'Unread'}
                    </span>
                  </div>

                  <p className="book-meta">
                    by <strong>{book.author?.name ?? 'Unknown author'}</strong> ·{' '}
                    {book.year}
                    {book.rating !== null && book.rating !== undefined
                      ? ` · Rating: ${book.rating}/5`
                      : ''}
                  </p>

                  {Array.isArray(book.tags) && book.tags.length > 0 && (
                    <div className="tags-row">
                      {book.tags.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          className="tag-chip"
                          onClick={() => onTagClick?.(tag)}
                          title={`Filter by tag "${tag}"`}
                        >
                          #{tag}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="book-actions">
                  <button
                    type="button"
                    className="btn-secondary btn-small"
                    disabled={isBusy}
                    onClick={() =>
                      runRowAction(book.id, () => onToggleRead(book))
                    }
                  >
                    {book.read ? 'Mark Unread' : 'Mark Read'}
                  </button>

                  <label className="rating-inline">
                    <span className="sr-only">Rating</span>
                    <select
                      aria-label={`Rating for ${book.title}`}
                      value={
                        book.rating !== null && book.rating !== undefined
                          ? String(book.rating)
                          : ''
                      }
                      disabled={isBusy || !book.read}
                      onChange={(e) => {
                        const nextRating =
                          e.target.value === '' ? null : Number(e.target.value);
                        runRowAction(book.id, () => onRate(book, nextRating));
                      }}
                    >
                      <option value="">No rating</option>
                      {[1, 2, 3, 4, 5].map((value) => (
                        <option key={value} value={String(value)}>
                          {value} ★
                        </option>
                      ))}
                    </select>
                  </label>

                  <button
                    type="button"
                    className="btn-secondary btn-small"
                    disabled={isBusy}
                    onClick={() => onEdit(book)}
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    className="btn-danger btn-small"
                    disabled={isBusy}
                    onClick={() => runRowAction(book.id, () => onDelete(book))}
                  >
                    {isBusy ? 'Working...' : 'Delete'}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <div className="pagination">
        <button
          type="button"
          className="btn-secondary"
          disabled={loading || page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </button>

        <span className="pagination-info">
          Page {page} of {totalPages}
        </span>

        <button
          type="button"
          className="btn-secondary"
          disabled={loading || page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </button>
      </div>
    </section>
  );
}