import { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Bot,
  LayoutDashboard,
  PlayCircle,
  FileText,
  Zap,
  Github,
  Calendar,
  GitCompare,
} from 'lucide-react'

const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/reports', label: 'Reports', icon: FileText },
  { path: '/schedule', label: 'Schedule', icon: Calendar },
  { path: '/compare', label: 'Compare', icon: GitCompare },
]

export default function Layout({ children }: { children: ReactNode }) {
  const location = useLocation()
  const isLivePage = location.pathname.startsWith('/live')

  return (
    <div className="min-h-screen bg-mesh">
      {/* Top Nav Bar */}
      <header className="fixed top-0 left-0 right-0 z-50 glass-card rounded-none border-x-0 border-t-0">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="relative">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-purple-500 flex items-center justify-center shadow-lg shadow-brand-500/25 group-hover:shadow-brand-500/40 transition-shadow">
                <Bot className="w-5 h-5 text-white" />
              </div>
              <div className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-emerald-400 rounded-full border-2 border-surface-950 animate-pulse-soft" />
            </div>
            <div>
              <h1 className="text-lg font-bold bg-gradient-to-r from-white to-white/70 bg-clip-text text-transparent">
                QA Bot
              </h1>
              <p className="text-[10px] text-white/40 font-medium tracking-wider uppercase">
                Autonomous Testing
              </p>
            </div>
          </Link>

          <nav className="flex items-center gap-1">
            {navItems.map(item => {
              const isActive = location.pathname === item.path
              const Icon = item.icon
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`
                    flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200
                    ${isActive
                      ? 'bg-brand-500/15 text-brand-400 border border-brand-500/20'
                      : 'text-white/50 hover:text-white/80 hover:bg-white/5'
                    }
                  `}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </Link>
              )
            })}

            {isLivePage && (
              <div className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium bg-emerald-500/15 text-emerald-400 border border-emerald-500/20">
                <PlayCircle className="w-4 h-4 animate-pulse" />
                Live
              </div>
            )}

            <div className="w-px h-6 bg-white/10 mx-2" />
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 rounded-xl text-white/40 hover:text-white/80 hover:bg-white/5 transition-all"
            >
              <Github className="w-4 h-4" />
            </a>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="pt-20 pb-8">
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          className="max-w-7xl mx-auto px-6"
        >
          {children}
        </motion.div>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/5 py-6">
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between text-xs text-white/30">
          <div className="flex items-center gap-2">
            <Zap className="w-3 h-3" />
            Powered by Amazon Nova
          </div>
          <span>Amazon Nova Hackathon 2026</span>
        </div>
      </footer>
    </div>
  )
}