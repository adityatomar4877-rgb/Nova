const githubIssueService = require('../services/githubIssueService');

const githubController = {
  async createIssue(req, res) {
    try {
      const { bug, reportMetadata } = req.body;

      if (!bug) {
        return res.status(400).json({ error: 'Missing bug data' });
      }

      const result = await githubIssueService.createIssue(bug, reportMetadata);
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },

  async previewIssue(req, res) {
    try {
      const { bug, reportMetadata } = req.body;

      if (!bug) {
        return res.status(400).json({ error: 'Missing bug data' });
      }

      const template = githubIssueService.generateTemplate(bug, reportMetadata);
      res.json({ template });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
};

module.exports = githubController;
