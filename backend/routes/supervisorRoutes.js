const express = require('express');
const {
  getSupervisors,
  getSupervisorById,
  createSupervisor,
  updateSupervisor,
  assignSupervisor,
  uploadSupervisorPhoto,
  removeSupervisorPhoto,
  toggleSupervisorStatus,
} = require('../controllers/supervisorController');
const { protect, authorize } = require('../middleware/auth');
const { imageUpload } = require('../middleware/upload');

const router = express.Router();

router.use(protect);

router.get('/', authorize('admin', 'coordinator', 'supervisor', 'student'), getSupervisors);
router.get('/:id', authorize('admin', 'coordinator', 'supervisor', 'student'), getSupervisorById);
router.post('/', authorize('admin', 'coordinator'), createSupervisor);
router.put('/:id', authorize('admin', 'coordinator', 'supervisor'), updateSupervisor);
router.post('/:id/photo', authorize('admin', 'coordinator', 'supervisor'), imageUpload.single('file'), uploadSupervisorPhoto);
router.delete('/:id/photo', authorize('admin', 'coordinator', 'supervisor'), removeSupervisorPhoto);
router.patch('/:id/toggle-status', authorize('admin', 'coordinator'), toggleSupervisorStatus);
router.post('/assign', authorize('admin', 'coordinator'), assignSupervisor);

module.exports = router;
