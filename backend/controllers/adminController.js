const User = require('../models/User');
const Department = require('../models/Department');
const Student = require('../models/Student');
const Supervisor = require('../models/Supervisor');
const Examiner = require('../models/Examiner');
const ActivityLog = require('../models/ActivityLog');
const SystemSetting = require('../models/SystemSetting');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { parsePagination, paginatedResponse } = require('../utils/pagination');
const { logActivity } = require('../services/activityService');

/**
 * GET /api/admin/users
 */
const getUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip, sort } = parsePagination(req.query);
  const filter = {};

  if (req.query.role) filter.role = req.query.role;
  if (req.query.department) filter.department = req.query.department;
  if (req.query.isActive !== undefined && req.query.isActive !== '') {
    filter.isActive = req.query.isActive === 'true';
  }
  if (req.query.search) {
    const regex = new RegExp(req.query.search.trim(), 'i');
    filter.$or = [{ firstName: regex }, { lastName: regex }, { email: regex }];
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .populate('department', 'name code faculty')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    User.countDocuments(filter),
  ]);

  return paginatedResponse(res, { data: users, total, page, limit });
});

/**
 * POST /api/admin/users
 */
const createUser = asyncHandler(async (req, res) => {
  const {
    firstName,
    lastName,
    email,
    password,
    role,
    phone,
    department,
    // Optional role-specific fields
    studentId,
    program,
    academicYear,
    staffId,
    title,
    qualifications,
    specialization,
    researchInterests,
    examinerId,
    institution,
    isExternal,
  } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase().trim() });
  if (existing) {
    throw new ApiError(409, 'A user with this email already exists.');
  }

  const user = await User.create({
    firstName,
    lastName,
    email,
    password: password || 'Password@123',
    role,
    phone,
    department: department || undefined,
  });

  // Create linked profile if applicable
  if (role === 'student' && department) {
    await Student.create({
      user: user._id,
      studentId: studentId || `STU-${Date.now().toString().slice(-6)}`,
      department,
      program: program || 'MSc Computer Science',
      academicYear: academicYear || '2026/2027',
    });
  } else if (role === 'supervisor' && department) {
    await Supervisor.create({
      user: user._id,
      staffId: staffId || `SUP-${Date.now().toString().slice(-6)}`,
      department,
      title: title || 'Dr.',
      qualifications: qualifications || 'PhD',
      specialization: specialization || 'General Research',
      researchInterests: Array.isArray(researchInterests) ? researchInterests : [],
    });
  } else if (role === 'examiner') {
    await Examiner.create({
      user: user._id,
      examinerId: examinerId || `EXM-${Date.now().toString().slice(-6)}`,
      department: department || undefined,
      institution: institution || 'Internal University Faculty',
      isExternal: Boolean(isExternal),
      specialization: specialization || 'Research Evaluation',
      qualifications: qualifications || 'PhD',
    });
  }

  await logActivity({
    user: req.user._id,
    action: 'CREATE_USER',
    resource: 'User',
    resourceId: user._id,
    details: `Created ${role} account for ${user.email}`,
    req,
  });

  const populated = await User.findById(user._id).populate('department', 'name code faculty');
  res.status(201).json({
    success: true,
    message: 'User account created successfully',
    data: populated,
  });
});

/**
 * PUT /api/admin/users/:id
 */
const updateUser = asyncHandler(async (req, res) => {
  const { firstName, lastName, role, phone, department, isActive, password } = req.body;
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');

  if (firstName) user.firstName = firstName;
  if (lastName) user.lastName = lastName;
  if (role) user.role = role;
  if (phone !== undefined) user.phone = phone;
  if (department !== undefined) user.department = department || null;
  if (isActive !== undefined) user.isActive = isActive;
  if (password && password.length >= 6) user.password = password;

  await user.save();

  await logActivity({
    user: req.user._id,
    action: 'UPDATE_USER',
    resource: 'User',
    resourceId: user._id,
    details: `Updated user ${user.email}`,
    req,
  });

  const updated = await User.findById(user._id).populate('department', 'name code faculty');
  res.status(200).json({
    success: true,
    message: 'User updated successfully',
    data: updated,
  });
});

