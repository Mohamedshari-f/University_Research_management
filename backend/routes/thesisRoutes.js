const express = require('express');
const {
  getThesisSubmissions,
  getThesisById,
  createThesisSubmission,
  reviewThesisSubmission,
  assignExaminers,
  submitEvaluation,
  getEvaluations,
} = require('../controllers/thesisController');
const { protect, authorize } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

const router = express.Router();

router.use(protect);

router.get('/evaluations', getEvaluations);
router.get('/', getThesisSubmissions);
router.get('/:id', getThesisById);
router.post('/', authorize('student'), upload.single('file'), createThesisSubmission);
router.post('/:id/review', authorize('supervisor', 'coordinator', 'admin', 'examiner'), reviewThesisSubmission);
router.post('/:id/assign-examiners', authorize('coordinator', 'admin'), assignExaminers);
router.post('/:id/evaluate', authorize('examiner', 'coordinator', 'admin'), submitEvaluation);

module.exports = router;
