import { useCallback, useEffect, useState } from 'react';
import { getAuthors, createAuthor, deleteAuthor } from '../api/authors.js';
import {
  getBooks,
  createBook,
  replaceBook,
  updateBook,
  deleteBook,
  getStats,
} from '../api/books.js';
import { useAuth } from '../context/AuthContext.jsx';
import StatsPanel from '../components/StatsPanel.jsx';
import BookForm from '../components/BookForm.jsx';
import AuthorsPanel from '../components/AuthorsPanel.jsx';
import FilterBar from '../components/FilterBar.jsx';
import BookList from '../components/BookList.jsx';

const PAGE_LIMIT = 10;

const INITIAL_FILTERS = {
  q: '',
  genre: '',
  read: '',
  author: '',
  tag: '',
  sort: 'createdAt',
  order: 'asc',
};

export default function BooksPage() {
  const { user, isAdmin, logout } = useAuth();

  const [authors, setAuthors] = useState([]);
  const [authorsError, setAuthorsError] = useState(null);

  const [books, setBooks] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [booksLoading, setBooksLoading] = useState(true);
  const [booksError, setBooksError] = useState(null);

  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState(null);

  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [page, setPage] = useState(1);
  const [editingBook, setEditingBook] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);

  const loadAuthors = useCallback(async (signal) => {
    setAuthorsError(null);
    try {
      const data = await getAuthors({ signal });
      setAuthors(data);
    } catch (err) {
      if (err.name === 'AbortError') return;
      setAuthorsError(err.message || 'Failed to load authors');
    }
  }, []);

  const loadStats = useCallback(async (signal) => {
    setStatsLoading(true);
    setStatsError(null);
    try {
      const data = await getStats({ signal });
      setStats(data);
    } catch (err) {
      if (err.name === 'AbortError') return;
      setStatsError(err.message || 'Failed to load statistics');
    } finally {
      if (!signal?.aborted) {
        setStatsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadAuthors(controller.signal);
    loadStats(controller.signal);
    return () => controller.abort();
  }, [loadAuthors, loadStats]);

  useEffect(() => {
    const controller = new AbortController();
    setBooksLoading(true);
    setBooksError(null);

    getBooks(
      {
        ...filters,
        page,
        limit: PAGE_LIMIT,
      },
      { signal: controller.signal }
    )
      .then(({ books: fetchedBooks, totalCount: fetchedTotal }) => {
        if (fetchedBooks.length === 0 && page > 1 && fetchedTotal > 0) {
          const lastValidPage = Math.max(
            1,
            Math.ceil(fetchedTotal / PAGE_LIMIT)
          );
          setPage(lastValidPage);
          return;
        }
        setBooks(fetchedBooks);
        setTotalCount(fetchedTotal);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setBooksError({
          message: err.message || 'Failed to load books',
          details: Array.isArray(err.details) ? err.details : [],
        });
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setBooksLoading(false);
        }
      });

    return () => controller.abort();
  }, [filters, page, reloadTick]);

  function triggerBooksReload() {
    setReloadTick((prev) => prev + 1);
  }

  function handleFilterChange(field, value) {
    setFilters((prev) => ({ ...prev, [field]: value }));
    setPage(1);
  }

  function handleResetFilters() {
    setFilters(INITIAL_FILTERS);
    setPage(1);
  }

  async function handleAddAuthor(payload) {
    await createAuthor(payload);
    await loadAuthors();
  }

  async function handleDeleteAuthor(authorId) {
    await deleteAuthor(authorId);
    if (filters.author === authorId) {
      setFilters((prev) => ({ ...prev, author: '' }));
      setPage(1);
    }
    await loadAuthors();
  }

  async function handleSaveBook(payload) {
    if (editingBook) {
      await replaceBook(editingBook.id, payload);
      setEditingBook(null);
    } else {
      await createBook(payload);
    }
    triggerBooksReload();
    await loadStats();
  }

  function handleEditBook(book) {
    setEditingBook(book);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleToggleRead(book) {
    const nextRead = !book.read;
    const patch = nextRead ? { read: true } : { read: false, rating: null };
    const updated = await updateBook(book.id, patch);

    if (editingBook?.id === book.id) {
      setEditingBook(updated);
    }

    triggerBooksReload();
    await loadStats();
  }

  async function handleRateBook(book, nextRating) {
    const updated = await updateBook(book.id, { rating: nextRating });

    if (editingBook?.id === book.id) {
      setEditingBook(updated);
    }

    triggerBooksReload();
    await loadStats();
  }

  async function handleDeleteBook(book) {
    await deleteBook(book.id);

    if (editingBook?.id === book.id) {
      setEditingBook(null);
    }

    if (books.length === 1 && page > 1) {
      setPage((prev) => Math.max(1, prev - 1));
    } else {
      triggerBooksReload();
    }

    await loadStats();
  }

  return (
    <div className="app-container">
      <header className="app-header">
        <div className="app-header-main">
          <div>
            <h1>Reading List</h1>
            <p>Personal MongoDB-backed library tracker</p>
          </div>

          <div className="user-bar">
            <div className="user-meta">
              <span className="user-email">{user?.email}</span>
              <span
                className={`role-badge ${isAdmin ? 'role-badge-admin' : ''}`}
              >
                {user?.role}
              </span>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={logout}
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {authorsError && (
        <div className="error-box" role="alert">
          <p>{authorsError}</p>
        </div>
      )}

      <main className="app-main">
        <StatsPanel stats={stats} loading={statsLoading} error={statsError} />

        <div className="top-grid">
          <BookForm
            authors={authors}
            editingBook={editingBook}
            onSubmit={handleSaveBook}
            onCancelEdit={() => setEditingBook(null)}
          />

          <AuthorsPanel
            authors={authors}
            isAdmin={isAdmin}
            onAddAuthor={handleAddAuthor}
            onDeleteAuthor={handleDeleteAuthor}
          />
        </div>

        <FilterBar
          filters={filters}
          authors={authors}
          onFilterChange={handleFilterChange}
          onReset={handleResetFilters}
        />

        <BookList
          books={books}
          totalCount={totalCount}
          page={page}
          limit={PAGE_LIMIT}
          loading={booksLoading}
          error={booksError}
          onEdit={handleEditBook}
          onToggleRead={handleToggleRead}
          onRate={handleRateBook}
          onDelete={handleDeleteBook}
          onPageChange={setPage}
          onTagClick={(tag) => handleFilterChange('tag', tag)}
        />
      </main>
    </div>
  );
}