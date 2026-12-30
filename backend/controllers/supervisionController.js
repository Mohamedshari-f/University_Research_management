const ProgressReport = require('../models/ProgressReport');
const SupervisionMeeting = require('../models/SupervisionMeeting');
const ResearchProject = require('../models/ResearchProject');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { parsePagination, paginatedResponse } = require('../utils/pagination');
const { createNotification } = require('../services/notificationService');

/**
 * GET /api/supervision/progress-reports
 */
const getProgressReports = asyncHandler(async (req, res) => {
  const { page, limit, skip, sort } = parsePagination(req.query);
  const filter = {};

  if (req.user.role === 'student') {
    if (!req.studentProfile) return paginatedResponse(res, { data: [], total: 0, page, limit });
    filter.student = req.studentProfile._id;
  } else if (req.user.role === 'supervisor') {
    if (!req.supervisorProfile) return paginatedResponse(res, { data: [], total: 0, page, limit });
    filter.supervisor = req.supervisorProfile._id;
  }

  if (req.query.project) filter.project = req.query.project;
  if (req.query.status) filter.status = req.query.status;

  const [reports, total] = await Promise.all([
    ProgressReport.find(filter)
      .populate('project', 'title status progressPercentage')
      .populate({ path: 'student', populate: { path: 'user', select: 'firstName lastName email' } })
      .populate({ path: 'supervisor', populate: { path: 'user', select: 'firstName lastName email' } })
      .sort(sort)
      .skip(skip)
      .limit(limit),
    ProgressReport.countDocuments(filter),
  ]);

  return paginatedResponse(res, { data: reports, total, page, limit });
});

/**
 * POST /api/supervision/progress-reports
 */
const createProgressReport = asyncHandler(async (req, res) => {
  if (!req.studentProfile) {
    throw new ApiError(403, 'Only students can submit progress reports.');
  }

  const { projectId, reportType, periodLabel, summary, accomplishments, challenges, nextSteps, completionPercentage } =
    req.body;

  const project = await ResearchProject.findById(projectId).populate({
    path: 'supervisor',
    populate: { path: 'user', select: 'firstName lastName' },
  });
  if (!project) throw new ApiError(404, 'Research project not found');
  if (project.student.toString() !== req.studentProfile._id.toString()) {
    throw new ApiError(403, 'You can only submit progress reports for your own project.');
  }

  const report = await ProgressReport.create({
    project: project._id,
    student: req.studentProfile._id,
    supervisor: project.supervisor._id,
    reportType: reportType || 'Monthly',
    periodLabel,
    summary,
    accomplishments,
    challenges,
    nextSteps,
    completionPercentage: completionPercentage || project.progressPercentage,
  });

  if (completionPercentage !== undefined) {
    project.progressPercentage = Math.min(100, Math.max(0, Number(completionPercentage)));
    await project.save();
  }

  await createNotification({
    recipients: [project.supervisor.user._id],
    sender: req.user._id,
    type: 'Progress',
    title: 'New Progress Report Submitted',
    message: `${req.user.firstName} ${req.user.lastName} submitted a ${report.reportType} progress report (${periodLabel}).`,
    link: '/supervision',
  });

  res.status(201).json({
    success: true,
    message: 'Progress report submitted successfully',
    data: report,
  });
});

/**
 * PUT /api/supervision/progress-reports/:id/review
 */
const reviewProgressReport = asyncHandler(async (req, res) => {
  const report = await ProgressReport.findById(req.params.id).populate({
    path: 'student',
    populate: { path: 'user', select: 'firstName lastName' },
  });
  if (!report) throw new ApiError(404, 'Progress report not found');

  if (
    req.user.role === 'supervisor' &&
    report.supervisor.toString() !== req.supervisorProfile?._id.toString()
  ) {
    throw new ApiError(403, 'You are not the supervisor for this report.');
  }

  const { supervisorFeedback, recommendations, status } = req.body;
  report.supervisorFeedback = supervisorFeedback || report.supervisorFeedback;
  report.recommendations = recommendations || report.recommendations;
  report.status = status || 'Reviewed';
  report.reviewedAt = new Date();
  await report.save();

  await createNotification({
    recipients: [report.student.user._id],
    sender: req.user._id,
    type: 'Progress',
    title: 'Progress Report Reviewed',
    message: `Your supervisor reviewed your progress report (${report.periodLabel}).`,
    link: '/supervision',
  });

  res.status(200).json({
    success: true,
    message: 'Progress report feedback recorded',
    data: report,
  });
});

