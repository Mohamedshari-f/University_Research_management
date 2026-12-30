const express = require('express');
const { getReports } = require('../controllers/reportController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.get('/overview', authorize('admin', 'coordinator', 'supervisor'), getReports);

module.exports = router;
