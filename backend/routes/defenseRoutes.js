const express = require('express');
const { getDefenses, scheduleDefense, updateDefense } = require('../controllers/defenseController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/', getDefenses);
router.post('/', authorize('coordinator', 'admin'), scheduleDefense);
router.put('/:id', authorize('coordinator', 'admin', 'examiner'), updateDefense);

module.exports = router;