/**
 * PATCH /api/admin/users/:id/toggle-status
 */
const toggleUserStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  if (user._id.toString() === req.user._id.toString()) {
    throw new ApiError(400, 'You cannot deactivate your own account.');
  }

  user.isActive = !user.isActive;
  await user.save({ validateBeforeSave: false });

  await logActivity({
    user: req.user._id,
    action: user.isActive ? 'ACTIVATE_USER' : 'DEACTIVATE_USER',
    resource: 'User',
    resourceId: user._id,
    details: `${user.isActive ? 'Activated' : 'Deactivated'} user ${user.email}`,
    req,
  });

  res.status(200).json({
    success: true,
    message: `User ${user.isActive ? 'activated' : 'deactivated'} successfully`,
    data: user,
  });
});

/**
 * GET /api/departments
 */
const getDepartments = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.search) {
    const regex = new RegExp(req.query.search.trim(), 'i');
    filter.$or = [{ name: regex }, { code: regex }, { faculty: regex }];
  }
  const departments = await Department.find(filter).sort('name');
  res.status(200).json({ success: true, data: departments });
});

/**
 * POST /api/departments
 */
const createDepartment = asyncHandler(async (req, res) => {
  const dept = await Department.create(req.body);
  await logActivity({
    user: req.user._id,
    action: 'CREATE_DEPARTMENT',
    resource: 'Department',
    resourceId: dept._id,
    details: `Created department ${dept.name} (${dept.code})`,
    req,
  });
  res.status(201).json({ success: true, message: 'Department created', data: dept });
});

/**
 * PUT /api/departments/:id
 */
const updateDepartment = asyncHandler(async (req, res) => {
  const dept = await Department.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!dept) throw new ApiError(404, 'Department not found');
  await logActivity({
    user: req.user._id,
    action: 'UPDATE_DEPARTMENT',
    resource: 'Department',
    resourceId: dept._id,
    details: `Updated department ${dept.name}`,
    req,
  });
  res.status(200).json({ success: true, message: 'Department updated', data: dept });
});

/**
 * DELETE /api/departments/:id
 */
const deleteDepartment = asyncHandler(async (req, res) => {
  const dept = await Department.findByIdAndDelete(req.params.id);
  if (!dept) throw new ApiError(404, 'Department not found');
  res.status(200).json({ success: true, message: 'Department deleted' });
});

/**
 * GET /api/admin/activity-logs
 */
const getActivityLogs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = {};
  if (req.query.resource) filter.resource = req.query.resource;
  if (req.query.action) filter.action = new RegExp(req.query.action, 'i');

  const [logs, total] = await Promise.all([
    ActivityLog.find(filter)
      .populate('user', 'firstName lastName email role')
      .sort('-createdAt')
      .skip(skip)
      .limit(limit),
    ActivityLog.countDocuments(filter),
  ]);

  return paginatedResponse(res, { data: logs, total, page, limit });
});

/**
 * GET /api/admin/settings
 */
const getSettings = asyncHandler(async (req, res) => {
  const settings = await SystemSetting.find().sort('key');
  res.status(200).json({ success: true, data: settings });
});

/**
 * PUT /api/admin/settings
 */
const upsertSetting = asyncHandler(async (req, res) => {
  const { key, value, description } = req.body;
  if (!key) throw new ApiError(400, 'Setting key is required');

  const setting = await SystemSetting.findOneAndUpdate(
    { key },
    { key, value, description, updatedBy: req.user._id },
    { new: true, upsert: true, runValidators: true }
  );

  await logActivity({
    user: req.user._id,
    action: 'UPDATE_SETTING',
    resource: 'SystemSetting',
    resourceId: setting._id,
    details: `Updated setting ${key}`,
    req,
  });

  res.status(200).json({ success: true, message: 'Setting saved', data: setting });
});

/**
 * GET /api/admin/examiners
 */
const getExaminers = asyncHandler(async (req, res) => {
  const examiners = await Examiner.find()
    .populate('user', 'firstName lastName email phone isActive')
    .populate('department', 'name code')
    .sort('-createdAt');
  res.status(200).json({ success: true, data: examiners });
});

module.exports = {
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
};
