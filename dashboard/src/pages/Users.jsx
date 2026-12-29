import { Fragment, useCallback, useEffect, useRef, useState } from 'react'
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
const roleOptions = [
  { value: 'STUDENT', label: 'Student' },
  { value: 'ADMIN', label: 'Administrator' },
]

// Styles for this page only.
const styles = `
.um { container-type: inline-size; display: grid; gap: 1.25rem; }
.um-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 1rem; }
.um-head h1, .um-head p { margin: 0; }
.um-head p { margin-top: .25rem; color: var(--color-text-muted); }
.um-count { font-weight: 600; color: var(--color-primary); }
.um-card { background: #fff; border: 1px solid var(--color-border); border-radius: 12px; padding: 1rem 1.25rem; }
.um-add summary { display: inline-flex; cursor: pointer; }
.um-add[open] { background: #fff; border: 1px solid var(--color-border); border-radius: 12px; padding: 1.25rem; }
.um-add form { display: grid; gap: .75rem; max-width: 28rem; margin-top: 1rem; }
.um-add p { margin: 0; color: var(--color-text-muted); }
.um-filters { display: grid; grid-template-columns: 2fr 1fr 1fr auto; gap: .75rem; align-items: end; }
.um-table { width: 100%; border-collapse: collapse; background: #fff; border: 1px solid var(--color-border); }
.um-table th, .um-table td { padding: .75rem; text-align: left; vertical-align: top; border-bottom: 1px solid rgb(0 0 0 / 8%); }
.um-table th { background: rgb(6 50 119 / 6%); color: var(--color-primary); font-size: .875rem; }
.um-email { display: block; color: var(--color-text-muted); overflow-wrap: anywhere; }
.um-status { display: inline-block; padding: .15rem .6rem; border-radius: 999px; font-size: .8125rem; font-weight: 600; white-space: nowrap; background: rgb(0 0 0 / 8%); color: #000000; }
.um-status--ACTIVE { background: rgb(6 50 119 / 6%); color: #063277; }
.um-status--PENDING_REVIEW, .um-status--PENDING_VERIFICATION { background: rgb(6 50 119 / 10%); color: #04245a; }
.um-status--SUSPENDED, .um-status--DELETED { background: rgb(6 50 119 / 12%); color: #04245a; }
.um-actions { display: flex; flex-wrap: wrap; gap: .5rem; }
.um-table .um-delete td { background: rgb(6 50 119 / 6%); }
.um-delete__form { display: grid; gap: .5rem; max-width: 32rem; }
.um-delete__form p { margin: 0; }
@container (max-width: 760px) {
  .um-filters { grid-template-columns: 1fr; }
  .um-table, .um-table tbody, .um-table tr, .um-table td { display: block; }
  .um-table { border: 0; background: transparent; }
  .um-table thead { display: none; }
  .um-table tr { background: #fff; border: 1px solid var(--color-border); border-radius: 12px; margin-bottom: .75rem; }
  .um-table td { border: 0; padding: .5rem 1rem; }
  .um-table td[data-label]::before { content: attr(data-label); display: block; font-size: .75rem; color: var(--color-text-muted); }
}

/* Visual polish */
.um-head { padding: clamp(1rem, 4vw, 1.5rem); border-radius: 16px; background: linear-gradient(120deg, var(--color-primary), var(--color-primary-strong)); color: #fff; align-items: center; }
.um-head .page-title { color: #fff; }
.um-head p { color: var(--color-primary-tint); }
.um-count { padding: .4rem 1rem; border-radius: 999px; background: var(--color-accent); color: var(--color-accent-foreground); }
.um-card, .um-add[open] { border-radius: 16px; box-shadow: 0 4px 16px rgba(6, 50, 119, .08); }
.um-add summary { list-style: none; justify-self: start; }
.um-add summary::-webkit-details-marker { display: none; }
.um .btn { border-radius: 10px; font-weight: 600; min-height: 44px; }
.um .btn--primary { background: var(--color-primary); border: 1px solid var(--color-primary); color: #fff; }
.um .btn--primary:hover:not(:disabled) { background: var(--color-primary-hover); }
.um .btn--secondary { background: #fff; border: 1px solid var(--color-border-strong); color: var(--color-primary); }
.um .btn--secondary:hover:not(:disabled) { background: var(--color-primary-soft); }
.um .btn--danger { background: #fff; border: 1px solid rgb(6 50 119 / 24%); color: #04245a; }
.um .btn--danger:hover:not(:disabled) { background: #04245a; color: #fff; }
.um .btn:disabled { opacity: .5; cursor: not-allowed; }
.um .control { border: 1px solid var(--color-border-strong); border-radius: 10px; min-height: 44px; }
.um .btn:focus-visible, .um .control:focus-visible, .um summary:focus-visible { outline: 3px solid var(--color-accent); outline-offset: 2px; }
.um-table { border-collapse: separate; border-spacing: 0; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 16px rgba(6, 50, 119, .08); }
.um-table th { background: var(--color-primary-soft); padding-block: .9rem; }
.um-table tbody tr:not(.um-delete):hover { background: var(--color-bg); }
.um-person { display: flex; align-items: center; gap: .75rem; }
.um-avatar { flex: none; display: grid; place-items: center; width: 2.5rem; height: 2.5rem; border-radius: 50%; background: var(--color-primary); color: #fff; font-weight: 700; }
.um-status::before { content: ""; display: inline-block; width: .45rem; height: .45rem; margin-right: .4rem; border-radius: 50%; background: currentColor; vertical-align: middle; }
@container (max-width: 760px) {
  .um-table { box-shadow: none; }
  .um-table tr { box-shadow: 0 4px 16px rgba(6, 50, 119, .08); }
}
`

