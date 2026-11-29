const GENRES = [
  'fiction',
  'non-fiction',
  'science',
  'history',
  'fantasy',
  'other',
];

export default function FilterBar({
  filters,
  authors,
  onFilterChange,
  onReset,
}) {
  return (
    <section className="panel filter-panel">
      <div className="filter-header">
        <h2>Filter &amp; Sort</h2>
        <button type="button" className="btn-secondary btn-small" onClick={onReset}>
          Reset Filters
        </button>
      </div>

      <div className="filter-grid">
        <label>
          Search title
          <input
            type="search"
            value={filters.q}
            onChange={(e) => onFilterChange('q', e.target.value)}
            placeholder="Search by title..."
          />
        </label>

        <label>
          Author
          <select
            value={filters.author}
            onChange={(e) => onFilterChange('author', e.target.value)}
          >
            <option value="">All authors</option>
            {authors.map((author) => (
              <option key={author.id} value={author.id}>
                {author.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          Genre
          <select
            value={filters.genre}
            onChange={(e) => onFilterChange('genre', e.target.value)}
          >
            <option value="">All genres</option>
            {GENRES.map((genre) => (
              <option key={genre} value={genre}>
                {genre}
              </option>
            ))}
          </select>
        </label>

        <label>
          Status
          <select
            value={filters.read}
            onChange={(e) => onFilterChange('read', e.target.value)}
          >
            <option value="">All</option>
            <option value="true">Read</option>
            <option value="false">Unread</option>
          </select>
        </label>

        <label>
          Tag
          <input
            type="text"
            value={filters.tag}
            onChange={(e) => onFilterChange('tag', e.target.value)}
            placeholder="e.g. classic"
          />
        </label>

        <label>
          Sort by
          <select
            value={filters.sort}
            onChange={(e) => onFilterChange('sort', e.target.value)}
          >
            <option value="createdAt">Date added</option>
            <option value="title">Title</option>
            <option value="year">Year</option>
            <option value="rating">Rating</option>
          </select>
        </label>

        <label>
          Order
          <select
            value={filters.order}
            onChange={(e) => onFilterChange('order', e.target.value)}
          >
            <option value="asc">Ascending</option>
            <option value="desc">Descending</option>
          </select>
        </label>
      </div>
    </section>
  );
}