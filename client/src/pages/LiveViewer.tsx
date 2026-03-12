import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Activity,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Clock,
  ArrowLeft,
  Terminal,
  Eye,
  FileText,
  Wrench,
} from 'lucide-react'
import { useSocket } from '../hooks/useSocket'
import { testService } from '../services/api'

export default function LiveViewer() {
  const { testId } = useParams<{ testId: string }>()
  const navigate = useNavigate()
  const { isConnected, logs, progress, report } = useSocket(testId || null)
  const logsEndRef = useRef<HTMLDivElement>(null)
  const [testPlan, setTestPlan] = useState<any>(null)

  useEffect(() => {
    if (testId) {
      testService.getTestStatus(testId).then(data => {
        setTestPlan(data.plan)
        if (data.report) {
          // Test already completed, could show results
        }
      }).catch(() => {})
    }
  }, [testId])

  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [logs])

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'passed': return <CheckCircle2 className="w-4 h-4 text-emerald-400" />
      case 'failed': return <XCircle className="w-4 h-4 text-red-400" />
      case 'error': return <AlertCircle className="w-4 h-4 text-red-500" />
      default: return <Clock className="w-4 h-4 text-white/30" />
    }
  }

  const progressPercent = progress
    ? Math.round((progress.currentStep / progress.totalSteps) * 100)
    : 0

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/')}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 transition-all"
          >
            <ArrowLeft className="w-5 h-5 text-white/60" />
          </button>
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-3">
              <Activity className="w-6 h-6 text-emerald-400 animate-pulse" />
              Live Execution
            </h1>
            <p className="text-sm text-white/40 font-mono">Test ID: {testId}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium ${
            isConnected
              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
              : 'bg-red-500/15 text-red-400 border border-red-500/20'
          }`}>
            <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-emerald-400 animate-pulse' : 'bg-red-400'}`} />
            {isConnected ? 'Connected' : 'Disconnected'}
          </div>
          {report && (
            <Link
              to={`/reports/${report.reportId}`}
              className="btn-secondary flex items-center gap-2 text-sm"
            >
              <FileText className="w-4 h-4" />
              View Report
            </Link>
          )}
        </div>
      </div>

      {/* Progress Bar */}
      {progress && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-4"
        >
          <div className="flex items-center justify-between text-sm mb-2">
            <span className="text-white/60">
              Step {progress.currentStep} of {progress.totalSteps}
            </span>
            <span className="font-medium text-brand-400">{progressPercent}%</span>
          </div>
          <div className="h-2 bg-white/5 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-brand-600 to-brand-400 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${progressPercent}%` }}
              transition={{ duration: 0.5 }}
            />
          </div>
          {progress.result && (
            <div className="flex items-center gap-2 mt-3 text-sm">
              {getStatusIcon(progress.result.status)}
              <span className="text-white/70">{progress.result.description}</span>
              {progress.result.healingApplied && (
                <span className="badge bg-yellow-500/15 text-yellow-400 border border-yellow-500/20">
                  <Wrench className="w-3 h-3" />
                  Self-Healed
                </span>
              )}
            </div>
          )}
        </motion.div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        {/* Test Steps */}
        <div className="glass-card p-5">
          <h2 className="text-base font-semibold mb-4 flex items-center gap-2">
            <Eye className="w-4 h-4 text-brand-400" />
            Test Steps
          </h2>
          <div className="space-y-2 max-h-[500px] overflow-y-auto pr-2">
            {testPlan?.steps?.map((step: any, i: number) => {
              const executed = progress && step.step <= progress.currentStep
              const stepResult = logs.find(l =>
                l.message.includes(`Step ${step.step}/`) && l.type === 'progress'
              )
              const isCurrent = progress?.currentStep === step.step

              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className={`flex items-start gap-3 p-3 rounded-xl border transition-all ${
                    isCurrent
                      ? 'bg-brand-500/10 border-brand-500/30'
                      : executed
                        ? 'bg-white/5 border-white/5'
                        : 'border-transparent opacity-40'
                  }`}
                >
                  <div className="mt-0.5">
                    {executed ? (
                      stepResult?.message.includes('passed')
                        ? <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        : stepResult?.message.includes('failed') || stepResult?.message.includes('error')
                          ? <XCircle className="w-4 h-4 text-red-400" />
                          : <Clock className="w-4 h-4 text-brand-400 animate-spin" />
                    ) : (
                      <div className="w-4 h-4 rounded-full border border-white/20" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-white/30">#{step.step}</span>
                      <span className="text-xs font-medium text-brand-400 uppercase">{step.action}</span>
                      {step.chaosCategory && (
                        <span className="badge-chaos text-[10px]">🔥 {step.chaosCategory}</span>
                      )}
                    </div>
                    <p className="text-sm text-white/70 truncate">{step.description}</p>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </div>

        {/* Live Logs */}
        <div className="glass-card p-5">
          <h2 className="text-base font-semibold mb-4 flex items-center gap-2">
            <Terminal className="w-4 h-4 text-emerald-400" />
            Live Logs
          </h2>
          <div className="bg-surface-950 rounded-xl p-3 font-mono text-xs max-h-[500px] overflow-y-auto">
            <AnimatePresence>
              {logs.length === 0 ? (
                <div className="text-white/20 text-center py-8">
                  Waiting for test execution...
                </div>
              ) : (
                logs.map((log, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`py-1 border-b border-white/5 ${
                      log.type === 'error' ? 'text-red-400' :
                      log.type === 'complete' ? 'text-emerald-400' :
                      'text-white/50'
                    }`}
                  >
                    <span className="text-white/20 mr-2">
                      {new Date(log.timestamp).toLocaleTimeString()}
                    </span>
                    {log.message}
                  </motion.div>
                ))
              )}
            </AnimatePresence>
            <div ref={logsEndRef} />
          </div>
        </div>
      </div>

      {/* Completion Card */}
      {report && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className={`glass-card p-6 border-2 ${
            report.status === 'PASSED'
              ? 'border-emerald-500/30 bg-emerald-500/5'
              : 'border-red-500/30 bg-red-500/5'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              {report.status === 'PASSED'
                ? <CheckCircle2 className="w-8 h-8 text-emerald-400" />
                : <XCircle className="w-8 h-8 text-red-400" />
              }
              <div>
                <h3 className="text-xl font-bold">
                  Test {report.status === 'PASSED' ? 'Passed' : 'Failed'}
                </h3>
                <p className="text-sm text-white/50">
                  {report.summary?.passed}/{report.summary?.totalSteps} steps passed
                  ({report.summary?.passRate}%) •
                  {report.bugs?.length || 0} bugs found
                </p>
              </div>
            </div>
            <Link
              to={`/reports/${report.reportId}`}
              className="btn-primary"
            >
              View Full Report
            </Link>
          </div>
        </motion.div>
      )}
    </div>
  )
}