function dateText(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString()
}

function StatusPill({ status }) {
  const label = statusOptions.find((option) => option.value === status)?.label || status
  return <span className={`um-status um-status--${status}`}>{label}</span>
}

function AddStudent({ formRef, email, name, onEmail, onName, onSubmit, error, creating }) {
  return (
    <details className="um-add" ref={formRef}>
      <summary className="btn btn--primary">Add student</summary>
      <form onSubmit={onSubmit}>
        <p>The student receives a one-time email link to set their own password.</p>
        {error && <Alert type="error">{error}</Alert>}
        <TextInput label="University email" name="universityEmail" type="email" autoComplete="email" value={email} onChange={(event) => onEmail(event.target.value)} required />
        <TextInput label="Display name" name="displayName" autoComplete="name" value={name} onChange={(event) => onName(event.target.value)} required />
        <Button type="submit" loading={creating}>Send invite</Button>
      </form>
    </details>
  )
}

function DeletePanel({ target, reason, onReason, error, busy, onConfirm, onCancel }) {
  return (
    <div className="um-delete__form">
      <p><strong>Delete {target.universityEmail}?</strong></p>
      <p>Deleting anonymizes this user. Approved claims must be resolved first.</p>
      <label htmlFor={`delete-reason-${target.id}`}>Reason (3–300 characters)</label>
      <textarea id={`delete-reason-${target.id}`} className="control" rows="3" maxLength="300" value={reason} onChange={(event) => onReason(event.target.value)} />
      {error && <Alert type="error">{error}</Alert>}
      <div className="um-actions">
        <Button variant="danger" loading={busy} onClick={onConfirm}>Confirm delete</Button>
        <Button variant="secondary" disabled={busy} onClick={onCancel}>Cancel</Button>
      </div>
    </div>
  )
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

  const openDelete = (target) => { setDeleteId(target.id); setDeleteReason(''); setDeleteError('') }
  const totalPages = Math.ceil(meta.total / PAGE_SIZE)

  return (
    <section className="um">
      <style>{styles}</style>

      <header className="um-head">
        <div>
          <h1 className="page-title">Users</h1>
          <p>Review account verification, invite students, and manage account access.</p>
        </div>
        <span className="um-count">{meta.total} total</span>
      </header>

      {notice && <Alert type="success">{notice}</Alert>}
      {error && <Alert type="error">{error}</Alert>}

      <AddStudent formRef={addFormRef} email={newEmail} name={newName} onEmail={setNewEmail} onName={setNewName} onSubmit={createStudent} error={createError} creating={creating} />

      <form className="um-card um-filters" onSubmit={search}>
        <TextInput label="Search by email or name" name="q" value={queryInput} onChange={(event) => setQueryInput(event.target.value)} />
        <Select label="Account status" name="status" value={status} onChange={(event) => applyStatus(event.target.value)} placeholder="All statuses" options={statusOptions} />
        <Select label="Role" name="role" value={role} onChange={(event) => { setRole(event.target.value); setPage(1) }} placeholder="All roles" options={roleOptions} />
        <Button type="submit" variant="secondary">Search</Button>
      </form>

      {loading ? <p role="status">Loading users…</p> : users.length === 0 ? (
        <div className="empty-state"><h2 className="empty-state__title">No users found</h2><p className="empty-state__message">Try a different filter or search.</p></div>
      ) : (
        <table className="um-table">
          <thead>
            <tr>
              {['User', 'Role', 'Status', 'Email verified', 'Created', 'Actions'].map((title) => <th key={title} scope="col">{title}</th>)}
            </tr>
          </thead>
          <tbody>
            {users.map((target) => (
              <Fragment key={target.id}>
                <tr>
                  <td>
                    <div className="um-person">
                      <span className="um-avatar" aria-hidden="true">{(target.displayName || target.universityEmail || '?').charAt(0).toUpperCase()}</span>
                      <div><strong>{target.displayName || '—'}</strong><span className="um-email">{target.universityEmail}</span></div>
                    </div>
                  </td>
                  <td data-label="Role">{target.role === 'ADMIN' ? 'Administrator' : 'Student'}</td>
                  <td data-label="Status"><StatusPill status={target.accountStatus} /></td>
                  <td data-label="Email verified">{target.emailVerified ? `Yes · ${dateText(target.verifiedAt)}` : 'No'}</td>
                  <td data-label="Created">{dateText(target.createdAt)}</td>
                  <td>
                    <div className="um-actions">
                      {target.accountStatus === 'PENDING_REVIEW' && <Button loading={savingId === target.id} onClick={() => changeStatus(target, 'ACTIVE')}>Approve</Button>}
                      {target.accountStatus === 'ACTIVE' && <Button variant="secondary" loading={savingId === target.id} onClick={() => changeStatus(target, 'SUSPENDED')}>Suspend</Button>}
                      {target.accountStatus === 'SUSPENDED' && <Button variant="secondary" loading={savingId === target.id} onClick={() => changeStatus(target, 'ACTIVE')}>Reactivate</Button>}
                      {target.role === 'STUDENT' && target.accountStatus === 'ACTIVE' && target.passwordSet === false && <Button variant="secondary" loading={savingId === target.id} onClick={() => resendInvite(target)}>Resend password invite</Button>}
                      {target.accountStatus !== 'DELETED' && <Button variant="danger" disabled={target.id === currentUser?.id || savingId === target.id} onClick={() => openDelete(target)} title={target.id === currentUser?.id ? 'You cannot delete your own account' : undefined}>Delete</Button>}
                    </div>
                  </td>
                </tr>
                {deleteId === target.id && (
                  <tr className="um-delete">
                    <td colSpan="6">
                      <DeletePanel target={target} reason={deleteReason} onReason={setDeleteReason} error={deleteError} busy={savingId === target.id} onConfirm={() => confirmDelete(target)} onCancel={() => setDeleteId('')} />
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      )}

      <Pagination page={page} totalPages={totalPages} onChange={setPage} />
    </section>
  )
}

export default Users