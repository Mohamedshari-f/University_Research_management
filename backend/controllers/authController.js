const fs = require('fs');
const path = require('path');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const Student = require('../models/Student');
const Supervisor = require('../models/Supervisor');
const Examiner = require('../models/Examiner');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { logActivity } = require('../services/activityService');
const { uploadBaseDir } = require('../middleware/upload');

const removeOldImage = (relativeUrl) => {
  if (!relativeUrl || !relativeUrl.startsWith('/uploads/')) return;
  const fullPath = path.join(uploadBaseDir, relativeUrl.replace('/uploads/', ''));
  if (fs.existsSync(fullPath)) {
    try {
      fs.unlinkSync(fullPath);
    } catch {
      // ignore
    }
  }
};

const signToken = (id, role) => {
  return jwt.sign({ id, role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
};

/**
 * POST /api/auth/login
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    throw new ApiError(400, 'Email and password are required.');
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() })
    .select('+password')
    .populate('department', 'name code faculty');

  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Account is deactivated. Please contact the system administrator.');
  }

  user.lastLogin = new Date();
  await user.save({ validateBeforeSave: false });

  const token = signToken(user._id, user.role);

  let profile = null;
  if (user.role === 'student') {
    profile = await Student.findOne({ user: user._id }).populate({
      path: 'assignedSupervisor',
      populate: { path: 'user', select: 'firstName lastName email' },
    });
  } else if (user.role === 'supervisor') {
    profile = await Supervisor.findOne({ user: user._id });
  } else if (user.role === 'examiner') {
    profile = await Examiner.findOne({ user: user._id });
  }

  await logActivity({
    user: user._id,
    action: 'LOGIN',
    resource: 'User',
    resourceId: user._id,
    details: `${user.email} (${user.role}) logged in`,
    req,
  });

  const userObj = user.toObject();
  delete userObj.password;

  res.status(200).json({
    success: true,
    message: 'Login successful',
    data: {
      token,
      user: userObj,
      profile,
    },
  });
});

/**
 * GET /api/auth/me
 */
const getMe = asyncHandler(async (req, res) => {
  let profile = null;
  if (req.user.role === 'student') {
    profile = await Student.findOne({ user: req.user._id })
      .populate('department', 'name code faculty')
      .populate({
        path: 'assignedSupervisor',
        populate: { path: 'user', select: 'firstName lastName email phone' },
      });
  } else if (req.user.role === 'supervisor') {
    profile = await Supervisor.findOne({ user: req.user._id }).populate('department', 'name code faculty');
  } else if (req.user.role === 'examiner') {
    profile = await Examiner.findOne({ user: req.user._id }).populate('department', 'name code faculty');
  }

  res.status(200).json({
    success: true,
    data: {
      user: req.user,
      profile,
    },
  });
});

/**
 * PUT /api/auth/profile
 * Enforces role-based field permissions for profile updates.
 */
const updateProfile = asyncHandler(async (req, res) => {
  const {
    firstName,
    lastName,
    phone,
    address,
    gender,
    dateOfBirth,
    nationality,
    email,
    // Supervisor professional fields
    qualifications,
    specialization,
    researchInterests,
    academicPosition,
    experience,
  } = req.body;

  const user = await User.findById(req.user._id);
  if (!user) throw new ApiError(404, 'User not found');

  if (firstName) user.firstName = firstName;
  if (lastName) user.lastName = lastName;
  if (phone !== undefined) user.phone = phone;
  if (address !== undefined) user.address = address;
  if (gender !== undefined) user.gender = gender;
  if (dateOfBirth !== undefined) user.dateOfBirth = dateOfBirth || null;
  if (nationality !== undefined) user.nationality = nationality;

  // Only admin/coordinator/supervisor/examiner can update email if unique
  if (email && email !== user.email && user.role !== 'student') {
    const exists = await User.findOne({ email: email.toLowerCase().trim(), _id: { $ne: user._id } });
    if (exists) throw new ApiError(409, 'Email is already in use.');
    user.email = email.toLowerCase().trim();
  }

  await user.save();

  // Supervisors can update permitted professional fields (not employeeId/staffId or permissions)
  if (user.role === 'supervisor') {
    const sup = await Supervisor.findOne({ user: user._id });
    if (sup) {
      if (qualifications !== undefined) sup.qualifications = qualifications;
      if (specialization !== undefined) sup.specialization = specialization;
      if (academicPosition !== undefined) sup.academicPosition = academicPosition;
      if (experience !== undefined) sup.experience = Number(experience);
      if (researchInterests !== undefined) {
        sup.researchInterests = Array.isArray(researchInterests)
          ? researchInterests
          : String(researchInterests)
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean);
      }
      await sup.save();
    }
  }

  await logActivity({
    user: user._id,
    action: 'UPDATE_OWN_PROFILE',
    resource: 'User',
    resourceId: user._id,
    details: 'Updated personal profile information',
    req,
  });

  const updated = await User.findById(user._id).populate('department', 'name code faculty');
  res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    data: updated,
  });
});

/**
 * POST /api/auth/profile/photo
 */
const uploadOwnPhoto = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'Please select a valid image file.');
  const user = await User.findById(req.user._id);
  if (!user) throw new ApiError(404, 'User not found');

  removeOldImage(user.profileImage);
  user.profileImage = `/uploads/images/${req.file.filename}`;
  await user.save({ validateBeforeSave: false });

  res.status(200).json({
    success: true,
    message: 'Profile photograph updated',
    data: { profileImage: user.profileImage },
  });
});

/**
 * DELETE /api/auth/profile/photo
 */
const removeOwnPhoto = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) throw new ApiError(404, 'User not found');

  removeOldImage(user.profileImage);
  user.profileImage = '';
  await user.save({ validateBeforeSave: false });

  res.status(200).json({
    success: true,
    message: 'Profile photograph removed',
  });
});

/**
 * PUT /api/auth/change-password
 */
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword || newPassword.length < 6) {
    throw new ApiError(400, 'Current password and a new password (min 6 characters) are required.');
  }

  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(currentPassword))) {
    throw new ApiError(401, 'Current password is incorrect.');
  }

  user.password = newPassword;
  await user.save();

  await logActivity({
    user: user._id,
    action: 'CHANGE_PASSWORD',
    resource: 'User',
    resourceId: user._id,
    details: 'User changed password',
    req,
  });

  res.status(200).json({
    success: true,
    message: 'Password updated successfully.',
  });
});

module.exports = {
  login,
  getMe,
  updateProfile,
  changePassword,
  uploadOwnPhoto,
  removeOwnPhoto,
};
