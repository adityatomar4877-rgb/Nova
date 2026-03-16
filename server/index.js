require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const http = require('http');
const { Server } = require('socket.io');

const testRoutes = require('./routes/testRoutes');
const reportRoutes = require('./routes/reportRoutes');
const githubRoutes = require('./routes/githubRoutes');
const scheduleRoutes = require('./routes/scheduleRoutes');
const { setupSocketHandlers } = require('./services/socketService');
const schedulerService = require('./services/schedulerService');
const persistence = require('./services/persistenceService');
const reportController = require('./controllers/reportController');
const testController = require('./controllers/testController');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));
app.use('/screenshots', express.static(path.join(process.cwd(), 'screenshots')));

// Make io accessible to routes
app.set('io', io);

// Routes
app.use('/api/tests', testRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/github', githubRoutes);
app.use('/api/schedules', scheduleRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Socket.io
setupSocketHandlers(io);

// ─── Restore persisted state on startup ──────────────────────────────────────

const persistedTests = persistence.getAllTests();
if (persistedTests.length > 0) {
  console.log(`📂 Restored ${persistedTests.length} test(s) from disk`);
  testController.hydrateFromPersistence(persistedTests);
}

const persistedReports = persistence.getAllReports();
if (persistedReports.length > 0) {
  console.log(`📂 Restored ${persistedReports.length} report(s) from disk`);
  persistedReports.forEach(r => reportController.storeReport(r));
}

// Wire scheduler and restore active schedules
schedulerService.setTestRunner(testController.runExecution);
schedulerService.restoreSchedules(io);

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`\n🤖 Autonomous QA Bot Server running on port ${PORT}`);
  console.log(`📡 WebSocket server ready`);
  console.log(`🔗 API: http://localhost:${PORT}/api\n`);
});