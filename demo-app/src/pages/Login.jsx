import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

/**
 * 🐛 BUG #1: Login button sometimes fails (30% chance)
 * 🐛 BUG #2: No input validation for empty fields
 * 🐛 BUG #3: Password is briefly shown in console (security bug)
 */
export default function Login() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleLogin = (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    // 🐛 BUG: Password logged to console (security vulnerability)
    console.log('Login attempt:', { email, password })

    // 🐛 BUG: No validation for empty fields - form submits successfully
    setTimeout(() => {
      // 🐛 BUG: Login randomly fails ~30% of the time
      if (Math.random() < 0.3) {
        setError('Something went wrong. Please try again.')
        setLoading(false)
        return
      }

      if (email && password) {
        navigate('/dashboard')
      } else {
        // 🐛 BUG: This error message never shows because there's no check before setTimeout
        setError('Please fill in all fields')
      }
      setLoading(false)
    }, 1000)
  }

  return (
    <div className="auth-card">
      <div className="auth-header">
        <h1>🏦 Buggy Bank</h1>
        <p>Welcome back! Sign in to your account</p>
      </div>

      {error && <div className="error-message">{error}</div>}

      <form onSubmit={handleLogin}>
        <div className="form-group">
          <label htmlFor="email">Email Address</label>
          <input
            id="email"
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Signing in...' : 'Sign In'}
        </button>
      </form>

      <div className="auth-footer">
        <Link to="/reset-password" className="link">Forgot password?</Link>
        <br /><br />
        Don't have an account? <Link to="/signup" className="link">Sign Up</Link>
      </div>
    </div>
  )
}
