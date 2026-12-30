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

// One titled card for each group of components.
function Panel({ title, children }) {
  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <h2 className="m-0 text-lg font-semibold text-[#063277]">{title}</h2>
      {children}
    </section>
  )
}

function DevComponents() {
  const [page, setPage] = useState(2)
  const [loading, setLoading] = useState(false)

  const fakeSubmit = () => {
    setLoading(true)
    setTimeout(() => setLoading(false), 1500)
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5 py-6">
      <div className="rounded-2xl bg-[#063277] px-6 py-8 text-white shadow-md">
        <h1 className="m-0 text-3xl font-bold tracking-tight">Component preview</h1>
        <p className="mt-2 text-white/90">Check every shared component in one place.</p>
      </div>

      <Panel title="Buttons">
        <div className="flex flex-wrap gap-3">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="danger">Danger</Button>
          <Button disabled>Disabled</Button>
          <Button loading={loading} onClick={fakeSubmit}>
            Click to load
          </Button>
        </div>
      </Panel>

      <Panel title="Fields">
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
      </Panel>

      <Panel title="Alerts">
        <Alert type="success">Claim submitted. An administrator will review it.</Alert>
        <Alert type="error" title="Could not sign in">Invalid email or password.</Alert>
        <Alert type="info">Items with ID numbers are never shown publicly.</Alert>
      </Panel>

      <Panel title="Status badges">
        <div className="flex flex-wrap gap-2">
          {STATUSES.map((status) => (
            <StatusBadge key={status} status={status} />
          ))}
        </div>
      </Panel>

      <Panel title="Spinner, empty state, pagination">
        <Spinner />
        <EmptyState title="No items yet" message="Try another search, or report a found item." />
        <Pagination page={page} totalPages={5} onChange={setPage} />
      </Panel>
    </div>
  )
}

export default DevComponents