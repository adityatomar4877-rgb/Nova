import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Play,
  Flame,
  Globe,
  MessageSquare,
  Loader2,
  Sparkles,
  Shield,
  Eye,
  Zap,
  Bug,
  Wrench,
} from 'lucide-react'
import { testService } from '../services/api'
import { useSocket } from '../hooks/useSocket'

const EXAMPLE_TESTS = [
  'Test the login flow and verify error messages for invalid credentials',
  'Test the signup flow and verify password reset works',
  'Verify the money transfer feature processes transactions correctly',
  'Test cart checkout and verify the total calculation is accurate',
  'Test all form validations on the registration page',
]

export default function Dashboard() {
  const navigate = useNavigate()
  const [testDescription, setTestDescription] = useState('')
  const [targetUrl, setTargetUrl] = useState('http://localhost:5174')
  const [chaosMode, setChaosMode] = useState(false)
  const [isRunning, setIsRunning] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [currentTestId, setCurrentTestId] = useState<string | null>(null)

  const { logs, progress, report } = useSocket(currentTestId)

  const handleRunTest = async () => {
    if (!testDescription.trim() || !targetUrl.trim()) {
      setError('Please enter a test description and target URL')
      return
    }

    setError(null)
    setIsRunning(true)

    try {
      const result = await testService.planAndRun(testDescription, targetUrl, chaosMode)
      setCurrentTestId(result.testId)
      navigate(`/live/${result.testId}`)
    } catch (err: any) {
      setError(err.response?.data?.error || err.message || 'Failed to start test')
    } finally {
      setIsRunning(false)
    }
  }

  const features = [
    {
      icon: Sparkles,
      title: 'Natural Language',
      desc: 'Write tests in plain English',
      color: 'from-blue-500 to-cyan-500',
    },
    {
      icon: Eye,
      title: 'Visual Understanding',
      desc: 'AI sees your UI like a human',
      color: 'from-purple-500 to-pink-500',
    },
    {
      icon: Wrench,
      title: 'Self-Healing',
      desc: 'Adapts when selectors change',
      color: 'from-emerald-500 to-teal-500',
    },
    {
      icon: Bug,
      title: 'Bug Discovery',
      desc: 'Finds bugs automatically',
      color: 'from-orange-500 to-red-500',
    },
  ]

  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center py-8"
      >
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-400 text-xs font-medium mb-6">
          <Zap className="w-3 h-3" />
          Amazon Nova Hackathon 2026
        </div>
        <h1 className="text-4xl md:text-5xl font-bold mb-4">
          <span className="bg-gradient-to-r from-white via-white/90 to-white/60 bg-clip-text text-transparent">
            Autonomous QA Bot
          </span>
        </h1>
        <p className="text-lg text-white/40 max-w-2xl mx-auto">
          AI-powered UI testing that understands intent, not selectors.
          Write tests in plain English and let AI do the rest.
        </p>
      </motion.div>

      {/* Feature Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {features.map((f, i) => (
          <motion.div
            key={f.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="glass-card p-4 text-center group hover:bg-white/10 transition-all"
          >
            <div className={`w-10 h-10 mx-auto mb-3 rounded-xl bg-gradient-to-br ${f.color} flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform`}>
              <f.icon className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-sm font-semibold text-white/90">{f.title}</h3>
            <p className="text-xs text-white/40 mt-1">{f.desc}</p>
          </motion.div>
        ))}
      </div>

      {/* Test Input Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className={`glass-card p-6 space-y-5 ${chaosMode ? 'border-orange-500/30 chaos-glow' : ''}`}
      >
        {/* Target URL */}
        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-white/60 mb-2">
            <Globe className="w-4 h-4" />
            Target URL
          </label>
          <input
            type="url"
            value={targetUrl}
            onChange={(e) => setTargetUrl(e.target.value)}
            placeholder="https://your-app.com"
            className="input-field font-mono text-sm"
          />
        </div>

        {/* Test Description */}
        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-white/60 mb-2">
            <MessageSquare className="w-4 h-4" />
            Test Description (Natural Language)
          </label>
          <textarea
            value={testDescription}
            onChange={(e) => setTestDescription(e.target.value)}
            placeholder="Describe your test in plain English...&#10;&#10;Example: Test the signup flow, enter invalid email, and verify error messages are displayed correctly."
            rows={4}
            className="textarea-field"
          />
        </div>

        {/* Example Tests */}
        <div className="flex flex-wrap gap-2">
          {EXAMPLE_TESTS.map((example, i) => (
            <button
              key={i}
              onClick={() => setTestDescription(example)}
              className="text-xs px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white/50 hover:text-white/80 hover:bg-white/10 transition-all truncate max-w-xs"
            >
              {example}
            </button>
          ))}
        </div>

        {/* Controls */}
        <div className="flex items-center justify-between pt-2">
          {/* Chaos Mode Toggle */}
          <button
            onClick={() => setChaosMode(!chaosMode)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium text-sm transition-all duration-300 ${
              chaosMode
                ? 'bg-gradient-to-r from-orange-600/20 to-red-600/20 text-orange-400 border border-orange-500/30 shadow-lg shadow-orange-500/10'
                : 'bg-white/5 text-white/40 border border-white/10 hover:bg-white/10'
            }`}
          >
            <Flame className={`w-4 h-4 ${chaosMode ? 'animate-pulse' : ''}`} />
            Chaos Mode
            <div className={`w-8 h-4 rounded-full relative transition-colors duration-300 ${
              chaosMode ? 'bg-orange-500' : 'bg-white/20'
            }`}>
              <div className={`w-3.5 h-3.5 rounded-full bg-white absolute top-0.5 transition-all duration-300 ${
                chaosMode ? 'left-[calc(100%-16px)]' : 'left-0.5'
              }`} />
            </div>
          </button>

          {/* Run Button */}
          <button
            onClick={handleRunTest}
            disabled={isRunning || !testDescription.trim()}
            className={`flex items-center gap-2 ${chaosMode ? 'btn-chaos' : 'btn-primary'} text-base`}
          >
            {isRunning ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Play className="w-5 h-5" />
            )}
            {isRunning ? 'Launching...' : chaosMode ? '🔥 Unleash Chaos' : 'Run Test'}
          </button>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-red-400 text-sm">
            {error}
          </div>
        )}
      </motion.div>

      {/* Architecture Preview */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="glass-card p-6"
      >
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Shield className="w-5 h-5 text-brand-400" />
          How It Works
        </h2>
        <div className="grid md:grid-cols-4 gap-4">
          {[
            { num: '01', title: 'Write Test', desc: 'Describe your test in natural language', color: 'text-blue-400' },
            { num: '02', title: 'AI Plans', desc: 'Nova 2 Lite converts to structured steps', color: 'text-purple-400' },
            { num: '03', title: 'Bot Executes', desc: 'Nova Act drives browser interactions', color: 'text-emerald-400' },
            { num: '04', title: 'Get Reports', desc: 'Screenshots, logs, and bug reports', color: 'text-orange-400' },
          ].map((step, i) => (
            <div key={i} className="text-center p-4">
              <span className={`text-3xl font-bold ${step.color} opacity-60`}>{step.num}</span>
              <h3 className="text-sm font-semibold mt-2 text-white/90">{step.title}</h3>
              <p className="text-xs text-white/40 mt-1">{step.desc}</p>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  )
}
