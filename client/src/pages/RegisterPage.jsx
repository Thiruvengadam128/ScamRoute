import { ArrowLeft, ArrowRight, UserRoundPlus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import Brand from '../components/Brand.jsx'
import Notice from '../components/Notice.jsx'
import { usePageTitle } from '../hooks/usePageTitle.js'
import { register } from '../services/authService.js'

export default function RegisterPage() {
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [pending, setPending] = useState(false)
  usePageTitle('Create an account')

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    const form = new FormData(event.currentTarget)
    const password = form.get('password')
    if (password !== form.get('confirmPassword')) {
      setError('The passwords do not match.')
      return
    }

    setPending(true)
    try {
      await register({
        name: form.get('name'),
        email: form.get('email'),
        password,
      })
      setSuccess('Your account was created and you are now signed in.')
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
      <section aria-labelledby="register-title" className="auth-card">
        <div className="auth-icon"><UserRoundPlus size={22} /></div>
        <p className="eyebrow">GET STARTED</p>
        <h1 id="register-title">Create your account</h1>
        <p className="auth-description">
          Create an account to access ScamRoute features as they become available.
        </p>
        <form className="form-stack" onSubmit={handleSubmit}>
          <label className="field-label" htmlFor="register-name">Name</label>
          <input
            autoComplete="name"
            className="text-input"
            id="register-name"
            maxLength="80"
            name="name"
            placeholder="Your name"
            required
          />
          <label className="field-label" htmlFor="register-email">Email address</label>
          <input
            autoComplete="email"
            className="text-input"
            id="register-email"
            name="email"
            placeholder="you@example.com"
            required
            type="email"
          />
          <label className="field-label" htmlFor="register-password">Password</label>
          <input
            autoComplete="new-password"
            className="text-input"
            id="register-password"
            minLength="8"
            name="password"
            placeholder="At least 8 characters"
            required
            type="password"
          />
          <label className="field-label" htmlFor="confirm-password">Confirm password</label>
          <input
            autoComplete="new-password"
            className="text-input"
            id="confirm-password"
            minLength="8"
            name="confirmPassword"
            placeholder="Re-enter your password"
            required
            type="password"
          />
          {error && <p className="form-error" role="alert">{error}</p>}
          {success && <p className="form-success" role="status">{success}</p>}
          <button className="button button-primary button-full" disabled={pending} type="submit">
            {pending ? 'Submitting…' : 'Create account'} <ArrowRight size={17} />
          </button>
        </form>
        <Notice>
          Account creation requires the ScamRoute API to be configured. Your
          access token stays in memory and is cleared when you refresh.
        </Notice>
        <p className="auth-switch">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </section>
      <p className="auth-footer">ScamRoute is an informational safety tool.</p>
    </main>
  )
}
