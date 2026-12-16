// Development-only preview of the shared components (route /dev/components, not in production builds).
import { useState } from 'react'
import Alert from '../components/Alert.jsx'
import Button from '../components/Button.jsx'
import EmptyState from '../components/EmptyState.jsx'
import Pagination from '../components/Pagination.jsx'
import Select from '../components/Select.jsx'
import Spinner from '../components/Spinner.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import TextArea from '../components/TextArea.jsx'
import TextInput from '../components/TextInput.jsx'

const STATUSES = ['OPEN', 'CLAIM_PENDING', 'APPROVED', 'RETURNED', 'REJECTED', 'CLOSED', 'WITHDRAWN']

function DevComponents() {
  const [page, setPage] = useState(2)
  const [loading, setLoading] = useState(false)

  const fakeSubmit = () => {
    setLoading(true)
    setTimeout(() => setLoading(false), 1500)
  }

  return (
    <div className="dev-stack">
      <h1 className="page-title">Component preview</h1>

      <section className="dev-stack">
        <h2>Buttons</h2>
        <div className="dev-row">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="danger">Danger</Button>
          <Button disabled>Disabled</Button>
          <Button loading={loading} onClick={fakeSubmit}>
            Click to load
          </Button>
        </div>
      </section>

      <section className="dev-stack">
        <h2>Fields</h2>
        <TextInput label="Email" name="email" type="email" hint="Use your university email." required />
        <TextInput label="Password" name="password" type="password" error="Password must be at least 8 characters" />
        <TextArea label="Description" name="description" hint="Do not write details only the owner knows." />
        <Select
          label="Location"
          name="location"
          placeholder="All locations"
          options={[
            { value: '1', label: 'Library' },
            { value: '2', label: 'Cafeteria' },
          ]}
        />
      </section>

      <section className="dev-stack">
        <h2>Alerts</h2>
        <Alert type="success">Claim submitted. An administrator will review it.</Alert>
        <Alert type="error" title="Could not sign in">Invalid email or password.</Alert>
        <Alert type="info">Items with ID numbers are never shown publicly.</Alert>
      </section>

      <section className="dev-stack">
        <h2>Status badges</h2>
        <div className="dev-row">
          {STATUSES.map((status) => (
            <StatusBadge key={status} status={status} />
          ))}
        </div>
      </section>

      <section className="dev-stack">
        <h2>Spinner, empty state, pagination</h2>
        <Spinner />
        <EmptyState title="No items yet" message="Try another search, or report a found item." />
        <Pagination page={page} totalPages={5} onChange={setPage} />
      </section>
    </div>
  )
}

export default DevComponents
