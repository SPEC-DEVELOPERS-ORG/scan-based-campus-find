import { useCallback, useEffect, useRef, useState } from 'react'
import Alert from '../components/Alert.jsx'
import Pagination from '../components/Pagination.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { itemsApi } from '../api'

// Styles for this page only. Plain CSS, mobile first.
const styles = `
.unlisted { display: flex; flex-direction: column; gap: 1.25rem; padding: 1.5rem 0; }
.unlisted__header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 1rem; padding: clamp(1rem, 4vw, 1.5rem); border-radius: 16px; background: linear-gradient(120deg, var(--color-primary), var(--color-primary-strong)); color: #fff; }
.unlisted__title { margin: 0; font-size: 1.75rem; color: #fff; }
.unlisted__lead { margin: .25rem 0 0; color: var(--color-primary-tint); }
.unlisted__count { margin: 0; padding: .5rem 1.25rem; text-align: center; background: var(--color-accent); color: var(--color-accent-foreground); border-radius: 14px; }
.unlisted__count strong { display: block; font-size: 1.5rem; }
.unlisted__count span { font-size: .875rem; }
.unlisted__panel { overflow-x: auto; background: #fff; border: 1px solid var(--color-border); border-radius: 16px; box-shadow: 0 4px 16px rgba(6, 50, 119, .08); }
.unlisted__message { margin: 0; padding: 2.5rem 1rem; text-align: center; color: var(--color-text-muted); }
.unlisted__table { width: 100%; border-collapse: collapse; text-align: left; }
.unlisted__table thead { display: none; }
.unlisted__table tbody, .unlisted__table tr, .unlisted__table td { display: block; }
.unlisted__table tr { padding: .75rem 1rem; border-bottom: 1px solid var(--color-border); }
.unlisted__table td { display: flex; justify-content: space-between; gap: 1rem; padding: .375rem 0; overflow-wrap: anywhere; }
.unlisted__table td::before { content: attr(data-label); flex-shrink: 0; font-size: .875rem; color: var(--color-text-muted); }
.unlisted__table tbody tr:hover { background: var(--color-bg); }
.unlisted__sub { display: block; font-size: .875rem; color: var(--color-text-muted); }
.unlisted__type { display: inline-block; padding: .15rem .6rem; border-radius: 999px; font-size: .8125rem; font-weight: 600; background: rgb(6 50 119 / 6%); color: #063277; }
.unlisted__type--lost { background: rgb(6 50 119 / 10%); color: #04245a; }

@media (min-width: 1200px) {
  .unlisted__table thead { display: table-header-group; }
  .unlisted__table tbody { display: table-row-group; }
  .unlisted__table tr { display: table-row; padding: 0; }
  .unlisted__table th, .unlisted__table td { display: table-cell; padding: .875rem 1rem; vertical-align: top; border-bottom: 1px solid var(--color-border); }
  .unlisted__table th { background: var(--color-primary-soft); color: var(--color-primary); font-size: .875rem; }
  .unlisted__table td::before { content: none; }
}
`

const PAGE_SIZE = 10
const COLUMNS = ['Item', 'Report type', 'Reporter', 'Location', 'Status', 'Reported', 'Private details']
const dateText = (value) => value ? new Date(value).toLocaleDateString() : '—'
const readable = (value) => value ? value.replaceAll('_', ' ').toLowerCase() : ''

function ItemRow({ item }) {
  const lost = item.reportType === 'LOST'
  return (
    <tr>
      <td data-label="Item">
        <div>
          <strong>{item.title}</strong>
          <span className="unlisted__sub">{readable(item.category)}</span>
        </div>
      </td>
      <td data-label="Report type"><span className={`unlisted__type${lost ? ' unlisted__type--lost' : ''}`}>{lost ? 'Lost' : 'Found'}</span></td>
      <td data-label="Reporter">{item.reporter?.displayName || item.reporter?.universityEmail || 'Unknown'}</td>
      <td data-label="Location">{item.location?.name || 'Unknown'}</td>
      <td data-label="Status"><StatusBadge status={item.status} /></td>
      <td data-label="Reported">{dateText(item.createdAt)}</td>
      <td data-label="Private details">{item.privateDescription || item.identifierHint || '—'}</td>
    </tr>
  )
}

function Items() {
  const [items, setItems] = useState([])
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const generation = useRef(0)

  const load = useCallback(async () => {
    const requestId = ++generation.current
    setLoading(true)
    setError('')
    try {
      const result = await itemsApi.listUnlistedItems({ page, limit: PAGE_SIZE })
      if (requestId === generation.current) { setItems(result.data); setTotal(result.meta.total) }
    } catch (requestError) {
      if (requestId === generation.current) setError(requestError.message || 'Could not load unlisted items.')
    } finally {
      if (requestId === generation.current) setLoading(false)
    }
  }, [page])

  useEffect(() => { load() }, [load])

  return (
    <section className="unlisted">
      <style>{styles}</style>

      <header className="unlisted__header">
        <div>
          <h1 className="unlisted__title">Unlisted items</h1>
          <p className="unlisted__lead">Reports hidden from the public list, including sensitive document reports.</p>
        </div>
        <p className="unlisted__count">
          <strong>{loading ? '…' : total}</strong>
          <span>Unlisted reports</span>
        </p>
      </header>

      {error && <Alert type="error">{error}</Alert>}

      <div className="unlisted__panel">
        {loading ? (
          <p role="status" className="unlisted__message">Loading items…</p>
        ) : items.length === 0 ? (
          <div className="unlisted__message">
            <h2>No unlisted items</h2>
            <p>There are no private item reports to review.</p>
          </div>
        ) : (
          <table className="unlisted__table">
            <thead>
              <tr>{COLUMNS.map((name) => <th key={name} scope="col">{name}</th>)}</tr>
            </thead>
            <tbody>
              {items.map((item) => <ItemRow key={item.id} item={item} />)}
            </tbody>
          </table>
        )}
      </div>

      <Pagination page={page} totalPages={Math.ceil(total / PAGE_SIZE)} onChange={setPage} />
    </section>
  )
}

export default Items
