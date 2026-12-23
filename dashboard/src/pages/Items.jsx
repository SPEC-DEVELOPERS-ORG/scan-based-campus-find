import { useCallback, useEffect, useRef, useState } from 'react'
import Alert from '../components/Alert.jsx'
import Pagination from '../components/Pagination.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { itemsApi } from '../api'

const PAGE_SIZE = 10
const dateText = (value) => value ? new Date(value).toLocaleDateString() : '—'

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
    <section className="admin-page">
      <h1 className="page-title">Unlisted items</h1>
      <p>Reports hidden from the public list, including sensitive document reports.</p>
      {error && <Alert type="error">{error}</Alert>}
      {loading ? <p role="status">Loading items…</p> : items.length === 0 ? <div className="empty-state"><h2 className="empty-state__title">No unlisted items</h2><p className="empty-state__message">There are no private item reports to review.</p></div> : (
        <div className="admin-users__table-wrap">
          <table className="admin-users__table">
            <thead><tr><th>Item</th><th>Report type</th><th>Reporter</th><th>Location</th><th>Status</th><th>Reported</th><th>Private details</th></tr></thead>
            <tbody>{items.map((item) => <tr key={item.id}>
              <td><strong>{item.title}</strong><br /><span>{item.category}</span></td>
              <td>{item.reportType}</td>
              <td>{item.reporter?.displayName || item.reporter?.universityEmail || 'Unknown'}</td>
              <td>{item.location?.name || 'Unknown'}</td>
              <td><StatusBadge status={item.status} /></td>
              <td>{dateText(item.createdAt)}</td>
              <td>{item.privateDescription || item.identifierHint || '—'}</td>
            </tr>)}</tbody>
          </table>
        </div>
      )}
      <Pagination page={page} totalPages={Math.ceil(total / PAGE_SIZE)} onChange={setPage} />
    </section>
  )
}

export default Items
