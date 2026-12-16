// Previous / Next pager. Props: page (1-based), totalPages, onChange(newPage).
// Renders nothing when there is only one page.
function Pagination({ page, totalPages, onChange }) {
  if (!totalPages || totalPages <= 1) return null
  return (
    <nav className="pagination" aria-label="Pagination">
      <button type="button" className="btn btn--secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        Previous
      </button>
      <span className="pagination__info" aria-live="polite">
        Page {page} of {totalPages}
      </span>
      <button type="button" className="btn btn--secondary" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        Next
      </button>
    </nav>
  )
}

export default Pagination
