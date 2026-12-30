import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import Alert from '../components/Alert.jsx'
import Button from '../components/Button.jsx'
import TextInput from '../components/TextInput.jsx'
import { formatApiError } from '../api'
import { useAuth } from '../context/useAuth.js'
import { focusFirstError } from '../utils/focusFirstError.js'

// Styles for this page only.
const styles = `
.pro-login { display: flex; justify-content: center; padding: 3rem 1rem; color: var(--color-text); }
.pro-login__card { width: 100%; max-width: 26rem; padding: clamp(1.25rem, 6vw, 2rem); background: #fff; border: 1px solid var(--color-border); border-top: 4px solid var(--color-primary); border-radius: var(--radius-lg); box-shadow: 0 10px 30px rgb(0 0 0 / 8%); }
.pro-login__header { margin-bottom: 1.75rem; text-align: center; }
.pro-login__title { margin: 0; font-size: 1.625rem; font-weight: 700; }
.pro-login__lead { margin: .5rem 0 0; color: var(--color-text-muted); }
.pro-login__body { display: flex; flex-direction: column; gap: 1rem; }
.pro-login__form { display: flex; flex-direction: column; gap: 1.1rem; }
.pro-login__form .field { margin-bottom: 0; }
.pro-login label { font-weight: 600; font-size: .9375rem; }
.pro-login .control { width: 100%; min-height: 44px; padding: 0 .875rem; border: 1px solid var(--color-border-strong); border-radius: 8px; font-size: 1rem; }
.pro-login .control:focus { border-color: var(--color-primary); }
.pro-login .control[aria-invalid="true"] { border-color: var(--color-danger); }
.pro-login .btn { width: 100%; min-height: 46px; justify-content: center; border-radius: 8px; font-weight: 600; }
.pro-login .btn:disabled { opacity: .6; cursor: not-allowed; }
.pro-login .btn:focus-visible, .pro-login .control:focus-visible, .pro-login a:focus-visible { outline: 3px solid var(--color-focus); outline-offset: 2px; }
.pro-login__register { margin: .5rem 0 0; padding-top: 1.25rem; border-top: 1px solid var(--color-border); text-align: center; color: var(--color-text-muted); }
.pro-login__register a { font-weight: 600; color: var(--color-primary); }
`

function Login() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const formRef = useRef(null)
  const [values, setValues] = useState({ universityEmail: '', password: '' })
  const [accountState, setAccountState] = useState('')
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
    setAccountState('')
    if (Object.keys(errors).length) return

    setSubmitting(true)
    try {
      const signedInUser = await login(values.universityEmail.trim(), values.password)
      if (signedInUser.role === 'ADMIN') {
        window.location.assign(`${import.meta.env.VITE_ADMIN_URL || 'http://localhost:5174'}/claims`)
        return
      }
      navigate(redirectTo, { replace: true })
    } catch (error) {
      if (error.status === 403 && error.message === 'Verify your email first. Check your university inbox.') {
        setAccountState('verification')
        setMessage('')
        setSubmitting(false)
        return
      }
      if (error.status === 403 && error.message === 'Your account is waiting for review.') {
        setAccountState('review')
        setMessage('')
        setSubmitting(false)
        return
      }
      const { message: text, fields } = formatApiError(error)
      setFieldErrors(fields)
      setMessage(Object.keys(fields).length ? '' : text)
      setSubmitting(false)
    }
  }

  return (
    <section className="pro-login" aria-labelledby="login-title">
      <style>{styles}</style>

      <div className="pro-login__card">
        <header className="pro-login__header">
          <h1 id="login-title" className="pro-login__title">Log in</h1>
          <p className="pro-login__lead">Sign in to your CampusFind account.</p>
        </header>

        <div className="pro-login__body">
          {message && <Alert type="error">{message}</Alert>}
          {accountState === 'verification' && (
            <Alert type="info" title="Verify your email">
              Check your university inbox for the verification link before signing in.
            </Alert>
          )}
          {accountState === 'review' && (
            <Alert type="info" title="Waiting for review">
              Your email is verified. An administrator must approve your account before you can sign in.
            </Alert>
          )}

          <form ref={formRef} onSubmit={onSubmit} noValidate className="pro-login__form">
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

          <p className="pro-login__register">
            New here? <Link to="/register">Create an account</Link>
          </p>
        </div>
      </div>
    </section>
  )
}

export default Login