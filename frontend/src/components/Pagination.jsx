// Previous / Next pager. Props: page (1-based), totalPages, onChange(newPage).
// Renders nothing when there is only one page.
const button =
  'min-h-11 cursor-pointer rounded-lg border-2 border-[#063277] bg-white px-4 font-semibold text-[#063277] transition hover:bg-[var(--color-primary-soft)] disabled:cursor-not-allowed disabled:border-slate-300 disabled:text-slate-400 disabled:hover:bg-white'

function Pagination({ page, totalPages, onChange }) {
  if (!totalPages || totalPages <= 1) return null
  return (
    <nav className="mt-8 flex items-center justify-between gap-3 sm:justify-center sm:gap-6" aria-label="Pagination">
      <button type="button" className={button} disabled={page <= 1} onClick={() => onChange(page - 1)}>
        Previous
      </button>
      <span className="text-center text-sm font-semibold text-slate-700" aria-live="polite">
        Page {page} of {totalPages}
      </span>
      <button type="button" className={button} disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        Next
      </button>
    </nav>
  )
}

export default Pagination