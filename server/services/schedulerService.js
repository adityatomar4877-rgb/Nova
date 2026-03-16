const { v4: uuidv4 } = require('uuid');
const persistence = require('./persistenceService');

/**
 * Scheduler Service
 * Runs tests on a schedule using node-cron.
 * Schedules are persisted to disk and restored on restart.
 */
class SchedulerService {
    constructor() {
        this._jobs = {}; // scheduleId -> cron job instance
        this._testRunner = null; // injected after init to avoid circular deps
    }

    /**
     * Inject the runExecution function from testController.
     * Called from server/index.js after all modules are loaded.
     */
    setTestRunner(fn) {
        this._testRunner = fn;
    }

    /**
     * Restore all active schedules from disk on server startup.
     */
    restoreSchedules(io) {
        const schedules = persistence.getAllSchedules();
        let restored = 0;
        for (const schedule of schedules) {
            if (schedule.active) {
                try {
                    this._startCronJob(schedule, io);
                    restored++;
                } catch (e) {
                    console.warn(`⚠️  Could not restore schedule ${schedule.scheduleId}:`, e.message);
                }
            }
        }
        if (restored > 0) {
            console.log(`📅 Restored ${restored} scheduled test(s)`);
        }
    }

    /**
     * Create a new schedule
     */
    createSchedule({ testDescription, targetUrl, cronExpression, chaosMode, label, emailOnComplete }, io) {
        // Validate cron expression
        if (!this._isValidCron(cronExpression)) {
            throw new Error(`Invalid cron expression: "${cronExpression}"`);
        }

        const scheduleId = uuidv4();
        const schedule = {
            scheduleId,
            label: label || testDescription.substring(0, 60),
            testDescription,
            targetUrl,
            cronExpression,
            chaosMode: !!chaosMode,
            emailOnComplete: emailOnComplete || null,
            active: true,
            createdAt: new Date().toISOString(),
            lastRunAt: null,
            lastRunTestId: null,
            nextRunAt: this._getNextRun(cronExpression),
            runCount: 0
        };

        persistence.saveSchedule(scheduleId, schedule);
        this._startCronJob(schedule, io);

        return schedule;
    }

    /**
     * Pause/resume a schedule
     */
    setActive(scheduleId, active) {
        const schedule = persistence.getSchedule(scheduleId);
        if (!schedule) throw new Error('Schedule not found');

        schedule.active = active;
        schedule.nextRunAt = active ? this._getNextRun(schedule.cronExpression) : null;
        persistence.saveSchedule(scheduleId, schedule);

        if (active) {
            this._startCronJob(schedule, null);
        } else {
            this._stopCronJob(scheduleId);
        }

        return schedule;
    }

    /**
     * Delete a schedule permanently
     */
    deleteSchedule(scheduleId) {
        this._stopCronJob(scheduleId);
        persistence.deleteSchedule(scheduleId);
    }

    getAllSchedules() {
        return persistence.getAllSchedules();
    }

    getSchedule(scheduleId) {
        return persistence.getSchedule(scheduleId);
    }

    // ─── Internals ──────────────────────────────────────────────────────────────

    _startCronJob(schedule, io) {
        let cron;
        try {
            cron = require('node-cron');
        } catch {
            throw new Error('node-cron is not installed. Run: npm install node-cron');
        }

        // Stop existing job if any
        this._stopCronJob(schedule.scheduleId);

        const job = cron.schedule(schedule.cronExpression, async () => {
            console.log(`📅 Running scheduled test: "${schedule.label}"`);

            const stored = persistence.getSchedule(schedule.scheduleId);
            if (!stored || !stored.active) return;

            // Update last run metadata
            const now = new Date().toISOString();
            stored.lastRunAt = now;
            stored.runCount = (stored.runCount || 0) + 1;
            stored.nextRunAt = this._getNextRun(schedule.cronExpression);
            persistence.saveSchedule(schedule.scheduleId, stored);

            if (!this._testRunner) {
                console.warn('⚠️  Scheduler: testRunner not set, skipping run');
                return;
            }

            try {
                const testPlanner = require('../agents/testPlanner');
                const testPlan = await testPlanner.generateTestPlan(
                    schedule.testDescription,
                    schedule.targetUrl
                );

                // Tag the plan as scheduled
                testPlan.scheduledBy = schedule.scheduleId;
                testPlan.scheduledLabel = schedule.label;

                const report = await this._testRunner(io || { to: () => ({ emit: () => { } }) }, testPlan, schedule.chaosMode);

                // Update schedule with last test id
                const latest = persistence.getSchedule(schedule.scheduleId);
                if (latest) {
                    latest.lastRunTestId = testPlan.testId;
                    latest.lastRunReportId = report?.reportId || null;
                    persistence.saveSchedule(schedule.scheduleId, latest);
                }

                // Send email notification if configured
                if (schedule.emailOnComplete) {
                    try {
                        const emailService = require('./emailService');
                        await emailService.sendTestComplete(schedule.emailOnComplete, report, schedule.label);
                    } catch (e) {
                        console.warn('⚠️  Email notification failed:', e.message);
                    }
                }
            } catch (err) {
                console.error(`❌ Scheduled test failed: ${err.message}`);
            }
        }, { timezone: 'UTC' });

        this._jobs[schedule.scheduleId] = job;
    }

    _stopCronJob(scheduleId) {
        if (this._jobs[scheduleId]) {
            this._jobs[scheduleId].stop();
            delete this._jobs[scheduleId];
        }
    }

    _isValidCron(expr) {
        try {
            const cron = require('node-cron');
            return cron.validate(expr);
        } catch {
            // If node-cron not installed, do basic validation
            const parts = expr.trim().split(/\s+/);
            return parts.length === 5 || parts.length === 6;
        }
    }

    _getNextRun(cronExpression) {
        try {
            // Simple next-run approximation without extra deps
            // For display purposes only
            return new Date(Date.now() + 60000).toISOString();
        } catch {
            return null;
        }
    }
}

module.exports = new SchedulerService();