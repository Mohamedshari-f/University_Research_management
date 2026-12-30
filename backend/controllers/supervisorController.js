const fs = require('fs');
const path = require('path');
const User = require('../models/User');
const Supervisor = require('../models/Supervisor');
const Student = require('../models/Student');
const SupervisorAssignment = require('../models/SupervisorAssignment');
const ResearchProject = require('../models/ResearchProject');
const ProgressReport = require('../models/ProgressReport');
const SupervisionMeeting = require('../models/SupervisionMeeting');
const ThesisSubmission = require('../models/ThesisSubmission');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { parsePagination, paginatedResponse } = require('../utils/pagination');
const { createNotification } = require('../services/notificationService');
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
 * GET /api/supervisors
 */
const getSupervisors = asyncHandler(async (req, res) => {
  const { page, limit, skip, sort } = parsePagination(req.query);
  const filter = {};

  if (req.query.department) filter.department = req.query.department;
  if (req.query.isAvailable !== undefined && req.query.isAvailable !== '') {
    filter.isAvailable = req.query.isAvailable === 'true';
  }

  if (req.query.search) {
    const regex = new RegExp(req.query.search.trim(), 'i');
    const matchingUsers = await User.find({
      role: 'supervisor',
      $or: [{ firstName: regex }, { lastName: regex }, { email: regex }],
    }).select('_id');
    filter.$or = [
      { staffId: regex },
      { specialization: regex },
      { researchInterests: regex },
      { user: { $in: matchingUsers.map((u) => u._id) } },
    ];
  }

  const [supervisors, total] = await Promise.all([
    Supervisor.find(filter)
      .populate('user', 'firstName lastName email phone profileImage gender address isActive accountStatus')
      .populate('department', 'name code faculty')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Supervisor.countDocuments(filter),
  ]);

  // Attach workload counts
  const enriched = await Promise.all(
    supervisors.map(async (sup) => {
      const [assignedStudentsCount, activeProjectsCount] = await Promise.all([
        Student.countDocuments({ assignedSupervisor: sup._id }),
        ResearchProject.countDocuments({ supervisor: sup._id, status: { $ne: 'Completed' } }),
      ]);
      return {
        ...sup.toObject(),
        assignedStudentsCount,
        activeProjectsCount,
      };
    })
  );

  return paginatedResponse(res, { data: enriched, total, page, limit });
});

/**
 * GET /api/supervisors/:id
 */
const getSupervisorById = asyncHandler(async (req, res) => {
  const supervisor = await Supervisor.findById(req.params.id)
    .populate('user', 'firstName lastName email phone profileImage gender address isActive accountStatus lastLogin')
    .populate('department', 'name code faculty');

  if (!supervisor) throw new ApiError(404, 'Supervisor not found');

  const [assignedStudents, projects, meetings, progressReports, assignments] = await Promise.all([
    Student.find({ assignedSupervisor: supervisor._id })
      .populate('user', 'firstName lastName email profileImage')
      .populate('department', 'name code'),
    ResearchProject.find({ supervisor: supervisor._id })
      .populate({ path: 'student', populate: { path: 'user', select: 'firstName lastName profileImage' } })
      .sort('-createdAt'),
    SupervisionMeeting.find({ supervisor: supervisor._id })
      .populate({ path: 'student', populate: { path: 'user', select: 'firstName lastName' } })
      .sort('-scheduledDate')
      .limit(20),
    ProgressReport.find({ supervisor: supervisor._id })
      .populate('project', 'title')
      .populate({ path: 'student', populate: { path: 'user', select: 'firstName lastName' } })
      .sort('-createdAt')
      .limit(20),
    SupervisorAssignment.find({ supervisor: supervisor._id })
      .populate({ path: 'student', populate: { path: 'user', select: 'firstName lastName' } })
      .sort('-assignedAt'),
  ]);

  const projectIds = projects.map((p) => p._id);
  const pendingTheses = await ThesisSubmission.countDocuments({
    project: { $in: projectIds },
    status: { $in: ['Submitted', 'Under Review'] },
  });
  const pendingReports = progressReports.filter((r) => r.status === 'Submitted').length;

  const stats = {
    totalAssignedStudents: assignedStudents.length,
    activeProjects: projects.filter((p) => p.status !== 'Completed').length,
    completedSupervisions: projects.filter((p) => p.status === 'Completed').length,
    pendingReviews: pendingTheses + pendingReports,
    currentWorkloadPct: Math.min(100, Math.round((assignedStudents.length / (supervisor.maxStudents || 8)) * 100)),
  };

  res.status(200).json({
    success: true,
    data: {
      supervisor,
      assignedStudents,
      projects,
      stats,
      supervisionHistory: {
        meetings,
        progressReports,
        assignments,
      },
    },
  });
});

