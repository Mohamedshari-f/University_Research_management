const express = require('express');
const {
  getProjects,
  getProjectById,
  createProject,
  updateProject,
  addMilestone,
  updateMilestone,
  deleteMilestone,
} = require('../controllers/projectController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/', getProjects);
router.get('/:id', getProjectById);
router.post('/', authorize('admin', 'coordinator'), createProject);
router.put('/:id', authorize('admin', 'coordinator', 'supervisor'), updateProject);
router.post('/:id/milestones', authorize('admin', 'coordinator', 'supervisor'), addMilestone);
router.put('/:id/milestones/:milestoneId', authorize('admin', 'coordinator', 'supervisor', 'student'), updateMilestone);
router.delete('/:id/milestones/:milestoneId', authorize('admin', 'coordinator', 'supervisor'), deleteMilestone);

module.exports = router;
