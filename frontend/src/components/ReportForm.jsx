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

// Shared styles for the white form cards and their headings.
const card = 'flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6'
const heading = 'text-lg font-semibold text-[#063277]'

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
  const [step, setStep] = useState(0)
  const steps = found ? ['Item details', 'Where and when', 'Proof of ownership'] : ['Item details', 'Where and when']
  const lastStep = steps.length - 1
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

  // Which page a field is on, so an error can take the user back to it.
  const stepOf = (name) => {
    if (['title', 'category', 'description'].includes(name)) return 0
    if (['location', 'eventDate'].includes(name)) return 1
    return lastStep
  }

  // "Next" and "Submit report" both come here. Only the current page is checked.
  function next(e) {
    e.preventDefault()
    const page = e.currentTarget.querySelectorAll('fieldset')[step]
    const invalid = [...page.querySelectorAll('input, select, textarea')].find((el) => !el.checkValidity())
    if (invalid) return invalid.reportValidity()
    if (step === 1 && new Date(values.eventDate) > new Date()) return setErrors({ eventDate: 'The date cannot be in the future.' })
    if (step < lastStep) {
      setErrors({})
      setStep(step + 1)
      return
    }
    submit(e)
  }

  async function submit(e) {
    e.preventDefault()
    setErrors({})
    setMessage('')
    const date = new Date(values.eventDate)
    if (date > new Date()) {
      setStep(1)
      return setErrors({ eventDate: 'The date cannot be in the future.' })
    }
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
      const wrong = Object.keys(fields)
      if (wrong.length) setStep(Math.min(...wrong.map(stepOf)))
    } finally {
      setBusy(false)
    }
  }

  if (createdId) {
    const done = () => navigate(`/items/${createdId}`)
    return (
      <section className={`${card} mx-auto flex max-w-2xl flex-col gap-4`}>
        <Alert type="success">Your report was saved. You can add photos now.</Alert>
        <ImageUpload itemId={createdId} onDone={done} />
        <Button variant="secondary" onClick={done}>Skip</Button>
      </section>
    )
  }

  const questionError = Object.entries(errors).find(([k]) => k.startsWith('verificationQuestions'))?.[1]

  return (
    <section className="mx-auto max-w-2xl" aria-labelledby="report-title">
      <div className={`rounded-2xl px-6 py-8 text-white shadow-md ${found ? 'bg-[#0b4aa8]' : 'bg-[#063277]'}`}>
        <h1 id="report-title" className="text-3xl font-bold tracking-tight">Report a {found ? 'found' : 'lost'} item</h1>
        <p className="mt-2 text-white/90">
          {found ? 'Help the owner get it back. It takes a few short steps.' : 'Describe what you lost so it can be matched.'}
        </p>
      </div>

      <div className="mt-4">
        <Alert>ID cards and documents are not listed publicly. Never write an ID number in the title or description.</Alert>
      </div>

      {/* Page numbers */}
      <ol className="mt-4 flex list-none gap-2 p-0" aria-label="Form progress">
        {steps.map((name, i) => (
          <li key={name} className="flex-1" aria-current={i === step ? 'step' : undefined}>
            <span className={`block h-1.5 rounded-full ${i <= step ? 'bg-[#063277]' : 'bg-slate-200'}`} />
            <span className={`mt-2 block text-xs sm:text-sm ${i === step ? 'font-semibold text-[#063277]' : 'text-slate-500'}`}>
              {i + 1}. {name}
            </span>
          </li>
        ))}
      </ol>

      <form className="mt-4 flex flex-col gap-4 [&_.field]:mb-0!" onSubmit={next} noValidate>
        <fieldset className={step === 0 ? card : 'hidden'}>
          <legend className="sr-only">Item details</legend>
          <h2 className={heading} aria-hidden="true">Item details</h2>
          <TextInput label="Title" required minLength={3} maxLength={100} {...field('title')} />
          <Select label="Category" required placeholder="Choose a category" options={CATEGORIES} {...field('category')} />
          <TextArea label="Description" maxLength={1000} hint="Public. Leave out details only the owner knows." {...field('description')} />
        </fieldset>

        <fieldset className={step === 1 ? card : 'hidden'}>
          <legend className="sr-only">Where and when</legend>
          <h2 className={heading} aria-hidden="true">Where and when</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Location" required placeholder="Choose a location" options={locations.map((l) => ({ value: l.id, label: l.name }))} {...field('location')} />
            <TextInput label={`Date and time ${found ? 'found' : 'lost'}`} type="datetime-local" required {...field('eventDate')} />
          </div>
        </fieldset>

        {found && (
          <fieldset className={step === 2 ? card : 'hidden'}>
            <legend className="sr-only">Proof of ownership</legend>
            <h2 className={heading} aria-hidden="true">Proof of ownership</h2>
            <TextArea label="Private description" maxLength={1000} hint="Never shown publicly." {...field('privateDescription')} />
            <p className="text-sm text-slate-600">Verification questions are used to check the real owner’s claim and are never shown publicly.</p>
            {questions.map((q, i) => (
              <div key={i} className="flex flex-col items-start gap-2 [&_.field]:w-full">
                <TextInput label={`Question ${i + 1}`} required={values.category !== 'ID_DOCUMENT'} minLength={5} maxLength={200} value={q} onChange={(e) => setQuestion(i, e.target.value)} />
                {questions.length > 1 && <Button variant="secondary" onClick={() => setQuestions(questions.filter((_, n) => n !== i))}>Remove question {i + 1}</Button>}
              </div>
            ))}
            {questions.length < 2 && <Button variant="secondary" onClick={() => setQuestions([...questions, ''])}>Add a question</Button>}
            {questionError && <Alert type="error">{questionError}</Alert>}
          </fieldset>
        )}

        {message && <Alert type="error">{message}</Alert>}
        <div className="flex justify-between gap-3">
          {step > 0 ? <Button type="button" variant="secondary" onClick={() => setStep(step - 1)}>Back</Button> : <span />}
          <Button type="submit" disabled={busy}>
            {step < lastStep ? 'Next' : busy ? 'Saving…' : 'Submit report'}
          </Button>
        </div>
      </form>
    </section>
  )
}

export default ReportForm
