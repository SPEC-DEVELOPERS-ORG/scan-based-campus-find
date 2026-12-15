import { useEffect, useRef, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import Alert from '../components/Alert.jsx'
import Button from '../components/Button.jsx'
import TextInput from '../components/TextInput.jsx'
import { ApiError, formatApiError } from '../api'
import { useAuth } from '../context/useAuth.js'

function Login() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const formRef = useRef(null)
  const [values, setValues] = useState({ universityEmail: '', password: '' })
  const [fieldErrors, setFieldErrors] = useState({})
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const redirectTo = location.state?.from?.pathname || '/claims'

  useEffect(() => {
    const field = formRef.current?.querySelector('[aria-invalid="true"]')
    if (field) field.focus()
  }, [fieldErrors])

  if (user && user.role === 'ADMIN' && !submitting) return <Navigate to={redirectTo} replace />

  const onChange = (event) => setValues({ ...values, [event.target.name]: event.target.value })

  const onSubmit = async (event) => {
    event.preventDefault()
    const errors = {}
    if (!values.universityEmail.trim()) errors.universityEmail = 'Enter your email'
    if (!values.password) errors.password = 'Enter your password'
    setFieldErrors(errors)
    setMessage('')
    if (Object.keys(errors).length) return

    setSubmitting(true)
    try {
      await login(values.universityEmail.trim(), values.password)
      navigate(redirectTo, { replace: true })
    } catch (error) {
      if (error instanceof ApiError) {
        const { message: text, fields } = formatApiError(error)
        setFieldErrors(fields)
        setMessage(Object.keys(fields).length ? '' : text)
      } else {
        setMessage(error.message) // "This dashboard is for administrators only"
      }
      setSubmitting(false)
    }
  }

  return (
    <main className="login-page">
      <div className="login-card">
        <h1 className="page-title">CampusFind Admin</h1>
        <p>Sign in with your administrator account.</p>
        {message && <Alert type="error">{message}</Alert>}
        <form ref={formRef} onSubmit={onSubmit} noValidate>
          <TextInput
            label="Email"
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
      </div>
    </main>
  )
}

export default Login
