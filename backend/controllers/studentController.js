const fs = require('fs');
const path = require('path');
const User = require('../models/User');
const Student = require('../models/Student');
const ResearchProposal = require('../models/ResearchProposal');
const ResearchProject = require('../models/ResearchProject');
const ProgressReport = require('../models/ProgressReport');
const ThesisSubmission = require('../models/ThesisSubmission');
const DefenseSchedule = require('../models/DefenseSchedule');
const Document = require('../models/Document');
const ActivityLog = require('../models/ActivityLog');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { parsePagination, paginatedResponse } = require('../utils/pagination');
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

/**
 * GET /api/students
 */
const getStudents = asyncHandler(async (req, res) => {
  const { page, limit, skip, sort } = parsePagination(req.query);
  const filter = {};

  if (req.user.role === 'supervisor') {
    if (!req.supervisorProfile) {
      return paginatedResponse(res, { data: [], total: 0, page, limit });
    }
    filter.assignedSupervisor = req.supervisorProfile._id;
  } else if (req.user.role === 'student') {
    filter.user = req.user._id;
  }

  if (req.query.department) filter.department = req.query.department;
  if (req.query.researchStatus) filter.researchStatus = req.query.researchStatus;
  if (req.query.academicYear) filter.academicYear = req.query.academicYear;

  if (req.query.search) {
    const regex = new RegExp(req.query.search.trim(), 'i');
    const matchingUsers = await User.find({
      role: 'student',
      $or: [{ firstName: regex }, { lastName: regex }, { email: regex }],
    }).select('_id');
    const userIds = matchingUsers.map((u) => u._id);
    filter.$or = [{ studentId: regex }, { program: regex }, { user: { $in: userIds } }];
  }

  const [students, total] = await Promise.all([
    Student.find(filter)
      .populate('user', 'firstName lastName email phone profileImage gender accountStatus isActive')
      .populate('department', 'name code faculty')
      .populate({
        path: 'assignedSupervisor',
        populate: { path: 'user', select: 'firstName lastName email profileImage' },
      })
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Student.countDocuments(filter),
  ]);

  return paginatedResponse(res, { data: students, total, page, limit });
});

/**
 * GET /api/students/:id
 */
const getStudentById = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id)
    .populate('user', 'firstName lastName email phone profileImage gender dateOfBirth address nationality isActive accountStatus lastLogin')
    .populate('department', 'name code faculty')
    .populate({
      path: 'assignedSupervisor',
      populate: [
        { path: 'user', select: 'firstName lastName email phone profileImage' },
        { path: 'department', select: 'name code' },
      ],
    });

  if (!student) throw new ApiError(404, 'Student not found');

  if (req.user.role === 'student' && student.user._id.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Access denied');
  }
  if (
    req.user.role === 'supervisor' &&
    (!student.assignedSupervisor ||
      student.assignedSupervisor._id.toString() !== req.supervisorProfile?._id.toString())
  ) {
    throw new ApiError(403, 'You are not assigned to this student');
  }

  const [proposals, projects, progressReports, submissions, defenses, documents, activityLogs] = await Promise.all([
    ResearchProposal.find({ student: student._id }).populate('documents').sort('-createdAt'),
    ResearchProject.find({ student: student._id }).sort('-createdAt'),
    ProgressReport.find({ student: student._id }).sort('-createdAt'),
    ThesisSubmission.find({ student: student._id }).populate('document').sort('-createdAt'),
    DefenseSchedule.find({ student: student._id }).sort('-defenseDate'),
    Document.find({ uploadedBy: student.user._id }).sort('-createdAt'),
    ActivityLog.find({ user: student.user._id }).sort('-createdAt').limit(20),
  ]);

  res.status(200).json({
    success: true,
    data: {
      student,
      history: { proposals, projects, progressReports, submissions, defenses, documents, activityLogs },
    },
  });
});

/**
 * POST /api/students
 */
