import { ArrowLeft, ArrowRight, LockKeyhole } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import Brand from '../components/Brand.jsx'
import Notice from '../components/Notice.jsx'
import { usePageTitle } from '../hooks/usePageTitle.js'
import { login } from '../services/authService.js'

export default function LoginPage() {
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [pending, setPending] = useState(false)
  usePageTitle('Log in')

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    setPending(true)
    const form = new FormData(event.currentTarget)
    try {
      await login({
        email: form.get('email'),
        password: form.get('password'),
      })
      setSuccess('You are signed in. Your access token stays in memory on this device.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-top">
        <Brand />
        <Link className="auth-back" to="/">
          <ArrowLeft size={16} /> Back to home
        </Link>
      </div>
      <section aria-labelledby="login-title" className="auth-card">
        <div className="auth-icon"><LockKeyhole size={22} /></div>
        <p className="eyebrow">WELCOME BACK</p>
        <h1 id="login-title">Log in to ScamRoute</h1>
        <p className="auth-description">
          Sign in to access your ScamRoute account.
        </p>
        <form className="form-stack" onSubmit={handleSubmit}>
          <label className="field-label" htmlFor="login-email">Email address</label>
          <input
            autoComplete="email"
            className="text-input"
            id="login-email"
            name="email"
            placeholder="you@example.com"
            required
            type="email"
          />
          <div className="label-row">
            <label className="field-label" htmlFor="login-password">Password</label>
            <button
              className="text-button"
              onClick={() => setError('Password recovery will be available with the account service.')}
              type="button"
            >
              Forgot password?
            </button>
          </div>
          <input
            autoComplete="current-password"
            className="text-input"
            id="login-password"
            minLength="8"
            name="password"
            placeholder="Enter your password"
            required
            type="password"
          />
          {error && <p className="form-error" role="alert">{error}</p>}
          {success && <p className="form-success" role="status">{success}</p>}
          <button className="button button-primary button-full" disabled={pending} type="submit">
            {pending ? 'Checking…' : 'Log in'} <ArrowRight size={17} />
          </button>
        </form>
        <Notice>
          Account access requires the ScamRoute API to be configured. Sign in
          again after a page refresh.
        </Notice>
        <p className="auth-switch">
          New to ScamRoute? <Link to="/register">Create an account</Link>
        </p>
      </section>
      <p className="auth-footer">ScamRoute is an informational safety tool.</p>
    </main>
  )
}
