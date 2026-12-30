const express = require('express');
const {
  getProgressReports,
  createProgressReport,
  reviewProgressReport,
  getMeetings,
  scheduleMeeting,
  updateMeeting,
} = require('../controllers/supervisionController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/progress-reports', authorize('admin', 'coordinator', 'supervisor', 'student'), getProgressReports);
router.post('/progress-reports', authorize('student'), createProgressReport);
router.put('/progress-reports/:id/review', authorize('supervisor', 'coordinator', 'admin'), reviewProgressReport);

router.get('/meetings', authorize('admin', 'coordinator', 'supervisor', 'student'), getMeetings);
router.post('/meetings', authorize('supervisor', 'student', 'coordinator', 'admin'), scheduleMeeting);
router.put('/meetings/:id', authorize('supervisor', 'coordinator', 'admin', 'student'), updateMeeting);

module.exports = router;
