import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
    Calendar,
    Plus,
    Trash2,
    Play,
    Pause,
    Clock,
    Globe,
    MessageSquare,
    Flame,
    Mail,
    ChevronDown,
    ChevronUp,
    RefreshCw,
    AlertCircle,
} from 'lucide-react'
import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001'
const api = axios.create({ baseURL: `${API_URL}/api` })

interface Schedule {
    scheduleId: string
    label: string
    testDescription: string
    targetUrl: string
    cronExpression: string
    chaosMode: boolean
    emailOnComplete: string | null
    active: boolean
    createdAt: string
    lastRunAt: string | null
    nextRunAt: string | null
    runCount: number
}

// Common cron presets
const CRON_PRESETS = [
    { label: 'Every 5 minutes', value: '*/5 * * * *' },
    { label: 'Every 15 minutes', value: '*/15 * * * *' },
    { label: 'Every hour', value: '0 * * * *' },
    { label: 'Every 6 hours', value: '0 */6 * * *' },
    { label: 'Daily at midnight', value: '0 0 * * *' },
    { label: 'Daily at 9am', value: '0 9 * * *' },
    { label: 'Weekly (Mon 9am)', value: '0 9 * * 1' },
]

export default function Schedule() {
    const [schedules, setSchedules] = useState<Schedule[]>([])
    const [showForm, setShowForm] = useState(false)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [expandedId, setExpandedId] = useState<string | null>(null)

    const [form, setForm] = useState({
        label: '',
        testDescription: '',
        targetUrl: 'http://localhost:5174',
        cronExpression: '0 9 * * *',
        chaosMode: false,
        emailOnComplete: '',
    })

    useEffect(() => {
        loadSchedules()
        const interval = setInterval(loadSchedules, 10000)
        return () => clearInterval(interval)
    }, [])

    const loadSchedules = async () => {
        try {
            const { data } = await api.get('/schedules')
            setSchedules(data.schedules || [])
        } catch (e) { }
    }

    const handleCreate = async () => {
        if (!form.testDescription.trim() || !form.targetUrl.trim() || !form.cronExpression.trim()) {
            setError('Please fill in all required fields')
            return
        }
        setError(null)
        setLoading(true)
        try {
            await api.post('/schedules', {
                ...form,
                emailOnComplete: form.emailOnComplete.trim() || null,
            })
            setShowForm(false)
            setForm({ label: '', testDescription: '', targetUrl: 'http://localhost:5174', cronExpression: '0 9 * * *', chaosMode: false, emailOnComplete: '' })
            loadSchedules()
        } catch (e: any) {
            setError(e.response?.data?.error || 'Failed to create schedule')
        } finally {
            setLoading(false)
        }
    }

    const handleToggleActive = async (s: Schedule) => {
        try {
            await api.patch(`/schedules/${s.scheduleId}/active`, { active: !s.active })
            loadSchedules()
        } catch (e: any) {
            setError(e.response?.data?.error || 'Failed to update schedule')
        }
    }

    const handleDelete = async (scheduleId: string) => {
        if (!confirm('Delete this schedule?')) return
        try {
            await api.delete(`/schedules/${scheduleId}`)
            loadSchedules()
        } catch (e) { }
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold flex items-center gap-3">
                        <Calendar className="w-6 h-6 text-brand-400" />
                        Test Scheduler
                    </h1>
                    <p className="text-sm text-white/40 mt-1">Automate tests on a recurring schedule</p>
                </div>
                <button
                    onClick={() => setShowForm(!showForm)}
                    className="btn-primary flex items-center gap-2 text-sm"
                >
                    <Plus className="w-4 h-4" />
                    New Schedule
                </button>
            </div>

            {/* Create Form */}
            <AnimatePresence>
                {showForm && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="glass-card p-6 space-y-4"
                    >
                        <h2 className="text-base font-semibold">New Scheduled Test</h2>

                        <div className="grid md:grid-cols-2 gap-4">
                            <div>
                                <label className="text-xs font-medium text-white/50 mb-1.5 block">
                                    Label (optional)
                                </label>
                                <input
                                    type="text"
                                    value={form.label}
                                    onChange={e => setForm(f => ({ ...f, label: e.target.value }))}
                                    placeholder="e.g. Nightly login check"
                                    className="input-field text-sm"
                                />
                            </div>
                            <div>
                                <label className="text-xs font-medium text-white/50 mb-1.5 flex items-center gap-1">
                                    <Globe className="w-3 h-3" /> Target URL
                                </label>
                                <input
                                    type="url"
                                    value={form.targetUrl}
                                    onChange={e => setForm(f => ({ ...f, targetUrl: e.target.value }))}
                                    className="input-field text-sm font-mono"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="text-xs font-medium text-white/50 mb-1.5 flex items-center gap-1">
                                <MessageSquare className="w-3 h-3" /> Test Description
                            </label>
                            <textarea
                                value={form.testDescription}
                                onChange={e => setForm(f => ({ ...f, testDescription: e.target.value }))}
                                placeholder="Describe the test in plain English..."
                                rows={2}
                                className="textarea-field text-sm"
                            />
                        </div>

                        <div>
                            <label className="text-xs font-medium text-white/50 mb-1.5 flex items-center gap-1">
                                <Clock className="w-3 h-3" /> Schedule (cron expression)
                            </label>
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    value={form.cronExpression}
                                    onChange={e => setForm(f => ({ ...f, cronExpression: e.target.value }))}
                                    placeholder="0 9 * * *"
                                    className="input-field text-sm font-mono flex-1"
                                />
                            </div>
                            {/* Presets */}
                            <div className="flex flex-wrap gap-1.5 mt-2">
                                {CRON_PRESETS.map(p => (
                                    <button
                                        key={p.value}
                                        onClick={() => setForm(f => ({ ...f, cronExpression: p.value }))}
                                        className={`text-xs px-2.5 py-1 rounded-lg border transition-all ${form.cronExpression === p.value
                                                ? 'bg-brand-500/20 border-brand-500/30 text-brand-400'
                                                : 'bg-white/5 border-white/10 text-white/40 hover:text-white/70'
                                            }`}
                                    >
                                        {p.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div>
                            <label className="text-xs font-medium text-white/50 mb-1.5 flex items-center gap-1">
                                <Mail className="w-3 h-3" /> Email notification (optional)
                            </label>
                            <input
                                type="email"
                                value={form.emailOnComplete}
                                onChange={e => setForm(f => ({ ...f, emailOnComplete: e.target.value }))}
                                placeholder="you@example.com"
                                className="input-field text-sm"
                            />
                        </div>

                        <div className="flex items-center justify-between pt-2">
                            <button
                                onClick={() => setForm(f => ({ ...f, chaosMode: !f.chaosMode }))}
                                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${form.chaosMode
                                        ? 'bg-orange-500/20 border border-orange-500/30 text-orange-400'
                                        : 'bg-white/5 border border-white/10 text-white/40'
                                    }`}
                            >
                                <Flame className={`w-4 h-4 ${form.chaosMode ? 'animate-pulse' : ''}`} />
                                Chaos Mode
                            </button>

                            <div className="flex gap-3">
                                <button onClick={() => setShowForm(false)} className="btn-secondary text-sm">
                                    Cancel
                                </button>
                                <button onClick={handleCreate} disabled={loading} className="btn-primary text-sm">
                                    {loading ? 'Creating...' : 'Create Schedule'}
                                </button>
                            </div>
                        </div>

                        {error && (
                            <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-red-400 text-sm">
                                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                                {error}
                            </div>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-4">
                {[
                    { label: 'Total Schedules', value: schedules.length, color: 'text-brand-400' },
                    { label: 'Active', value: schedules.filter(s => s.active).length, color: 'text-emerald-400' },
                    { label: 'Total Runs', value: schedules.reduce((a, s) => a + s.runCount, 0), color: 'text-purple-400' },
                ].map((stat, i) => (
                    <motion.div key={stat.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }} className="stat-card">
                        <span className={`text-2xl font-bold ${stat.color}`}>{stat.value}</span>
                        <span className="text-xs text-white/40">{stat.label}</span>
                    </motion.div>
                ))}
            </div>

            {/* Schedule list */}
            {schedules.length === 0 ? (
                <div className="glass-card p-12 text-center">
                    <Calendar className="w-12 h-12 text-white/10 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-white/30">No schedules yet</h3>
                    <p className="text-sm text-white/20 mt-1">Create a schedule to automate your tests</p>
                    <button onClick={() => setShowForm(true)} className="btn-primary mt-4 text-sm">
                        Create Your First Schedule
                    </button>
                </div>
            ) : (
                <div className="space-y-3">
                    {schedules.map((s, i) => (
                        <motion.div
                            key={s.scheduleId}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.05 }}
                            className="glass-card overflow-hidden"
                        >
                            {/* Row */}
                            <div className="p-4 flex items-center gap-4">
                                {/* Active indicator */}
                                <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${s.active ? 'bg-emerald-400 animate-pulse' : 'bg-white/20'}`} />

                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <h3 className="text-sm font-semibold text-white/90 truncate">{s.label || s.testDescription}</h3>
                                        {s.chaosMode && (
                                            <span className="badge-chaos text-[10px]"><Flame className="w-3 h-3" />Chaos</span>
                                        )}
                                        {s.emailOnComplete && (
                                            <span className="flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-400 border border-blue-500/20">
                                                <Mail className="w-2.5 h-2.5" />{s.emailOnComplete}
                                            </span>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-3 mt-0.5 text-xs text-white/30">
                                        <span className="font-mono">{s.cronExpression}</span>
                                        <span>·</span>
                                        <span>{s.runCount} run{s.runCount !== 1 ? 's' : ''}</span>
                                        {s.lastRunAt && (
                                            <>
                                                <span>·</span>
                                                <span>Last: {new Date(s.lastRunAt).toLocaleString()}</span>
                                            </>
                                        )}
                                    </div>
                                </div>

                                {/* Actions */}
                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={() => handleToggleActive(s)}
                                        className={`p-2 rounded-xl transition-all ${s.active
                                                ? 'bg-yellow-500/15 text-yellow-400 hover:bg-yellow-500/25'
                                                : 'bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25'
                                            }`}
                                        title={s.active ? 'Pause' : 'Resume'}
                                    >
                                        {s.active ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                                    </button>
                                    <button
                                        onClick={() => handleDelete(s.scheduleId)}
                                        className="p-2 rounded-xl bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-all"
                                        title="Delete"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                    <button
                                        onClick={() => setExpandedId(expandedId === s.scheduleId ? null : s.scheduleId)}
                                        className="p-2 rounded-xl bg-white/5 text-white/40 hover:bg-white/10 transition-all"
                                    >
                                        {expandedId === s.scheduleId ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                                    </button>
                                </div>
                            </div>

                            {/* Expanded details */}
                            <AnimatePresence>
                                {expandedId === s.scheduleId && (
                                    <motion.div
                                        initial={{ height: 0, opacity: 0 }}
                                        animate={{ height: 'auto', opacity: 1 }}
                                        exit={{ height: 0, opacity: 0 }}
                                        className="border-t border-white/5 p-4 space-y-2 text-sm"
                                    >
                                        <div className="flex gap-2 text-white/50">
                                            <Globe className="w-4 h-4 flex-shrink-0 mt-0.5" />
                                            <span className="font-mono text-xs">{s.targetUrl}</span>
                                        </div>
                                        <div className="flex gap-2 text-white/50">
                                            <MessageSquare className="w-4 h-4 flex-shrink-0 mt-0.5" />
                                            <span>{s.testDescription}</span>
                                        </div>
                                        <div className="flex gap-2 text-white/50">
                                            <RefreshCw className="w-4 h-4 flex-shrink-0 mt-0.5" />
                                            <span>Created {new Date(s.createdAt).toLocaleString()}</span>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </motion.div>
                    ))}
                </div>
            )}
        </div>
    )
}