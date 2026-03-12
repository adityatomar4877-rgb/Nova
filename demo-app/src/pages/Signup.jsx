import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

/**
 * 🐛 BUG #4: No password strength validation
 * 🐛 BUG #5: Email format not validated
 * 🐛 BUG #6: Form submits even when passwords don't match
 * 🐛 BUG #7: Success message shows even on validation failure
 */
export default function Signup() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const handleSignup = (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    // 🐛 BUG: Only checks if name is provided, ignores email/password
    if (!name) {
      setError('Please enter your name')
      return
    }

    // 🐛 BUG: No email format validation

    // 🐛 BUG: No password strength validation (accepts "1" as password)

    // 🐛 BUG: Password mismatch check exists but success message shows regardless
    if (password !== confirmPassword) {
      setError('Passwords do not match')
      // 🐛 BUG: Doesn't return here, continues to show success!
    }

    // 🐛 BUG: Success message shows even when there's an error above
    setSuccess('Account created successfully!')

    setTimeout(() => {
      navigate('/dashboard')
    }, 1500)
  }

  return (
    <div className="auth-card">
      <div className="auth-header">
        <h1>Create Account</h1>
        <p>Join Buggy Bank today</p>
      </div>

      {error && <div className="error-message">{error}</div>}
      {success && <div className="success-message">{success}</div>}

      <form onSubmit={handleSignup}>
        <div className="form-group">
          <label htmlFor="name">Full Name</label>
          <input
            id="name"
            type="text"
            placeholder="Enter your full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label htmlFor="signup-email">Email Address</label>
          <input
            id="signup-email"
            type="text"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label htmlFor="signup-password">Password</label>
          <input
            id="signup-password"
            type="password"
            placeholder="Create a password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label htmlFor="confirm-password">Confirm Password</label>
          <input
            id="confirm-password"
            type="password"
            placeholder="Confirm your password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
        </div>

        <button type="submit" className="btn btn-primary">
          Create Account
        </button>
      </form>

      <div className="auth-footer">
        Already have an account? <Link to="/login" className="link">Sign In</Link>
      </div>
    </div>
  )
}
