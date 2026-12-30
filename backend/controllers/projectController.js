const ResearchProject = require('../models/ResearchProject');
const ResearchMilestone = require('../models/ResearchMilestone');
const ResearchProposal = require('../models/ResearchProposal');
const Student = require('../models/Student');
const Supervisor = require('../models/Supervisor');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { parsePagination, paginatedResponse } = require('../utils/pagination');
const { createNotification } = require('../services/notificationService');
const { logActivity } = require('../services/activityService');

/**
 * GET /api/projects
 */
const getProjects = asyncHandler(async (req, res) => {
  const { page, limit, skip, sort } = parsePagination(req.query);
  const filter = {};

  if (req.user.role === 'student') {
    if (!req.studentProfile) return paginatedResponse(res, { data: [], total: 0, page, limit });
    filter.student = req.studentProfile._id;
  } else if (req.user.role === 'supervisor') {
    if (!req.supervisorProfile) return paginatedResponse(res, { data: [], total: 0, page, limit });
    filter.supervisor = req.supervisorProfile._id;
  }

  if (req.query.status) filter.status = req.query.status;
  if (req.query.department) filter.department = req.query.department;
  if (req.query.search) {
    const regex = new RegExp(req.query.search.trim(), 'i');
    filter.$or = [{ title: regex }, { description: regex }];
  }

  const [projects, total] = await Promise.all([
    ResearchProject.find(filter)
      .populate({
        path: 'student',
        populate: { path: 'user', select: 'firstName lastName email' },
      })
      .populate({
        path: 'supervisor',
        populate: { path: 'user', select: 'firstName lastName email' },
      })
      .populate('department', 'name code')
      .populate('proposal', 'title status')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    ResearchProject.countDocuments(filter),
  ]);

  return paginatedResponse(res, { data: projects, total, page, limit });
});

/**
 * GET /api/projects/:id
 */
const getProjectById = asyncHandler(async (req, res) => {
  const project = await ResearchProject.findById(req.params.id)
    .populate({
      path: 'student',
      populate: { path: 'user', select: 'firstName lastName email phone' },
    })
    .populate({
      path: 'supervisor',
      populate: { path: 'user', select: 'firstName lastName email phone' },
    })
    .populate('department', 'name code faculty')
    .populate('proposal');

  if (!project) throw new ApiError(404, 'Research project not found');

  if (req.user.role === 'student' && project.student._id.toString() !== req.studentProfile?._id.toString()) {
    throw new ApiError(403, 'Access denied');
  }
  if (req.user.role === 'supervisor' && project.supervisor._id.toString() !== req.supervisorProfile?._id.toString()) {
    throw new ApiError(403, 'Access denied');
  }

  const milestones = await ResearchMilestone.find({ project: project._id }).sort('order dueDate');

  res.status(200).json({
    success: true,
    data: { project, milestones },
  });
});

/**
 * POST /api/projects
 */
const createProject = asyncHandler(async (req, res) => {
  const { title, description, studentId, supervisorId, proposalId, startDate, expectedEndDate, milestones } = req.body;

  const [student, supervisor] = await Promise.all([
    Student.findById(studentId).populate('user', 'firstName lastName'),
    Supervisor.findById(supervisorId).populate('user', 'firstName lastName'),
  ]);

  if (!student) throw new ApiError(404, 'Student not found');
  if (!supervisor) throw new ApiError(404, 'Supervisor not found');

  if (proposalId) {
    const proposal = await ResearchProposal.findById(proposalId);
    if (!proposal) throw new ApiError(404, 'Proposal not found');
  }

  const project = await ResearchProject.create({
    title,
    description,
    student: student._id,
    supervisor: supervisor._id,
    proposal: proposalId || undefined,
    department: student.department,
    startDate: startDate || new Date(),
    expectedEndDate,
    history: [
      {
        status: 'Active',
        note: 'Research project initiated',
        updatedBy: req.user._id,
      },
    ],
  });

  // Update student status & supervisor link
  student.researchStatus = 'In Progress';
  if (!student.assignedSupervisor) student.assignedSupervisor = supervisor._id;
  await student.save();

  // Create initial milestones if provided
  if (Array.isArray(milestones) && milestones.length > 0) {
    await ResearchMilestone.insertMany(
      milestones.map((m, idx) => ({
        project: project._id,
        title: m.title,
        description: m.description || '',
        dueDate: m.dueDate,
        order: idx + 1,
      }))
    );
  }

  await createNotification({
    recipients: [student.user._id, supervisor.user._id],
    sender: req.user._id,
    type: 'System',
    title: 'Research Project Created',
    message: `Research project "${project.title}" has been created and is now Active.`,
    link: '/projects',
  });

  await logActivity({
    user: req.user._id,
    action: 'CREATE_PROJECT',
    resource: 'ResearchProject',
    resourceId: project._id,
    details: `Created project "${project.title}"`,
    req,
  });

  res.status(201).json({
    success: true,
    message: 'Research project created successfully',
    data: project,
  });
});

