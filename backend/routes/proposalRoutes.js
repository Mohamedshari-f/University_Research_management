const express = require('express');
const {
  getProposals,
  getProposalById,
  createProposal,
  updateProposal,
  uploadProposalDocument,
  assignReviewers,
  submitProposalReview,
} = require('../controllers/proposalController');
const { protect, authorize } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

const router = express.Router();

router.use(protect);

router.get('/', getProposals);
router.get('/:id', getProposalById);
router.post('/', authorize('student'), createProposal);
router.put('/:id', authorize('student', 'coordinator', 'admin'), updateProposal);
router.post('/:id/upload', authorize('student', 'coordinator', 'admin'), upload.single('file'), uploadProposalDocument);
router.post('/:id/assign-reviewers', authorize('coordinator', 'admin'), assignReviewers);
router.post('/:id/review', authorize('coordinator', 'admin', 'supervisor', 'examiner'), submitProposalReview);

module.exports = router;
