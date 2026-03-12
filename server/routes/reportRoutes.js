const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');

// GET /api/reports - List all reports
router.get('/', reportController.listReports);

// GET /api/reports/:reportId - Get specific report
router.get('/:reportId', reportController.getReport);

// GET /api/reports/:reportId/bugs - Get bugs from a report
router.get('/:reportId/bugs', reportController.getBugs);

module.exports = router;
