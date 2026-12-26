import {
  ISSUE_CATEGORIES,
  ISSUE_LIMITS,
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
  SORT_OPTIONS,
} from "../constants/issueConstants.js";
import { SearchIcon, SortArrowIcon } from "./Icons.jsx";

export function FilterBar({
  filters,
  hasActiveFilters,
  resultCount,
  loading,
  onChangeFilter,
  onToggleOrder,
  onClearFilters,
}) {
  return (
    <>
      <section className="filter-bar" aria-label="Search, filter, and sort issues">
        <div className="filter-group filter-search">
          <label htmlFor="issue-search" className="filter-label">
            Search
          </label>
          <div className="search-input-wrap">
            <span className="search-icon">
              <SearchIcon />
            </span>
            <input
              id="issue-search"
              type="search"
              className="input input-search"
              placeholder="Search title or description..."
              maxLength={ISSUE_LIMITS.searchMax}
              value={filters.search}
              onChange={(event) => onChangeFilter("search", event.target.value)}
            />
          </div>
        </div>

        <div className="filter-group">
          <label htmlFor="filter-category" className="filter-label">
            Category
          </label>
          <select
            id="filter-category"
            className="select"
            value={filters.category}
            onChange={(event) => onChangeFilter("category", event.target.value)}
          >
            <option value="">All categories</option>
            {ISSUE_CATEGORIES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="filter-priority" className="filter-label">
            Priority
          </label>
          <select
            id="filter-priority"
            className="select"
            value={filters.priority}
            onChange={(event) => onChangeFilter("priority", event.target.value)}
          >
            <option value="">All priorities</option>
            {ISSUE_PRIORITIES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="filter-status" className="filter-label">
            Status
          </label>
          <select
            id="filter-status"
            className="select"
            value={filters.status}
            onChange={(event) => onChangeFilter("status", event.target.value)}
          >
            <option value="">All statuses</option>
            {ISSUE_STATUSES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="sort-by" className="filter-label">
            Sort by
          </label>
          <div className="sort-controls">
            <select
              id="sort-by"
              className="select"
              value={filters.sortBy}
              onChange={(event) => onChangeFilter("sortBy", event.target.value)}
            >
              {SORT_OPTIONS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="sort-order-btn"
              onClick={onToggleOrder}
              aria-label={`Sort order: ${filters.order === "asc" ? "ascending" : "descending"}. Click to toggle.`}
              title={filters.order === "asc" ? "Ascending" : "Descending"}
            >
              <SortArrowIcon order={filters.order} />
              <span>{filters.order === "asc" ? "Asc" : "Desc"}</span>
            </button>
          </div>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClearFilters}
          >
            Clear filters
          </button>
        )}
      </section>

      <div className="filter-meta">
        <span className="result-count" aria-live="polite">
          {loading
            ? "Loading issues..."
            : `Showing ${resultCount} ${resultCount === 1 ? "issue" : "issues"}${hasActiveFilters ? " (filtered)" : ""}`}
        </span>
      </div>
    </>
  );
}
