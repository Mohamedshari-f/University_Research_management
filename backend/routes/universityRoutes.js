const express = require('express');
const {
  getUniversitySettings,
  updateUniversitySettings,
  uploadUniversityLogo,
  removeUniversityLogo,
  uploadUniversityFavicon,
} = require('../controllers/universityController');
const { protect, authorize } = require('../middleware/auth');
const { imageUpload } = require('../middleware/upload');

const router = express.Router();

router.get('/', getUniversitySettings);
router.put('/', protect, authorize('admin'), updateUniversitySettings);
router.post('/logo', protect, authorize('admin'), imageUpload.single('file'), uploadUniversityLogo);
router.delete('/logo', protect, authorize('admin'), removeUniversityLogo);
router.post('/favicon', protect, authorize('admin'), imageUpload.single('file'), uploadUniversityFavicon);

module.exports = router;
