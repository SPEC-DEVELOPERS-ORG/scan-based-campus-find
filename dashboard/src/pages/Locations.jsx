import { useCallback, useEffect, useState } from 'react'
import { formatApiError, request } from '../api'
import Alert from '../components/Alert.jsx'
import Button from '../components/Button.jsx'
import Spinner from '../components/Spinner.jsx'
import TextInput from '../components/TextInput.jsx'

function Locations() {
  const [list, setList] = useState(null)
  const [name, setName] = useState('')
  const [buildingCode, setCode] = useState('')
  const [editing, setEditing] = useState(null)
  const [notice, setNotice] = useState(null)
  const fail = (e) => {
    const { message, fields } = formatApiError(e)
    setNotice({ type: 'error', text: [message, ...Object.values(fields)].join(' ') })
  }
  const load = useCallback(() => request('GET', '/admin/locations').then(setList).catch(fail), [])
  useEffect(() => { load() }, [load])

  async function save(method, path, body, text) {
    setNotice(null)
    try {
      await request(method, path, { body })
      setNotice({ type: 'success', text })
      await load()
      return true
    } catch (e) {
      fail(e)
      return false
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
    <section>
      <h1 className="page-title">Locations</h1>
      {notice && <Alert type={notice.type}>{notice.text}</Alert>}
      <form onSubmit={create}>
        <TextInput label="Name" required minLength={2} maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
        <TextInput label="Building code (optional)" maxLength={20} value={buildingCode} onChange={(e) => setCode(e.target.value)} />
        <Button type="submit">Add location</Button>
      </form>
      {editing && (
        <form onSubmit={rename}>
          <TextInput label="New name" required minLength={2} maxLength={80} value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
          <Button type="submit">Save</Button>
          <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
        </form>
      )}
      {!list && !notice && <Spinner />}
      {list && (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', textAlign: 'left' }}>
            <thead><tr><th>Name</th><th>Code</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {list.map((l) => (
                <tr key={l.id}>
                  <td>{l.name}</td>
                  <td>{l.buildingCode ?? '—'}</td>
                  <td>{l.isActive ? 'Active' : 'Inactive'}</td>
                  <td>
                    <Button variant="secondary" onClick={() => setEditing({ id: l.id, name: l.name })}>Edit</Button>
                    <Button variant={l.isActive ? 'danger' : 'secondary'} onClick={() => toggle(l)}>{l.isActive ? 'Deactivate' : 'Activate'}</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

export default Locations
