import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  FileText,
  CheckCircle2,
  XCircle,
  Clock,
  Flame,
  ExternalLink,
  Search,
  BarChart3,
} from 'lucide-react'
import { testService } from '../services/api'

interface TestItem {
  testId: string
  name: string
  targetUrl: string
  status: string
  chaosMode: boolean
  createdAt: string
  reportId: string | null
}

export default function Reports() {
  const [tests, setTests] = useState<TestItem[]>([])
  const [filter, setFilter] = useState<'all' | 'completed' | 'failed' | 'running'>('all')
  const [search, setSearch] = useState('')

  useEffect(() => {
    loadTests()
    const interval = setInterval(loadTests, 5000)
    return () => clearInterval(interval)
  }, [])

  const loadTests = async () => {
    try {
      const data = await testService.listTests()
      setTests(data)
    } catch (e) { }
  }

  const filteredTests = tests
    .filter(t => {
      if (filter === 'all') return true;
      if (filter === 'running') return t.status === 'running';
      if (filter === 'completed') return t.status === 'completed';
      if (filter === 'failed') return t.status === 'failed';
      return true;
    })
    .filter(t => !search || t.name.toLowerCase().includes(search.toLowerCase()))

  const stats = {
    total: tests.length,
    completed: tests.filter(t => t.status === 'completed').length,
    running: tests.filter(t => t.status === 'running').length,
    chaos: tests.filter(t => t.chaosMode).length,
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-3">
          <FileText className="w-6 h-6 text-brand-400" />
          Test Reports
        </h1>
        <p className="text-sm text-white/40 mt-1">View and analyze test execution history</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Tests', value: stats.total, icon: BarChart3, color: 'text-brand-400' },
          { label: 'Completed', value: stats.completed, icon: CheckCircle2, color: 'text-emerald-400' },
          { label: 'Running', value: stats.running, icon: Clock, color: 'text-blue-400' },
          { label: 'Chaos Runs', value: stats.chaos, icon: Flame, color: 'text-orange-400' },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="stat-card"
          >
            <div className="flex items-center justify-between">
              <stat.icon className={`w-5 h-5 ${stat.color}`} />
              <span className="text-2xl font-bold text-white">{stat.value}</span>
            </div>
            <span className="text-xs text-white/40">{stat.label}</span>
          </motion.div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-white/30 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search tests..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field pl-10 text-sm"
          />
        </div>
        <div className="flex gap-1">
          {['all', 'running', 'completed', 'failed'].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f as any)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${filter === f
                  ? 'bg-brand-500/15 text-brand-400 border border-brand-500/20'
                  : 'text-white/40 hover:text-white/60 hover:bg-white/5'
                }`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Test List */}
      <div className="space-y-3">
        {filteredTests.length === 0 ? (
          <div className="glass-card p-12 text-center">
            <FileText className="w-12 h-12 text-white/10 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-white/30">No tests yet</h3>
            <p className="text-sm text-white/20 mt-1">Run a test from the dashboard to see results here</p>
            <Link to="/" className="btn-primary mt-4 inline-flex items-center gap-2 text-sm">
              Go to Dashboard
            </Link>
          </div>
        ) : (
          filteredTests.map((test, i) => (
            <motion.div
              key={test.testId}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Link
                to={test.reportId ? `/reports/${test.reportId}` : `/live/${test.testId}`}
                className="glass-card-hover p-4 flex items-center gap-4 block"
              >
                <div>
                  {test.status === 'completed' ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  ) : test.status === 'running' ? (
                    <Clock className="w-5 h-5 text-blue-400 animate-spin" />
                  ) : (
                    <XCircle className="w-5 h-5 text-red-400" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-white/90 truncate">{test.name}</h3>
                    {test.chaosMode && (
                      <span className="badge-chaos text-[10px]">
                        <Flame className="w-3 h-3" />
                        Chaos
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-white/30 font-mono truncate">{test.targetUrl}</p>
                </div>
                <div className="text-right">
                  <span className={`text-xs font-medium ${test.status === 'completed' ? 'text-emerald-400' :
                      test.status === 'running' ? 'text-blue-400' : 'text-white/40'
                    }`}>
                    {test.status.charAt(0).toUpperCase() + test.status.slice(1)}
                  </span>
                  <p className="text-[10px] text-white/20">
                    {new Date(test.createdAt).toLocaleString()}
                  </p>
                </div>
                <ExternalLink className="w-4 h-4 text-white/20" />
              </Link>
            </motion.div>
          ))
        )}
      </div>
    </div>
  )
}