/**
 * POST /api/supervisors
 */
const createSupervisor = asyncHandler(async (req, res) => {
  const {
    firstName,
    lastName,
    email,
    password,
    phone,
    gender,
    address,
    staffId,
    department,
    faculty,
    title,
    academicPosition,
    qualifications,
    specialization,
    researchInterests,
    experience,
    employmentStatus,
    maxStudents,
  } = req.body;

  const existingEmail = await User.findOne({ email: email.toLowerCase().trim() });
  if (existingEmail) throw new ApiError(409, 'Email is already registered.');

  const existingStaff = await Supervisor.findOne({ staffId: staffId.toUpperCase().trim() });
  if (existingStaff) throw new ApiError(409, 'Staff ID already exists.');

  const user = await User.create({
    firstName,
    lastName,
    email,
    password: password || 'Supervisor@123',
    role: 'supervisor',
    phone,
    gender: gender || '',
    address: address || '',
    department,
  });

  const supervisor = await Supervisor.create({
    user: user._id,
    staffId,
    department,
    faculty: faculty || '',
    title: title || 'Dr.',
    academicPosition: academicPosition || 'Senior Lecturer',
    qualifications,
    specialization,
    researchInterests: Array.isArray(researchInterests)
      ? researchInterests
      : typeof researchInterests === 'string'
      ? researchInterests.split(',').map((s) => s.trim()).filter(Boolean)
      : [],
    experience: experience !== undefined ? Number(experience) : 5,
    employmentStatus: employmentStatus || 'Full-Time',
    maxStudents: maxStudents || 8,
  });

  await logActivity({
    user: req.user._id,
    action: 'REGISTER_SUPERVISOR',
    resource: 'Supervisor',
    resourceId: supervisor._id,
    details: `Registered supervisor ${supervisor.staffId} (${user.email})`,
    req,
  });

  const populated = await Supervisor.findById(supervisor._id)
    .populate('user', 'firstName lastName email phone isActive')
    .populate('department', 'name code faculty');

  res.status(201).json({
    success: true,
    message: 'Supervisor registered successfully',
    data: populated,
  });
});

/**
 * PUT /api/supervisors/:id
 */
const updateSupervisor = asyncHandler(async (req, res) => {
  const supervisor = await Supervisor.findById(req.params.id);
  if (!supervisor) throw new ApiError(404, 'Supervisor not found');

  if (
    req.user.role === 'supervisor' &&
    supervisor.user.toString() !== req.user._id.toString()
  ) {
    throw new ApiError(403, 'You can only update your own profile');
  }

  const {
    firstName,
    lastName,
    phone,
    gender,
    address,
    department,
    faculty,
    title,
    academicPosition,
    qualifications,
    specialization,
    researchInterests,
    experience,
    employmentStatus,
    maxStudents,
    isAvailable,
  } = req.body;

  const user = await User.findById(supervisor.user);
  if (user) {
    if (firstName) user.firstName = firstName;
    if (lastName) user.lastName = lastName;
    if (phone !== undefined) user.phone = phone;
    if (gender !== undefined) user.gender = gender;
    if (address !== undefined) user.address = address;
    if (department) user.department = department;
    await user.save();
  }

  if (department) supervisor.department = department;
  if (faculty !== undefined) supervisor.faculty = faculty;
  if (title) supervisor.title = title;
  if (academicPosition) supervisor.academicPosition = academicPosition;
  if (qualifications) supervisor.qualifications = qualifications;
  if (specialization) supervisor.specialization = specialization;
  if (experience !== undefined) supervisor.experience = Number(experience);
  if (employmentStatus) supervisor.employmentStatus = employmentStatus;
  if (researchInterests !== undefined) {
    supervisor.researchInterests = Array.isArray(researchInterests)
      ? researchInterests
      : researchInterests.split(',').map((s) => s.trim()).filter(Boolean);
  }
  if (maxStudents !== undefined) supervisor.maxStudents = maxStudents;
  if (isAvailable !== undefined) supervisor.isAvailable = isAvailable;

  await supervisor.save();

  const updated = await Supervisor.findById(supervisor._id)
    .populate('user', 'firstName lastName email phone profileImage gender address isActive accountStatus')
    .populate('department', 'name code faculty');

  res.status(200).json({
    success: true,
    message: 'Supervisor updated successfully',
    data: updated,
  });
});

