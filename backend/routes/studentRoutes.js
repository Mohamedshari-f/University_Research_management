const express = require('express');
const {
  getStudents,
  getStudentById,
  createStudent,
  updateStudent,
  deleteStudent,
  uploadStudentPhoto,
  removeStudentPhoto,
} = require('../controllers/studentController');
const { protect, authorize } = require('../middleware/auth');
const { imageUpload } = require('../middleware/upload');

const router = express.Router();

router.use(protect);

router.get('/', authorize('admin', 'coordinator', 'supervisor', 'student'), getStudents);
router.get('/:id', authorize('admin', 'coordinator', 'supervisor', 'student'), getStudentById);
router.post('/', authorize('admin', 'coordinator'), createStudent);
router.put('/:id', authorize('admin', 'coordinator'), updateStudent);
router.post('/:id/photo', authorize('admin', 'coordinator', 'student'), imageUpload.single('file'), uploadStudentPhoto);
router.delete('/:id/photo', authorize('admin', 'coordinator', 'student'), removeStudentPhoto);
router.delete('/:id', authorize('admin', 'coordinator'), deleteStudent);

module.exports = router;
