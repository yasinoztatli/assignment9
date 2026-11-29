export default function StatsPanel({ stats, loading, error }) {
  const genreEntries = stats?.byGenre ? Object.entries(stats.byGenre) : [];

  return (
    <section className="panel stats-panel">
      <div className="list-header">
        <h2>Library Statistics</h2>
        {loading && <span className="status-badge">Updating...</span>}
      </div>

      {error && (
        <div className="error-box" role="alert">
          <p>{error}</p>
        </div>
      )}

      {stats && (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <span className="stat-label">Total Books</span>
              <strong className="stat-value">{stats.total}</strong>
            </div>
            <div className="stat-card">
              <span className="stat-label">Read</span>
              <strong className="stat-value">{stats.read}</strong>
            </div>
            <div className="stat-card">
              <span className="stat-label">Unread</span>
              <strong className="stat-value">{stats.unread}</strong>
            </div>
            <div className="stat-card">
              <span className="stat-label">Avg. Rating</span>
              <strong className="stat-value">
                {stats.averageRating !== null ? `${stats.averageRating} / 5` : '—'}
              </strong>
            </div>
          </div>

          {genreEntries.length > 0 && (
            <div className="genre-breakdown">
              <span className="stat-label">By genre:</span>
              <div className="genre-chips">
                {genreEntries.map(([genre, count]) => (
                  <span key={genre} className="genre-chip">
                    {genre}: <strong>{count}</strong>
                  </span>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}