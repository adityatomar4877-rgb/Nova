const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');

router.get('/', reportController.listReports);
router.get('/:reportId/pdf', reportController.downloadPdf);
router.get('/:reportId/bugs', reportController.getBugs);
router.get('/:reportId', reportController.getReport);
router.get('/:reportId1/compare/:reportId2', reportController.compareReports);

module.exports = router;