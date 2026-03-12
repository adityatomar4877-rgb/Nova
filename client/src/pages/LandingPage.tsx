import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { motion, useScroll, useTransform, useInView, useMotionValue, useSpring } from 'framer-motion'
import {
  Bot,
  Sparkles,
  Eye,
  Wrench,
  Bug,
  Zap,
  Shield,
  Play,
  Flame,
  ArrowRight,
  Github,
  Globe,
  MessageSquare,
  Database,
  Cpu,
  MonitorSmartphone,
  ChevronDown,
  CheckCircle2,
  FileText,
  Camera,
  Terminal,
  Layers,
  MousePointerClick,
} from 'lucide-react'

/* ─────────────────────────────────────
   Animated Counter Hook
   ───────────────────────────────────── */
function useCountUp(target: number, duration = 2000, startOnView = true) {
  const [count, setCount] = useState(0)
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, margin: '-100px' })

  useEffect(() => {
    if (!startOnView || !inView) return
    let start = 0
    const step = target / (duration / 16)
    const timer = setInterval(() => {
      start += step
      if (start >= target) {
        setCount(target)
        clearInterval(timer)
      } else {
        setCount(Math.floor(start))
      }
    }, 16)
    return () => clearInterval(timer)
  }, [inView, target, duration, startOnView])

  return { count, ref }
}

/* ─────────────────────────────────────
   Section wrapper with scroll animation
   ───────────────────────────────────── */
function ScrollSection({
  children,
  className = '',
  delay = 0,
  id,
}: {
  children: React.ReactNode
  className?: string
  delay?: number
  id?: string
}) {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: '-80px' })

  return (
    <motion.section
      ref={ref}
      id={id}
      initial={{ opacity: 0, y: 60 }}
      animate={isInView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay }}
      className={className}
    >
      {children}
    </motion.section>
  )
}

/* ─────────────────────────────────────
   Floating Orb Component
   ───────────────────────────────────── */
function FloatingOrb({
  size,
  color,
  top,
  left,
  delay = 0,
}: {
  size: number
  color: string
  top: string
  left: string
  delay?: number
}) {
  return (
    <motion.div
      className="absolute rounded-full blur-3xl pointer-events-none"
      style={{
        width: size,
        height: size,
        background: color,
        top,
        left,
      }}
      animate={{
        y: [0, -30, 0, 20, 0],
        x: [0, 15, -10, 5, 0],
        scale: [1, 1.1, 0.95, 1.05, 1],
      }}
      transition={{
        duration: 8,
        repeat: Infinity,
        delay,
        ease: 'easeInOut',
      }}
    />
  )
}

/* ─────────────────────────────────────
   Particle Background
   ───────────────────────────────────── */
function ParticleField() {
  const particles = Array.from({ length: 40 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 100,
    size: Math.random() * 3 + 1,
    duration: Math.random() * 4 + 4,
    delay: Math.random() * 3,
  }))

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {particles.map((p) => (
        <motion.div
          key={p.id}
          className="absolute rounded-full bg-brand-400/20"
          style={{
            width: p.size,
            height: p.size,
            left: `${p.x}%`,
            top: `${p.y}%`,
          }}
          animate={{
            y: [0, -20, 0],
            opacity: [0.2, 0.6, 0.2],
          }}
          transition={{
            duration: p.duration,
            repeat: Infinity,
            delay: p.delay,
            ease: 'easeInOut',
          }}
        />
      ))}
    </div>
  )
}

/* ─────────────────────────────────────
   Typing Effect Hook
   ───────────────────────────────────── */
function useTypingEffect(texts: string[], typeSpeed = 60, deleteSpeed = 40, pauseTime = 2000) {
  const [displayText, setDisplayText] = useState('')
  const [textIndex, setTextIndex] = useState(0)
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    const currentText = texts[textIndex]

    const timeout = setTimeout(
      () => {
        if (!isDeleting) {
          setDisplayText(currentText.substring(0, displayText.length + 1))
          if (displayText.length === currentText.length) {
            setTimeout(() => setIsDeleting(true), pauseTime)
          }
        } else {
          setDisplayText(currentText.substring(0, displayText.length - 1))
          if (displayText.length === 0) {
            setIsDeleting(false)
            setTextIndex((prev) => (prev + 1) % texts.length)
          }
        }
      },
      isDeleting ? deleteSpeed : typeSpeed
    )

    return () => clearTimeout(timeout)
  }, [displayText, isDeleting, textIndex, texts, typeSpeed, deleteSpeed, pauseTime])

  return displayText
}

