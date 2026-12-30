const express = require('express');
const {
  getUsers,
  createUser,
  updateUser,
  toggleUserStatus,
  getDepartments,
  createDepartment,
  updateDepartment,
  deleteDepartment,
  getActivityLogs,
  getSettings,
  upsertSetting,
  getExaminers,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

// Departments (readable by all authenticated users, writable by admin)
router.get('/departments', getDepartments);
router.post('/departments', authorize('admin'), createDepartment);
router.put('/departments/:id', authorize('admin'), updateDepartment);
router.delete('/departments/:id', authorize('admin'), deleteDepartment);

// Examiners list (admin & coordinator)
router.get('/examiners', authorize('admin', 'coordinator'), getExaminers);

// Admin user & system management
router.get('/users', authorize('admin', 'coordinator'), getUsers);
router.post('/users', authorize('admin'), createUser);
router.put('/users/:id', authorize('admin'), updateUser);
router.patch('/users/:id/toggle-status', authorize('admin'), toggleUserStatus);

router.get('/activity-logs', authorize('admin', 'coordinator'), getActivityLogs);
router.get('/settings', authorize('admin'), getSettings);
router.put('/settings', authorize('admin'), upsertSetting);

module.exports = router;
