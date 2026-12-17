import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { formatApiError } from '../api/client.js'
import { createItem } from '../api/items.js'
import { listLocations } from '../api/locations.js'
import { CATEGORIES } from '../constants/categories.js'
import Alert from './Alert.jsx'
import Button from './Button.jsx'
import ImageUpload from './ImageUpload.jsx'
import Select from './Select.jsx'
import TextArea from './TextArea.jsx'
import TextInput from './TextInput.jsx'

function ReportForm({ type }) {
  const found = type === 'FOUND'
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [locations, setLocations] = useState([])
  const [values, setValues] = useState({ title: '', category: '', description: '', location: '', eventDate: '', privateDescription: '' })
  const [questions, setQuestions] = useState([''])
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [createdId, setCreatedId] = useState('')
  const wanted = found ? params.get('location') : null

  useEffect(() => {
    listLocations()
      .then((data) => {
        setLocations(data)
        // QR link: preselect only an active location.
        if (data.some((l) => l.id === wanted)) setValues((v) => ({ ...v, location: wanted }))
      })
      .catch((e) => setMessage(formatApiError(e).message))
  }, [wanted])

  const field = (name) => ({ name, value: values[name], error: errors[name], onChange: (e) => setValues((v) => ({ ...v, [name]: e.target.value })) })
  const setQuestion = (i, text) => setQuestions(questions.map((q, n) => (n === i ? text : q)))

  async function submit(e) {
    e.preventDefault()
    setErrors({})
    setMessage('')
    const date = new Date(values.eventDate)
    if (date > new Date()) return setErrors({ eventDate: 'The date cannot be in the future.' })
    const { privateDescription, ...rest } = values
    const body = { ...rest, reportType: type, eventDate: date.toISOString() }
    if (found) {
      if (privateDescription.trim()) body.privateDescription = privateDescription
      const asked = questions.map((q) => q.trim()).filter(Boolean)
      if (asked.length) body.verificationQuestions = asked
    }
    setBusy(true)
    try {
      const item = await createItem(body)
      setCreatedId(item.id)
    } catch (err) {
      const { message: text, fields } = formatApiError(err)
      setMessage(text)
      setErrors(fields)
    } finally {
      setBusy(false)
    }
  }

  if (createdId) {
    const done = () => navigate(`/items/${createdId}`)
    return (
      <section className="stack">
        <Alert type="success">Your report was saved. You can add photos now.</Alert>
        <ImageUpload itemId={createdId} onDone={done} />
        <Button variant="secondary" onClick={done}>Skip</Button>
      </section>
    )
  }

  const questionError = Object.entries(errors).find(([k]) => k.startsWith('verificationQuestions'))?.[1]

  return (
    <section>
      <h1 className="page-title">Report a {found ? 'found' : 'lost'} item</h1>
      <Alert>ID cards and documents are not listed publicly. Never write an ID number in the title or description.</Alert>
      <form className="stack" onSubmit={submit}>
        <TextInput label="Title" required minLength={3} maxLength={100} {...field('title')} />
        <Select label="Category" required placeholder="Choose a category" options={CATEGORIES} {...field('category')} />
        <TextArea label="Description" maxLength={1000} hint="Public. Leave out details only the owner knows." {...field('description')} />
        <Select label="Location" required placeholder="Choose a location" options={locations.map((l) => ({ value: l.id, label: l.name }))} {...field('location')} />
        <TextInput label={`Date and time ${found ? 'found' : 'lost'}`} type="datetime-local" required {...field('eventDate')} />
        {found && (
          <>
            <TextArea label="Private description" maxLength={1000} hint="Never shown publicly." {...field('privateDescription')} />
            <p>Verification questions are used to check the real owner’s claim and are never shown publicly.</p>
            {questions.map((q, i) => (
              <div key={i} className="stack">
                <TextInput label={`Question ${i + 1}`} required={values.category !== 'ID_DOCUMENT'} minLength={5} maxLength={200} value={q} onChange={(e) => setQuestion(i, e.target.value)} />
                {questions.length > 1 && <Button variant="secondary" onClick={() => setQuestions(questions.filter((_, n) => n !== i))}>Remove question {i + 1}</Button>}
              </div>
            ))}
            {questions.length < 2 && <Button variant="secondary" onClick={() => setQuestions([...questions, ''])}>Add a question</Button>}
            {questionError && <Alert type="error">{questionError}</Alert>}
          </>
        )}
        {message && <Alert type="error">{message}</Alert>}
        <Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Submit report'}</Button>
      </form>
    </section>
  )
}

export default ReportForm