/**
 * POST /api/supervisors/assign
 * Assigns a supervisor to a student and creates SupervisorAssignment record.
 */
const assignSupervisor = asyncHandler(async (req, res) => {
  const { studentId, supervisorId, role = 'Primary', notes = '' } = req.body;

  const [student, supervisor] = await Promise.all([
    Student.findById(studentId).populate('user', 'firstName lastName email'),
    Supervisor.findById(supervisorId).populate('user', 'firstName lastName email'),
  ]);

  if (!student) throw new ApiError(404, 'Student not found');
  if (!supervisor) throw new ApiError(404, 'Supervisor not found');

  const currentLoad = await Student.countDocuments({ assignedSupervisor: supervisor._id });
  if (currentLoad >= supervisor.maxStudents) {
    throw new ApiError(400, `Supervisor has reached maximum capacity (${supervisor.maxStudents} students).`);
  }

  // Mark previous active assignments as Reassigned
  await SupervisorAssignment.updateMany(
    { student: student._id, status: 'Active' },
    { status: 'Reassigned' }
  );

  const assignment = await SupervisorAssignment.create({
    student: student._id,
    supervisor: supervisor._id,
    assignedBy: req.user._id,
    role,
    status: 'Active',
    notes,
  });

  student.assignedSupervisor = supervisor._id;
  await student.save();

  // Notify both student and supervisor
  await createNotification({
    recipients: [student.user._id],
    sender: req.user._id,
    type: 'Assignment',
    title: 'Research Supervisor Assigned',
    message: `${supervisor.title} ${supervisor.user.firstName} ${supervisor.user.lastName} has been assigned as your research supervisor.`,
    link: '/dashboard',
  });

  await createNotification({
    recipients: [supervisor.user._id],
    sender: req.user._id,
    type: 'Assignment',
    title: 'New Student Assigned',
    message: `${student.user.firstName} ${student.user.lastName} (${student.studentId}) has been assigned to you for supervision.`,
    link: '/students',
  });

  await logActivity({
    user: req.user._id,
    action: 'ASSIGN_SUPERVISOR',
    resource: 'SupervisorAssignment',
    resourceId: assignment._id,
    details: `Assigned ${supervisor.staffId} to student ${student.studentId}`,
    req,
  });

  res.status(201).json({
    success: true,
    message: 'Supervisor assigned successfully',
    data: assignment,
  });
});

/**
 * POST /api/supervisors/:id/photo
 */
const uploadSupervisorPhoto = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'Please select a valid image file.');
  const supervisor = await Supervisor.findById(req.params.id);
  if (!supervisor) throw new ApiError(404, 'Supervisor not found');

  if (req.user.role === 'supervisor' && supervisor.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Access denied');
  }

  const user = await User.findById(supervisor.user);
  removeOldImage(user.profileImage);
  user.profileImage = `/uploads/images/${req.file.filename}`;
  await user.save({ validateBeforeSave: false });

  res.status(200).json({
    success: true,
    message: 'Supervisor photograph updated',
    data: { profileImage: user.profileImage },
  });
});

/**
 * DELETE /api/supervisors/:id/photo
 */
const removeSupervisorPhoto = asyncHandler(async (req, res) => {
  const supervisor = await Supervisor.findById(req.params.id);
  if (!supervisor) throw new ApiError(404, 'Supervisor not found');

  if (req.user.role === 'supervisor' && supervisor.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Access denied');
  }

  const user = await User.findById(supervisor.user);
  removeOldImage(user.profileImage);
  user.profileImage = '';
  await user.save({ validateBeforeSave: false });

  res.status(200).json({ success: true, message: 'Supervisor photograph removed' });
});

/**
 * PATCH /api/supervisors/:id/toggle-status
 */
const toggleSupervisorStatus = asyncHandler(async (req, res) => {
  const supervisor = await Supervisor.findById(req.params.id);
  if (!supervisor) throw new ApiError(404, 'Supervisor not found');

  const user = await User.findById(supervisor.user);
  user.isActive = !user.isActive;
  user.accountStatus = user.isActive ? 'Active' : 'Inactive';
  await user.save({ validateBeforeSave: false });

  res.status(200).json({
    success: true,
    message: `Supervisor account ${user.isActive ? 'activated' : 'deactivated'}`,
    data: { isActive: user.isActive, accountStatus: user.accountStatus },
  });
});

module.exports = {
  getSupervisors,
  getSupervisorById,
  createSupervisor,
  updateSupervisor,
  assignSupervisor,
  uploadSupervisorPhoto,
  removeSupervisorPhoto,
  toggleSupervisorStatus,
};
