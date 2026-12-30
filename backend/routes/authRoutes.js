const express = require('express');
const { body } = require('express-validator');
const {
  login,
  getMe,
  updateProfile,
  changePassword,
  uploadOwnPhoto,
  removeOwnPhoto,
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { imageUpload } = require('../middleware/upload');
const validate = require('../middleware/validate');

const router = express.Router();

router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required'),
    validate,
  ],
  login
);

router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);
router.post('/profile/photo', protect, imageUpload.single('file'), uploadOwnPhoto);
router.delete('/profile/photo', protect, removeOwnPhoto);
router.put('/change-password', protect, changePassword);

module.exports = router;
