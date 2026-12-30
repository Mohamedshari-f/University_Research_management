const ThesisSubmission = require('../models/ThesisSubmission');
const ThesisReview = require('../models/ThesisReview');
const Evaluation = require('../models/Evaluation');
const ResearchProject = require('../models/ResearchProject');
const Student = require('../models/Student');
const Document = require('../models/Document');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { parsePagination, paginatedResponse } = require('../utils/pagination');
const { createNotification } = require('../services/notificationService');
const { logActivity } = require('../services/activityService');

/**
 * GET /api/theses
 */
const getThesisSubmissions = asyncHandler(async (req, res) => {
  const { page, limit, skip, sort } = parsePagination(req.query);
  const filter = {};

  if (req.user.role === 'student') {
    if (!req.studentProfile) return paginatedResponse(res, { data: [], total: 0, page, limit });
    filter.student = req.studentProfile._id;
  } else if (req.user.role === 'supervisor') {
    if (!req.supervisorProfile) return paginatedResponse(res, { data: [], total: 0, page, limit });
    const projects = await ResearchProject.find({ supervisor: req.supervisorProfile._id }).select('_id');
    filter.project = { $in: projects.map((p) => p._id) };
  } else if (req.user.role === 'examiner') {
    filter.assignedExaminers = req.user._id;
  }

  if (req.query.submissionType) filter.submissionType = req.query.submissionType;
  if (req.query.status) filter.status = req.query.status;
  if (req.query.project) filter.project = req.query.project;

  const [submissions, total] = await Promise.all([
    ThesisSubmission.find(filter)
      .populate('project', 'title status')
      .populate({ path: 'student', populate: { path: 'user', select: 'firstName lastName email' } })
      .populate('document', 'title originalName fileSize mimeType createdAt')
      .populate('assignedExaminers', 'firstName lastName email')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    ThesisSubmission.countDocuments(filter),
  ]);

  return paginatedResponse(res, { data: submissions, total, page, limit });
});

/**
 * GET /api/theses/:id
 */
const getThesisById = asyncHandler(async (req, res) => {
  const submission = await ThesisSubmission.findById(req.params.id)
    .populate({
      path: 'project',
      populate: { path: 'supervisor', populate: { path: 'user', select: 'firstName lastName email' } },
    })
    .populate({ path: 'student', populate: { path: 'user', select: 'firstName lastName email' } })
    .populate('document')
    .populate('assignedExaminers', 'firstName lastName email');

  if (!submission) throw new ApiError(404, 'Thesis submission not found');

  const [reviews, evaluations] = await Promise.all([
    ThesisReview.find({ thesis: submission._id }).populate('reviewer', 'firstName lastName role').sort('-createdAt'),
    Evaluation.find({ thesis: submission._id }).populate('examiner', 'firstName lastName email').sort('-evaluatedAt'),
  ]);

  res.status(200).json({
    success: true,
    data: { submission, reviews, evaluations },
  });
});

/**
 * POST /api/theses
 * Multipart upload for thesis chapter or final thesis.
 */
