const express = require('express');
const router = express.Router();
const scheduleController = require('../controllers/scheduleController');

router.post('/', scheduleController.createSchedule);
router.get('/', scheduleController.listSchedules);
router.get('/:scheduleId', scheduleController.getSchedule);
router.patch('/:scheduleId/active', scheduleController.setActive);
router.delete('/:scheduleId', scheduleController.deleteSchedule);

module.exports = router;