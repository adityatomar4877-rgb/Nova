import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
    GitCompare,
    CheckCircle2,
    XCircle,
    TrendingUp,
    TrendingDown,
    Minus,
    Search,
    Bug,
    Flame,
    ArrowRight,
} from 'lucide-react'
import { reportService } from '../services/api'
import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001'
const api = axios.create({ baseURL: `${API_URL}/api` })

interface ReportMeta {
    reportId: string
    testName: string
    targetUrl: string
    status: string
    createdAt: string
    chaosMode: boolean
    summary: { totalSteps: number; passed: number; failed: number; errors: number; passRate: number }
}

interface Diff {
    reportA: ReportMeta
    reportB: ReportMeta
    changes: { passRateDelta: number; bugsDelta: number; stepsDelta: number }
    bugsOnlyInA: any[]
    bugsOnlyInB: any[]
    bugsInBoth: any[]
}

function DeltaBadge({ value, inverse = false }: { value: number; inverse?: boolean }) {
    const improved = inverse ? value < 0 : value > 0
    const neutral = value === 0

    if (neutral) return (
        <span className="flex items-center gap-1 text-white/30 text-xs"><Minus className="w-3 h-3" />no change</span>
    )
    return (
        <span className={`flex items-center gap-1 text-xs font-medium ${improved ? 'text-emerald-400' : 'text-red-400'}`}>
            {improved ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            {value > 0 ? '+' : ''}{value}
        </span>
    )
}

function ReportPicker({ label, reports, selected, onSelect }: { label: string; reports: ReportMeta[]; selected: string; onSelect: (id: string) => void }) {
    const [search, setSearch] = useState('')
    const filtered = reports.filter(r => r.testName?.toLowerCase().includes(search.toLowerCase()))

    return (
        <div className="glass-card p-4 space-y-3">
            <h3 className="text-sm font-semibold text-white/60 uppercase tracking-wider">{label}</h3>
            <div className="relative">
                <Search className="w-3.5 h-3.5 text-white/30 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                    type="text"
                    placeholder="Search reports..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    className="input-field pl-8 text-xs py-2"
                />
            </div>
            <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                {filtered.length === 0 && (
                    <p className="text-xs text-white/20 text-center py-4">No reports found</p>
                )}
                {filtered.map(r => (
                    <button
                        key={r.reportId}
                        onClick={() => onSelect(r.reportId)}
                        className={`w-full text-left p-3 rounded-xl border transition-all ${selected === r.reportId
                                ? 'bg-brand-500/15 border-brand-500/30'
                                : 'bg-white/3 border-white/5 hover:bg-white/8'
                            }`}
                    >
                        <div className="flex items-center gap-2">
                            {r.status === 'PASSED'
                                ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                                : <XCircle className="w-3.5 h-3.5 text-red-400 flex-shrink-0" />
                            }
                            <span className="text-xs font-medium text-white/80 truncate">{r.testName}</span>
                            {r.chaosMode && <Flame className="w-3 h-3 text-orange-400 flex-shrink-0" />}
                        </div>
                        <div className="flex items-center gap-2 mt-1 text-[10px] text-white/30">
                            <span>{r.summary?.passRate ?? 0}% pass</span>
                            <span>·</span>
                            <span>{new Date(r.createdAt).toLocaleDateString()}</span>
                        </div>
                    </button>
                ))}
            </div>
        </div>
    )
}

export default function Compare() {
    const [reports, setReports] = useState<ReportMeta[]>([])
    const [selectedA, setSelectedA] = useState('')
    const [selectedB, setSelectedB] = useState('')
    const [diff, setDiff] = useState<Diff | null>(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        reportService.listReports().then(data => setReports(data || [])).catch(() => { })
    }, [])

    useEffect(() => {
        if (selectedA && selectedB && selectedA !== selectedB) {
            runCompare()
        } else {
            setDiff(null)
        }
    }, [selectedA, selectedB])

    const runCompare = async () => {
        setLoading(true)
        setError(null)
        try {
            const { data } = await api.get(`/reports/${selectedA}/compare/${selectedB}`)
            setDiff(data.diff)
        } catch (e: any) {
            setError(e.response?.data?.error || 'Comparison failed')
        } finally {
            setLoading(false)
        }
    }

    const severityColor = (s: string) => {
        if (s === 'critical') return 'text-red-400 bg-red-500/10 border-red-500/20'
        if (s === 'high') return 'text-orange-400 bg-orange-500/10 border-orange-500/20'
        if (s === 'medium') return 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20'
        return 'text-blue-400 bg-blue-500/10 border-blue-500/20'
    }

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold flex items-center gap-3">
                    <GitCompare className="w-6 h-6 text-brand-400" />
                    Compare Reports
                </h1>
                <p className="text-sm text-white/40 mt-1">Select two test runs to compare results side by side</p>
            </div>

            {/* Pickers */}
            <div className="grid md:grid-cols-2 gap-4">
                <ReportPicker label="Report A (baseline)" reports={reports} selected={selectedA} onSelect={setSelectedA} />
                <ReportPicker label="Report B (comparison)" reports={reports.filter(r => r.reportId !== selectedA)} selected={selectedB} onSelect={setSelectedB} />
            </div>

            {selectedA && selectedB && selectedA === selectedB && (
                <div className="text-center text-yellow-400 text-sm py-2">Please select two different reports</div>
            )}

            {loading && (
                <div className="flex items-center justify-center py-12">
                    <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
                </div>
            )}

            {error && (
                <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-red-400 text-sm">{error}</div>
            )}

            {diff && (
                <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
                    {/* Summary comparison */}
                    <div className="grid md:grid-cols-2 gap-4">
                        {[diff.reportA, diff.reportB].map((r, i) => (
                            <div key={r.reportId} className={`glass-card p-5 border-2 ${r.status === 'PASSED' ? 'border-emerald-500/20' : 'border-red-500/20'}`}>
                                <div className="flex items-center justify-between mb-3">
                                    <span className="text-xs font-medium text-white/40 uppercase tracking-wider">
                                        {i === 0 ? 'Report A — Baseline' : 'Report B — Comparison'}
                                    </span>
                                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${r.status === 'PASSED' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-red-500/15 text-red-400'}`}>
                                        {r.status}
                                    </span>
                                </div>
                                <h3 className="text-sm font-semibold text-white/90 mb-1 truncate">{r.testName}</h3>
                                <p className="text-xs text-white/30 mb-3">{new Date(r.createdAt).toLocaleString()}</p>
                                <div className="grid grid-cols-3 gap-2">
                                    {[
                                        { label: 'Pass Rate', value: `${r.summary.passRate}%`, color: 'text-brand-400' },
                                        { label: 'Passed', value: r.summary.passed, color: 'text-emerald-400' },
                                        { label: 'Failed', value: r.summary.failed, color: 'text-red-400' },
                                    ].map(m => (
                                        <div key={m.label} className="text-center p-2 bg-white/3 rounded-lg">
                                            <div className={`text-lg font-bold ${m.color}`}>{m.value}</div>
                                            <div className="text-[10px] text-white/30">{m.label}</div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Delta summary */}
                    <div className="glass-card p-5">
                        <h2 className="text-sm font-semibold text-white/60 uppercase tracking-wider mb-4">Changes A → B</h2>
                        <div className="grid grid-cols-3 gap-4">
                            <div className="text-center p-3 bg-white/3 rounded-xl">
                                <div className="text-xs text-white/40 mb-1">Pass Rate</div>
                                <DeltaBadge value={diff.changes.passRateDelta} />
                                <div className="text-[10px] text-white/20 mt-1">percentage points</div>
                            </div>
                            <div className="text-center p-3 bg-white/3 rounded-xl">
                                <div className="text-xs text-white/40 mb-1">Bugs</div>
                                <DeltaBadge value={diff.changes.bugsDelta} inverse />
                                <div className="text-[10px] text-white/20 mt-1">fewer is better</div>
                            </div>
                            <div className="text-center p-3 bg-white/3 rounded-xl">
                                <div className="text-xs text-white/40 mb-1">Steps</div>
                                <DeltaBadge value={diff.changes.stepsDelta} />
                                <div className="text-[10px] text-white/20 mt-1">total steps</div>
                            </div>
                        </div>
                    </div>

                    {/* Bug diff */}
                    <div className="grid md:grid-cols-3 gap-4">
                        {/* Fixed bugs */}
                        <div className="glass-card p-4 border-emerald-500/10">
                            <h3 className="text-xs font-semibold text-emerald-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Fixed in B ({diff.bugsOnlyInA.length})
                            </h3>
                            {diff.bugsOnlyInA.length === 0
                                ? <p className="text-xs text-white/20">No fixed bugs</p>
                                : diff.bugsOnlyInA.map(b => (
                                    <div key={b.bugId} className="mb-2 p-2 bg-emerald-500/5 rounded-lg border border-emerald-500/10">
                                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border mr-1.5 ${severityColor(b.severity)}`}>{b.severity}</span>
                                        <span className="text-xs text-white/60">{b.title}</span>
                                    </div>
                                ))
                            }
                        </div>

                        {/* New bugs */}
                        <div className="glass-card p-4 border-red-500/10">
                            <h3 className="text-xs font-semibold text-red-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                                <Bug className="w-3.5 h-3.5" />
                                New in B ({diff.bugsOnlyInB.length})
                            </h3>
                            {diff.bugsOnlyInB.length === 0
                                ? <p className="text-xs text-white/20">No new bugs</p>
                                : diff.bugsOnlyInB.map(b => (
                                    <div key={b.bugId} className="mb-2 p-2 bg-red-500/5 rounded-lg border border-red-500/10">
                                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border mr-1.5 ${severityColor(b.severity)}`}>{b.severity}</span>
                                        <span className="text-xs text-white/60">{b.title}</span>
                                    </div>
                                ))
                            }
                        </div>

                        {/* Persisting bugs */}
                        <div className="glass-card p-4 border-yellow-500/10">
                            <h3 className="text-xs font-semibold text-yellow-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                                <ArrowRight className="w-3.5 h-3.5" />
                                Still Present ({diff.bugsInBoth.length})
                            </h3>
                            {diff.bugsInBoth.length === 0
                                ? <p className="text-xs text-white/20">No persisting bugs</p>
                                : diff.bugsInBoth.map(b => (
                                    <div key={b.bugId} className="mb-2 p-2 bg-yellow-500/5 rounded-lg border border-yellow-500/10">
                                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border mr-1.5 ${severityColor(b.severity)}`}>{b.severity}</span>
                                        <span className="text-xs text-white/60">{b.title}</span>
                                    </div>
                                ))
                            }
                        </div>
                    </div>
                </motion.div>
            )}
        </div>
    )
}