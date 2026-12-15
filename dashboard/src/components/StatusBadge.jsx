// Colored status label that always shows text. Props: status (API value such as "CLAIM_PENDING").
// Item statuses: OPEN, CLAIM_PENDING, APPROVED, RETURNED, CLOSED, EXPIRED, DISPOSED.
// Claim statuses: SUBMITTED, UNDER_REVIEW, APPROVED, REJECTED, WITHDRAWN, RETURNED.
const STATUSES = {
  OPEN: { label: 'Open', tone: 'open' },
  CLAIM_PENDING: { label: 'Claim pending', tone: 'pending' },
  SUBMITTED: { label: 'Submitted', tone: 'pending' },
  UNDER_REVIEW: { label: 'Under review', tone: 'pending' },
  APPROVED: { label: 'Approved', tone: 'approved' },
  RETURNED: { label: 'Returned', tone: 'returned' },
  REJECTED: { label: 'Rejected', tone: 'rejected' },
  CLOSED: { label: 'Closed', tone: 'neutral' },
  WITHDRAWN: { label: 'Withdrawn', tone: 'neutral' },
  EXPIRED: { label: 'Expired', tone: 'neutral' },
  DISPOSED: { label: 'Disposed', tone: 'neutral' },
}

function humanize(status) {
  const text = String(status ?? '').toLowerCase().replace(/_/g, ' ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

function StatusBadge({ status }) {
  const known = STATUSES[status]
  return <span className={`badge badge--${known ? known.tone : 'neutral'}`}>{known ? known.label : humanize(status)}</span>
}

export default StatusBadge