/**
 * GET /api/supervision/meetings
 */
const getMeetings = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, '-scheduledDate');
  const filter = {};

  if (req.user.role === 'student') {
    if (!req.studentProfile) return paginatedResponse(res, { data: [], total: 0, page, limit });
    filter.student = req.studentProfile._id;
  } else if (req.user.role === 'supervisor') {
    if (!req.supervisorProfile) return paginatedResponse(res, { data: [], total: 0, page, limit });
    filter.supervisor = req.supervisorProfile._id;
  }

  if (req.query.status) filter.status = req.query.status;
  if (req.query.project) filter.project = req.query.project;

  const [meetings, total] = await Promise.all([
    SupervisionMeeting.find(filter)
      .populate('project', 'title')
      .populate({ path: 'student', populate: { path: 'user', select: 'firstName lastName email' } })
      .populate({ path: 'supervisor', populate: { path: 'user', select: 'firstName lastName email' } })
      .sort('-scheduledDate')
      .skip(skip)
      .limit(limit),
    SupervisionMeeting.countDocuments(filter),
  ]);

  return paginatedResponse(res, { data: meetings, total, page, limit });
});

/**
 * POST /api/supervision/meetings
 */
const scheduleMeeting = asyncHandler(async (req, res) => {
  const { projectId, scheduledDate, durationMinutes, mode, locationOrLink, agenda } = req.body;

  const project = await ResearchProject.findById(projectId)
    .populate({ path: 'student', populate: { path: 'user', select: 'firstName lastName' } })
    .populate({ path: 'supervisor', populate: { path: 'user', select: 'firstName lastName' } });

  if (!project) throw new ApiError(404, 'Research project not found');

  const meeting = await SupervisionMeeting.create({
    project: project._id,
    student: project.student._id,
    supervisor: project.supervisor._id,
    scheduledDate,
    durationMinutes: durationMinutes || 45,
    mode: mode || 'In-Person',
    locationOrLink: locationOrLink || '',
    agenda,
    requestedBy: req.user._id,
  });

  const recipientId =
    req.user.role === 'student' ? project.supervisor.user._id : project.student.user._id;

  await createNotification({
    recipients: [recipientId],
    sender: req.user._id,
    type: 'Meeting',
    title: 'Supervision Meeting Scheduled',
    message: `A supervision meeting for "${project.title}" is scheduled on ${new Date(scheduledDate).toLocaleString()}.`,
    link: '/supervision',
  });

  res.status(201).json({
    success: true,
    message: 'Supervision meeting scheduled',
    data: meeting,
  });
});

/**
 * PUT /api/supervision/meetings/:id
 */
const updateMeeting = asyncHandler(async (req, res) => {
  const meeting = await SupervisionMeeting.findById(req.params.id);
  if (!meeting) throw new ApiError(404, 'Meeting not found');

  const { status, notes, actionItems, scheduledDate, locationOrLink } = req.body;
  if (status) meeting.status = status;
  if (notes !== undefined) meeting.notes = notes;
  if (actionItems !== undefined) {
    meeting.actionItems = Array.isArray(actionItems)
      ? actionItems
      : actionItems.split('\n').map((s) => s.trim()).filter(Boolean);
  }
  if (scheduledDate) meeting.scheduledDate = scheduledDate;
  if (locationOrLink !== undefined) meeting.locationOrLink = locationOrLink;

  await meeting.save();

  res.status(200).json({
    success: true,
    message: 'Supervision meeting updated',
    data: meeting,
  });
});

module.exports = {
  getProgressReports,
  createProgressReport,
  reviewProgressReport,
  getMeetings,
  scheduleMeeting,
  updateMeeting,
};
