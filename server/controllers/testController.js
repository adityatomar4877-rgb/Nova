const testPlanner = require('../agents/testPlanner');
const PlaywrightRunner = require('../services/playwrightRunner');
const chaosEngine = require('../services/chaosEngine');
const reportGenerator = require('../services/reportGenerator');
const reportController = require('./reportController');
const persistence = require('../services/persistenceService');
const { initFirebase } = require('../../firebase/config');
const { emitTestProgress, emitTestComplete, emitTestLog } = require('../services/socketService');

const { db } = initFirebase();

// In-memory store for active tests
const activeTests = new Map();

// Concurrency guard
const runningTests = new Set();

// ─── Input validation ────────────────────────────────────────────────────────

function validateTestInput(testDescription, targetUrl) {
  if (!testDescription || typeof testDescription !== 'string') {
    return 'testDescription is required and must be a string';
  }
  if (testDescription.trim().length < 5) {
    return 'testDescription is too short (minimum 5 characters)';
  }
  if (testDescription.length > 2000) {
    return 'testDescription is too long (maximum 2000 characters)';
  }
  if (!targetUrl || typeof targetUrl !== 'string') {
    return 'targetUrl is required and must be a string';
  }
  try {
    const url = new URL(targetUrl);
    if (!['http:', 'https:'].includes(url.protocol)) {
      return 'targetUrl must use http or https';
    }
  } catch {
    return 'targetUrl is not a valid URL';
  }
  return null;
}

// ─── Hydrate in-memory store from disk on startup ────────────────────────────

function hydrateFromPersistence(tests) {
  for (const test of tests) {
    if (test.testId) {
      activeTests.set(test.testId, test);
    }
  }
}

// ─── Shared execution helper (also exported for scheduler) ───────────────────

async function runExecution(io, testPlan, chaosMode) {
  const testId = testPlan.testId;

  if (runningTests.has(testId)) {
    throw new Error(`Test ${testId} is already running`);
  }

  let planToExecute = testPlan;
  if (chaosMode) {
    planToExecute = chaosEngine.generateChaosTestPlan(testPlan);
    emitTestLog(io, testId, {
      type: 'info',
      message: '🔥 Chaos Mode engaged! Generating adversarial test inputs...'
    });
  }

  const testEntry = { plan: planToExecute, status: 'running' };
  activeTests.set(testId, testEntry);
  persistence.saveTest(testId, testEntry);
  runningTests.add(testId);

  try {
    emitTestLog(io, testId, {
      type: 'info',
      message: '🚀 Launching browser and starting test execution...'
    });

    const runner = new PlaywrightRunner(testId);
    const results = await runner.executeSteps(
      planToExecute.steps,
      planToExecute.targetUrl,
      (progress) => {
        emitTestProgress(io, testId, {
          testId,
          currentStep: progress.step,
          totalSteps: progress.total,
          result: progress.result
        });
        // Surface step errors to the live log panel
        if (progress.result?.status === 'error' || progress.result?.status === 'failed') {
          emitTestLog(io, testId, {
            type: 'error',
            message: `❌ Step ${progress.step}: ${progress.result.error || progress.result.status}`
          });
        } else if (progress.result?.status === 'passed') {
          emitTestLog(io, testId, {
            type: 'info',
            message: `✅ Step ${progress.step}: ${progress.result.description} (${progress.result.duration}ms)`
          });
        }
      }
    );

    const report = reportGenerator.generateReport(planToExecute, results);

    // Persist everywhere
    try {
      await db.collection('reports').doc(report.reportId).set(report);
      await db.collection('testPlans').doc(testId).set({
        ...planToExecute, status: 'completed', reportId: report.reportId
      });
    } catch (e) { /* local fallback below */ }

    reportController.storeReport(report);
    persistence.saveReport(report);

    const completed = { plan: planToExecute, status: 'completed', report };
    activeTests.set(testId, completed);
    persistence.saveTest(testId, completed);

    emitTestComplete(io, testId, report);
    return report;
  } catch (error) {
    const failed = { plan: planToExecute, status: 'failed', error: error.message };
    activeTests.set(testId, failed);
    persistence.saveTest(testId, failed);
    emitTestLog(io, testId, { type: 'error', message: `Execution failed: ${error.message}` });
    throw error;
  } finally {
    runningTests.delete(testId);
  }
}

// ─── Controllers ─────────────────────────────────────────────────────────────

const testController = {
  async createTestPlan(req, res) {
    try {
      const { testDescription, targetUrl } = req.body;
      const err = validateTestInput(testDescription, targetUrl);
      if (err) return res.status(400).json({ error: err });

      const testPlan = await testPlanner.generateTestPlan(testDescription.trim(), targetUrl.trim());
      try { await db.collection('testPlans').doc(testPlan.testId).set(testPlan); } catch (e) { }

      const entry = { plan: testPlan, status: 'planned' };
      activeTests.set(testPlan.testId, entry);
      persistence.saveTest(testPlan.testId, entry);

      res.json({ success: true, testPlan });
    } catch (error) {
      console.error('❌ Plan creation failed:', error);
      res.status(500).json({ error: error.message });
    }
  },

  async executeTest(req, res) {
    try {
      const { testPlan, chaosMode } = req.body;
      if (!testPlan || !testPlan.testId || !testPlan.steps || !testPlan.targetUrl) {
        return res.status(400).json({ error: 'Missing or malformed testPlan' });
      }
      if (runningTests.has(testPlan.testId)) {
        return res.status(409).json({ error: 'This test is already running' });
      }

      const io = req.app.get('io');
      res.json({ success: true, testId: testPlan.testId, message: 'Test execution started', totalSteps: testPlan.steps.length });
      runExecution(io, testPlan, !!chaosMode).catch(err => console.error('❌ Background execution error:', err));
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },

  async planAndRun(req, res) {
    try {
      const { testDescription, targetUrl, chaosMode } = req.body;
      const err = validateTestInput(testDescription, targetUrl);
      if (err) return res.status(400).json({ error: err });

      const io = req.app.get('io');
      emitTestLog(io, 'pending', { type: 'info', message: '🧠 Generating test plan from natural language...' });

      const testPlan = await testPlanner.generateTestPlan(testDescription.trim(), targetUrl.trim());
      const entry = { plan: testPlan, status: 'planned' };
      activeTests.set(testPlan.testId, entry);
      persistence.saveTest(testPlan.testId, entry);

      res.json({ success: true, testId: testPlan.testId, testPlan, message: 'Test plan generated, execution starting...' });
      runExecution(io, testPlan, !!chaosMode).catch(err => console.error('❌ Background plan-and-run error:', err));
    } catch (error) {
      console.error('❌ Plan and run failed:', error);
      res.status(500).json({ error: error.message });
    }
  },

  async getTestStatus(req, res) {
    const { testId } = req.params;
    if (!testId) return res.status(400).json({ error: 'Invalid testId' });
    const test = activeTests.get(testId);
    if (!test) return res.status(404).json({ error: 'Test not found' });
    res.json({ testId, status: test.status, plan: test.plan, report: test.report || null, error: test.error || null });
  },

  async listTests(req, res) {
    const tests = [];
    for (const [testId, test] of activeTests) {
      tests.push({
        testId,
        name: test.plan?.name,
        targetUrl: test.plan?.targetUrl,
        status: test.status,
        chaosMode: test.plan?.chaosMode || false,
        createdAt: test.plan?.createdAt,
        reportId: test.report?.reportId || null
      });
    }
    tests.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json({ tests });
  }
};

module.exports = testController;
module.exports.runExecution = runExecution;
module.exports.hydrateFromPersistence = hydrateFromPersistence;