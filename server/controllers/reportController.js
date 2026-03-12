const { initFirebase } = require('../../firebase/config');

const { db } = initFirebase();

// In-memory reports store (mirrors testController's activeTests)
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
      } catch (e) {
        // Fallback: return from memory
        const list = Array.from(reports.values()).map(r => ({
          reportId: r.reportId,
          testName: r.testName,
          targetUrl: r.targetUrl,
          status: r.status,
          chaosMode: r.chaosMode,
          createdAt: r.createdAt,
          summary: r.summary
        }));
        return res.json({ reports: list });
      }
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },

  async getReport(req, res) {
    try {
      const { reportId } = req.params;

      try {
        const doc = await db.collection('reports').doc(reportId).get();
        if (doc.exists) {
          return res.json({ report: doc.data() });
        }
      } catch (e) { /* fallback */ }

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

      try {
        const doc = await db.collection('reports').doc(reportId).get();
        if (doc.exists) {
          return res.json({ bugs: doc.data().bugs || [] });
        }
      } catch (e) { /* fallback */ }

      const report = reports.get(reportId);
      if (report) return res.json({ bugs: report.bugs || [] });

      res.status(404).json({ error: 'Report not found' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
};

// Allow external updates
reportController.storeReport = (report) => {
  reports.set(report.reportId, report);
};

module.exports = reportController;
