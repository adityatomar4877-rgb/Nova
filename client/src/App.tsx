import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import LandingPage from './pages/LandingPage'
import Dashboard from './pages/Dashboard'
import LiveViewer from './pages/LiveViewer'
import Reports from './pages/Reports'
import BugDetail from './pages/BugDetail'
import Schedule from './pages/Schedule'
import Compare from './pages/Compare'

function App() {
  return (
    <Router>
      <Routes>
        {/* Landing page — standalone, no Layout wrapper */}
        <Route path="/" element={<LandingPage />} />

        {/* App pages — wrapped in Layout */}
        <Route
          path="/*"
          element={
            <Layout>
              <Routes>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/live/:testId" element={<LiveViewer />} />
                <Route path="/reports" element={<Reports />} />
                <Route path="/reports/:reportId" element={<BugDetail />} />
                <Route path="/schedule" element={<Schedule />} />
                <Route path="/compare" element={<Compare />} />
              </Routes>
            </Layout>
          }
        />
      </Routes>
    </Router>
  )
}

export default App