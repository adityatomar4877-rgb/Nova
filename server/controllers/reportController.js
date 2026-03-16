const { initFirebase } = require('../../firebase/config');
const pdfService = require('../services/pdfService');
const persistence = require('../services/persistenceService');

const { db } = initFirebase();

// In-memory reports store — populated by testController via storeReport()
const reports = new Map();

// ─── Helpers ─────────────────────────────────────────────────────────────────

async function fetchReport(reportId) {
  // 1. Memory
  if (reports.has(reportId)) return reports.get(reportId);
  // 2. Disk persistence
  const fromDisk = persistence.getReport(reportId);
  if (fromDisk) { reports.set(reportId, fromDisk); return fromDisk; }
  // 3. Firestore
  try {
    const doc = await db.collection('reports').doc(reportId).get();
    if (doc.exists) {
      const data = doc.data();
      reports.set(reportId, data);
      return data;
    }
  } catch (e) { /* ignore */ }
  return null;
}

// ─── Controller ──────────────────────────────────────────────────────────────

const reportController = {
  async listReports(req, res) {
    try {
      // Try Firestore
      try {
        const snapshot = await db.collection('reports')
          .orderBy('createdAt', 'desc').limit(50).get();
        if (snapshot.docs.length > 0) {
          return res.json({
            reports: snapshot.docs.map(doc => {
              const d = doc.data();
              return { reportId: doc.id, testName: d.testName, targetUrl: d.targetUrl, status: d.status, chaosMode: d.chaosMode, createdAt: d.createdAt, summary: d.summary };
            })
          });
        }
      } catch (e) { /* fall through */ }

      // Merge memory + disk, deduplicate by reportId, sort newest first
      const diskReports = persistence.getAllReports();
      const merged = new Map();
      for (const r of diskReports) merged.set(r.reportId, r);
      for (const [id, r] of reports) merged.set(id, r);

      const list = Array.from(merged.values())
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .map(r => ({ reportId: r.reportId, testName: r.testName, targetUrl: r.targetUrl, status: r.status, chaosMode: r.chaosMode, createdAt: r.createdAt, summary: r.summary }));

      res.json({ reports: list });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },

  async getReport(req, res) {
    try {
      const { reportId } = req.params;
      if (!reportId) return res.status(400).json({ error: 'Missing reportId' });
      const report = await fetchReport(reportId);
      if (!report) return res.status(404).json({ error: 'Report not found' });
      res.json({ report });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },

  async getBugs(req, res) {
    try {
      const { reportId } = req.params;
      if (!reportId) return res.status(400).json({ error: 'Missing reportId' });
      const report = await fetchReport(reportId);
      if (!report) return res.status(404).json({ error: 'Report not found' });
      res.json({ bugs: report.bugs || [] });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },

  async downloadPdf(req, res) {
    try {
      const { reportId } = req.params;
      if (!reportId) return res.status(400).json({ error: 'Missing reportId' });

      const report = await fetchReport(reportId);
      if (!report) return res.status(404).json({ error: 'Report not found' });

      const pdfBuffer = await pdfService.generateReportPdf(report);
      const filename = `qa-report-${reportId.substring(0, 8)}.pdf`;

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', pdfBuffer.length);
      res.send(pdfBuffer);
    } catch (error) {
      console.error('❌ PDF generation failed:', error);
      res.status(500).json({ error: `PDF generation failed: ${error.message}` });
    }
  },

  async compareReports(req, res) {
    try {
      const { reportId1, reportId2 } = req.params;
      const [a, b] = await Promise.all([fetchReport(reportId1), fetchReport(reportId2)]);

      if (!a) return res.status(404).json({ error: `Report ${reportId1} not found` });
      if (!b) return res.status(404).json({ error: `Report ${reportId2} not found` });

      // Build a structured diff
      const diff = {
        reportA: { reportId: a.reportId, testName: a.testName, status: a.status, createdAt: a.createdAt, summary: a.summary, chaosMode: a.chaosMode },
        reportB: { reportId: b.reportId, testName: b.testName, status: b.status, createdAt: b.createdAt, summary: b.summary, chaosMode: b.chaosMode },
        changes: {
          passRateDelta: (b.summary?.passRate || 0) - (a.summary?.passRate || 0),
          bugsDelta: (b.bugs?.length || 0) - (a.bugs?.length || 0),
          stepsDelta: (b.summary?.totalSteps || 0) - (a.summary?.totalSteps || 0),
        },
        bugsOnlyInA: (a.bugs || []).filter(bugA => !(b.bugs || []).some(bugB => bugB.title === bugA.title)),
        bugsOnlyInB: (b.bugs || []).filter(bugB => !(a.bugs || []).some(bugA => bugA.title === bugB.title)),
        bugsInBoth: (a.bugs || []).filter(bugA => (b.bugs || []).some(bugB => bugB.title === bugA.title)),
      };

      res.json({ diff });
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