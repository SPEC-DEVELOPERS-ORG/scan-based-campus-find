import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import Alert from '../components/Alert.jsx'
import Button from '../components/Button.jsx'
import TextInput from '../components/TextInput.jsx'
import { formatApiError } from '../api'
import { useAuth } from '../context/useAuth.js'
import { focusFirstError } from '../utils/focusFirstError.js'

function Login() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const formRef = useRef(null)
  const [values, setValues] = useState({ universityEmail: '', password: '' })
  const [fieldErrors, setFieldErrors] = useState({})
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const from = location.state?.from
  const redirectTo = from ? from.pathname + (from.search || '') : '/'

  useEffect(() => {
    focusFirstError(formRef.current)
  }, [fieldErrors])

  if (user && !submitting) return <Navigate to={redirectTo} replace />

  const onChange = (event) => setValues({ ...values, [event.target.name]: event.target.value })

  const onSubmit = async (event) => {
    event.preventDefault()
    const errors = {}
    if (!values.universityEmail.trim()) errors.universityEmail = 'Enter your university email'
    if (!values.password) errors.password = 'Enter your password'
    setFieldErrors(errors)
    setMessage('')
    if (Object.keys(errors).length) return

    setSubmitting(true)
    try {
      await login(values.universityEmail.trim(), values.password)
      navigate(redirectTo, { replace: true })
    } catch (error) {
      const { message: text, fields } = formatApiError(error)
      setFieldErrors(fields)
      setMessage(Object.keys(fields).length ? '' : text)
      setSubmitting(false)
    }
  }

  return (
    <section className="auth-page">
      <h1 className="page-title">Log in</h1>
      {message && <Alert type="error">{message}</Alert>}
      <form ref={formRef} onSubmit={onSubmit} noValidate className="auth-form">
        <TextInput
          label="University email"
          name="universityEmail"
          type="email"
          autoComplete="email"
          value={values.universityEmail}
          onChange={onChange}
          error={fieldErrors.universityEmail}
          required
        />
        <TextInput
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          value={values.password}
          onChange={onChange}
          error={fieldErrors.password}
          required
        />
        <Button type="submit" loading={submitting} block>
          Log in
        </Button>
      </form>
      <p>
        New here? <Link to="/register">Create an account</Link>
      </p>
    </section>
  )
}

export default Login
