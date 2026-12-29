import { useEffect, useRef, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import Alert from '../components/Alert.jsx'
import Button from '../components/Button.jsx'
import DashboardFooter from '../components/DashboardFooter.jsx'
import TextInput from '../components/TextInput.jsx'
import { ApiError, formatApiError } from '../api'
import { useAuth } from '../context/useAuth.js'

// Styles for this page only. Plain CSS, mobile first.
const styles = `
.admin-login-shell { display: flex; flex-direction: column; min-height: 100vh; min-height: 100dvh; }
.admin-login { display: flex; flex: 1; min-height: 0; align-items: center; justify-content: center; padding: 1rem; background: radial-gradient(circle at top right, var(--color-primary-strong), var(--color-primary) 45%, var(--color-primary-hover)); }
.admin-login__card { width: 100%; max-width: 26rem; overflow: hidden; background: #fff; border-top: 5px solid var(--color-accent); border-radius: 20px; box-shadow: 0 24px 60px rgba(0, 0, 0, .35); }
.admin-login__header { padding: 2rem 1.5rem .5rem; text-align: center; }
.admin-login__logo { display: grid; place-items: center; width: 3.5rem; height: 3.5rem; margin: 0 auto 1rem; border-radius: 16px; background: var(--color-primary); color: var(--color-accent); }
.admin-login__title { margin: 0; font-size: 1.5rem; color: var(--color-primary); }
.admin-login__lead { margin: .5rem 0 0; color: var(--color-text-muted); }
.admin-login__body { display: flex; flex-direction: column; gap: 1rem; padding: 1.5rem 1.5rem 2rem; }
.admin-login__form { display: flex; flex-direction: column; gap: 1rem; }
.admin-login__form .field { margin-bottom: 0; }
.admin-login .control { width: 100%; min-height: 46px; border: 1px solid var(--color-border-strong); border-radius: 10px; }
.admin-login .control[aria-invalid="true"] { border-color: #04245a; }
.admin-login .btn { width: 100%; min-height: 46px; justify-content: center; border-radius: 10px; font-weight: 600; }
.admin-login .btn--primary { background: var(--color-primary); border: 1px solid var(--color-primary); color: #fff; }
.admin-login .btn--primary:hover:not(:disabled) { background: var(--color-primary-hover); }
.admin-login .btn:disabled { opacity: .6; cursor: not-allowed; }
.admin-login .btn:focus-visible, .admin-login .control:focus-visible { outline: 3px solid var(--color-accent); outline-offset: 2px; }
`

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
    <div className="admin-login-shell">
      <style>{styles}</style>

      <main className="admin-login">
        <div className="admin-login__card">
          <header className="admin-login__header">
            <div className="admin-login__logo" aria-hidden="true">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-4-4" />
              </svg>
            </div>
            <h1 className="admin-login__title">CampusFind Admin</h1>
            <p className="admin-login__lead">Sign in with your administrator account.</p>
          </header>

          <div className="admin-login__body">
            {message && <Alert type="error">{message}</Alert>}
            <form ref={formRef} className="admin-login__form" onSubmit={onSubmit} noValidate>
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
        </div>
      </main>
      <DashboardFooter showAdminLinks={false} />
    </div>
  )
}

export default Login