const createStudent = asyncHandler(async (req, res) => {
  const {
    firstName,
    lastName,
    email,
    password,
    phone,
    gender,
    dateOfBirth,
    address,
    nationality,
    studentId,
    department,
    faculty,
    program,
    academicLevel,
    academicYear,
    enrollmentDate,
    gpa,
  } = req.body;

  const existingEmail = await User.findOne({ email: email.toLowerCase().trim() });
  if (existingEmail) throw new ApiError(409, 'Email is already registered.');

  const existingSid = await Student.findOne({ studentId: studentId.toUpperCase().trim() });
  if (existingSid) throw new ApiError(409, 'Student ID already exists.');

  const user = await User.create({
    firstName,
    lastName,
    email,
    password: password || 'Student@123',
    role: 'student',
    phone,
    gender: gender || '',
    dateOfBirth: dateOfBirth || undefined,
    address: address || '',
    nationality: nationality || '',
    department,
  });

  const student = await Student.create({
    user: user._id,
    studentId,
    department,
    faculty: faculty || '',
    program,
    academicLevel: academicLevel || 'Master',
    academicYear,
    enrollmentDate: enrollmentDate || new Date(),
    gpa,
  });

  await logActivity({
    user: req.user._id,
    action: 'REGISTER_STUDENT',
    resource: 'Student',
    resourceId: student._id,
    details: `Registered student ${student.studentId} (${user.email})`,
    req,
  });

  const populated = await Student.findById(student._id)
    .populate('user', 'firstName lastName email phone isActive')
    .populate('department', 'name code faculty');

  res.status(201).json({
    success: true,
    message: 'Student registered successfully',
    data: populated,
  });
});

/**
 * PUT /api/students/:id
 */
const updateStudent = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) throw new ApiError(404, 'Student not found');

  const {
    firstName,
    lastName,
    phone,
    gender,
    dateOfBirth,
    address,
    nationality,
    isActive,
    accountStatus,
    studentId,
    department,
    faculty,
    program,
    academicLevel,
    academicYear,
    enrollmentDate,
    academicStatus,
    researchStatus,
    gpa,
  } = req.body;

  const user = await User.findById(student.user);
  if (user) {
    if (firstName) user.firstName = firstName;
    if (lastName) user.lastName = lastName;
    if (phone !== undefined) user.phone = phone;
    if (gender !== undefined) user.gender = gender;
    if (dateOfBirth !== undefined) user.dateOfBirth = dateOfBirth || null;
    if (address !== undefined) user.address = address;
    if (nationality !== undefined) user.nationality = nationality;
    if (department) user.department = department;
    if (isActive !== undefined) {
      user.isActive = isActive;
      user.accountStatus = isActive ? 'Active' : 'Inactive';
    }
    if (accountStatus) {
      user.accountStatus = accountStatus;
      user.isActive = accountStatus === 'Active';
    }
    await user.save();
  }

  if (studentId) student.studentId = studentId;
  if (department) student.department = department;
  if (faculty !== undefined) student.faculty = faculty;
  if (program) student.program = program;
  if (academicLevel) student.academicLevel = academicLevel;
  if (academicYear) student.academicYear = academicYear;
  if (enrollmentDate) student.enrollmentDate = enrollmentDate;
  if (academicStatus) student.academicStatus = academicStatus;
  if (researchStatus) student.researchStatus = researchStatus;
  if (gpa !== undefined) student.gpa = gpa;

  await student.save();

  const updated = await Student.findById(student._id)
    .populate('user', 'firstName lastName email phone profileImage gender accountStatus isActive')
    .populate('department', 'name code faculty')
    .populate({
      path: 'assignedSupervisor',
      populate: { path: 'user', select: 'firstName lastName email' },
    });

  res.status(200).json({
    success: true,
    message: 'Student updated successfully',
    data: updated,
  });
});

/**
 * DELETE /api/students/:id
 */
const deleteStudent = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) throw new ApiError(404, 'Student not found');

  await User.findByIdAndUpdate(student.user, { isActive: false });
  res.status(200).json({
    success: true,
    message: 'Student account deactivated',
  });
});

/**
 * POST /api/students/:id/photo
 */
const uploadStudentPhoto = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'Please select a valid image file.');
  const student = await Student.findById(req.params.id);
  if (!student) throw new ApiError(404, 'Student not found');

  if (req.user.role === 'student' && student.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Access denied');
  }

  const user = await User.findById(student.user);
  removeOldImage(user.profileImage);
  user.profileImage = `/uploads/images/${req.file.filename}`;
  await user.save({ validateBeforeSave: false });

  res.status(200).json({
    success: true,
    message: 'Student photograph updated',
    data: { profileImage: user.profileImage },
  });
});

/**
 * DELETE /api/students/:id/photo
 */
const removeStudentPhoto = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) throw new ApiError(404, 'Student not found');

  if (req.user.role === 'student' && student.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Access denied');
  }

  const user = await User.findById(student.user);
  removeOldImage(user.profileImage);
  user.profileImage = '';
  await user.save({ validateBeforeSave: false });

  res.status(200).json({ success: true, message: 'Student photograph removed' });
});

module.exports = {
  getStudents,
  getStudentById,
  createStudent,
  updateStudent,
  deleteStudent,
  uploadStudentPhoto,
  removeStudentPhoto,
};