/* ═══════════════════════════════════════
   MAIN LANDING PAGE COMPONENT
   ═══════════════════════════════════════ */
export default function LandingPage() {
  const { scrollYProgress } = useScroll()
  const heroOpacity = useTransform(scrollYProgress, [0, 0.15], [1, 0])
  const heroScale = useTransform(scrollYProgress, [0, 0.15], [1, 0.95])

  const typingText = useTypingEffect([
    'Test the login flow and verify error messages',
    'Verify the signup page validates email format',
    'Check if cart total calculates tax correctly',
    'Test money transfer with negative amounts',
  ])

  const [navScrolled, setNavScrolled] = useState(false)

  useEffect(() => {
    const handleScroll = () => setNavScrolled(window.scrollY > 50)
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const features = [
    {
      icon: Sparkles,
      title: 'Natural Language',
      desc: 'Write tests in plain English — no code, no selectors, no fragile scripts. Just describe what you want to test.',
      color: 'from-blue-500 to-cyan-400',
      shadowColor: 'shadow-blue-500/25',
    },
    {
      icon: Eye,
      title: 'Visual Understanding',
      desc: 'AI sees your UI like a human. It understands buttons, forms, and layouts through visual reasoning, not DOM trees.',
      color: 'from-purple-500 to-pink-400',
      shadowColor: 'shadow-purple-500/25',
    },
    {
      icon: Wrench,
      title: 'Self-Healing',
      desc: 'CSS selectors changed? No problem. The bot adapts automatically using text matching, ARIA labels, and semantic analysis.',
      color: 'from-emerald-500 to-teal-400',
      shadowColor: 'shadow-emerald-500/25',
    },
    {
      icon: Bug,
      title: 'Bug Discovery',
      desc: 'Chaos Mode stress-tests your UI with SQL injection, XSS, boundary values, and extreme inputs — automatically.',
      color: 'from-orange-500 to-red-400',
      shadowColor: 'shadow-orange-500/25',
    },
  ]

  const steps = [
    {
      num: '01',
      title: 'Write Your Test',
      desc: 'Describe what to test in natural language',
      icon: MessageSquare,
      color: 'text-blue-400',
      bg: 'bg-blue-500/10',
      border: 'border-blue-500/20',
    },
    {
      num: '02',
      title: 'AI Plans Steps',
      desc: 'Nova 2 Lite converts intent to structured test plan',
      icon: Cpu,
      color: 'text-purple-400',
      bg: 'bg-purple-500/10',
      border: 'border-purple-500/20',
    },
    {
      num: '03',
      title: 'Bot Executes',
      desc: 'Nova Act drives a real browser with self-healing',
      icon: MousePointerClick,
      color: 'text-emerald-400',
      bg: 'bg-emerald-500/10',
      border: 'border-emerald-500/20',
    },
    {
      num: '04',
      title: 'Get Reports',
      desc: 'Screenshots, bug reports, and GitHub issues',
      icon: FileText,
      color: 'text-orange-400',
      bg: 'bg-orange-500/10',
      border: 'border-orange-500/20',
    },
  ]

  const techStack = [
    { name: 'React + TypeScript', category: 'Frontend', icon: MonitorSmartphone, color: 'from-cyan-500 to-blue-500' },
    { name: 'Amazon Nova 2 Lite', category: 'AI Planning', icon: Cpu, color: 'from-purple-500 to-violet-500' },
    { name: 'Amazon Nova Act', category: 'AI Execution', icon: Eye, color: 'from-pink-500 to-rose-500' },
    { name: 'Playwright', category: 'Automation', icon: Globe, color: 'from-green-500 to-emerald-500' },
    { name: 'Firebase', category: 'Database', icon: Database, color: 'from-amber-500 to-orange-500' },
    { name: 'Socket.io', category: 'Real-time', icon: Zap, color: 'from-indigo-500 to-blue-500' },
  ]

  const stat1 = useCountUp(18, 2000)
  const stat2 = useCountUp(5, 2000)
  const stat3 = useCountUp(4, 2000)
  const stat4 = useCountUp(100, 2500)

  return (
    <div className="min-h-screen bg-surface-950 text-white overflow-x-hidden relative">
      {/* ──── FLOATING NAVBAR ──── */}
      <motion.header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
          navScrolled
            ? 'bg-surface-950/80 backdrop-blur-2xl border-b border-white/5 shadow-2xl shadow-black/20'
            : 'bg-transparent'
        }`}
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
      >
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

          <nav className="flex items-center gap-3">
            <a href="#features" className="text-sm text-white/50 hover:text-white transition-colors px-3 py-2 hidden md:block">
              Features
            </a>
            <a href="#how-it-works" className="text-sm text-white/50 hover:text-white transition-colors px-3 py-2 hidden md:block">
              How It Works
            </a>
            <a href="#tech-stack" className="text-sm text-white/50 hover:text-white transition-colors px-3 py-2 hidden md:block">
              Tech Stack
            </a>
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 rounded-xl text-white/40 hover:text-white/80 hover:bg-white/5 transition-all"
            >
              <Github className="w-4 h-4" />
            </a>
            <Link
              to="/dashboard"
              className="btn-primary text-sm flex items-center gap-2"
            >
              <Play className="w-4 h-4" />
              Launch App
            </Link>
          </nav>
        </div>
      </motion.header>

      {/* ──── HERO SECTION ──── */}
      <motion.section
        style={{ opacity: heroOpacity, scale: heroScale }}
        className="relative min-h-screen flex items-center justify-center pt-16 overflow-hidden"
      >
        {/* Background Effects */}
        <ParticleField />
        <FloatingOrb size={400} color="rgba(99, 102, 241, 0.12)" top="10%" left="5%" delay={0} />
        <FloatingOrb size={300} color="rgba(139, 92, 246, 0.10)" top="60%" left="70%" delay={2} />
        <FloatingOrb size={250} color="rgba(59, 130, 246, 0.08)" top="30%" left="80%" delay={4} />
        <FloatingOrb size={200} color="rgba(236, 72, 153, 0.06)" top="70%" left="20%" delay={1} />

        {/* Grid overlay */}
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.03]"
          style={{
            backgroundImage: `linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)`,
            backgroundSize: '60px 60px',
          }}
        />

        <div className="relative z-10 max-w-6xl mx-auto px-6 text-center">
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-400 text-xs font-semibold mb-8 landing-badge-glow"
          >
            <Zap className="w-3.5 h-3.5" />
            Amazon Nova Hackathon 2026 — UI Automation Track
          </motion.div>

          {/* Main Title */}
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="text-5xl md:text-7xl lg:text-8xl font-extrabold leading-[1.05] mb-6"
          >
            <span className="bg-gradient-to-r from-white via-white/90 to-white/60 bg-clip-text text-transparent">
              Autonomous
            </span>
            <br />
            <span className="landing-text-shimmer bg-gradient-to-r from-brand-400 via-purple-400 to-pink-400 bg-clip-text text-transparent bg-[length:200%_auto]">
              QA Bot
            </span>
          </motion.h1>

          {/* Subtitle */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.6 }}
            className="text-lg md:text-xl text-white/40 max-w-2xl mx-auto mb-10 leading-relaxed"
          >
            AI-powered UI testing that understands{' '}
            <span className="text-white/70 font-medium">intent</span>, not selectors.
            Write tests in plain English and let AI do the rest.
          </motion.p>

          {/* Typing Demo Card */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.8 }}
            className="max-w-2xl mx-auto mb-10"
          >
            <div className="glass-card p-5 text-left">
              <div className="flex items-center gap-2 text-white/40 text-xs mb-3">
                <Terminal className="w-3.5 h-3.5" />
                Test Description (Natural Language)
              </div>
              <div className="bg-white/5 rounded-xl px-4 py-3 border border-white/10 font-mono text-sm text-brand-300 min-h-[48px] flex items-center">
                {typingText}
                <span className="landing-cursor ml-0.5">|</span>
              </div>
            </div>
          </motion.div>

          {/* CTA Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 1.0 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <Link
              to="/dashboard"
              className="group relative inline-flex items-center gap-2 bg-gradient-to-r from-brand-600 to-brand-500 text-white font-semibold px-8 py-4 rounded-2xl hover:from-brand-500 hover:to-brand-400 transition-all duration-300 shadow-xl shadow-brand-500/25 hover:shadow-brand-500/40 active:scale-[0.98] text-base"
            >
              <Play className="w-5 h-5" />
              Get Started
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-white/5 text-white/80 font-medium px-8 py-4 rounded-2xl border border-white/10 hover:bg-white/10 hover:border-white/20 transition-all duration-300 text-base"
            >
              <Github className="w-5 h-5" />
              View on GitHub
            </a>
          </motion.div>

          {/* Scroll Indicator */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.5 }}
            className="absolute bottom-8 left-1/2 -translate-x-1/2"
          >
            <motion.div
              animate={{ y: [0, 8, 0] }}
              transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
              className="flex flex-col items-center gap-2 text-white/30"
            >
              <span className="text-xs font-medium tracking-wider">SCROLL</span>
              <ChevronDown className="w-4 h-4" />
            </motion.div>
          </motion.div>
        </div>
      </motion.section>

      {/* ──── STATS BAR ──── */}
      <ScrollSection className="relative py-20 border-y border-white/5">
        <div className="absolute inset-0 bg-gradient-to-r from-brand-500/5 via-purple-500/5 to-pink-500/5" />
        <div className="max-w-6xl mx-auto px-6 relative z-10">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {[
              { counter: stat1, suffix: '+', label: 'Bugs Detectable', icon: Bug, color: 'text-red-400' },
              { counter: stat2, suffix: '', label: 'Pages Tested', icon: Layers, color: 'text-blue-400' },
              { counter: stat3, suffix: '', label: 'AI Models Used', icon: Cpu, color: 'text-purple-400' },
              { counter: stat4, suffix: '%', label: 'Real-time Streaming', icon: Zap, color: 'text-emerald-400' },
            ].map((stat, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15, duration: 0.6 }}
                className="text-center group"
              >
                <div className={`w-12 h-12 mx-auto mb-4 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center ${stat.color} group-hover:scale-110 transition-transform duration-300`}>
                  <stat.icon className="w-5 h-5" />
                </div>
                <span ref={stat.counter.ref} className="text-4xl md:text-5xl font-extrabold landing-text-shimmer bg-gradient-to-r from-white to-white/70 bg-clip-text text-transparent bg-[length:200%_auto]">
                  {stat.counter.count}{stat.suffix}
                </span>
                <p className="text-sm text-white/40 mt-2 font-medium">{stat.label}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </ScrollSection>

      {/* ──── FEATURES GRID ──── */}
      <ScrollSection id="features" className="py-24 relative">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-16">
            <motion.span
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-400 text-xs font-semibold mb-4"
            >
              <Shield className="w-3.5 h-3.5" />
              Core Capabilities
            </motion.span>
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-3xl md:text-5xl font-bold mb-4"
            >
              <span className="bg-gradient-to-r from-white to-white/70 bg-clip-text text-transparent">
                Testing, Reimagined
              </span>
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="text-lg text-white/40 max-w-xl mx-auto"
            >
              Four pillars of intelligent automation that make brittle tests a thing of the past.
            </motion.p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 40, scale: 0.95 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.12, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                whileHover={{ y: -4 }}
                className="group glass-card p-8 hover:bg-white/[0.08] transition-all duration-500 relative overflow-hidden"
              >
                {/* Gradient glow on hover */}
                <div className={`absolute inset-0 bg-gradient-to-br ${f.color} opacity-0 group-hover:opacity-[0.03] transition-opacity duration-500`} />

                <div className="relative z-10 flex gap-5">
                  <div className={`flex-shrink-0 w-14 h-14 rounded-2xl bg-gradient-to-br ${f.color} flex items-center justify-center shadow-lg ${f.shadowColor} group-hover:scale-110 group-hover:rotate-3 transition-all duration-300`}>
                    <f.icon className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white/90 mb-2">{f.title}</h3>
                    <p className="text-sm text-white/40 leading-relaxed">{f.desc}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </ScrollSection>

      {/* ──── HOW IT WORKS ──── */}
      <ScrollSection id="how-it-works" className="py-24 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-brand-500/[0.03] to-transparent" />
        <div className="max-w-6xl mx-auto px-6 relative z-10">
          <div className="text-center mb-16">
            <motion.span
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 text-xs font-semibold mb-4"
            >
              <Layers className="w-3.5 h-3.5" />
              Workflow
            </motion.span>
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-3xl md:text-5xl font-bold mb-4"
            >
              <span className="bg-gradient-to-r from-white to-white/70 bg-clip-text text-transparent">
                How It Works
              </span>
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="text-lg text-white/40 max-w-xl mx-auto"
            >
              From natural language to detailed bug reports in four simple steps.
            </motion.p>
          </div>

          <div className="grid md:grid-cols-4 gap-6 relative">
            {/* Connecting Line (desktop) */}
            <div className="hidden md:block absolute top-[60px] left-[12.5%] right-[12.5%] h-px">
              <motion.div
                className="h-full bg-gradient-to-r from-blue-500/40 via-purple-500/40 to-orange-500/40"
                initial={{ scaleX: 0 }}
                whileInView={{ scaleX: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 1.2, delay: 0.5, ease: 'easeOut' }}
                style={{ transformOrigin: 'left' }}
              />
            </div>

            {steps.map((step, i) => (
              <motion.div
                key={step.num}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.2, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                className="relative text-center"
              >
                {/* Step Number Circle */}
                <div className={`w-[120px] h-[120px] mx-auto mb-6 rounded-3xl ${step.bg} border ${step.border} flex flex-col items-center justify-center group hover:scale-105 transition-transform duration-300`}>
                  <step.icon className={`w-8 h-8 ${step.color} mb-1`} />
                  <span className={`text-xs font-bold ${step.color} opacity-60`}>{step.num}</span>
                </div>
                <h3 className="text-lg font-bold text-white/90 mb-2">{step.title}</h3>
                <p className="text-sm text-white/40 leading-relaxed">{step.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </ScrollSection>

      {/* ──── ARCHITECTURE / TECH STACK ──── */}
      <ScrollSection id="tech-stack" className="py-24 relative">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-16">
            <motion.span
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold mb-4"
            >
              <Cpu className="w-3.5 h-3.5" />
              Architecture
            </motion.span>
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-3xl md:text-5xl font-bold mb-4"
            >
              <span className="bg-gradient-to-r from-white to-white/70 bg-clip-text text-transparent">
                Built With the Best
              </span>
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="text-lg text-white/40 max-w-xl mx-auto"
            >
              A powerful stack combining Amazon Nova AI models, Playwright automation, and real-time streaming.
            </motion.p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-5">
            {techStack.map((tech, i) => (
              <motion.div
                key={tech.name}
                initial={{ opacity: 0, y: 30, rotateX: 15 }}
                whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.6 }}
                whileHover={{ y: -6, rotateY: 3 }}
                className="glass-card p-6 group hover:bg-white/[0.08] transition-all duration-500 cursor-default"
                style={{ perspective: '1000px' }}
              >
                <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${tech.color} flex items-center justify-center shadow-lg mb-4 group-hover:scale-110 transition-transform duration-300`}>
                  <tech.icon className="w-5 h-5 text-white" />
                </div>
                <h3 className="text-base font-bold text-white/90">{tech.name}</h3>
                <p className="text-xs text-white/40 mt-1 font-medium">{tech.category}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </ScrollSection>

      {/* ──── CHAOS MODE SHOWCASE ──── */}
      <ScrollSection className="py-24 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-orange-500/[0.04] via-red-500/[0.03] to-transparent" />
        <FloatingOrb size={300} color="rgba(249, 115, 22, 0.08)" top="20%" left="80%" delay={0} />
        <FloatingOrb size={200} color="rgba(239, 68, 68, 0.06)" top="60%" left="10%" delay={1.5} />

        <div className="max-w-6xl mx-auto px-6 relative z-10">
          <div className="glass-card p-10 md:p-14 border-orange-500/10 hover:border-orange-500/20 transition-colors duration-500 relative overflow-hidden">
            {/* Animated background glow */}
            <div className="absolute -top-20 -right-20 w-60 h-60 bg-orange-500/10 rounded-full blur-3xl landing-chaos-pulse" />
            <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-red-500/10 rounded-full blur-3xl landing-chaos-pulse" style={{ animationDelay: '1s' }} />

            <div className="relative z-10 flex flex-col md:flex-row items-center gap-10">
              <div className="flex-1">
                <motion.div
                  initial={{ opacity: 0, x: -30 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-400 text-xs font-semibold mb-6"
                >
                  <Flame className="w-3.5 h-3.5 animate-pulse" />
                  Edge Case Discovery
                </motion.div>

                <motion.h2
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  className="text-3xl md:text-4xl font-bold mb-4"
                >
                  <span className="bg-gradient-to-r from-orange-400 to-red-400 bg-clip-text text-transparent">
                    🔥 Chaos Mode
                  </span>
                </motion.h2>

                <motion.p
                  initial={{ opacity: 0, y: 15 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.1 }}
                  className="text-white/40 leading-relaxed mb-8 max-w-lg"
                >
                  Toggle Chaos Mode to automatically stress-test your UI with extreme edge cases.
                  Find vulnerabilities before your users do.
                </motion.p>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.2 }}
                  className="space-y-3"
                >
                  {[
                    'SQL injection attempts',
                    'XSS attack vectors',
                    'Extreme length inputs (10,000+ chars)',
                    'Boundary value testing',
                    'Invalid email & special characters',
                  ].map((item, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -20 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: 0.3 + i * 0.08 }}
                      className="flex items-center gap-3 text-sm text-white/60"
                    >
                      <CheckCircle2 className="w-4 h-4 text-orange-400 flex-shrink-0" />
                      {item}
                    </motion.div>
                  ))}
                </motion.div>
              </div>

              {/* Chaos Mode Visual */}
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: 0.3, duration: 0.8 }}
                className="flex-shrink-0"
              >
                <div className="w-64 h-64 md:w-72 md:h-72 relative">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
                    className="absolute inset-0 rounded-full border border-orange-500/20"
                  />
                  <motion.div
                    animate={{ rotate: -360 }}
                    transition={{ duration: 15, repeat: Infinity, ease: 'linear' }}
                    className="absolute inset-4 rounded-full border border-red-500/15"
                  />
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
                    className="absolute inset-8 rounded-full border border-orange-400/10"
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <motion.div
                      animate={{ scale: [1, 1.1, 1] }}
                      transition={{ duration: 2, repeat: Infinity }}
                      className="w-20 h-20 rounded-2xl bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center shadow-2xl shadow-orange-500/30"
                    >
                      <Flame className="w-10 h-10 text-white" />
                    </motion.div>
                  </div>
                  {/* Orbiting dots */}
                  {[0, 1, 2, 3, 4, 5].map((i) => (
                    <motion.div
                      key={i}
                      className="absolute w-2 h-2 rounded-full bg-orange-400/60"
                      style={{
                        top: '50%',
                        left: '50%',
                      }}
                      animate={{
                        x: [
                          Math.cos((i * Math.PI * 2) / 6) * 100,
                          Math.cos((i * Math.PI * 2) / 6 + Math.PI) * 100,
                          Math.cos((i * Math.PI * 2) / 6) * 100,
                        ],
                        y: [
                          Math.sin((i * Math.PI * 2) / 6) * 100,
                          Math.sin((i * Math.PI * 2) / 6 + Math.PI) * 100,
                          Math.sin((i * Math.PI * 2) / 6) * 100,
                        ],
                      }}
                      transition={{
                        duration: 6 + i,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }}
                    />
                  ))}
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </ScrollSection>

      {/* ──── BUG REPORTS SHOWCASE ──── */}
      <ScrollSection className="py-24 relative">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-16">
            <motion.span
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-semibold mb-4"
            >
              <Camera className="w-3.5 h-3.5" />
              Multimodal Reports
            </motion.span>
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-3xl md:text-5xl font-bold mb-4"
            >
              <span className="bg-gradient-to-r from-white to-white/70 bg-clip-text text-transparent">
                Detailed Bug Reports
              </span>
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="text-lg text-white/40 max-w-xl mx-auto"
            >
              Every bug report includes screenshots, console logs, reproduction steps, and one-click GitHub issue creation.
            </motion.p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                icon: Camera,
                title: 'Visual Evidence',
                desc: 'Automatic screenshots at every step with visual annotations highlighting the failure.',
                color: 'from-rose-500 to-pink-500',
              },
              {
                icon: Terminal,
                title: 'Console Logs',
                desc: 'Full browser console output captured — errors, warnings, and network failures.',
                color: 'from-cyan-500 to-blue-500',
              },
              {
                icon: Github,
                title: 'GitHub Issues',
                desc: 'One-click export to GitHub Issues with formatted markdown, severity labels, and attachments.',
                color: 'from-violet-500 to-purple-500',
              },
            ].map((item, i) => (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15, duration: 0.6 }}
                whileHover={{ y: -4 }}
                className="glass-card p-8 text-center group hover:bg-white/[0.08] transition-all duration-500"
              >
                <div className={`w-14 h-14 mx-auto mb-5 rounded-2xl bg-gradient-to-br ${item.color} flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                  <item.icon className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-lg font-bold text-white/90 mb-2">{item.title}</h3>
                <p className="text-sm text-white/40 leading-relaxed">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </ScrollSection>

      {/* ──── CTA SECTION ──── */}
      <ScrollSection className="py-24 relative">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="glass-card p-12 md:p-16 relative overflow-hidden"
          >
            {/* Background gradient */}
            <div className="absolute inset-0 bg-gradient-to-br from-brand-500/[0.05] via-purple-500/[0.05] to-pink-500/[0.05]" />
            <FloatingOrb size={200} color="rgba(99, 102, 241, 0.08)" top="-20%" left="-10%" />
            <FloatingOrb size={150} color="rgba(139, 92, 246, 0.06)" top="60%" left="80%" delay={2} />

            <div className="relative z-10">
              <motion.div
                animate={{ rotate: [0, 5, -5, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-brand-500 to-purple-500 flex items-center justify-center shadow-xl shadow-brand-500/30"
              >
                <Bot className="w-8 h-8 text-white" />
              </motion.div>

              <h2 className="text-3xl md:text-4xl font-bold mb-4">
                <span className="bg-gradient-to-r from-white to-white/80 bg-clip-text text-transparent">
                  Ready to Test Smarter?
                </span>
              </h2>
              <p className="text-lg text-white/40 max-w-lg mx-auto mb-8">
                Stop writing brittle tests. Start describing what you want to test.
                Let AI handle the rest.
              </p>
              <Link
                to="/dashboard"
                className="group inline-flex items-center gap-3 bg-gradient-to-r from-brand-600 to-brand-500 text-white font-semibold px-10 py-4 rounded-2xl hover:from-brand-500 hover:to-brand-400 transition-all duration-300 shadow-xl shadow-brand-500/25 hover:shadow-brand-500/40 active:scale-[0.98] text-lg"
              >
                <Play className="w-5 h-5" />
                Launch QA Bot
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </motion.div>
        </div>
      </ScrollSection>

      {/* ──── FOOTER ──── */}
      <footer className="border-t border-white/5 py-10">
        <div className="max-w-6xl mx-auto px-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-500 to-purple-500 flex items-center justify-center">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div>
                <span className="text-sm font-bold text-white/80">Autonomous QA Bot</span>
                <p className="text-xs text-white/30">AI-Powered UI Testing</p>
              </div>
            </div>

            <div className="flex items-center gap-6 text-xs text-white/30">
              <div className="flex items-center gap-1.5">
                <Zap className="w-3 h-3" />
                Powered by Amazon Nova
              </div>
              <span>•</span>
              <span>Amazon Nova Hackathon 2026</span>
              <span>•</span>
              <span>UI Automation Track</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
