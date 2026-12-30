import { useCallback, useEffect, useRef, useState } from 'react'
import { formatApiError, request } from '../api'
import Alert from '../components/Alert.jsx'
import Button from '../components/Button.jsx'
import Spinner from '../components/Spinner.jsx'
import TextInput from '../components/TextInput.jsx'

// Styles for this page only. Plain CSS, mobile first.
const styles = `
.locations { display: flex; flex-direction: column; gap: 1.25rem; padding: 1.5rem 0; }
.locations__header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 1rem; padding: clamp(1rem, 4vw, 1.5rem); border-radius: 16px; background: linear-gradient(120deg, var(--color-primary), var(--color-primary-strong)); color: #fff; }
.locations__title { margin: 0; font-size: 1.75rem; color: #fff; }
.locations__lead { margin: .25rem 0 0; color: var(--color-primary-tint); }
.locations__count { margin: 0; padding: .5rem 1.25rem; text-align: center; background: var(--color-accent); color: var(--color-accent-foreground); border-radius: 14px; }
.locations__count strong { display: block; font-size: 1.5rem; }
.locations__count span { font-size: .875rem; }
.locations__body { display: flex; flex-direction: column; gap: 1.25rem; border: 0; margin: 0; min-width: 0; padding: 0; }
.locations__card, .locations__panel { background: #fff; border: 1px solid var(--color-border); border-radius: 16px; box-shadow: 0 4px 16px rgba(6, 50, 119, .08); }
.locations__card { padding: 1.25rem; }
.locations__card--edit { border: 2px solid var(--color-accent); }
.locations__heading { margin: 0 0 1rem; font-size: 1.125rem; color: var(--color-primary); }
.locations__form { display: grid; gap: 1rem; align-items: end; }
.locations__form .field { margin-bottom: 0; }
.locations__actions { display: flex; flex-wrap: wrap; gap: .5rem; }
.locations__panel { overflow-x: auto; }
.locations__message { margin: 0; padding: 2.5rem 1rem; text-align: center; color: var(--color-text-muted); }
.locations__table { width: 100%; border-collapse: collapse; text-align: left; }
.locations__table thead { display: none; }
.locations__table tbody, .locations__table tr, .locations__table td { display: block; }
.locations__table tr { padding: .75rem 1rem; border-bottom: 1px solid var(--color-border); }
.locations__table td { display: flex; justify-content: space-between; align-items: center; gap: 1rem; padding: .375rem 0; overflow-wrap: anywhere; }
.locations__table td::before { content: attr(data-label); font-size: .875rem; color: var(--color-text-muted); }
.locations__table tbody tr:hover { background: var(--color-bg); }
.locations__status { padding: .25rem .75rem; border-radius: 999px; font-size: .875rem; font-weight: 600; background: rgb(0 0 0 / 6%); color: #000000; }
.locations__status--active { background: rgb(6 50 119 / 6%); color: #063277; }

.locations .btn { min-height: 44px; border-radius: 10px; font-weight: 600; }
.locations .btn--primary { background: var(--color-primary); border: 1px solid var(--color-primary); color: #fff; }
.locations .btn--secondary { background: #fff; border: 1px solid var(--color-border-strong); color: var(--color-primary); }
.locations .btn--danger { background: #fff; border: 1px solid rgb(6 50 119 / 24%); color: #04245a; }
.locations .btn:hover:not(:disabled) { filter: brightness(.95); }
.locations .btn:disabled { opacity: .5; cursor: not-allowed; }
.locations .control { border: 1px solid var(--color-border-strong); border-radius: 10px; min-height: 44px; }
.locations .btn:focus-visible, .locations .control:focus-visible { outline: 3px solid var(--color-accent); outline-offset: 2px; }

@media (min-width: 800px) {
  .locations__form { grid-template-columns: 2fr 1fr auto; }
  .locations__card--edit .locations__form { grid-template-columns: 1fr auto; }
  .locations__table thead { display: table-header-group; }
  .locations__table tbody { display: table-row-group; }
  .locations__table tr { display: table-row; padding: 0; }
  .locations__table th, .locations__table td { display: table-cell; padding: .875rem 1rem; vertical-align: middle; border-bottom: 1px solid var(--color-border); }
  .locations__table th { background: var(--color-primary-soft); color: var(--color-primary); font-size: .875rem; }
  .locations__table td::before { content: none; }
}
`

