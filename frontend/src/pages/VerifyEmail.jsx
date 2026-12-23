import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import Alert from '../components/Alert.jsx'
import Button from '../components/Button.jsx'
import TextInput from '../components/TextInput.jsx'
import { authApi, formatApiError } from '../api'

export default function VerifyEmail() {
  const location = useLocation()
  const [token] = useState(() => new URLSearchParams(location.search).get('token') || '')
  const [status, setStatus] = useState('ready')
  const [message, setMessage] = useState('')
  const [email, setEmail] = useState('')
  const [resendMessage, setResendMessage] = useState('')

  // Keep the one-time token out of the address bar and later navigation/referrer data.
  useEffect(() => {
    if (token) window.history.replaceState({}, '', location.pathname)
  }, [token, location.pathname])

  const verify = async () => {
    setStatus('sending')
    setMessage('')
    try {
      const result = await authApi.verifyEmail(token)
      setStatus(result.status)
    } catch (error) {
      setStatus('error')
      setMessage(formatApiError(error).message)
    }
  }

  const resend = async (event) => {
    event.preventDefault()
    setStatus('sending')
    setMessage('')
    try {
      const result = await authApi.resendVerification(email.trim())
      setResendMessage(result.message || 'If this account needs verification, a new email was sent.')
      setStatus('ready')
    } catch (error) {
      setStatus('error')
      setMessage(formatApiError(error).message)
    }
  }

  return (
    <section className="auth-page">
      <h1 className="page-title">Verify your email</h1>
      {!token && <Alert type="error">This verification link is missing its token. Enter your email below to request another link.</Alert>}
      {resendMessage && <Alert type="success">{resendMessage}</Alert>}
      {(!token || status === 'error') && <form className="auth-form" onSubmit={resend}>
        <TextInput label="University email" name="universityEmail" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
        <Button type="submit" loading={status === 'sending'}>Send a new verification link</Button>
      </form>}
      {status === 'ready' && token && <>
        <p>Press the button to verify your university email. This step will not run just by opening the link.</p>
        <Button onClick={verify}>Verify email address</Button>
      </>}
      {status === 'sending' && <Alert type="info">Verifying your email…</Alert>}
      {status === 'ACTIVE' && <>
        <Alert type="success" title="Email verified">Your account is ready. You can now log in.</Alert>
        <Link className="btn btn--primary" to="/login">Go to login</Link>
      </>}
      {status === 'PENDING_REVIEW' && <Alert type="info" title="Email verified">Your account is waiting for review. You can log in after an administrator approves it.</Alert>}
      {status === 'error' && <Alert type="error">{message}</Alert>}
      {status === 'error' && <p><Link to="/login">Back to login</Link></p>}
    </section>
  )
}
