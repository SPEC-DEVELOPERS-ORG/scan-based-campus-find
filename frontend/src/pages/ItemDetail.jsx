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
  if (state.error) return <><Alert type="error">{state.error}</Alert><Link to="/items">Back to items</Link></>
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
    <article className="stack">
      <h1 className="page-title">{item.title}</h1>
      <StatusBadge status={item.status} />
      <div className="items-grid">
        {item.images?.map((img, i) => <img key={img.id} className="item-card__image" src={imageUrl(img.url)} alt={`${item.title}, image ${i + 1}`} />)}
      </div>
      <p>{item.description}</p>
      <p>{item.reportType === 'LOST' ? 'Lost' : 'Found'} · {categoryLabel(item.category)} · {item.location?.name} · {new Date(item.eventDate).toLocaleString()}</p>
      {message && <Alert type="error">{message}</Alert>}

      {!user && <Link className="btn btn--primary" to="/login" state={{ from: { pathname: `/items/${id}` } }}>Sign in to claim</Link>}
      {user && item.isMine === false && item.reportType === 'FOUND' && ['OPEN', 'CLAIM_PENDING'].includes(item.status) && (
        <Link className="btn btn--primary" to={`/items/${id}/claim`}>This is mine</Link>
      )}

      {item.isMine && (
        <section className="stack">
          <h2>Your report</h2>
          {item.privateDescription && <p>Private description: {item.privateDescription}</p>}
          {item.verificationQuestions?.length > 0 && <ol>{item.verificationQuestions.map((q) => <li key={q.id}>{q.text}</li>)}</ol>}
          {open && !edit && <Button variant="secondary" onClick={startEdit}>Edit</Button>}
          {open && edit && (
            <form className="stack" onSubmit={(e) => { e.preventDefault(); run(() => updateItem(id, edit)) }}>
              <TextInput label="Title" required minLength={3} maxLength={100} {...field('title')} />
              <TextArea label="Description" maxLength={1000} {...field('description')} />
              <Select label="Location" required placeholder="Choose a location" options={locations.map((l) => ({ value: l.id, label: l.name }))} {...field('location')} />
              <Button type="submit">Save</Button>
              <Button variant="secondary" onClick={() => setEdit(null)}>Cancel</Button>
            </form>
          )}
          {open && item.reportType === 'LOST' && (
            <Button variant="danger" onClick={() => window.confirm('Close this report?') && run(() => closeItem(id))}>Close report</Button>
          )}
          {open && (item.images?.length ?? 0) < 3 && <ImageUpload key={item.images?.length} itemId={id} max={3 - (item.images?.length ?? 0)} onDone={load} />}
        </section>
      )}
    </article>
  )
}

export default ItemDetail
