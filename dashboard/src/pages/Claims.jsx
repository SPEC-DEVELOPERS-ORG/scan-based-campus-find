import { useCallback, useEffect, useRef, useState } from 'react'
import Alert from '../components/Alert.jsx'
import Button from '../components/Button.jsx'
import Pagination from '../components/Pagination.jsx'
import Select from '../components/Select.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import TextInput from '../components/TextInput.jsx'
import { claimsApi } from '../api'

// Styles for this page only. Plain CSS, mobile first.
const styles = `
.claims { display: flex; flex-direction: column; gap: 1.25rem; padding: 1.5rem 0; }
.claims__header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 1rem; padding: clamp(1rem, 4vw, 1.5rem); border-radius: 16px; background: linear-gradient(120deg, var(--color-primary), var(--color-primary-strong)); color: #fff; }
.claims__title { margin: 0; font-size: 1.75rem; color: #fff; }
.claims__lead { margin: .25rem 0 0; color: var(--color-primary-tint); }
.claims__filter { min-width: 14rem; padding: .75rem 1rem; border-radius: 12px; background: #fff; color: var(--color-accent-foreground); }
.claims__layout { display: grid; gap: 1.25rem; align-items: start; grid-template-columns: minmax(0, 1fr); }
.claims__panel { background: #fff; border: 1px solid var(--color-border); border-radius: 16px; overflow: hidden; box-shadow: 0 4px 16px rgba(6, 50, 119, .08); }
.claims__message { margin: 0; padding: 2.5rem 1rem; text-align: center; color: var(--color-text-muted); }
.claims__table { width: 100%; border-collapse: collapse; text-align: left; }
.claims__table thead { display: none; }
.claims__table tbody, .claims__table tr, .claims__table td { display: block; }
.claims__table tr { padding: .75rem 1rem; border-bottom: 1px solid var(--color-border); }
.claims__table td { display: flex; justify-content: space-between; align-items: center; gap: 1rem; padding: .375rem 0; overflow-wrap: anywhere; }
.claims__table td::before { content: attr(data-label); font-size: .875rem; color: var(--color-text-muted); }
.claims__table tbody tr:hover { background: var(--color-bg); }
.claims__table tbody tr.is-selected { background: var(--color-primary-soft); }
.claims__sub { display: block; font-size: .875rem; color: var(--color-text-muted); }

/* The review panel comes first on narrow screens, so it is easy to find. */
.claims__review { order: -1; padding: 1.25rem; overflow-wrap: anywhere; border-top: 4px solid var(--color-accent); }
.claims__review-head { display: flex; justify-content: space-between; align-items: center; gap: 1rem; }
.claims__review h2 { margin: 0; font-size: 1.25rem; color: var(--color-primary); }
.claims__review h3 { margin: 1.25rem 0 .5rem; font-size: 1rem; }
.claims__facts { margin: 1rem 0 0; }
.claims__facts dt { margin-top: .75rem; font-size: .875rem; color: var(--color-text-muted); }
.claims__facts dd { margin: 0; font-weight: 600; }
.claims__answers { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: .5rem; }
.claims__answers li { padding: .75rem; background: var(--color-primary-soft); border-radius: 10px; }
.claims__answers p { margin: .25rem 0 0; }
.claims__actions { display: flex; flex-wrap: wrap; gap: .75rem; margin-top: 1.25rem; }

.claims .btn { min-height: 44px; border-radius: 10px; font-weight: 600; }
.claims .btn--primary { background: var(--color-primary); border: 1px solid var(--color-primary); color: #fff; }
.claims .btn--secondary { background: #fff; border: 1px solid var(--color-border-strong); color: var(--color-primary); }
.claims .btn--danger { background: #fff; border: 1px solid rgb(6 50 119 / 24%); color: #04245a; }
.claims .btn:hover:not(:disabled) { filter: brightness(.95); }
.claims .control { border: 1px solid var(--color-border-strong); border-radius: 10px; min-height: 44px; }
.claims .btn:focus-visible, .claims .control:focus-visible { outline: 3px solid var(--color-accent); outline-offset: 2px; }

@media (min-width: 1100px) {
  .claims__table thead { display: table-header-group; }
  .claims__table tbody { display: table-row-group; }
  .claims__table tr { display: table-row; padding: 0; }
  .claims__table th, .claims__table td { display: table-cell; padding: .875rem 1rem; vertical-align: middle; border-bottom: 1px solid var(--color-border); }
  .claims__table th { background: var(--color-primary-soft); color: var(--color-primary); font-size: .875rem; }
  .claims__table td::before { content: none; }
}
@media (min-width: 1200px) {
  .claims__layout.has-review { grid-template-columns: minmax(0, 1fr) 24rem; }
  .claims__review { order: 0; }
}
`

