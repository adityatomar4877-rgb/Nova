import { useState } from 'react'
import { Link } from 'react-router-dom'

/**
 * 🐛 BUG #8: Reset link is broken (href points to #)
 * 🐛 BUG #9: No email validation
 * 🐛 BUG #10: Success message shown even for non-existent emails
 */
export default function ResetPassword() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const handleReset = (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    // 🐛 BUG: No email format validation

    if (!email) {
      setError('Please enter your email address')
      return
    }

    // 🐛 BUG: Always shows success, even for non-existent emails (information leak)
    setSuccess('Password reset link sent to your email!')
    setSubmitted(true)
  }

  return (
    <div className="auth-card">
      <div className="auth-header">
        <h1>Reset Password</h1>
        <p>Enter your email to receive a reset link</p>
      </div>

      {error && <div className="error-message">{error}</div>}
      {success && <div className="success-message">{success}</div>}

      {!submitted ? (
        <form onSubmit={handleReset}>
          <div className="form-group">
            <label htmlFor="reset-email">Email Address</label>
            <input
              id="reset-email"
              type="text"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <button type="submit" className="btn btn-primary">
            Send Reset Link
          </button>
        </form>
      ) : (
        <div style={{ textAlign: 'center' }}>
          <p style={{ marginBottom: 16, color: '#888' }}>
            Check your inbox and click the reset link.
          </p>
          {/* 🐛 BUG: Reset link points to "#" - completely broken */}
          <a href="#" className="btn btn-primary" style={{ display: 'inline-block', textDecoration: 'none' }}>
            Open Reset Link
          </a>
        </div>
      )}

      <div className="auth-footer">
        <Link to="/login" className="link">Back to Login</Link>
      </div>
    </div>
  )
}