/**
 * PUT /api/projects/:id
 */
const updateProject = asyncHandler(async (req, res) => {
  const project = await ResearchProject.findById(req.params.id);
  if (!project) throw new ApiError(404, 'Research project not found');

  const { title, description, supervisor, status, progressPercentage, expectedEndDate, note } = req.body;

  if (title) project.title = title;
  if (description) project.description = description;
  if (supervisor) project.supervisor = supervisor;
  if (expectedEndDate) project.expectedEndDate = expectedEndDate;
  if (progressPercentage !== undefined) project.progressPercentage = progressPercentage;

  if (status && status !== project.status) {
    project.status = status;
    if (status === 'Completed') {
      project.actualEndDate = new Date();
      project.progressPercentage = 100;
      await Student.findByIdAndUpdate(project.student, { researchStatus: 'Completed' });
    }
    project.history.push({
      status,
      note: note || `Status updated to ${status}`,
      updatedBy: req.user._id,
    });
  }

  await project.save();

  res.status(200).json({
    success: true,
    message: 'Research project updated',
    data: project,
  });
});

/**
 * POST /api/projects/:id/milestones
 */
const addMilestone = asyncHandler(async (req, res) => {
  const project = await ResearchProject.findById(req.params.id);
  if (!project) throw new ApiError(404, 'Project not found');

  const count = await ResearchMilestone.countDocuments({ project: project._id });
  const milestone = await ResearchMilestone.create({
    project: project._id,
    title: req.body.title,
    description: req.body.description || '',
    dueDate: req.body.dueDate,
    status: req.body.status || 'Pending',
    order: req.body.order || count + 1,
  });

  res.status(201).json({
    success: true,
    message: 'Milestone added',
    data: milestone,
  });
});

/**
 * PUT /api/projects/:id/milestones/:milestoneId
 */
const updateMilestone = asyncHandler(async (req, res) => {
  const milestone = await ResearchMilestone.findOne({
    _id: req.params.milestoneId,
    project: req.params.id,
  });
  if (!milestone) throw new ApiError(404, 'Milestone not found');

  const { title, description, dueDate, status } = req.body;
  if (title) milestone.title = title;
  if (description !== undefined) milestone.description = description;
  if (dueDate) milestone.dueDate = dueDate;
  if (status) {
    milestone.status = status;
    if (status === 'Completed' && !milestone.completedAt) {
      milestone.completedAt = new Date();
    }
  }

  await milestone.save();

  // Recalculate project progress percentage from milestones
  const allMilestones = await ResearchMilestone.find({ project: req.params.id });
  if (allMilestones.length > 0) {
    const completed = allMilestones.filter((m) => m.status === 'Completed').length;
    const pct = Math.round((completed / allMilestones.length) * 100);
    await ResearchProject.findByIdAndUpdate(req.params.id, { progressPercentage: pct });
  }

  res.status(200).json({
    success: true,
    message: 'Milestone updated',
    data: milestone,
  });
});

/**
 * DELETE /api/projects/:id/milestones/:milestoneId
 */
const deleteMilestone = asyncHandler(async (req, res) => {
  const milestone = await ResearchMilestone.findOneAndDelete({
    _id: req.params.milestoneId,
    project: req.params.id,
  });
  if (!milestone) throw new ApiError(404, 'Milestone not found');

  res.status(200).json({ success: true, message: 'Milestone deleted' });
});

module.exports = {
  getProjects,
  getProjectById,
  createProject,
  updateProject,
  addMilestone,
  updateMilestone,
  deleteMilestone,
};
