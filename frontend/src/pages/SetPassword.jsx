import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import Alert from '../components/Alert.jsx'
import Button from '../components/Button.jsx'
import TextInput from '../components/TextInput.jsx'
import { authApi, formatApiError } from '../api'

export default function SetPassword() {
  const location = useLocation()
  const [token] = useState(() => new URLSearchParams(location.search).get('token') || '')
  const [password, setPasswordValue] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (token) window.history.replaceState({}, '', location.pathname)
  }, [token, location.pathname])

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    if (password.length < 15 || password.length > 72 || new TextEncoder().encode(password).length > 72) {
      setError('Use a password with 15 to 72 characters and at most 72 UTF-8 bytes.')
      return
    }
    if (password !== confirmPassword) {
      setError('The passwords do not match.')
      return
    }
    setSubmitting(true)
    try {
      await authApi.setPassword(token, password)
      setDone(true)
    } catch (requestError) {
      setError(formatApiError(requestError).message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="auth-page">
      <h1 className="page-title">Set your password</h1>
      {!token && <Alert type="error">This password setup link is missing its token. Ask an administrator to send a new invite.</Alert>}
      {error && <Alert type="error">{error}</Alert>}
      {done ? <>
        <Alert type="success" title="Password saved">You can now sign in to CampusFind.</Alert>
        <Link className="btn btn--primary" to="/login">Go to login</Link>
      </> : token && <form onSubmit={submit} noValidate className="auth-form">
        <TextInput label="New password" name="password" type="password" autoComplete="new-password" value={password} onChange={(event) => setPasswordValue(event.target.value)} hint="Use 15 to 72 characters." required />
        <TextInput label="Confirm new password" name="confirmPassword" type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required />
        <Button type="submit" loading={submitting} block>Save password</Button>
      </form>}
    </section>
  )
}
