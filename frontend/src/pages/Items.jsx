import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { formatApiError, imageUrl } from '../api/client.js'
import { listItems } from '../api/items.js'
import { listLocations } from '../api/locations.js'
import Alert from '../components/Alert.jsx'
import Button from '../components/Button.jsx'
import EmptyState from '../components/EmptyState.jsx'
import Pagination from '../components/Pagination.jsx'
import Select from '../components/Select.jsx'
import Spinner from '../components/Spinner.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import TextInput from '../components/TextInput.jsx'
import { CATEGORIES, categoryLabel } from '../constants/categories.js'

const LIMIT = 20

function Items() {
  const [params, setParams] = useSearchParams()

  // Filters live in the URL. Invalid hand-typed values are ignored.
  const q = (params.get('q') ?? '').slice(0, 100)
  const category = CATEGORIES.some((c) => c.value === params.get('category')) ? params.get('category') : ''
  const location = /^[a-f\d]{24}$/i.test(params.get('location') ?? '') ? params.get('location') : ''
  const page = Math.max(1, Number.parseInt(params.get('page'), 10) || 1)

  const [draft, setDraft] = useState(q)
  const [seenQ, setSeenQ] = useState(q)
  if (q !== seenQ) {
    // The URL changed (back button, clear filters): update the search box.
    setSeenQ(q)
    if (draft.trim() !== q) setDraft(q)
  }

  const [locations, setLocations] = useState([])
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState({ key: '' })
  const key = JSON.stringify([q, category, location, page, attempt])
  const loading = result.key !== key

  // Changing a filter always goes back to page 1.
  function update(changes, options) {
    const next = new URLSearchParams(params)
    next.delete('page')
    Object.entries(changes).forEach(([name, value]) => {
      if (value) next.set(name, value)
      else next.delete(name)
    })
    setParams(next, options)
  }

  useEffect(() => {
    if (draft.trim() === q) return undefined
    const timer = setTimeout(() => update({ q: draft.trim() }, { replace: true }), 400)
    return () => clearTimeout(timer)
  })

  useEffect(() => {
    // If this fails, the page still works without the location filter options.
    listLocations().then((data) => setLocations(data ?? [])).catch(() => {})
  }, [attempt])

  useEffect(() => {
    let ignore = false // drops answers that arrive after the filters changed
    listItems({ q, category, location, page, limit: LIMIT })
      .then(({ data, meta }) => !ignore && setResult({ key, data, meta }))
      .catch((error) => !ignore && setResult({ key, error: formatApiError(error).message }))
    return () => {
      ignore = true
    }
  }, [key, q, category, location, page])

  const filtered = Boolean(q || category || location || page > 1)

  return (
    <section className="space-y-5 py-6">
      <div className="rounded-2xl bg-[#063277] px-6 py-8 text-white shadow-md">
        <h1 className="m-0 text-3xl font-bold tracking-tight">Browse items</h1>
        <p className="mt-2 text-white/90">Search by name, or narrow the list by category and location.</p>
      </div>

      <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:grid-cols-[2fr_1fr_1fr] [&_.field]:mb-0!" role="search">
        <TextInput label="Search" type="search" name="q" maxLength={100} value={draft} onChange={(e) => setDraft(e.target.value)} />
        <Select label="Category" name="category" placeholder="All categories" options={CATEGORIES} value={category}
          onChange={(e) => update({ category: e.target.value, q: draft.trim() })} />
        <Select label="Location" name="location" placeholder="All locations" value={location}
          options={locations.map((l) => ({ value: l.id, label: l.name }))}
          onChange={(e) => update({ location: e.target.value, q: draft.trim() })} />
      </div>

      {loading && <Spinner label="Loading items" />}

      {!loading && result.error && (
        <div className="space-y-3">
          <Alert type="error">{result.error}</Alert>
          <Button onClick={() => setAttempt(attempt + 1)}>Try again</Button>
        </div>
      )}

      {!loading && !result.error && result.data.length === 0 && (
        <EmptyState title="No items found">
          {filtered && (
            <Button variant="secondary" onClick={() => { setDraft(''); setParams({}) }}>
              Clear filters
            </Button>
          )}
        </EmptyState>
      )}

      {!loading && !result.error && result.data.length > 0 && (
        <>
          <ul className="m-0 grid list-none gap-5 p-0 sm:grid-cols-2 lg:grid-cols-3">
            {result.data.map((item) => (
              <li key={item.id}>
                <Link className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900! no-underline shadow-sm transition hover:border-[#063277] hover:shadow-md" to={`/items/${item.id}`}>
                  {item.images?.[0] ? (
                    <img className="h-48 w-full bg-slate-100 object-cover" src={imageUrl(item.images[0].url)} alt="" loading="lazy" />
                  ) : (
                    <span className="flex h-48 w-full items-center justify-center bg-slate-100 text-slate-500">No photo</span>
                  )}
                  <span className="flex flex-1 flex-col items-start gap-1 p-4">
                    <h2 className="m-0 text-lg font-semibold break-words">{item.title}</h2>
                    <span className="text-sm text-slate-600">{item.reportType === 'LOST' ? 'Lost' : 'Found'} · {categoryLabel(item.category)}</span>
                    <span className="text-sm text-slate-600">{item.location?.name}</span>
                    <time className="mb-2 text-sm text-slate-600" dateTime={item.eventDate}>{new Date(item.eventDate).toLocaleDateString()}</time>
                    <span className="mt-auto">
                      <StatusBadge status={item.status} />
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <Pagination page={page} totalPages={Math.ceil(result.meta.total / (result.meta.limit || LIMIT))}
            onChange={(next) => update({ q, page: next > 1 ? String(next) : '' })} />
        </>
      )}
    </section>
  )
}

export default Items