import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowLeft,
  Bug,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Camera,
  Terminal,
  Wrench,
  Github,
  Copy,
  ExternalLink,
  Flame,
  Shield,
  ChevronDown,
  ChevronUp,
  Download,
} from 'lucide-react'
import { testService, githubService, reportService, type TestReport, type Bug as BugType } from '../services/api'

export default function BugDetail() {
  const { reportId } = useParams<{ reportId: string }>()
  const navigate = useNavigate()
  const [report, setReport] = useState<TestReport | null>(null)
  const [loading, setLoading] = useState(true)
  const [expandedBugs, setExpandedBugs] = useState<Set<string>>(new Set())
  const [creatingIssue, setCreatingIssue] = useState<string | null>(null)

  useEffect(() => {
    loadReport()
  }, [reportId])

  const loadReport = async () => {
    if (!reportId) return
    try {
      // Use the direct report endpoint — no need to scan all tests
      const data = await reportService.getReport(reportId)
      if (data) {
        setReport(data)
        setExpandedBugs(new Set(data.bugs?.map((b: BugType) => b.bugId) || []))
        setLoading(false)
        return
      }
    } catch (e) {
      // Fallback: scan active tests for the report
      try {
        const tests = await testService.listTests()
        const test = tests.find((t: any) => t.reportId === reportId)
        if (test) {
          const status = await testService.getTestStatus(test.testId)
          if (status.report) {
            setReport(status.report)
            setExpandedBugs(new Set(status.report.bugs?.map((b: BugType) => b.bugId) || []))
          }
        }
      } catch (e2) { }
    }
    setLoading(false)
  }

  const toggleBug = (bugId: string) => {
    setExpandedBugs(prev => {
      const next = new Set(prev)
      next.has(bugId) ? next.delete(bugId) : next.add(bugId)
      return next
    })
  }

  const handleCreateIssue = async (bug: BugType) => {
    if (!report) return
    setCreatingIssue(bug.bugId)
    try {
      const result = await githubService.createIssue(bug, {
        testName: report.testName,
        targetUrl: report.targetUrl,
      })
      if (result.issueUrl) {
        window.open(result.issueUrl, '_blank')
      } else {
        // Copy template to clipboard
        const template = result.template || ''
        await navigator.clipboard.writeText(template)
        alert('GitHub issue template copied to clipboard!')
      }
    } catch (e) {
      alert('Failed to create issue. Template copied to clipboard.')
    }
    setCreatingIssue(null)
  }

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'text-red-500 bg-red-500/15 border-red-500/20'
      case 'high': return 'text-orange-400 bg-orange-500/15 border-orange-500/20'
      case 'medium': return 'text-yellow-400 bg-yellow-500/15 border-yellow-500/20'
      case 'low': return 'text-blue-400 bg-blue-500/15 border-blue-500/20'
      default: return 'text-white/40 bg-white/5 border-white/10'
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!report) {
    return (
      <div className="glass-card p-12 text-center">
        <Bug className="w-12 h-12 text-white/10 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-white/30">Report not found</h3>
        <p className="text-sm text-white/20 mt-1">This report may have expired or doesn't exist</p>
        <button onClick={() => navigate('/reports')} className="btn-primary mt-4 text-sm">
          Back to Reports
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/reports')}
          className="p-2 rounded-xl bg-white/5 hover:bg-white/10 transition-all"
        >
          <ArrowLeft className="w-5 h-5 text-white/60" />
        </button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold flex items-center gap-3">
            <Bug className="w-6 h-6 text-brand-400" />
            {report.testName}
          </h1>
          <p className="text-sm text-white/40 font-mono">{report.targetUrl}</p>
        </div>
        <div className="flex items-center gap-3">
          <a
            href={reportService.downloadPdfUrl(reportId!)}
            download
            className="btn-secondary flex items-center gap-2 text-sm"
          >
            <Download className="w-4 h-4" />
            Export PDF
          </a>
          <div className={`px-4 py-2 rounded-xl font-semibold text-sm ${report.status === 'PASSED'
              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
              : 'bg-red-500/15 text-red-400 border border-red-500/20'
            }`}>
            {report.status === 'PASSED' ? '✅' : '❌'} {report.status}
          </div>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {[
          { label: 'Total Steps', value: report.summary.totalSteps, color: 'text-white' },
          { label: 'Passed', value: report.summary.passed, color: 'text-emerald-400' },
          { label: 'Failed', value: report.summary.failed, color: 'text-red-400' },
          { label: 'Errors', value: report.summary.errors, color: 'text-orange-400' },
          { label: 'Pass Rate', value: `${report.summary.passRate}%`, color: 'text-brand-400' },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="stat-card"
          >
            <span className={`text-2xl font-bold ${stat.color}`}>{stat.value}</span>
            <span className="text-xs text-white/40">{stat.label}</span>
          </motion.div>
        ))}
      </div>

      {/* Self-Healing Events */}
      {report.healingEvents?.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="glass-card p-5 border-yellow-500/20"
        >
          <h2 className="text-base font-semibold mb-3 flex items-center gap-2">
            <Wrench className="w-5 h-5 text-yellow-400" />
            Self-Healing Events ({report.healingEvents.length})
          </h2>
          <div className="space-y-2">
            {report.healingEvents.map((event, i) => (
              <div key={i} className="bg-yellow-500/5 rounded-xl p-3 text-sm">
                <p className="text-yellow-400 font-medium">Step {event.step}: {event.details?.message}</p>
                <div className="flex items-center gap-2 mt-1.5 text-xs text-white/40 font-mono">
                  <span className="text-red-400 line-through">{event.details?.originalSelector}</span>
                  <span>→</span>
                  <span className="text-emerald-400">{event.details?.healedSelector}</span>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Step Results */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="glass-card p-5"
      >
        <h2 className="text-base font-semibold mb-4 flex items-center gap-2">
          <Shield className="w-5 h-5 text-brand-400" />
          Step-by-Step Results
        </h2>
        <div className="space-y-1 max-h-[400px] overflow-y-auto">
          {report.steps?.map((step, i) => (
            <div
              key={i}
              className={`flex items-center gap-3 p-2.5 rounded-lg text-sm ${step.status === 'passed' ? 'text-white/60' :
                  step.status === 'failed' ? 'bg-red-500/5 text-red-400' :
                    step.status === 'error' ? 'bg-red-500/10 text-red-400' :
                      'text-white/30'
                }`}
            >
              <span className="text-base">{step.statusIcon}</span>
              <span className="font-mono text-xs text-white/30 w-8">#{step.step}</span>
              <span className="flex-1 truncate">{step.description}</span>
              <span className="text-xs text-white/20">{step.duration}ms</span>
              {step.healingApplied && (
                <Wrench className="w-3 h-3 text-yellow-400" />
              )}
            </div>
          ))}
        </div>
      </motion.div>

      {/* Bugs */}
      {report.bugs?.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Bug className="w-5 h-5 text-red-400" />
            Bugs Found ({report.bugs.length})
          </h2>

          {report.bugs.map((bug, i) => (
            <motion.div
              key={bug.bugId}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="glass-card overflow-hidden"
            >
              {/* Bug Header */}
              <button
                onClick={() => toggleBug(bug.bugId)}
                className="w-full p-4 flex items-center gap-3 hover:bg-white/5 transition-all text-left"
              >
                <span className={`badge ${getSeverityColor(bug.severity)} font-bold uppercase text-[10px]`}>
                  {bug.severity}
                </span>
                <h3 className="flex-1 text-sm font-medium text-white/90">{bug.title}</h3>
                {bug.chaosCategory && (
                  <span className="badge-chaos text-[10px]">
                    <Flame className="w-3 h-3" />
                    {bug.chaosCategory}
                  </span>
                )}
                {expandedBugs.has(bug.bugId)
                  ? <ChevronUp className="w-4 h-4 text-white/30" />
                  : <ChevronDown className="w-4 h-4 text-white/30" />
                }
              </button>

              {/* Bug Details */}
              {expandedBugs.has(bug.bugId) && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  className="border-t border-white/5 p-4 space-y-4"
                >
                  <p className="text-sm text-white/60">{bug.description}</p>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <h4 className="text-xs font-medium text-white/40 uppercase mb-2">Steps to Reproduce</h4>
                      <ol className="space-y-1">
                        {bug.stepsToReproduce.map((step, j) => (
                          <li key={j} className="text-sm text-white/60 pl-2">{step}</li>
                        ))}
                      </ol>
                    </div>
                    <div className="space-y-3">
                      <div>
                        <h4 className="text-xs font-medium text-emerald-400/60 uppercase mb-1">Expected</h4>
                        <p className="text-sm text-white/60">{bug.expected}</p>
                      </div>
                      <div>
                        <h4 className="text-xs font-medium text-red-400/60 uppercase mb-1">Actual</h4>
                        <p className="text-sm text-red-400">{bug.actual}</p>
                      </div>
                    </div>
                  </div>

                  {bug.screenshot && (
                    <div>
                      <h4 className="text-xs font-medium text-white/40 uppercase mb-2 flex items-center gap-1">
                        <Camera className="w-3 h-3" />
                        Screenshot
                      </h4>
                      <img
                        src={bug.screenshot}
                        alt="Bug screenshot"
                        className="rounded-xl border border-white/10 max-h-64 object-contain"
                      />
                    </div>
                  )}

                  {bug.consoleLogs?.length > 0 && (
                    <div>
                      <h4 className="text-xs font-medium text-white/40 uppercase mb-2 flex items-center gap-1">
                        <Terminal className="w-3 h-3" />
                        Console Errors
                      </h4>
                      <div className="bg-surface-950 rounded-xl p-3 font-mono text-xs text-red-400 max-h-32 overflow-y-auto">
                        {bug.consoleLogs.map((log, j) => (
                          <div key={j}>{log.text}</div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex items-center gap-3 pt-2 border-t border-white/5">
                    <button
                      onClick={() => handleCreateIssue(bug)}
                      disabled={creatingIssue === bug.bugId}
                      className="btn-secondary flex items-center gap-2 text-sm"
                    >
                      <Github className="w-4 h-4" />
                      {creatingIssue === bug.bugId ? 'Creating...' : 'Create GitHub Issue'}
                    </button>
                    <button
                      onClick={() => {
                        const text = `Bug: ${bug.title}\nSeverity: ${bug.severity}\n\n${bug.description}\n\nSteps:\n${bug.stepsToReproduce.join('\n')}\n\nExpected: ${bug.expected}\nActual: ${bug.actual}`
                        navigator.clipboard.writeText(text)
                      }}
                      className="btn-secondary flex items-center gap-2 text-sm"
                    >
                      <Copy className="w-4 h-4" />
                      Copy Report
                    </button>
                  </div>
                </motion.div>
              )}
            </motion.div>
          ))}
        </div>
      )}

      {/* Console Logs */}
      {report.consoleLogs?.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="glass-card p-5"
        >
          <h2 className="text-base font-semibold mb-3 flex items-center gap-2">
            <Terminal className="w-5 h-5 text-white/40" />
            Console Logs ({report.consoleLogs.length})
          </h2>
          <div className="bg-surface-950 rounded-xl p-3 font-mono text-xs max-h-64 overflow-y-auto space-y-0.5">
            {report.consoleLogs.map((log, i) => (
              <div key={i} className={
                log.type === 'error' ? 'text-red-400' :
                  log.type === 'warning' ? 'text-yellow-400' :
                    'text-white/40'
              }>
                <span className="text-white/20 mr-2">
                  {new Date(log.timestamp).toLocaleTimeString()}
                </span>
                [{log.type}] {log.text}
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  )
}