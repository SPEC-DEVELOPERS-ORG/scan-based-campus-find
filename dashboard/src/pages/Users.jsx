import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Alert from '../components/Alert.jsx'
import Button from '../components/Button.jsx'
import Pagination from '../components/Pagination.jsx'
import Select from '../components/Select.jsx'
import TextInput from '../components/TextInput.jsx'
import { usersApi } from '../api'
import { useAuth } from '../context/useAuth.js'

const PAGE_SIZE = 10
const statusOptions = [
  { value: 'PENDING_VERIFICATION', label: 'Pending verification' },
  { value: 'PENDING_REVIEW', label: 'Pending review' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'SUSPENDED', label: 'Suspended' },
  { value: 'DELETED', label: 'Deleted' },
]

function dateText(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString()
}

function Users() {
  const { user: currentUser } = useAuth()
  const [searchParams] = useSearchParams()
  const [users, setUsers] = useState([])
  const [meta, setMeta] = useState({ page: 1, limit: PAGE_SIZE, total: 0 })
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState(() => searchParams.get('status') || '')
  const [role, setRole] = useState('')
  const [queryInput, setQueryInput] = useState('')
  const [query, setQuery] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [savingId, setSavingId] = useState('')
  const [deleteId, setDeleteId] = useState('')
  const [deleteReason, setDeleteReason] = useState('')
  const [deleteError, setDeleteError] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [newName, setNewName] = useState('')
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState('')
  const addFormRef = useRef(null)

  useEffect(() => {
    const requestedStatus = searchParams.get('status') || ''
    if (requestedStatus && status !== requestedStatus) {
      setStatus(requestedStatus)
      setPage(1)
    }
  }, [searchParams])

  const loadUsers = useCallback(async (active = () => true) => {
    setLoading(true)
    setError('')
    try {
      const result = await usersApi.listUsers({ page, limit: PAGE_SIZE, q: query, status, role })
      if (active()) {
        setMeta(result.meta)
        const lastPage = Math.max(1, Math.ceil(result.meta.total / PAGE_SIZE))
        if (page > lastPage) setPage(lastPage)
        else setUsers(result.data)
      }
    } catch (requestError) {
      if (active()) setError(requestError.message || 'Could not load users.')
    } finally {
      if (active()) setLoading(false)
    }
  }, [page, query, role, status])

  useEffect(() => {
    let active = true
    loadUsers(() => active)
    return () => { active = false }
  }, [loadUsers, refreshKey])

  const applyStatus = (value) => { setStatus(value); setPage(1); setNotice('') }
  const search = (event) => { event.preventDefault(); setQuery(queryInput.trim()); setPage(1) }

  const createStudent = async (event) => {
    event.preventDefault()
    setCreateError('')
    setNotice('')
    setCreating(true)
    try {
      const created = await usersApi.createUser({ universityEmail: newEmail.trim(), displayName: newName.trim() })
      setNewEmail('')
      setNewName('')
      if (addFormRef.current) addFormRef.current.open = false
      setNotice(`Invite sent to ${created.universityEmail}. The student will set their own password from the email link.`)
      setRefreshKey((value) => value + 1)
    } catch (requestError) {
      setCreateError(requestError.message || 'Could not create the student account.')
    } finally {
      setCreating(false)
    }
  }

  const changeStatus = async (target, nextStatus) => {
    setSavingId(target.id)
    setError('')
    setNotice('')
    try {
      await usersApi.updateStatus(target.id, nextStatus)
      setNotice(nextStatus === 'ACTIVE' && target.accountStatus === 'PENDING_REVIEW' ? 'Account approved.' : 'Account status updated.')
      setRefreshKey((value) => value + 1)
    } catch (requestError) {
      setError(requestError.message || 'Could not update account status.')
    } finally {
      setSavingId('')
    }
  }

  const resendInvite = async (target) => {
    setSavingId(target.id)
    setError('')
    setNotice('')
    try {
      await usersApi.reissueInvite(target.id)
      setNotice(`A password setup invite was requested for ${target.universityEmail}.`)
    } catch (requestError) {
      setError(requestError.message || 'Could not reissue the password setup invite.')
    } finally {
      setSavingId('')
    }
  }

  const confirmDelete = async (target) => {
    const reason = deleteReason.trim()
    if (reason.length < 3 || reason.length > 300) {
      setDeleteError('Enter a reason between 3 and 300 characters.')
      return
    }
    setSavingId(target.id)
    setDeleteError('')
    setError('')
    setNotice('')
    try {
      await usersApi.deleteUser(target.id, reason)
      setDeleteId('')
      setDeleteReason('')
      setNotice(`${target.universityEmail} was deleted and anonymized.`)
      setRefreshKey((value) => value + 1)
    } catch (requestError) {
      setDeleteError(requestError.message || 'Could not delete this account.')
    } finally {
      setSavingId('')
    }
  }

  const totalPages = Math.ceil(meta.total / PAGE_SIZE)

  return (
    <section className="admin-users">
      <div className="admin-users__heading">
        <div>
          <h1 className="page-title">Users</h1>
          <p>Review account verification, invite students, and manage account access.</p>
        </div>
        <span className="admin-users__count">{meta.total} total</span>
      </div>

      {notice && <Alert type="success">{notice}</Alert>}
      {error && <Alert type="error">{error}</Alert>}

      <details className="admin-users__add" ref={addFormRef}>
        <summary className="btn btn--primary">Add student</summary>
        <form className="admin-users__add-form" onSubmit={createStudent}>
          <p>The student receives a one-time email link to set their own password.</p>
          {createError && <Alert type="error">{createError}</Alert>}
          <TextInput label="University email" name="universityEmail" type="email" autoComplete="email" value={newEmail} onChange={(event) => setNewEmail(event.target.value)} required />
          <TextInput label="Display name" name="displayName" autoComplete="name" value={newName} onChange={(event) => setNewName(event.target.value)} required />
          <Button type="submit" loading={creating}>Send invite</Button>
        </form>
      </details>

      <form className="admin-users__filters" onSubmit={search}>
        <TextInput label="Search users" name="q" value={queryInput} onChange={(event) => setQueryInput(event.target.value)} hint="Email or display name" />
        <Select label="Account status" name="status" value={status} onChange={(event) => applyStatus(event.target.value)} placeholder="All statuses" options={statusOptions} />
        <Select label="Role" name="role" value={role} onChange={(event) => { setRole(event.target.value); setPage(1) }} placeholder="All roles" options={[{ value: 'STUDENT', label: 'Student' }, { value: 'ADMIN', label: 'Administrator' }]} />
        <Button type="submit" variant="secondary">Search</Button>
      </form>

      {loading ? <p role="status">Loading users…</p> : users.length === 0 ? (
        <div className="empty-state"><h2 className="empty-state__title">No users found</h2><p className="empty-state__message">Try a different filter or search.</p></div>
      ) : <div className="admin-users__table-wrap">
        <table className="admin-users__table">
          <thead><tr><th scope="col">User</th><th scope="col">Role</th><th scope="col">Status</th><th scope="col">Email verified</th><th scope="col">Created</th><th scope="col">Actions</th></tr></thead>
          <tbody>{users.map((target) => <tr key={target.id}>
            <td><strong>{target.displayName || '—'}</strong><br /><span>{target.universityEmail}</span></td>
            <td>{target.role === 'ADMIN' ? 'Administrator' : 'Student'}</td>
            <td>{target.accountStatus.replaceAll('_', ' ')}</td>
            <td>{target.emailVerified ? `Yes · ${dateText(target.verifiedAt)}` : 'No'}</td>
            <td>{dateText(target.createdAt)}</td>
            <td className="admin-users__actions">
              {target.accountStatus === 'PENDING_REVIEW' && <Button loading={savingId === target.id} onClick={() => changeStatus(target, 'ACTIVE')}>Approve</Button>}
              {target.accountStatus === 'ACTIVE' && <Button variant="secondary" loading={savingId === target.id} onClick={() => changeStatus(target, 'SUSPENDED')}>Suspend</Button>}
              {target.accountStatus === 'SUSPENDED' && <Button variant="secondary" loading={savingId === target.id} onClick={() => changeStatus(target, 'ACTIVE')}>Reactivate</Button>}
              {target.role === 'STUDENT' && target.accountStatus === 'ACTIVE' && target.passwordSet === false && <Button variant="secondary" loading={savingId === target.id} onClick={() => resendInvite(target)}>Resend password invite</Button>}
              {target.accountStatus !== 'DELETED' && <Button variant="danger" disabled={target.id === currentUser?.id || savingId === target.id} onClick={() => { setDeleteId(target.id); setDeleteReason(''); setDeleteError('') }} title={target.id === currentUser?.id ? 'You cannot delete your own account' : undefined}>Delete</Button>}
              {deleteId === target.id && <div className="admin-users__delete-form">
                <p>Deleting anonymizes this user. Approved claims must be resolved first.</p>
                <label htmlFor={`delete-reason-${target.id}`}>Reason (3–300 characters)</label>
                <textarea id={`delete-reason-${target.id}`} className="control" rows="3" maxLength="300" value={deleteReason} onChange={(event) => setDeleteReason(event.target.value)} />
                {deleteError && <Alert type="error">{deleteError}</Alert>}
                <Button variant="danger" loading={savingId === target.id} onClick={() => confirmDelete(target)}>Confirm delete</Button>{' '}
                <Button variant="secondary" disabled={savingId === target.id} onClick={() => setDeleteId('')}>Cancel</Button>
              </div>}
            </td>
          </tr>)}</tbody>
        </table>
      </div>}
      <Pagination page={page} totalPages={totalPages} onChange={setPage} />
    </section>
  )
}

export default Users
