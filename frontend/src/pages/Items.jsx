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
    <section>
      <h1 className="page-title">Browse items</h1>

      <div className="items-filters" role="search">
        <TextInput label="Search" type="search" name="q" maxLength={100} value={draft} onChange={(e) => setDraft(e.target.value)} />
        <Select label="Category" name="category" placeholder="All categories" options={CATEGORIES} value={category}
          onChange={(e) => update({ category: e.target.value, q: draft.trim() })} />
        <Select label="Location" name="location" placeholder="All locations" value={location}
          options={locations.map((l) => ({ value: l.id, label: l.name }))}
          onChange={(e) => update({ location: e.target.value, q: draft.trim() })} />
      </div>

      {loading && <Spinner label="Loading items" />}

      {!loading && result.error && (
        <>
          <Alert type="error">{result.error}</Alert>
          <Button onClick={() => setAttempt(attempt + 1)}>Try again</Button>
        </>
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
          <ul className="items-grid">
            {result.data.map((item) => (
              <li key={item.id}>
                <Link className="item-card" to={`/items/${item.id}`}>
                  {item.images?.[0] ? (
                    <img className="item-card__image" src={imageUrl(item.images[0].url)} alt="" loading="lazy" />
                  ) : (
                    <span className="item-card__image item-card__image--empty">No photo</span>
                  )}
                  <span className="item-card__body">
                    <h2 className="item-card__title">{item.title}</h2>
                    <span>{item.reportType === 'LOST' ? 'Lost' : 'Found'} · {categoryLabel(item.category)}</span>
                    <span>{item.location?.name}</span>
                    <time dateTime={item.eventDate}>{new Date(item.eventDate).toLocaleDateString()}</time>
                    <StatusBadge status={item.status} />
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
