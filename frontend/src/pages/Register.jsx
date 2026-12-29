import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import Alert from '../components/Alert.jsx'
import Button from '../components/Button.jsx'
import TextInput from '../components/TextInput.jsx'
import { formatApiError } from '../api'
import { useAuth } from '../context/useAuth.js'
import { allowedDomainsText, isAllowedEmailDomain } from '../utils/emailDomain.js'
import { focusFirstError } from '../utils/focusFirstError.js'

// Styles for this page only.
const styles = `
.pro-register { display: flex; justify-content: center; padding: 3rem 1rem; color: var(--color-text); }
.pro-register__card { width: 100%; max-width: 26rem; padding: clamp(1.25rem, 6vw, 2rem); background: #fff; border: 1px solid var(--color-border); border-top: 4px solid var(--color-primary); border-radius: var(--radius-lg); box-shadow: 0 10px 30px rgb(0 0 0 / 8%); }
.pro-register__header { margin-bottom: 1.75rem; text-align: center; }
.pro-register__title { margin: 0; font-size: 1.625rem; font-weight: 700; }
.pro-register__lead { margin: .5rem 0 0; color: var(--color-text-muted); }
.pro-register__body { display: flex; flex-direction: column; gap: 1rem; }
.pro-register__form { display: flex; flex-direction: column; gap: 1.1rem; }
.pro-register__form .field { margin-bottom: 0; }
.pro-register label { font-weight: 600; font-size: .9375rem; }
.pro-register .control { width: 100%; min-height: 44px; padding: 0 .875rem; border: 1px solid var(--color-border-strong); border-radius: 8px; font-size: 1rem; }
.pro-register .control:focus { border-color: var(--color-primary); }
.pro-register .control[aria-invalid="true"] { border-color: var(--color-danger); }
.pro-register .btn { width: 100%; min-height: 46px; justify-content: center; border-radius: 8px; font-weight: 600; }
.pro-register .btn:disabled { opacity: .6; cursor: not-allowed; }
.pro-register .btn:focus-visible, .pro-register .control:focus-visible, .pro-register a:focus-visible { outline: 3px solid var(--color-focus); outline-offset: 2px; }
.pro-register__register { margin: .5rem 0 0; padding-top: 1.25rem; border-top: 1px solid var(--color-border); text-align: center; color: var(--color-text-muted); }
.pro-register__register a { font-weight: 600; color: var(--color-primary); }
`

function validate(values) {
  const errors = {}
  if (values.displayName.trim().length > 50) errors.displayName = 'Use 50 characters or fewer'
  if (!values.universityEmail.trim()) {
    errors.universityEmail = 'Enter your university email'
  } else if (!isAllowedEmailDomain(values.universityEmail)) {
    errors.universityEmail = `Use your university email (${allowedDomainsText})`
  }
  if (values.password.length < 15 || values.password.length > 72 || new TextEncoder().encode(values.password).length > 72) {
    errors.password = 'Use 15 to 72 characters and no more than 72 UTF-8 bytes'
  }
  if (values.confirmPassword !== values.password) errors.confirmPassword = 'Passwords do not match'
  return errors
}

function Register() {
  const { user, register } = useAuth()
  const location = useLocation()
  const redirectTo = location.state?.from?.pathname || '/'
  const formRef = useRef(null)
  const [values, setValues] = useState({ displayName: '', universityEmail: '', password: '', confirmPassword: '' })
  const [fieldErrors, setFieldErrors] = useState({})
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [registeredEmail, setRegisteredEmail] = useState('')
  const [registeredStatus, setRegisteredStatus] = useState('')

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
      const result = await register({
        displayName: values.displayName.trim() || undefined,
        universityEmail: values.universityEmail.trim(),
        password: values.password,
      })
      setRegisteredEmail(result.universityEmail)
      setRegisteredStatus(result.accountStatus)
    } catch (error) {
      const { message: text, fields } = formatApiError(error)
      setFieldErrors(fields)
      setMessage(Object.keys(fields).length ? '' : text)
      setSubmitting(false)
    }
  }

  return (
    <section className="pro-register" aria-labelledby="register-title">
      <style>{styles}</style>

      <div className="pro-register__card">
        <header className="pro-register__header">
          <h1 id="register-title" className="pro-register__title">Create an account</h1>
          <p className="pro-register__lead">Join CampusFind with your university email.</p>
        </header>

        <div className="pro-register__body">
          {message && <Alert type="error">{message}</Alert>}
          {registeredEmail ? (
            <>
              <Alert type="success" title="Account created">
                {registeredStatus === 'PENDING_VERIFICATION' ? <>We sent a verification link to <strong>{registeredEmail}</strong>. Open it to verify your address before logging in.</> : <>Your account is ready. You can log in now.</>}
              </Alert>
              <p className="pro-register__register">
                <Link to="/login" state={{ from: location.state?.from }}>Go to login</Link>
              </p>
            </>
          ) : (
            <>
              <form ref={formRef} onSubmit={onSubmit} noValidate className="pro-register__form">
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
                  hint="Use 15 to 72 characters, up to 72 UTF-8 bytes."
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
              <p className="pro-register__register">
                Already have an account? <Link to="/login">Log in</Link>
              </p>
            </>
          )}
        </div>
      </div>
    </section>
  )
}

export default Register