import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { formatApiError, imageUrl } from '../api/client.js'
import { closeItem, getItem, updateItem } from '../api/items.js'
import { listLocations } from '../api/locations.js'
import Alert from '../components/Alert.jsx'
import Button from '../components/Button.jsx'
import ImageUpload from '../components/ImageUpload.jsx'
import Select from '../components/Select.jsx'
import Spinner from '../components/Spinner.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import TextArea from '../components/TextArea.jsx'
import TextInput from '../components/TextInput.jsx'
import { categoryLabel } from '../constants/categories.js'
import { useAuth } from '../context/useAuth.js'

// Shared styles.
const card = 'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6'
const primaryLink = 'flex min-h-11 items-center justify-center rounded-lg bg-[#063277] px-5 font-semibold text-white! no-underline hover:bg-[#04245a] sm:inline-flex'

// One labelled fact about the item. Empty values are not shown.
function Detail({ label, value }) {
  if (!value) return null
  return (
    <div>
      <dt className="text-sm text-slate-500">{label}</dt>
      <dd className="m-0 font-semibold break-words text-slate-900">{value}</dd>
    </div>
  )
}

function ItemDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const [state, setState] = useState({})
  const [edit, setEdit] = useState(null)
  const [locations, setLocations] = useState([])
  const [message, setMessage] = useState('')
  const latestId = useRef(id)

  // A new item id: forget the edit draft of the previous item.
  useEffect(() => {
    latestId.current = id
    setEdit(null)
  }, [id])

  const load = useCallback(
    () => getItem(id)
      .then((item) => latestId.current === id && setState({ id, item }))
      .catch((e) => latestId.current === id && setState({ id, error: [404, 422].includes(e.status) ? 'This item does not exist or is no longer listed.' : formatApiError(e).message })),
    [id],
  )
  useEffect(() => { load() }, [load, user])

  if (state.id !== id) return <Spinner label="Loading item" />
  if (state.error) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 py-6">
        <Alert type="error">{state.error}</Alert>
        <Link className="font-semibold text-[var(--color-primary)] underline" to="/items">Back to items</Link>
      </div>
    )
  }
  const { item } = state
  const open = item.status === 'OPEN'

  async function run(action) {
    setMessage('')
    try {
      await action()
      setEdit(null)
      await load()
    } catch (e) {
      const { message: text, fields } = formatApiError(e)
      setMessage([text, ...Object.values(fields)].join(' '))
    }
  }

  function startEdit() {
    setEdit({ title: item.title, description: item.description ?? '', location: item.location?.id ?? '' })
    listLocations().then(setLocations).catch((e) => setMessage(formatApiError(e).message))
  }

  const field = (name) => ({ name, value: edit[name], onChange: (e) => setEdit({ ...edit, [name]: e.target.value }) })

  return (
    <article className="mx-auto max-w-3xl space-y-4 py-6">
      <Link className="inline-flex min-h-11 items-center font-semibold text-[var(--color-primary)] underline underline-offset-4" to="/items">
        Back to items
      </Link>

      <header className="rounded-2xl bg-[#063277] px-6 py-8 text-white shadow-md">
        <h1 className="m-0 text-3xl font-bold tracking-tight break-words">{item.title}</h1>
        <div className="mt-3">
          <StatusBadge status={item.status} />
        </div>
      </header>

      {item.images?.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-3">
          {item.images.map((img, i) => (
            <img key={img.id} className="aspect-square w-full rounded-xl border border-slate-200 bg-slate-100 object-contain" src={imageUrl(img.url)} alt={`${item.title}, image ${i + 1}`} />
          ))}
        </div>
      )}

      <section className={`${card} space-y-4`} aria-label="Item details">
        {item.description && <p className="m-0 whitespace-pre-wrap break-words text-slate-700">{item.description}</p>}
        <dl className="m-0 grid gap-4 sm:grid-cols-2">
          <Detail label="Report type" value={item.reportType === 'LOST' ? 'Lost' : 'Found'} />
          <Detail label="Category" value={categoryLabel(item.category)} />
          <Detail label="Location" value={item.location?.name} />
          <Detail label="Date and time" value={new Date(item.eventDate).toLocaleString()} />
        </dl>
      </section>

      {message && <Alert type="error">{message}</Alert>}

      {!user && <Link className={primaryLink} to="/login" state={{ from: { pathname: `/items/${id}` } }}>Sign in to claim</Link>}
      {user && item.isMine === false && item.reportType === 'FOUND' && ['OPEN', 'CLAIM_PENDING'].includes(item.status) && (
        <Link className={primaryLink} to={`/items/${id}/claim`}>This is mine</Link>
      )}

      {item.isMine && (
        <section className={`${card} space-y-4`}>
          <h2 className="m-0 text-lg font-semibold text-[#063277]">Your report</h2>
          {item.privateDescription && (
            <p className="m-0 rounded-lg bg-slate-100 p-4 break-words"><strong>Private description:</strong> {item.privateDescription}</p>
          )}
          {item.verificationQuestions?.length > 0 && (
            <div>
              <h3 className="m-0 font-semibold">Verification questions</h3>
              <ol className="mt-2 list-decimal pl-5 text-slate-700">{item.verificationQuestions.map((q) => <li key={q.id}>{q.text}</li>)}</ol>
            </div>
          )}
          {open && !edit && <Button variant="secondary" onClick={startEdit}>Edit</Button>}
          {open && edit && (
            <form className="flex flex-col gap-4 [&_.field]:mb-0!" onSubmit={(e) => { e.preventDefault(); run(() => updateItem(id, edit)) }}>
              <TextInput label="Title" required minLength={3} maxLength={100} {...field('title')} />
              <TextArea label="Description" maxLength={1000} {...field('description')} />
              <Select label="Location" required placeholder="Choose a location" options={locations.map((l) => ({ value: l.id, label: l.name }))} {...field('location')} />
              <div className="flex flex-wrap gap-3">
                <Button type="submit">Save</Button>
                <Button type="button" variant="secondary" onClick={() => setEdit(null)}>Cancel</Button>
              </div>
            </form>
          )}
          {open && (item.images?.length ?? 0) < 3 && <ImageUpload key={item.images?.length} itemId={id} max={3 - (item.images?.length ?? 0)} onDone={load} />}
          {open && item.reportType === 'LOST' && (
            <div className="border-t border-slate-200 pt-4">
              <Button variant="danger" onClick={() => window.confirm('Close this report?') && run(() => closeItem(id))}>Close report</Button>
            </div>
          )}
        </section>
      )}
    </article>
  )
}

export default ItemDetail