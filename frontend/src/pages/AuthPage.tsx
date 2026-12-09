import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../auth/auth-context'

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { login, register } = useAuth()
  const navigate = useNavigate()
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/'
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setSubmitting(true)
    setError(null)
    try {
      if (mode === 'login') {
        await login(String(form.get('email')), String(form.get('password')))
      } else {
        await register(String(form.get('name')), String(form.get('email')), String(form.get('password')))
      }
      navigate(from, { replace: true })
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const input = 'w-full rounded-lg border border-slate-300 px-3 py-2'

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-sm space-y-3">
      <h1 className="text-2xl font-bold">{mode === 'login' ? 'Log in' : 'Create an account'}</h1>
      {mode === 'register' && <input name="name" placeholder="Full name" required className={input} />}
      <input name="email" type="email" placeholder="Email" required className={input} />
      <input name="password" type="password" placeholder="Password" required minLength={8} className={input} />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button disabled={submitting} className="w-full rounded-lg bg-slate-900 py-2 text-white disabled:opacity-50">
        {mode === 'login' ? 'Log in' : 'Sign up'}
      </button>
      <p className="text-sm text-slate-600">
        {mode === 'login' ? (
          <>
            No account? <Link to="/register" className="underline">Sign up</Link>
          </>
        ) : (
          <>
            Have an account? <Link to="/login" className="underline">Log in</Link>
          </>
        )}
      </p>
    </form>
  )
}
