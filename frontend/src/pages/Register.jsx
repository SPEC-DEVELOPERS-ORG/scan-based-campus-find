import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import Alert from '../components/Alert.jsx'
import Button from '../components/Button.jsx'
import TextInput from '../components/TextInput.jsx'
import { formatApiError } from '../api'
import { useAuth } from '../context/useAuth.js'
import { allowedDomainsText, isAllowedEmailDomain } from '../utils/emailDomain.js'
import { focusFirstError } from '../utils/focusFirstError.js'

function validate(values) {
  const errors = {}
  if (values.displayName.trim().length > 50) errors.displayName = 'Use 50 characters or fewer'
  if (!values.universityEmail.trim()) {
    errors.universityEmail = 'Enter your university email'
  } else if (!isAllowedEmailDomain(values.universityEmail)) {
    errors.universityEmail = `Use your university email (${allowedDomainsText})`
  }
  if (values.password.length < 8 || values.password.length > 72) {
    errors.password = 'Password must be 8 to 72 characters'
  }
  if (values.confirmPassword !== values.password) errors.confirmPassword = 'Passwords do not match'
  return errors
}

function Register() {
  const { user, register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const formRef = useRef(null)
  const [values, setValues] = useState({ displayName: '', universityEmail: '', password: '', confirmPassword: '' })
  const [fieldErrors, setFieldErrors] = useState({})
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const redirectTo = location.state?.from?.pathname || '/'

  useEffect(() => {
    focusFirstError(formRef.current)
  }, [fieldErrors])

  if (user && !submitting) return <Navigate to={redirectTo} replace />

  const onChange = (event) => setValues({ ...values, [event.target.name]: event.target.value })

  const onSubmit = async (event) => {
    event.preventDefault()
    const errors = validate(values)
    setFieldErrors(errors)
    setMessage('')
    if (Object.keys(errors).length) return

    setSubmitting(true)
    try {
      await register({
        displayName: values.displayName.trim() || undefined,
        universityEmail: values.universityEmail.trim(),
        password: values.password,
      })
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
      <h1 className="page-title">Create an account</h1>
      {message && <Alert type="error">{message}</Alert>}
      <form ref={formRef} onSubmit={onSubmit} noValidate className="auth-form">
        <TextInput
          label="Display name"
          name="displayName"
          autoComplete="name"
          hint="Optional. This is the name shown in the menu."
          value={values.displayName}
          onChange={onChange}
          error={fieldErrors.displayName}
        />
        <TextInput
          label="University email"
          name="universityEmail"
          type="email"
          autoComplete="email"
          hint={allowedDomainsText ? `Only ${allowedDomainsText} addresses can register.` : undefined}
          value={values.universityEmail}
          onChange={onChange}
          error={fieldErrors.universityEmail}
          required
        />
        <TextInput
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          hint="8 to 72 characters."
          value={values.password}
          onChange={onChange}
          error={fieldErrors.password}
          required
        />
        <TextInput
          label="Confirm password"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          value={values.confirmPassword}
          onChange={onChange}
          error={fieldErrors.confirmPassword}
          required
        />
        <Button type="submit" loading={submitting} block>
          Create account
        </Button>
      </form>
      <p>
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </section>
  )
}

export default Register
