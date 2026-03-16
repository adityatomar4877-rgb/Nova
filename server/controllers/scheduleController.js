const schedulerService = require('../services/schedulerService');

const scheduleController = {
    async createSchedule(req, res) {
        try {
            const { testDescription, targetUrl, cronExpression, chaosMode, label, emailOnComplete } = req.body;

            if (!testDescription || !targetUrl || !cronExpression) {
                return res.status(400).json({
                    error: 'Missing required fields: testDescription, targetUrl, cronExpression'
                });
            }

            // Validate URL
            try {
                const url = new URL(targetUrl);
                if (!['http:', 'https:'].includes(url.protocol)) {
                    return res.status(400).json({ error: 'targetUrl must use http or https' });
                }
            } catch {
                return res.status(400).json({ error: 'Invalid targetUrl' });
            }

            const io = req.app.get('io');
            const schedule = schedulerService.createSchedule(
                { testDescription, targetUrl, cronExpression, chaosMode, label, emailOnComplete },
                io
            );

            res.json({ success: true, schedule });
        } catch (error) {
            res.status(400).json({ error: error.message });
        }
    },

    async listSchedules(req, res) {
        try {
            const schedules = schedulerService.getAllSchedules();
            res.json({ schedules });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    async getSchedule(req, res) {
        try {
            const schedule = schedulerService.getSchedule(req.params.scheduleId);
            if (!schedule) return res.status(404).json({ error: 'Schedule not found' });
            res.json({ schedule });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    async setActive(req, res) {
        try {
            const { active } = req.body;
            if (typeof active !== 'boolean') {
                return res.status(400).json({ error: '"active" must be a boolean' });
            }
            const schedule = schedulerService.setActive(req.params.scheduleId, active);
            res.json({ success: true, schedule });
        } catch (error) {
            res.status(400).json({ error: error.message });
        }
    },

    async deleteSchedule(req, res) {
        try {
            schedulerService.deleteSchedule(req.params.scheduleId);
            res.json({ success: true });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }
};

module.exports = scheduleController;