function Locations() {
  const [list, setList] = useState(null)
  const [name, setName] = useState('')
  const [buildingCode, setCode] = useState('')
  const [editing, setEditing] = useState(null)
  const [notice, setNotice] = useState(null)
  const [busy, setBusy] = useState(false)
  const generation = useRef(0)
  const fail = (e) => {
    const { message, fields } = formatApiError(e)
    setNotice({ type: 'error', text: [message, ...Object.values(fields)].join(' ') })
  }
  // Only the newest refresh may update the table or show an error.
  const load = useCallback(() => {
    const mine = ++generation.current
    return request('GET', '/admin/locations')
      .then((data) => mine === generation.current && setList(data))
      .catch((e) => mine === generation.current && fail(e))
  }, [])
  useEffect(() => { load() }, [load])

  async function save(method, path, body, text) {
    if (busy) return false
    setNotice(null)
    setBusy(true)
    try {
      await request(method, path, { body })
      setNotice({ type: 'success', text })
      await load()
      return true
    } catch (e) {
      fail(e)
      return false
    } finally {
      setBusy(false)
    }
  }

  async function create(e) {
    e.preventDefault()
    const body = { name: name.trim(), ...(buildingCode.trim() && { buildingCode: buildingCode.trim() }) }
    if (await save('POST', '/admin/locations', body, 'Location created.')) {
      setName('')
      setCode('')
    }
  }

  async function rename(e) {
    e.preventDefault()
    if (await save('PATCH', `/admin/locations/${editing.id}`, { name: editing.name.trim() }, 'Location updated.')) setEditing(null)
  }

  function toggle(l) {
    if (l.isActive && !window.confirm(`Deactivate ${l.name}?`)) return
    save('PATCH', `/admin/locations/${l.id}`, { isActive: !l.isActive }, l.isActive ? 'Location deactivated.' : 'Location activated.')
  }

  return (
    <section className="locations">
      <style>{styles}</style>

      <header className="locations__header">
        <div>
          <h1 className="locations__title">Locations</h1>
          <p className="locations__lead">Add and manage the places where items are lost or found.</p>
        </div>
        <p className="locations__count">
          <strong>{list ? list.filter((l) => l.isActive).length : '…'}</strong>
          <span>Active locations</span>
        </p>
      </header>

      {notice && <Alert type={notice.type}>{notice.text}</Alert>}

      {/* While a save is running everything is disabled, so no draft can be lost. */}
      <fieldset className="locations__body" disabled={busy}>
        <div className="locations__card">
          <h2 className="locations__heading">Add a location</h2>
          <form className="locations__form" onSubmit={create}>
            <TextInput label="Name" required minLength={2} maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
            <TextInput label="Building code (optional)" maxLength={20} value={buildingCode} onChange={(e) => setCode(e.target.value)} />
            <Button type="submit">Add location</Button>
          </form>
        </div>

        {editing && (
          <div className="locations__card locations__card--edit">
            <h2 className="locations__heading">Rename location</h2>
            <form className="locations__form" onSubmit={rename}>
              <TextInput label="New name" required minLength={2} maxLength={80} value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
              <div className="locations__actions">
                <Button type="submit">Save</Button>
                <Button type="button" variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
              </div>
            </form>
          </div>
        )}

        {!list && !notice && <Spinner />}

        {list && (
          <div className="locations__panel">
            {list.length === 0 ? (
              <p className="locations__message">No locations yet. Add the first one above.</p>
            ) : (
              <table className="locations__table">
                <thead>
                  <tr><th scope="col">Name</th><th scope="col">Code</th><th scope="col">Status</th><th scope="col">Actions</th></tr>
                </thead>
                <tbody>
                  {list.map((l) => (
                    <tr key={l.id}>
                      <td data-label="Name"><strong>{l.name}</strong></td>
                      <td data-label="Code">{l.buildingCode ?? '—'}</td>
                      <td data-label="Status">
                        <span className={`locations__status${l.isActive ? ' locations__status--active' : ''}`}>
                          {l.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td data-label="Actions">
                        <div className="locations__actions">
                          <Button variant="secondary" onClick={() => setEditing({ id: l.id, name: l.name })}>Edit</Button>
                          <Button variant={l.isActive ? 'danger' : 'secondary'} onClick={() => toggle(l)}>{l.isActive ? 'Deactivate' : 'Activate'}</Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </fieldset>
    </section>
  )
}

export default Locations