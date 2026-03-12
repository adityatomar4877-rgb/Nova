const testPlanner = require('../agents/testPlanner');
const PlaywrightRunner = require('../services/playwrightRunner');
const chaosEngine = require('../services/chaosEngine');
const reportGenerator = require('../services/reportGenerator');
const { initFirebase } = require('../../firebase/config');
const { emitTestProgress, emitTestComplete, emitTestLog } = require('../services/socketService');

const { db } = initFirebase();

// In-memory store for active tests
const activeTests = new Map();

const testController = {
  /**
   * Create a test plan from natural language
   */
  async createTestPlan(req, res) {
    try {
      const { testDescription, targetUrl } = req.body;

      if (!testDescription || !targetUrl) {
        return res.status(400).json({
          error: 'Missing required fields: testDescription, targetUrl'
        });
      }

      const testPlan = await testPlanner.generateTestPlan(testDescription, targetUrl);

      // Store plan
      try {
        await db.collection('testPlans').doc(testPlan.testId).set(testPlan);
      } catch (e) { /* local fallback handles this */ }

      activeTests.set(testPlan.testId, { plan: testPlan, status: 'planned' });

      res.json({ success: true, testPlan });
    } catch (error) {
      console.error('❌ Plan creation failed:', error);
      res.status(500).json({ error: error.message });
    }
  },

  /**
   * Execute an existing test plan
   */
  async executeTest(req, res) {
    try {
      const { testPlan, chaosMode } = req.body;

      if (!testPlan) {
        return res.status(400).json({ error: 'Missing testPlan' });
      }

      const io = req.app.get('io');
      let planToExecute = testPlan;

      // If chaos mode is enabled, generate chaos variant
      if (chaosMode) {
        planToExecute = chaosEngine.generateChaosTestPlan(testPlan);
        emitTestLog(io, testPlan.testId, {
          type: 'info',
          message: '🔥 Chaos Mode engaged! Generating adversarial test inputs...'
        });
      }

      activeTests.set(planToExecute.testId, {
        plan: planToExecute,
        status: 'running'
      });

      // Start execution in background
      res.json({
        success: true,
        testId: planToExecute.testId,
        message: 'Test execution started',
        totalSteps: planToExecute.steps.length
      });

      // Execute asynchronously
      const runner = new PlaywrightRunner();
      const results = await runner.executeSteps(
        planToExecute.steps,
        planToExecute.targetUrl,
        (progress) => {
          emitTestProgress(io, testPlan.testId, {
            testId: testPlan.testId,
            currentStep: progress.step,
            totalSteps: progress.total,
            result: progress.result
          });
        }
      );

      // Generate report
      const report = reportGenerator.generateReport(planToExecute, results);

      // Store report
      try {
        await db.collection('reports').doc(report.reportId).set(report);
      } catch (e) { /* local fallback */ }

      activeTests.set(planToExecute.testId, {
        plan: planToExecute,
        status: 'completed',
        report
      });

      emitTestComplete(io, testPlan.testId, report);
    } catch (error) {
      console.error('❌ Execution failed:', error);
      const io = req.app.get('io');
      emitTestLog(io, req.body.testPlan?.testId, {
        type: 'error',
        message: `Execution failed: ${error.message}`
      });
    }
  },

  /**
   * Plan and run in one step (convenience endpoint)
   */
  async planAndRun(req, res) {
    try {
      const { testDescription, targetUrl, chaosMode } = req.body;

      if (!testDescription || !targetUrl) {
        return res.status(400).json({
          error: 'Missing required fields: testDescription, targetUrl'
        });
      }

      const io = req.app.get('io');

      // Step 1: Generate plan
      emitTestLog(io, 'pending', {
        type: 'info',
        message: '🧠 Generating test plan from natural language...'
      });

      const testPlan = await testPlanner.generateTestPlan(testDescription, targetUrl);

      let planToExecute = testPlan;
      if (chaosMode) {
        planToExecute = chaosEngine.generateChaosTestPlan(testPlan);
      }

      activeTests.set(testPlan.testId, {
        plan: planToExecute,
        status: 'running'
      });

      // Return immediately with testId
      res.json({
        success: true,
        testId: testPlan.testId,
        testPlan: planToExecute,
        message: 'Test plan generated, execution starting...'
      });

      // Step 2: Execute asynchronously
      emitTestLog(io, testPlan.testId, {
        type: 'info',
        message: '🚀 Launching browser and starting test execution...'
      });

      const runner = new PlaywrightRunner();
      const results = await runner.executeSteps(
        planToExecute.steps,
        planToExecute.targetUrl,
        (progress) => {
          emitTestProgress(io, testPlan.testId, {
            testId: testPlan.testId,
            currentStep: progress.step,
            totalSteps: progress.total,
            result: progress.result
          });
        }
      );

      const report = reportGenerator.generateReport(planToExecute, results);

      try {
        await db.collection('reports').doc(report.reportId).set(report);
        await db.collection('testPlans').doc(testPlan.testId).set({
          ...planToExecute,
          status: 'completed',
          reportId: report.reportId
        });
      } catch (e) { /* local fallback */ }

      activeTests.set(testPlan.testId, {
        plan: planToExecute,
        status: 'completed',
        report
      });

      emitTestComplete(io, testPlan.testId, report);
    } catch (error) {
      console.error('❌ Plan and run failed:', error);
      res.status(500).json({ error: error.message });
    }
  },

  /**
   * Get test status
   */
  async getTestStatus(req, res) {
    const { testId } = req.params;
    const test = activeTests.get(testId);

    if (!test) {
      return res.status(404).json({ error: 'Test not found' });
    }

    res.json({
      testId,
      status: test.status,
      plan: test.plan,
      report: test.report || null
    });
  },

  /**
   * List all tests
   */
  async listTests(req, res) {
    const tests = [];
    for (const [testId, test] of activeTests) {
      tests.push({
        testId,
        name: test.plan.name,
        targetUrl: test.plan.targetUrl,
        status: test.status,
        chaosMode: test.plan.chaosMode || false,
        createdAt: test.plan.createdAt,
        reportId: test.report?.reportId || null
      });
    }
    tests.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json({ tests });
  }
};

module.exports = testController;
