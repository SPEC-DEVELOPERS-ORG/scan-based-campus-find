import { useCallback, useEffect, useRef, useState } from 'react'
import Alert from '../components/Alert.jsx'
import Button from '../components/Button.jsx'
import Pagination from '../components/Pagination.jsx'
import Select from '../components/Select.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import TextInput from '../components/TextInput.jsx'
import { claimsApi } from '../api'

const PAGE_SIZE = 10
const statuses = ['SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'WITHDRAWN', 'RETURNED', 'EXPIRED']
const dateText = (value) => value ? new Date(value).toLocaleString() : '—'

function Claims() {
  const [claims, setClaims] = useState([])
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [selected, setSelected] = useState(null)
  const [note, setNote] = useState('')
  const [savingId, setSavingId] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const requestGeneration = useRef(0)
  const selectionGeneration = useRef(0)

  const load = useCallback(async () => {
    const requestId = ++requestGeneration.current
    setLoading(true)
    setError('')
    try {
      const result = await claimsApi.listClaims({ page, limit: PAGE_SIZE, status })
      if (requestId === requestGeneration.current) { setClaims(result.data); setTotal(result.meta.total) }
    } catch (requestError) {
      if (requestId === requestGeneration.current) setError(requestError.message || 'Could not load claims.')
    } finally {
      if (requestId === requestGeneration.current) setLoading(false)
    }
  }, [page, status, refreshKey])

  useEffect(() => { load() }, [load])

  const openClaim = async (id) => {
    const selectionId = ++selectionGeneration.current
    setSelected(null)
    setNote('')
    setError('')
    try {
      const detail = await claimsApi.getClaim(id)
      if (selectionId === selectionGeneration.current) { setSelected(detail); setNote('') }
    } catch (requestError) {
      if (selectionId === selectionGeneration.current) setError(requestError.message || 'Could not load claim details.')
    }
  }

  const act = async (claim, decision) => {
    const selectionId = selectionGeneration.current
    setSavingId(claim.id)
    setError('')
    setNotice('')
    try {
      await claimsApi.reviewClaim(claim.id, decision, note.trim() || undefined)
      if (selectionId === selectionGeneration.current) setSelected(null)
      setNotice(decision === 'APPROVED' ? 'Claim approved.' : 'Claim rejected.')
      setRefreshKey((value) => value + 1)
    } catch (requestError) {
      if (selectionId === selectionGeneration.current) setError(requestError.message || 'Could not update claim.')
    } finally {
      if (selectionId === selectionGeneration.current) setSavingId('')
    }
  }

  const markReturned = async (claim) => {
    const selectionId = selectionGeneration.current
    setSavingId(claim.id)
    setError('')
    try {
      await claimsApi.markReturned(claim.id)
      if (selectionId === selectionGeneration.current) setSelected(null)
      setNotice('Item marked as returned.')
      setRefreshKey((value) => value + 1)
    } catch (requestError) {
      if (selectionId === selectionGeneration.current) setError(requestError.message || 'Could not mark item as returned.')
    } finally {
      if (selectionId === selectionGeneration.current) setSavingId('')
    }
  }

  return (
    <section className="admin-page">
      <h1 className="page-title">Claims</h1>
      <p>Review ownership answers and update claim decisions.</p>
      {notice && <Alert type="success">{notice}</Alert>}
      {error && <Alert type="error">{error}</Alert>}
      <div className="admin-users__filters">
        <Select label="Claim status" name="claimStatus" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); selectionGeneration.current += 1; setSelected(null) }} placeholder="All statuses" options={statuses.map((value) => ({ value, label: value.replaceAll('_', ' ') }))} />
      </div>
      {loading ? <p role="status">Loading claims…</p> : claims.length === 0 ? <div className="empty-state"><h2 className="empty-state__title">No claims found</h2><p className="empty-state__message">Try another status filter.</p></div> : (
        <div className="admin-users__table-wrap">
          <table className="admin-users__table">
            <thead><tr><th>Item</th><th>Claimant</th><th>Status</th><th>Submitted</th><th>Actions</th></tr></thead>
            <tbody>{claims.map((claim) => <tr key={claim.id}>
              <td><strong>{claim.item?.title || 'Item'}</strong><br /><span>{claim.item?.category || ''}</span></td>
              <td>{claim.claimant?.displayName || claim.claimant?.universityEmail || 'Unknown'}</td>
              <td><StatusBadge status={claim.status} /></td>
              <td>{dateText(claim.submittedAt)}</td>
              <td><Button variant="secondary" onClick={() => openClaim(claim.id)}>Review</Button></td>
            </tr>)}</tbody>
          </table>
        </div>
      )}
      <Pagination page={page} totalPages={Math.ceil(total / PAGE_SIZE)} onChange={setPage} />
      {selected && <section className="admin-detail" aria-labelledby="claim-detail-title">
        <div className="admin-detail__heading"><h2 id="claim-detail-title">Claim review</h2><Button variant="secondary" onClick={() => { selectionGeneration.current += 1; setSelected(null) }}>Close</Button></div>
        <p><strong>Item:</strong> {selected.item?.title} · {selected.item?.category}</p>
        <p><strong>Claimant:</strong> {selected.claimant?.displayName} ({selected.claimant?.universityEmail})</p>
        {selected.item?.description && <p><strong>Item description:</strong> {selected.item.description}</p>}
        {selected.privateDescription && <p><strong>Private item details:</strong> {selected.privateDescription}</p>}
        <h3>Verification answers</h3>
        {selected.answers?.length ? <ul>{selected.answers.map((answer) => <li key={answer.questionId}><strong>{answer.questionText || 'Question'}:</strong> {answer.answerText}</li>)}</ul> : <p>No answers attached.</p>}
        {(selected.status === 'SUBMITTED' || selected.status === 'UNDER_REVIEW') && <>
          <TextInput label="Review note (optional)" name="reviewNote" value={note} onChange={(event) => setNote(event.target.value)} />
          <Button loading={savingId === selected.id} onClick={() => act(selected, 'APPROVED')}>Approve claim</Button>{' '}
          <Button variant="danger" loading={savingId === selected.id} onClick={() => act(selected, 'REJECTED')}>Reject claim</Button>
        </>}
        {selected.status === 'APPROVED' && <Button loading={savingId === selected.id} onClick={() => markReturned(selected)}>Mark returned</Button>}
      </section>}
    </section>
  )
}

export default Claims
