const fs = require('fs');
const path = require('path');
const UniversitySettings = require('../models/UniversitySettings');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { logActivity } = require('../services/activityService');
const { uploadBaseDir } = require('../middleware/upload');

const getOrCreateSettings = async () => {
  let settings = await UniversitySettings.findOne();
  if (!settings) {
    settings = await UniversitySettings.create({});
  }
  return settings;
};

const removeOldImage = (relativeUrl) => {
  if (!relativeUrl || !relativeUrl.startsWith('/uploads/')) return;
  const fullPath = path.join(uploadBaseDir, relativeUrl.replace('/uploads/', ''));
  if (fs.existsSync(fullPath)) {
    try {
      fs.unlinkSync(fullPath);
    } catch {
      // ignore cleanup errors
    }
  }
};

/**
 * GET /api/university (Public)
 */
const getUniversitySettings = asyncHandler(async (req, res) => {
  const settings = await getOrCreateSettings();
  res.status(200).json({ success: true, data: settings });
});

/**
 * PUT /api/university (Admin only)
 */
const updateUniversitySettings = asyncHandler(async (req, res) => {
  const settings = await getOrCreateSettings();
  const allowedFields = [
    'universityName',
    'shortName',
    'motto',
    'description',
    'email',
    'phone',
    'website',
    'address',
    'country',
    'city',
    'primaryColor',
    'secondaryColor',
    'accentColor',
  ];

  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      settings[field] = req.body[field];
    }
  });
  settings.updatedBy = req.user._id;
  await settings.save();

  await logActivity({
    user: req.user._id,
    action: 'UPDATE_UNIVERSITY_SETTINGS',
    resource: 'UniversitySettings',
    resourceId: settings._id,
    details: `Updated university branding & info (${settings.universityName})`,
    req,
  });

  res.status(200).json({
    success: true,
    message: 'University settings updated successfully',
    data: settings,
  });
});

/**
 * POST /api/university/logo (Admin only)
 */
const uploadUniversityLogo = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'Please select a valid image file for the logo.');
  const settings = await getOrCreateSettings();

  removeOldImage(settings.logo);
  settings.logo = `/uploads/images/${req.file.filename}`;
  settings.updatedBy = req.user._id;
  await settings.save();

  await logActivity({
    user: req.user._id,
    action: 'UPLOAD_UNIVERSITY_LOGO',
    resource: 'UniversitySettings',
    resourceId: settings._id,
    details: 'Uploaded new university logo',
    req,
  });

  res.status(200).json({
    success: true,
    message: 'University logo updated',
    data: settings,
  });
});

/**
 * DELETE /api/university/logo (Admin only)
 */
const removeUniversityLogo = asyncHandler(async (req, res) => {
  const settings = await getOrCreateSettings();
  removeOldImage(settings.logo);
  settings.logo = '';
  settings.updatedBy = req.user._id;
  await settings.save();

  res.status(200).json({
    success: true,
    message: 'University logo removed',
    data: settings,
  });
});

/**
 * POST /api/university/favicon (Admin only)
 */
const uploadUniversityFavicon = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'Please select a valid image/icon file for the favicon.');
  const settings = await getOrCreateSettings();

  removeOldImage(settings.favicon);
  settings.favicon = `/uploads/images/${req.file.filename}`;
  settings.updatedBy = req.user._id;
  await settings.save();

  res.status(200).json({
    success: true,
    message: 'University favicon updated',
    data: settings,
  });
});

module.exports = {
  getUniversitySettings,
  updateUniversitySettings,
  uploadUniversityLogo,
  removeUniversityLogo,
  uploadUniversityFavicon,
};
