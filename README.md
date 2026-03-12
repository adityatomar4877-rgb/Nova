# 🤖 Autonomous QA Bot

> **AI-Powered UI Testing Agent** — Tests web applications using intent-based understanding, not brittle CSS selectors.

[![Amazon Nova Hackathon](https://img.shields.io/badge/Amazon%20Nova-Hackathon%202026-orange?style=for-the-badge&logo=amazon-aws)](https://nova.amazon.com)
[![Track](https://img.shields.io/badge/Track-UI%20Automation-blue?style=for-the-badge)](https://nova.amazon.com)

---

## 🎯 Problem Statement

Traditional UI automation tools break whenever the UI changes slightly. A simple CSS class rename or button reorganization causes cascading test failures, costing teams countless hours.

**Autonomous QA Bot** solves this by using AI reasoning and visual understanding to:

- ✅ Understand natural language test requests
- ✅ Convert them into executable test plans
- ✅ Autonomously execute tests in a real browser
- ✅ **Self-heal** when selectors change
- ✅ Discover edge cases automatically (Chaos Mode)
- ✅ Generate detailed, multimodal bug reports

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    FRONTEND (React + TS)                 │
│  ┌──────────┐  ┌──────────┐  ┌─────────┐  ┌──────────┐ │
│  │Dashboard │  │Live View │  │ Reports │  │Bug Detail│ │
│  └────┬─────┘  └────┬─────┘  └────┬────┘  └────┬─────┘ │
│       │              │             │             │       │
│       └──────────────┼─────────────┼─────────────┘       │
│                      │ Socket.io   │ REST API            │
├──────────────────────┼─────────────┼─────────────────────┤
│                    BACKEND (Express.js)                   │
│                      │                                    │
│  ┌───────────────────┼──────────────────────────────┐    │
│  │           Test Orchestration Engine               │    │
│  │                                                   │    │
│  │  ┌────────────┐  ┌────────────┐  ┌────────────┐ │    │
│  │  │ Test       │  │ Nova Act   │  │ Chaos      │ │    │
│  │  │ Planner    │  │ Agent      │  │ Engine     │ │    │
│  │  │ (Nova 2    │  │ (Self-     │  │ (SQL inj,  │ │    │
│  │  │  Lite)     │  │  Healing)  │  │  XSS, etc) │ │    │
│  │  └─────┬──────┘  └─────┬──────┘  └─────┬──────┘ │    │
│  │        │               │               │         │    │
│  │  ┌─────┴───────────────┴───────────────┴──────┐  │    │
│  │  │          Playwright Runner                  │  │    │
│  │  │        (Browser Automation)                 │  │    │
│  │  └─────────────────────────────────────────────┘  │    │
│  └───────────────────────────────────────────────────┘    │
│                                                           │
│  ┌────────────┐  ┌────────────┐  ┌────────────────────┐  │
│  │ Report     │  │ GitHub     │  │ Firebase           │  │
│  │ Generator  │  │ Issue Svc  │  │ (Firestore+Storage)│  │
│  └────────────┘  └────────────┘  └────────────────────┘  │
└───────────────────────────────────────────────────────────┘
```

---

## ✨ Key Features

### 1. 🗣️ Natural Language Test Input
Write tests in plain English. The AI converts them into structured, executable test steps.

```
Input:  "Test the signup flow and verify password reset works"

Output: [
  { step: 1, action: "navigate", target: "/signup" },
  { step: 2, action: "type", element: "email field", value: "test@test.com" },
  { step: 3, action: "click", element: "Create Account button" },
  { step: 4, action: "verify", element: "success message" }
]
```

### 2. 🔧 Self-Healing Test System
When a CSS selector changes, the bot doesn't fail — it finds the element using visual text matching, ARIA labels, and semantic analysis.

```
Selector changed: #submit-button → .btn-primary
Bot: "Selector changed but element visually identified. ✅"
```

### 3. 🔥 Chaos Mode (Edge Case Discovery)
Toggle Chaos Mode to automatically stress-test your UI with:
- SQL injection attempts
- XSS attack vectors
- Extreme length inputs (10,000+ chars)
- Invalid emails and special characters
- Boundary value inputs

### 4. 📸 Multimodal Bug Reports
Each bug report includes:
- Screenshot of the failing state
- Console error logs
- Plain English explanation
- Step-by-step reproduction instructions

### 5. 🐙 GitHub Issue Generator
One-click export of bug reports to GitHub Issues with:
- Formatted markdown
- Severity labels
- Reproduction steps
- Screenshot attachments

### 6. ⚡ Live Execution Streaming
Watch tests execute in real-time via WebSocket streaming:
- Live progress bar
- Step-by-step results
- Highlighted active elements
- Console log output

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React, TypeScript, TailwindCSS, Framer Motion |
| **Backend** | Node.js, Express |
| **Automation** | Playwright |
| **AI — Planning** | Amazon Nova 2 Lite |
| **AI — Execution** | Amazon Nova Act |
| **Database** | Firebase Firestore |
| **Storage** | Firebase Storage |
| **Real-time** | Socket.io |

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- npm 9+

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/your-repo/autonomous-qa-bot.git
cd autonomous-qa-bot

# 2. Install all dependencies
npm run install:all

# 3. Copy environment variables
cp .env.example .env

# 4. Start everything (server + client + demo app)
npm run dev
```

This starts:
- **Frontend Dashboard** → http://localhost:5173
- **Backend API** → http://localhost:3001
- **Buggy Bank Demo** → http://localhost:5174

### Configure AI (Optional)
Add your Amazon Nova API keys in `.env` for full AI-powered test generation. The system works without API keys using a built-in intelligent fallback planner.

---

## 🏦 Demo: Buggy Bank

The project includes **Buggy Bank**, a deliberately buggy banking app for testing. It contains **18 intentional bugs**:

| Bug # | Page | Description |
|-------|------|-------------|
| 1 | Login | Button fails ~30% of the time |
| 2 | Login | No empty field validation |
| 3 | Login | Password logged to console |
| 4 | Signup | No password strength validation |
| 5 | Signup | Email format not validated |
| 6 | Signup | Submits with mismatched passwords |
| 7 | Signup | Success shows on validation failure |
| 8 | Reset | Reset link is broken (href="#") |
| 9 | Reset | No email validation |
| 10 | Reset | Success for non-existent emails |
| 11 | Transfer | Negative amounts accepted |
| 12 | Transfer | Can transfer to yourself |
| 13 | Transfer | No maximum limit |
| 14 | Transfer | Balance never updates |
| 15 | Cart | Wrong tax rate (15% vs 8%) |
| 16 | Cart | Tax on incorrect subtotal |
| 17 | Cart | Checkout with empty cart |
| 18 | Cart | Quantity goes negative |

### Demo Walkthrough

1. Open the QA Bot Dashboard at `http://localhost:5173`
2. Enter `http://localhost:5174` as the target URL
3. Type: "Test the login flow and verify error messages"
4. Click **Run Test** and watch the live execution
5. Toggle **🔥 Chaos Mode** for edge case discovery
6. View the generated bug report with screenshots

---

## 📁 Project Structure

```
autonomous-qa-bot/
├── client/                 # React Frontend (Dashboard)
│   └── src/
│       ├── components/     # Layout, UI components
│       ├── pages/          # Dashboard, LiveViewer, Reports, BugDetail
│       ├── hooks/          # useSocket
│       └── services/       # API client
├── server/                 # Express Backend
│   ├── agents/             # AI Agents
│   │   ├── testPlanner.js  # Nova 2 Lite → Test Plan
│   │   └── novaActAgent.js # Nova Act → UI Actions
│   ├── services/           # Core Services
│   │   ├── playwrightRunner.js  # Browser automation
│   │   ├── chaosEngine.js       # Edge case generation
│   │   ├── reportGenerator.js   # Bug report creation
│   │   ├── githubIssueService.js # GitHub integration
│   │   └── socketService.js     # WebSocket handling
│   ├── controllers/        # Route handlers
│   └── routes/             # API routes
├── demo-app/               # Buggy Bank (Demo Target)
│   └── src/
│       └── pages/          # Login, Signup, Transfer, Cart
├── firebase/               # Firebase configuration
├── .env.example            # Environment template
└── README.md
```

---

## 🔌 API Reference

### Test Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/tests/run` | Plan + execute in one step |
| `POST` | `/api/tests/plan` | Generate test plan only |
| `POST` | `/api/tests/execute` | Execute existing plan |
| `GET` | `/api/tests/:testId` | Get test status |
| `GET` | `/api/tests` | List all tests |

### Report Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/reports` | List all reports |
| `GET` | `/api/reports/:id` | Get full report |
| `GET` | `/api/reports/:id/bugs` | Get bugs from report |

### GitHub Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/github/create-issue` | Create GitHub issue |
| `POST` | `/api/github/preview` | Preview issue template |

---

## 🧪 How the AI Works

### Without API Keys (Fallback Mode)
The system includes an intelligent NLP-based fallback that:
- Parses natural language for intent keywords (login, signup, transfer, etc.)
- Generates appropriate test steps
- Uses heuristic selectors (text matching, ARIA, placeholders)

### With Amazon Nova API Keys
- **Nova 2 Lite** generates structured test plans from natural language
- **Nova Act** provides visual understanding of page elements
- Both enable truly autonomous, intent-based testing

---

## 👥 Team

Built for the **Amazon Nova Hackathon 2026** — UI Automation Track

---

## 📜 License

MIT License — see [LICENSE](LICENSE) for details.
