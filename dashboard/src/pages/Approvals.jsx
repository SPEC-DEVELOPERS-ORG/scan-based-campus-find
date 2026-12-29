import { useCallback, useEffect, useRef, useState } from 'react'
import Alert from '../components/Alert.jsx'
import Button from '../components/Button.jsx'
import Pagination from '../components/Pagination.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { usersApi } from '../api'

// Styles for this page only, kept here so everything is in one file.
const styles = `
/* Account approvals page. Plain CSS, mobile first. */
.approvals { display: flex; flex-direction: column; gap: 1.25rem; padding: 1.5rem 0; }

.approvals__header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 1rem; padding: clamp(1rem, 4vw, 1.5rem); border-radius: 16px; background: linear-gradient(120deg, var(--color-primary), var(--color-primary-strong)); color: #fff; }
.approvals__title { margin: 0; font-size: 1.75rem; color: #fff; }
.approvals__lead { margin: 0.25rem 0 0; color: var(--color-primary-tint); }
.approvals__count { margin: 0; padding: 0.5rem 1.25rem; text-align: center; background: var(--color-accent); color: var(--color-accent-foreground); border-radius: 14px; }
.approvals__count strong { display: block; font-size: 1.5rem; }
.approvals__count span { font-size: 0.875rem; }

.approvals__panel { overflow: hidden; background: #fff; border: 1px solid var(--color-border); border-radius: 16px; box-shadow: 0 4px 16px rgba(6, 50, 119, .08); }
.approvals__message { margin: 0; padding: 2.5rem 1rem; text-align: center; color: var(--color-text-muted); }

/* Phones: each row becomes a labelled block. */
.approvals__table { width: 100%; border-collapse: collapse; text-align: left; }
.approvals__table thead { display: none; }
.approvals__table tbody, .approvals__table tr, .approvals__table td { display: block; }
.approvals__table tr { padding: 0.75rem 1rem; border-bottom: 1px solid var(--color-border); }
.approvals__table td { display: flex; justify-content: space-between; align-items: center; gap: 1rem; padding: 0.375rem 0; overflow-wrap: anywhere; }
.approvals__table td::before { content: attr(data-label); font-size: 0.875rem; color: var(--color-text-muted); }
.approvals__person { display: flex; align-items: center; gap: 0.75rem; }
.approvals__avatar { flex: none; display: grid; place-items: center; width: 2.5rem; height: 2.5rem; border-radius: 50%; background: var(--color-primary); color: #fff; font-weight: 700; }
.approvals__email { display: block; font-size: 0.875rem; color: var(--color-text-muted); }

.approvals .btn { min-height: 44px; border-radius: 10px; font-weight: 600; }
.approvals .btn--primary { background: var(--color-primary); border: 1px solid var(--color-primary); color: #fff; }
.approvals .btn--primary:hover:not(:disabled) { background: var(--color-primary-hover); }
.approvals .btn:disabled { opacity: .5; cursor: not-allowed; }
.approvals .btn:focus-visible { outline: 3px solid var(--color-accent); outline-offset: 2px; }

/* Wide screens: a normal table. */
@media (min-width: 1100px) {
  .approvals__table thead { display: table-header-group; }
  .approvals__table tbody { display: table-row-group; }
  .approvals__table tr { display: table-row; padding: 0; }
  .approvals__table th, .approvals__table td { display: table-cell; padding: 0.875rem 1rem; vertical-align: middle; border-bottom: 1px solid var(--color-border); }
  .approvals__table th { background: var(--color-primary-soft); color: var(--color-primary); font-size: 0.875rem; }
  .approvals__table td::before { content: none; }
  .approvals__table tbody tr:hover { background: var(--color-bg); }
}

.approvals__table tbody tr:last-child, .approvals__table tbody tr:last-child td { border-bottom: 0; }
`

const PAGE_SIZE = 10
const dateText = (value) => value ? new Date(value).toLocaleDateString() : '—'
const verifiedText = (user) => user.emailVerified ? `Yes · ${dateText(user.verifiedAt)}` : 'No'

function Approvals() {
  const [users, setUsers] = useState([])
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [savingId, setSavingId] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const generation = useRef(0)

  const load = useCallback(async () => {
    const requestId = ++generation.current
    setLoading(true)
    setError('')
    try {
      const result = await usersApi.listUsers({ page, limit: PAGE_SIZE, status: 'PENDING_REVIEW' })
      if (requestId === generation.current) {
        setTotal(result.meta.total)
        const lastPage = Math.max(1, Math.ceil(result.meta.total / PAGE_SIZE))
        if (page > lastPage) setPage(lastPage)
        else setUsers(result.data)
      }
    } catch (requestError) {
      if (requestId === generation.current) setError(requestError.message || 'Could not load approval requests.')
    } finally {
      if (requestId === generation.current) setLoading(false)
    }
  }, [page, refreshKey])

  useEffect(() => { load() }, [load])

  const approve = async (target) => {
    setSavingId(target.id)
    setError('')
    setNotice('')
    try {
      await usersApi.updateStatus(target.id, 'ACTIVE')
      setNotice(`Approved ${target.universityEmail}.`)
      setRefreshKey((value) => value + 1)
    } catch (requestError) {
      setError(requestError.message || 'Could not approve this account.')
    } finally {
      setSavingId('')
    }
  }

  return (
    <section className="approvals">
      <style>{styles}</style>

      <header className="approvals__header">
        <div>
          <h1 className="approvals__title">Account approvals</h1>
          <p className="approvals__lead">Review verified accounts waiting for administrator approval.</p>
        </div>
        <p className="approvals__count">
          <strong>{loading ? '…' : total}</strong>
          <span>Waiting for review</span>
        </p>
      </header>

      {notice && <Alert type="success">{notice}</Alert>}
      {error && <Alert type="error">{error}</Alert>}

      <div className="approvals__panel">
        {loading ? (
          <p role="status" className="approvals__message">Loading approval requests…</p>
        ) : users.length === 0 ? (
          <div className="approvals__message">
            <h2>No accounts awaiting approval</h2>
            <p>New verified accounts needing review will appear here.</p>
          </div>
        ) : (
          <table className="approvals__table">
            <thead>
              <tr>
                <th scope="col">User</th>
                <th scope="col">Status</th>
                <th scope="col">Email verified</th>
                <th scope="col">Registered</th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td data-label="User">
                    <div className="approvals__person">
                      <span className="approvals__avatar" aria-hidden="true">{(user.displayName || user.universityEmail || '?').charAt(0).toUpperCase()}</span>
                      <div>
                        <strong>{user.displayName || '—'}</strong>
                        <span className="approvals__email">{user.universityEmail}</span>
                      </div>
                    </div>
                  </td>
                  <td data-label="Status"><StatusBadge status={user.accountStatus} /></td>
                  <td data-label="Email verified">{verifiedText(user)}</td>
                  <td data-label="Registered">{dateText(user.createdAt)}</td>
                  <td data-label="Action">
                    <Button loading={savingId === user.id} onClick={() => approve(user)}>Approve account</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Pagination page={page} totalPages={Math.ceil(total / PAGE_SIZE)} onChange={setPage} />
    </section>
  )
}

export default Approvals
