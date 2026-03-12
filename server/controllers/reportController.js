const { initFirebase } = require('../../firebase/config');

const { db } = initFirebase();

// In-memory reports store — populated by testController via storeReport()
const reports = new Map();

const reportController = {
  async listReports(req, res) {
    try {
      // Try Firestore first
      try {
        const snapshot = await db.collection('reports')
          .orderBy('createdAt', 'desc')
          .limit(50)
          .get();

        if (snapshot.docs.length > 0) {
          const reportsList = snapshot.docs.map(doc => {
            const data = doc.data();
            return {
              reportId: doc.id,
              testName: data.testName,
              targetUrl: data.targetUrl,
              status: data.status,
              chaosMode: data.chaosMode,
              createdAt: data.createdAt,
              summary: data.summary
            };
          });
          return res.json({ reports: reportsList });
        }
      } catch (e) { /* fall through to memory */ }

      // Memory fallback — sorted newest first
      const list = Array.from(reports.values())
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .map(r => ({
          reportId: r.reportId,
          testName: r.testName,
          targetUrl: r.targetUrl,
          status: r.status,
          chaosMode: r.chaosMode,
          createdAt: r.createdAt,
          summary: r.summary
        }));
      return res.json({ reports: list });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },

  async getReport(req, res) {
    try {
      const { reportId } = req.params;

      if (!reportId) return res.status(400).json({ error: 'Missing reportId' });

      // Try Firestore
      try {
        const doc = await db.collection('reports').doc(reportId).get();
        if (doc.exists) return res.json({ report: doc.data() });
      } catch (e) { /* fall through */ }

      // Memory fallback
      const report = reports.get(reportId);
      if (report) return res.json({ report });

      res.status(404).json({ error: 'Report not found' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },

  async getBugs(req, res) {
    try {
      const { reportId } = req.params;

      if (!reportId) return res.status(400).json({ error: 'Missing reportId' });

      try {
        const doc = await db.collection('reports').doc(reportId).get();
        if (doc.exists) return res.json({ bugs: doc.data().bugs || [] });
      } catch (e) { /* fall through */ }

      const report = reports.get(reportId);
      if (report) return res.json({ bugs: report.bugs || [] });

      res.status(404).json({ error: 'Report not found' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
};

// Called by testController after a test completes
reportController.storeReport = (report) => {
  reports.set(report.reportId, report);
};

module.exports = reportController;