import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom'
import Login from './pages/Login'
import Signup from './pages/Signup'
import Dashboard from './pages/Dashboard'
import Transfer from './pages/Transfer'
import Cart from './pages/Cart'
import ResetPassword from './pages/ResetPassword'
import './styles.css'

function Nav() {
  const location = useLocation()
  const isAuth = ['/login', '/signup', '/reset-password', '/'].includes(location.pathname)

  if (isAuth) return null

  return (
    <nav className="nav">
      <div className="nav-brand">
        <span className="nav-logo">🏦</span>
        <span>Buggy Bank</span>
      </div>
      <div className="nav-links">
        <Link to="/dashboard" className={location.pathname === '/dashboard' ? 'active' : ''}>Dashboard</Link>
        <Link to="/transfer" className={location.pathname === '/transfer' ? 'active' : ''}>Transfer</Link>
        <Link to="/cart" className={location.pathname === '/cart' ? 'active' : ''}>Cart</Link>
        <Link to="/login" className="nav-logout">Logout</Link>
      </div>
    </nav>
  )
}

function QABotBadge() {
  return (
    <a
      href="http://localhost:5173/"
      target="_blank"
      rel="noopener noreferrer"
      className="qabot-badge"
    >
      <span className="qabot-badge-dot" />
      🤖 Tested by QA Bot
    </a>
  )
}

function App() {
  return (
    <BrowserRouter>
      <Nav />
      <div className="app-container">
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/transfer" element={<Transfer />} />
          <Route path="/cart" element={<Cart />} />
        </Routes>
      </div>
      <QABotBadge />
    </BrowserRouter>
  )
}

export default App