const PAGE_SIZE = 10
const statuses = ['SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'WITHDRAWN', 'RETURNED', 'EXPIRED']
const dateText = (value) => value ? new Date(value).toLocaleString() : '—'

// ---- Claim list ----

function ClaimsTable({ claims, selectedId, onReview }) {
  return (
    <table className="claims__table">
      <thead>
        <tr>
          <th scope="col">Item</th>
          <th scope="col">Claimant</th>
          <th scope="col">Status</th>
          <th scope="col">Submitted</th>
          <th scope="col">Actions</th>
        </tr>
      </thead>
      <tbody>
        {claims.map((claim) => (
          <tr key={claim.id} className={claim.id === selectedId ? 'is-selected' : undefined}>
            <td data-label="Item">
              <div>
                <strong>{claim.item?.title || 'Item'}</strong>
                <span className="claims__sub">{claim.item?.category || ''}</span>
              </div>
            </td>
            <td data-label="Claimant">{claim.claimant?.displayName || claim.claimant?.universityEmail || 'Unknown'}</td>
            <td data-label="Status"><StatusBadge status={claim.status} /></td>
            <td data-label="Submitted">{dateText(claim.submittedAt)}</td>
            <td data-label="Actions"><Button variant="secondary" onClick={() => onReview(claim.id)}>Review</Button></td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

// ---- Review panel ----

function ReviewPanel({ claim, note, onNoteChange, saving, onClose, onDecide, onReturned }) {
  const ref = useRef(null)
  // Bring the panel into view when a claim is opened.
  useEffect(() => { ref.current?.scrollIntoView({ block: 'nearest' }) }, [claim.id])
  const pending = claim.status === 'SUBMITTED' || claim.status === 'UNDER_REVIEW'

  return (
    <section ref={ref} className="claims__panel claims__review" aria-labelledby="claim-detail-title">
      <div className="claims__review-head">
        <h2 id="claim-detail-title">Claim review</h2>
        <Button variant="secondary" onClick={onClose}>Close</Button>
      </div>

      <dl className="claims__facts">
        <dt>Item</dt>
        <dd>{claim.item?.title} · {claim.item?.category}</dd>
        <dt>Claimant</dt>
        <dd>{claim.claimant?.displayName} ({claim.claimant?.universityEmail})</dd>
        {claim.item?.description && <><dt>Item description</dt><dd>{claim.item.description}</dd></>}
        {claim.privateDescription && <><dt>Private item details</dt><dd>{claim.privateDescription}</dd></>}
      </dl>

      <h3>Verification answers</h3>
      {claim.answers?.length ? (
        <ul className="claims__answers">
          {claim.answers.map((answer) => (
            <li key={answer.questionId}>
              <strong>{answer.questionText || 'Question'}</strong>
              <p>{answer.answerText}</p>
            </li>
          ))}
        </ul>
      ) : <p>No answers attached.</p>}

      {pending && (
        <>
          <h3>Decision</h3>
          <TextInput label="Review note (optional)" name="reviewNote" value={note} onChange={(event) => onNoteChange(event.target.value)} />
          <div className="claims__actions">
            <Button loading={saving} onClick={() => onDecide(claim, 'APPROVED')}>Approve claim</Button>
            <Button variant="danger" loading={saving} onClick={() => onDecide(claim, 'REJECTED')}>Reject claim</Button>
          </div>
        </>
      )}
      {claim.status === 'APPROVED' && (
        <div className="claims__actions">
          <Button loading={saving} onClick={() => onReturned(claim)}>Mark returned</Button>
        </div>
      )}
    </section>
  )
}

// ---- Page ----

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

  const closeClaim = () => {
    selectionGeneration.current += 1
    setSelected(null)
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

  const changeStatus = (event) => {
    setStatus(event.target.value)
    setPage(1)
    closeClaim()
  }

  return (
    <section className="claims">
      <style>{styles}</style>

      <header className="claims__header">
        <div>
          <h1 className="claims__title">Claims</h1>
          <p className="claims__lead">Review ownership answers and update claim decisions.</p>
        </div>
        <div className="claims__filter">
          <Select label="Claim status" name="claimStatus" value={status} onChange={changeStatus} placeholder="All statuses" options={statuses.map((value) => ({ value, label: value.replaceAll('_', ' ') }))} />
        </div>
      </header>

      {notice && <Alert type="success">{notice}</Alert>}
      {error && <Alert type="error">{error}</Alert>}

      <div className={`claims__layout${selected ? ' has-review' : ''}`}>
        <div className="claims__panel">
          {loading ? (
            <p role="status" className="claims__message">Loading claims…</p>
          ) : claims.length === 0 ? (
            <div className="claims__message">
              <h2>No claims found</h2>
              <p>Try another status filter.</p>
            </div>
          ) : (
            <ClaimsTable claims={claims} selectedId={selected?.id} onReview={openClaim} />
          )}
        </div>

        {selected && (
          <ReviewPanel claim={selected} note={note} onNoteChange={setNote} saving={savingId === selected.id}
            onClose={closeClaim} onDecide={act} onReturned={markReturned} />
        )}
      </div>

      <Pagination page={page} totalPages={Math.ceil(total / PAGE_SIZE)} onChange={setPage} />
    </section>
  )
}

export default Claims
