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

// Shared styles.
const tag = 'rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-700'
const heading = 'm-0 text-lg font-semibold text-[#063277]'
const MAX_ALERTS = 5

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
  const full = (alerts?.length ?? 0) >= MAX_ALERTS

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
    <section className="space-y-6 py-6">
      <header className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="m-0 text-3xl font-bold tracking-tight text-[#063277]">My alerts</h1>
          <p className="mt-1 text-slate-600">We send you an email when a matching found item is reported.</p>
        </div>
        {alerts && (
          <div className="sm:w-48">
            <p className="m-0 mb-2 text-sm font-semibold text-slate-700 sm:text-right">{alerts.length} of {MAX_ALERTS} alerts used</p>
            <div className="flex gap-1" aria-hidden="true">
              {Array.from({ length: MAX_ALERTS }, (_, i) => (
                <span key={i} className={`h-2 flex-1 rounded-full ${i < alerts.length ? 'bg-[#063277]' : 'bg-slate-200'}`} />
              ))}
            </div>
          </div>
        )}
      </header>

      {error && <Alert type="error">{error}</Alert>}

      <div className="grid items-start gap-6 lg:grid-cols-[22rem_1fr]">
        <form className="rounded-2xl border border-slate-200 bg-slate-50 p-5" onSubmit={submit}>
          <fieldset className="m-0 flex min-w-0 flex-col gap-4 border-0 p-0 disabled:opacity-60 [&_.field]:mb-0!" disabled={full || !alerts || busy}>
            <legend className="sr-only">New alert</legend>
            <h2 className={heading} aria-hidden="true">New alert</h2>
            <Select label="Category" placeholder="Any category" options={CATEGORIES} value={category} onChange={(e) => setCategory(e.target.value)} />
            <Select label="Location" placeholder="Any location" options={locations.map((l) => ({ value: l.id, label: l.name }))} value={location} onChange={(e) => setLocation(e.target.value)} />
            <TextInput label="Keyword" value={word} onChange={(e) => setWord(e.target.value)} />
            <Button type="button" variant="secondary" onClick={addWord}>Add keyword</Button>
            {keywords.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {keywords.map((k) => (
                  <button key={k} type="button" aria-label={`Remove keyword ${k}`}
                    className="min-h-11 cursor-pointer rounded-full border border-[var(--color-primary-tint)] bg-white px-4 font-semibold text-[var(--color-primary)] hover:bg-[var(--color-primary-soft)]"
                    onClick={() => setKeywords(keywords.filter((x) => x !== k))}>
                    {k} ✕
                  </button>
                ))}
              </div>
            )}
            <Button type="submit">Create alert</Button>
          </fieldset>
          {full && <p className="mt-3 mb-0 text-sm font-semibold text-slate-700">You can have at most {MAX_ALERTS} alerts. Delete one first.</p>}
        </form>

        <div className="min-w-0 space-y-3">
          <h2 className={heading}>Active alerts</h2>
          {!alerts && !error && <Spinner />}
          {alerts?.length === 0 && (
            <p className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-slate-600">You have no alerts yet. Create your first one with the form.</p>
          )}
          {alerts?.length > 0 && (
            <ul className="m-0 list-none divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white p-0">
              {alerts.map((a) => (
                <li key={a.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 break-words">
                    <h3 className="m-0 font-semibold text-slate-900">{a.category ? categoryLabel(a.category) : 'Any category'}</h3>
                    <p className="m-0 text-sm text-slate-600">{place(a)}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {a.keywords?.length ? a.keywords.map((k) => <span key={k} className={tag}>{k}</span>) : <span className="text-sm text-slate-500">No keywords</span>}
                    </div>
                  </div>
                  <Button variant="danger" onClick={() => window.confirm('Delete this alert?') && deleteAlert(a.id).then(load).catch(fail)}>Delete</Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  )
}

export default MyAlerts