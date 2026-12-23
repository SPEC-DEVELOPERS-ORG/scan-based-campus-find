import { useCallback, useEffect, useRef, useState } from 'react'
import Alert from '../components/Alert.jsx'
import Button from '../components/Button.jsx'
import Pagination from '../components/Pagination.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { usersApi } from '../api'

const PAGE_SIZE = 10
const dateText = (value) => value ? new Date(value).toLocaleDateString() : '—'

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
    <section className="admin-page">
      <h1 className="page-title">Account approvals</h1>
      <p>Review verified accounts waiting for administrator approval.</p>
      {notice && <Alert type="success">{notice}</Alert>}
      {error && <Alert type="error">{error}</Alert>}
      {loading ? <p role="status">Loading approval requests…</p> : users.length === 0 ? <div className="empty-state"><h2 className="empty-state__title">No accounts awaiting approval</h2><p className="empty-state__message">New verified accounts needing review will appear here.</p></div> : (
        <div className="admin-users__table-wrap">
          <table className="admin-users__table">
            <thead><tr><th>User</th><th>Status</th><th>Email verified</th><th>Registered</th><th>Action</th></tr></thead>
            <tbody>{users.map((target) => <tr key={target.id}>
              <td><strong>{target.displayName || '—'}</strong><br /><span>{target.universityEmail}</span></td>
              <td><StatusBadge status={target.accountStatus} /></td>
              <td>{target.emailVerified ? `Yes · ${dateText(target.verifiedAt)}` : 'No'}</td>
              <td>{dateText(target.createdAt)}</td>
              <td><Button loading={savingId === target.id} onClick={() => approve(target)}>Approve account</Button></td>
            </tr>)}</tbody>
          </table>
        </div>
      )}
      <Pagination page={page} totalPages={Math.ceil(total / PAGE_SIZE)} onChange={setPage} />
    </section>
  )
}

export default Approvals
