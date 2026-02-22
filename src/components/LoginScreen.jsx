import { useState } from 'react'

/**
 * Minimal dark-mode login gate.
 * Shows the SharpLine logo, a password field, and a submit button.
 * Supports async login (password hashing), rate-limit lockout display,
 * and a shake animation on wrong password.
 */
function LoginScreen({ onLogin, lockoutSeconds }) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState(false)
  const [shaking, setShaking] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const locked = lockoutSeconds > 0

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting || locked) return

    setSubmitting(true)
    const success = await onLogin(password)
    setSubmitting(false)

    if (!success) {
      setError(true)
      setShaking(true)
      setTimeout(() => setShaking(false), 500)
    }
  }

  return (
    <div className="login-screen">
      <div className="app-bg" />

      <form className="login-card" onSubmit={handleSubmit}>
        {/* Logo */}
        <h1 className="logo login-logo">
          <span className="logo-sharp">SHARP</span>
          <span className="logo-line">LINE</span>
        </h1>
        <p className="login-subtitle">Enter your access code to continue</p>

        {/* Password input */}
        <div className={`login-field ${shaking ? 'shake' : ''}`}>
          <svg
            className="login-field-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
          <input
            type="password"
            className="login-input"
            placeholder="Access code"
            value={password}
            onChange={(e) => { setPassword(e.target.value); setError(false) }}
            disabled={locked || submitting}
            autoFocus
          />
        </div>

        {/* Error / lockout messages */}
        {locked && (
          <p className="login-error">Too many attempts — try again in {lockoutSeconds}s</p>
        )}
        {error && !locked && (
          <p className="login-error">Invalid access code</p>
        )}

        {/* Submit */}
        <button type="submit" className="login-btn" disabled={locked || submitting}>
          {submitting ? 'Verifying...' : locked ? `Locked (${lockoutSeconds}s)` : 'Enter SharpLine'}
        </button>
      </form>
    </div>
  )
}

export default LoginScreen