const createThesisSubmission = asyncHandler(async (req, res) => {
  if (!req.studentProfile) {
    throw new ApiError(403, 'Only students can submit thesis documents.');
  }
  if (!req.file) {
    throw new ApiError(400, 'Please upload a PDF or DOCX thesis document.');
  }

  const { projectId, submissionType, chapterNumber, title, abstract } = req.body;
  const project = await ResearchProject.findById(projectId).populate({
    path: 'supervisor',
    populate: { path: 'user', select: 'firstName lastName' },
  });
  if (!project) throw new ApiError(404, 'Research project not found');
  if (project.student.toString() !== req.studentProfile._id.toString()) {
    throw new ApiError(403, 'You can only submit documents for your own project.');
  }

  const existingCount = await ThesisSubmission.countDocuments({
    project: project._id,
    submissionType,
    ...(chapterNumber ? { chapterNumber: Number(chapterNumber) } : {}),
  });

  const doc = await Document.create({
    title: title || `${submissionType} v${existingCount + 1}`,
    originalName: req.file.originalname,
    fileName: req.file.filename,
    filePath: req.file.path,
    mimeType: req.file.mimetype,
    fileSize: req.file.size,
    category: submissionType === 'Chapter' ? 'Thesis Chapter' : 'Final Thesis',
    uploadedBy: req.user._id,
    relatedModel: 'ThesisSubmission',
    version: existingCount + 1,
  });

  const submission = await ThesisSubmission.create({
    project: project._id,
    student: req.studentProfile._id,
    submissionType,
    chapterNumber: submissionType === 'Chapter' ? Number(chapterNumber) || 1 : undefined,
    title,
    abstract: abstract || '',
    version: existingCount + 1,
    document: doc._id,
    status: 'Submitted',
  });

  doc.relatedId = submission._id;
  await doc.save();

  if (submissionType === 'Final Thesis' || submissionType === 'Revised Final') {
    await Student.findByIdAndUpdate(req.studentProfile._id, { researchStatus: 'Thesis Submitted' });
    project.status = 'Thesis Review';
    await project.save();
  }

  const coordinators = await User.find({ role: 'coordinator', isActive: true }).select('_id');
  await createNotification({
    recipients: [project.supervisor.user._id, ...coordinators.map((c) => c._id)],
    sender: req.user._id,
    type: 'Thesis',
    title: `New ${submissionType} Uploaded`,
    message: `${req.user.firstName} ${req.user.lastName} uploaded "${submission.title}" (v${submission.version}).`,
    link: '/thesis',
  });

  await logActivity({
    user: req.user._id,
    action: 'SUBMIT_THESIS',
    resource: 'ThesisSubmission',
    resourceId: submission._id,
    details: `Uploaded ${submissionType}: ${submission.title} (v${submission.version})`,
    req,
  });

  res.status(201).json({
    success: true,
    message: 'Thesis submission uploaded successfully',
    data: submission,
  });
});

/**
 * POST /api/theses/:id/review
 * Supervisor or Coordinator reviews a chapter or thesis submission.
 */
const reviewThesisSubmission = asyncHandler(async (req, res) => {
  const { decision, comments, correctionsList, updateStatus } = req.body;
  const submission = await ThesisSubmission.findById(req.params.id).populate({
    path: 'student',
    populate: { path: 'user', select: 'firstName lastName' },
  });
  if (!submission) throw new ApiError(404, 'Thesis submission not found');

  const review = await ThesisReview.create({
    thesis: submission._id,
    reviewer: req.user._id,
    reviewerRole: req.user.role === 'supervisor' ? 'supervisor' : req.user.role === 'examiner' ? 'examiner' : 'coordinator',
    decision,
    comments,
    correctionsList: Array.isArray(correctionsList)
      ? correctionsList
      : typeof correctionsList === 'string'
      ? correctionsList.split('\n').map((s) => s.trim()).filter(Boolean)
      : [],
    reviewedAt: new Date(),
  });

  if (updateStatus) {
    submission.status = updateStatus;
  } else if (decision === 'Approved' && req.user.role === 'supervisor') {
    submission.status = 'Supervisor Approved';
  } else if (decision === 'Corrections Required') {
    submission.status = 'Corrections Required';
    submission.correctionNotes = comments;
  }

  if (req.user.role === 'supervisor' && comments) {
    submission.supervisorComments = comments;
  }

  await submission.save();

  await createNotification({
    recipients: [submission.student.user._id],
    sender: req.user._id,
    type: 'Thesis',
    title: 'Thesis Submission Reviewed',
    message: `Your submission "${submission.title}" received review feedback (${submission.status}).`,
    link: '/thesis',
  });

  res.status(200).json({
    success: true,
    message: 'Thesis review recorded',
    data: { review, submission },
  });
});

/**
 * POST /api/theses/:id/assign-examiners
 */
