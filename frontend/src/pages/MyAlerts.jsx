import { useCallback, useEffect, useRef, useState } from 'react'
import { createAlert, deleteAlert, listAlerts } from '../api/alerts.js'
import { formatApiError } from '../api/client.js'
import { listLocations } from '../api/locations.js'
import Alert from '../components/Alert.jsx'
import Button from '../components/Button.jsx'
import Select from '../components/Select.jsx'
import Spinner from '../components/Spinner.jsx'
import TextInput from '../components/TextInput.jsx'
import { CATEGORIES, categoryLabel } from '../constants/categories.js'

function MyAlerts() {
  const [alerts, setAlerts] = useState(null)
  const [locations, setLocations] = useState([])
  const [category, setCategory] = useState('')
  const [location, setLocation] = useState('')
  const [word, setWord] = useState('')
  const [keywords, setKeywords] = useState([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const generation = useRef(0)
  const fail = (e) => {
    const { message, fields } = formatApiError(e)
    setError([message, ...Object.values(fields)].join(' '))
  }
  // Only the newest reload may update the list.
  const load = useCallback(() => {
    const mine = ++generation.current
    return listAlerts()
      .then((data) => mine === generation.current && setAlerts(data))
      .catch((e) => mine === generation.current && fail(e))
  }, [])
  useEffect(() => {
    load()
    listLocations().then(setLocations).catch(fail)
  }, [load])
  const full = (alerts?.length ?? 0) >= 5

  function addWord() {
    const w = word.trim()
    if (w.length < 2 || w.length > 30 || /\s/.test(w) || keywords.length >= 5) return setError('Add up to 5 single words of 2 to 30 characters.')
    if (!keywords.includes(w)) setKeywords([...keywords, w])
    setWord('')
    setError('')
  }

  async function submit(e) {
    e.preventDefault()
    if (busy) return
    setError('')
    if (word.trim()) return setError('Press "Add keyword" first, or clear the keyword box.')
    if (!category && !location && !keywords.length) return setError('Choose a category, a location or a keyword.')
    setBusy(true)
    try {
      await createAlert({ ...(category && { category }), ...(location && { location }), ...(keywords.length && { keywords }) })
      setCategory('')
      setLocation('')
      setKeywords([])
      await load()
    } catch (err) {
      fail(err)
    } finally {
      setBusy(false)
    }
  }

  const place = (a) => {
    const id = a.location?.id ?? a.location
    return id ? (a.location?.name ?? locations.find((l) => l.id === id)?.name ?? 'Selected location') : 'Any location'
  }

  return (
    <section className="stack">
      <h1 className="page-title">My alerts</h1>
      <p>We send you an email when a matching found item is reported.</p>
      {error && <Alert type="error">{error}</Alert>}
      {!alerts && !error && <Spinner />}
      {alerts?.length === 0 && <p>You have no alerts yet.</p>}
      <ul>
        {alerts?.map((a) => (
          <li key={a.id}>
            {a.category ? categoryLabel(a.category) : 'Any category'} · {place(a)} · {a.keywords?.join(', ') || 'no keywords'}{' '}
            <Button variant="danger" onClick={() => window.confirm('Delete this alert?') && deleteAlert(a.id).then(load).catch(fail)}>Delete</Button>
          </li>
        ))}
      </ul>
      {full && <Alert>You can have at most 5 alerts. Delete one first.</Alert>}
      <form onSubmit={submit}>
        <fieldset className="stack" disabled={full || !alerts || busy}>
          <legend>New alert</legend>
          <Select label="Category" placeholder="Any category" options={CATEGORIES} value={category} onChange={(e) => setCategory(e.target.value)} />
          <Select label="Location" placeholder="Any location" options={locations.map((l) => ({ value: l.id, label: l.name }))} value={location} onChange={(e) => setLocation(e.target.value)} />
          <TextInput label="Keyword" value={word} onChange={(e) => setWord(e.target.value)} />
          <Button variant="secondary" onClick={addWord}>Add keyword</Button>
          <div>{keywords.map((k) => <Button key={k} variant="secondary" onClick={() => setKeywords(keywords.filter((x) => x !== k))}>{k} ✕</Button>)}</div>
          <Button type="submit">Create alert</Button>
        </fieldset>
      </form>
    </section>
  )
}

export default MyAlerts
