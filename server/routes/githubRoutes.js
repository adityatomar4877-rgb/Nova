const express = require('express');
const router = express.Router();
const githubController = require('../controllers/githubController');

// POST /api/github/create-issue - Create GitHub issue from bug
router.post('/create-issue', githubController.createIssue);

// POST /api/github/preview - Preview GitHub issue template
router.post('/preview', githubController.previewIssue);

module.exports = router;
