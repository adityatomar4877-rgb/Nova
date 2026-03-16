const fs = require('fs');
const path = require('path');

/**
 * Persistence Service
 * Saves tests, reports, and schedules to disk as JSON.
 * Loaded on startup so data survives server restarts.
 */
class PersistenceService {
    constructor() {
        this.dataDir = path.join(process.cwd(), 'data');
        this.testsFile = path.join(this.dataDir, 'tests.json');
        this.reportsFile = path.join(this.dataDir, 'reports.json');
        this.schedulesFile = path.join(this.dataDir, 'schedules.json');

        // Ensure data directory exists
        if (!fs.existsSync(this.dataDir)) {
            fs.mkdirSync(this.dataDir, { recursive: true });
        }

        // In-memory caches (loaded from disk at startup)
        this._tests = this._load(this.testsFile);
        this._reports = this._load(this.reportsFile);
        this._schedules = this._load(this.schedulesFile);

        // Debounce timers per store
        this._saveTimers = {};
    }

    // ─── Internal helpers ───────────────────────────────────────────────────────

    _load(filePath) {
        try {
            if (fs.existsSync(filePath)) {
                const raw = fs.readFileSync(filePath, 'utf8');
                const parsed = JSON.parse(raw);
                // Convert array back to Map-friendly object
                return parsed;
            }
        } catch (e) {
            console.warn(`⚠️  Could not load ${filePath}:`, e.message);
        }
        return {};
    }

    _saveDebounced(key, filePath, data) {
        if (this._saveTimers[key]) clearTimeout(this._saveTimers[key]);
        this._saveTimers[key] = setTimeout(() => {
            try {
                fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
            } catch (e) {
                console.error(`❌ Failed to persist ${key}:`, e.message);
            }
        }, 500); // 500ms debounce
    }

    // ─── Tests ──────────────────────────────────────────────────────────────────

    saveTest(testId, testData) {
        this._tests[testId] = { ...testData, updatedAt: new Date().toISOString() };
        this._saveDebounced('tests', this.testsFile, this._tests);
    }

    getTest(testId) {
        return this._tests[testId] || null;
    }

    getAllTests() {
        return Object.values(this._tests)
            .sort((a, b) => new Date(b.plan?.createdAt || 0) - new Date(a.plan?.createdAt || 0));
    }

    // ─── Reports ────────────────────────────────────────────────────────────────

    saveReport(report) {
        this._reports[report.reportId] = { ...report, persistedAt: new Date().toISOString() };
        this._saveDebounced('reports', this.reportsFile, this._reports);
    }

    getReport(reportId) {
        return this._reports[reportId] || null;
    }

    getAllReports() {
        return Object.values(this._reports)
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    // ─── Schedules ──────────────────────────────────────────────────────────────

    saveSchedule(scheduleId, scheduleData) {
        this._schedules[scheduleId] = scheduleData;
        this._saveDebounced('schedules', this.schedulesFile, this._schedules);
    }

    getSchedule(scheduleId) {
        return this._schedules[scheduleId] || null;
    }

    getAllSchedules() {
        return Object.values(this._schedules)
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    deleteSchedule(scheduleId) {
        delete this._schedules[scheduleId];
        this._saveDebounced('schedules', this.schedulesFile, this._schedules);
    }
}

module.exports = new PersistenceService();