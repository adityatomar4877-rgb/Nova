const express = require('express');
const router = express.Router();
const testController = require('../controllers/testController');

// POST /api/tests/plan - Generate test plan from natural language
router.post('/plan', testController.createTestPlan);

// POST /api/tests/execute - Execute a test plan
router.post('/execute', testController.executeTest);

// POST /api/tests/run - Plan and execute in one step
router.post('/run', testController.planAndRun);

// GET /api/tests/:testId - Get test status
router.get('/:testId', testController.getTestStatus);

// GET /api/tests - List all tests
router.get('/', testController.listTests);

module.exports = router;