const assignExaminers = asyncHandler(async (req, res) => {
  const { examinerIds } = req.body;
  if (!Array.isArray(examinerIds) || examinerIds.length === 0) {
    throw new ApiError(400, 'Please select at least one examiner.');
  }

  const submission = await ThesisSubmission.findById(req.params.id);
  if (!submission) throw new ApiError(404, 'Thesis submission not found');

  submission.assignedExaminers = examinerIds;
  if (['Submitted', 'Supervisor Approved'].includes(submission.status)) {
    submission.status = 'Under Review';
  }
  await submission.save();

  await createNotification({
    recipients: examinerIds,
    sender: req.user._id,
    type: 'Evaluation',
    title: 'Thesis Assigned for Examination',
    message: `You have been assigned to examine "${submission.title}".`,
    link: '/evaluations',
  });

  res.status(200).json({
    success: true,
    message: 'Examiners assigned successfully',
    data: submission,
  });
});

/**
 * POST /api/theses/:id/evaluate
 */
const submitEvaluation = asyncHandler(async (req, res) => {
  const { criteriaScores, decision, feedback } = req.body;
  const submission = await ThesisSubmission.findById(req.params.id).populate({
    path: 'student',
    populate: { path: 'user', select: 'firstName lastName' },
  });
  if (!submission) throw new ApiError(404, 'Thesis submission not found');

  const scores = criteriaScores || {};
  const totalMarks =
    Number(scores.originality || 0) +
    Number(scores.methodology || 0) +
    Number(scores.literatureReview || 0) +
    Number(scores.analysis || 0) +
    Number(scores.presentation || 0);

  let grade = 'F';
  if (totalMarks >= 90) grade = 'A+';
  else if (totalMarks >= 80) grade = 'A';
  else if (totalMarks >= 75) grade = 'B+';
  else if (totalMarks >= 70) grade = 'B';
  else if (totalMarks >= 60) grade = 'C+';
  else if (totalMarks >= 50) grade = 'C';

  const evaluation = await Evaluation.findOneAndUpdate(
    { thesis: submission._id, examiner: req.user._id },
    {
      thesis: submission._id,
      project: submission.project,
      examiner: req.user._id,
      criteriaScores: scores,
      totalMarks,
      grade,
      decision,
      feedback,
      evaluatedAt: new Date(),
    },
    { upsert: true, new: true, runValidators: true }
  );

  if (decision === 'Pass') {
    submission.status = 'Examiner Approved';
  } else if (decision === 'Pass with Minor Corrections' || decision === 'Pass with Major Corrections') {
    submission.status = 'Corrections Required';
    submission.correctionNotes = feedback;
  }
  await submission.save();

  await createNotification({
    recipients: [submission.student.user._id],
    sender: req.user._id,
    type: 'Evaluation',
    title: 'Thesis Evaluation Submitted',
    message: `Examiner evaluation for "${submission.title}" is complete: ${decision} (${totalMarks}/100, Grade ${grade}).`,
    link: '/evaluations',
  });

  await logActivity({
    user: req.user._id,
    action: 'EVALUATE_THESIS',
    resource: 'Evaluation',
    resourceId: evaluation._id,
    details: `Evaluated "${submission.title}" - ${totalMarks}/100 (${decision})`,
    req,
  });

  res.status(200).json({
    success: true,
    message: 'Thesis evaluation submitted successfully',
    data: evaluation,
  });
});

/**
 * GET /api/evaluations
 */
const getEvaluations = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === 'examiner') {
    filter.examiner = req.user._id;
  } else if (req.user.role === 'student' && req.studentProfile) {
    const subs = await ThesisSubmission.find({ student: req.studentProfile._id }).select('_id');
    filter.thesis = { $in: subs.map((s) => s._id) };
  }

  const evaluations = await Evaluation.find(filter)
    .populate('thesis', 'title submissionType status version')
    .populate('project', 'title')
    .populate('examiner', 'firstName lastName email')
    .sort('-evaluatedAt');

  res.status(200).json({ success: true, data: evaluations });
});

module.exports = {
  getThesisSubmissions,
  getThesisById,
  createThesisSubmission,
  reviewThesisSubmission,
  assignExaminers,
  submitEvaluation,
  getEvaluations,
};
