const ResearchProposal = require('../models/ResearchProposal');
const ProposalReview = require('../models/ProposalReview');
const Student = require('../models/Student');
const User = require('../models/User');
const Document = require('../models/Document');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { parsePagination, paginatedResponse } = require('../utils/pagination');
const { createNotification } = require('../services/notificationService');
const { logActivity } = require('../services/activityService');

/**
 * GET /api/proposals
 */
const getProposals = asyncHandler(async (req, res) => {
  const { page, limit, skip, sort } = parsePagination(req.query);
  const filter = {};

  if (req.user.role === 'student') {
    if (!req.studentProfile) return paginatedResponse(res, { data: [], total: 0, page, limit });
    filter.student = req.studentProfile._id;
  } else if (req.user.role === 'supervisor') {
    if (!req.supervisorProfile) return paginatedResponse(res, { data: [], total: 0, page, limit });
    const assignedStudents = await Student.find({ assignedSupervisor: req.supervisorProfile._id }).select('_id');
    filter.$or = [
      { student: { $in: assignedStudents.map((s) => s._id) } },
      { assignedReviewers: req.user._id },
    ];
  } else if (req.user.role === 'examiner') {
    filter.assignedReviewers = req.user._id;
  }

  if (req.query.status) filter.status = req.query.status;
  if (req.query.department) filter.department = req.query.department;
  if (req.query.search) {
    const regex = new RegExp(req.query.search.trim(), 'i');
    filter.$and = filter.$and || [];
    filter.$and.push({ $or: [{ title: regex }, { abstract: regex }] });
  }

  const [proposals, total] = await Promise.all([
    ResearchProposal.find(filter)
      .populate({
        path: 'student',
        populate: { path: 'user', select: 'firstName lastName email' },
      })
      .populate('department', 'name code')
      .populate('assignedReviewers', 'firstName lastName email role')
      .populate('documents', 'title originalName fileSize mimeType createdAt')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    ResearchProposal.countDocuments(filter),
  ]);

  return paginatedResponse(res, { data: proposals, total, page, limit });
});

/**
 * GET /api/proposals/:id
 */
const getProposalById = asyncHandler(async (req, res) => {
  const proposal = await ResearchProposal.findById(req.params.id)
    .populate({
      path: 'student',
      populate: [
        { path: 'user', select: 'firstName lastName email phone' },
        { path: 'assignedSupervisor', populate: { path: 'user', select: 'firstName lastName email' } },
      ],
    })
    .populate('department', 'name code faculty')
    .populate('assignedReviewers', 'firstName lastName email role')
    .populate('documents')
    .populate('history.changedBy', 'firstName lastName role');

  if (!proposal) throw new ApiError(404, 'Research proposal not found');

  // Role-based access check
  if (req.user.role === 'student' && proposal.student._id.toString() !== req.studentProfile?._id.toString()) {
    throw new ApiError(403, 'Access denied');
  }

  const reviews = await ProposalReview.find({ proposal: proposal._id })
    .populate('reviewer', 'firstName lastName email role')
    .sort('-createdAt');

  res.status(200).json({
    success: true,
    data: { proposal, reviews },
  });
});

/**
 * POST /api/proposals
 */
const createProposal = asyncHandler(async (req, res) => {
  if (!req.studentProfile) {
    throw new ApiError(403, 'Only registered students can submit research proposals.');
  }

  const {
    title,
    abstract,
    background,
    problemStatement,
    objectives,
    researchQuestions,
    significance,
    scope,
    methodology,
    references,
    submitNow,
  } = req.body;

  const status = submitNow ? 'Submitted' : 'Draft';

  const proposal = await ResearchProposal.create({
    student: req.studentProfile._id,
    department: req.studentProfile.department,
    title,
    abstract,
    background,
    problemStatement,
    objectives: Array.isArray(objectives) ? objectives : [objectives].filter(Boolean),
    researchQuestions: Array.isArray(researchQuestions) ? researchQuestions : [],
    significance,
    scope,
    methodology,
    references: Array.isArray(references) ? references : [],
    status,
    submittedAt: submitNow ? new Date() : undefined,
    history: [
      {
        status,
        changedBy: req.user._id,
        comment: submitNow ? 'Proposal submitted for review' : 'Proposal saved as draft',
      },
    ],
  });

  if (submitNow) {
    await Student.findByIdAndUpdate(req.studentProfile._id, { researchStatus: 'Proposal Stage' });
    const coordinators = await User.find({ role: 'coordinator', isActive: true }).select('_id');
    await createNotification({
      recipients: coordinators.map((c) => c._id),
      sender: req.user._id,
      type: 'Proposal',
      title: 'New Research Proposal Submitted',
      message: `${req.user.firstName} ${req.user.lastName} submitted proposal: "${proposal.title}".`,
      link: `/proposals`,
    });
  }

  await logActivity({
    user: req.user._id,
    action: submitNow ? 'SUBMIT_PROPOSAL' : 'CREATE_PROPOSAL_DRAFT',
    resource: 'ResearchProposal',
    resourceId: proposal._id,
    details: `${status}: ${proposal.title}`,
    req,
  });

  res.status(201).json({
    success: true,
    message: submitNow ? 'Proposal submitted successfully' : 'Proposal draft saved',
    data: proposal,
  });
});

/**
 * PUT /api/proposals/:id
 */
const updateProposal = asyncHandler(async (req, res) => {
  const proposal = await ResearchProposal.findById(req.params.id);
  if (!proposal) throw new ApiError(404, 'Proposal not found');

  if (req.user.role === 'student') {
    if (proposal.student.toString() !== req.studentProfile?._id.toString()) {
      throw new ApiError(403, 'You can only edit your own proposals');
    }
    if (!['Draft', 'Revision Required'].includes(proposal.status)) {
      throw new ApiError(400, `Cannot edit proposal in '${proposal.status}' status.`);
    }
  }

  const fields = [
    'title',
    'abstract',
    'background',
    'problemStatement',
    'objectives',
    'researchQuestions',
    'significance',
    'scope',
    'methodology',
    'references',
  ];

  fields.forEach((f) => {
    if (req.body[f] !== undefined) proposal[f] = req.body[f];
  });

  if (req.body.submitNow) {
    const isResubmit = proposal.status === 'Revision Required';
    proposal.status = 'Submitted';
    proposal.submittedAt = new Date();
    if (isResubmit) proposal.version += 1;
    proposal.history.push({
      status: 'Submitted',
      changedBy: req.user._id,
      comment: isResubmit ? `Resubmitted revised proposal (v${proposal.version})` : 'Submitted for review',
    });

    await Student.findByIdAndUpdate(proposal.student, { researchStatus: 'Proposal Stage' });

    const coordinators = await User.find({ role: 'coordinator', isActive: true }).select('_id');
    await createNotification({
      recipients: coordinators.map((c) => c._id),
      sender: req.user._id,
      type: 'Proposal',
      title: isResubmit ? 'Revised Proposal Resubmitted' : 'Proposal Submitted',
      message: `${req.user.firstName} ${req.user.lastName} ${isResubmit ? 'resubmitted' : 'submitted'} "${proposal.title}".`,
      link: '/proposals',
    });
  }

  await proposal.save();

  res.status(200).json({
    success: true,
    message: req.body.submitNow ? 'Proposal submitted successfully' : 'Proposal updated',
    data: proposal,
  });
});

/**
 * POST /api/proposals/:id/upload
 */
const uploadProposalDocument = asyncHandler(async (req, res) => {
  const proposal = await ResearchProposal.findById(req.params.id);
  if (!proposal) throw new ApiError(404, 'Proposal not found');

  if (
    req.user.role === 'student' &&
    proposal.student.toString() !== req.studentProfile?._id.toString()
  ) {
    throw new ApiError(403, 'Access denied');
  }

  if (!req.file) throw new ApiError(400, 'Please attach a PDF or DOCX file.');

  const doc = await Document.create({
    title: req.body.title || `${proposal.title} - Supporting Document`,
    originalName: req.file.originalname,
    fileName: req.file.filename,
    filePath: req.file.path,
    mimeType: req.file.mimetype,
    fileSize: req.file.size,
    category: 'Proposal',
    uploadedBy: req.user._id,
    relatedModel: 'ResearchProposal',
    relatedId: proposal._id,
    version: proposal.version,
  });

  proposal.documents.push(doc._id);
  await proposal.save();

  res.status(201).json({
    success: true,
    message: 'Document uploaded and attached to proposal',
    data: doc,
  });
});

/**
 * POST /api/proposals/:id/assign-reviewers
 */
const assignReviewers = asyncHandler(async (req, res) => {
  const { reviewerIds } = req.body;
  if (!Array.isArray(reviewerIds) || reviewerIds.length === 0) {
    throw new ApiError(400, 'Please select at least one reviewer.');
  }

  const proposal = await ResearchProposal.findById(req.params.id);
  if (!proposal) throw new ApiError(404, 'Proposal not found');

  proposal.assignedReviewers = reviewerIds;
  if (proposal.status === 'Submitted') {
    proposal.status = 'Under Review';
    proposal.history.push({
      status: 'Under Review',
      changedBy: req.user._id,
      comment: `Assigned ${reviewerIds.length} reviewer(s)`,
    });
  }
  await proposal.save();

  // Create pending ProposalReview records if not existing
  await Promise.all(
    reviewerIds.map((reviewerId) =>
      ProposalReview.findOneAndUpdate(
        { proposal: proposal._id, reviewer: reviewerId },
        { proposal: proposal._id, reviewer: reviewerId },
        { upsert: true, new: true }
      )
    )
  );

  await createNotification({
    recipients: reviewerIds,
    sender: req.user._id,
    type: 'Review',
    title: 'Proposal Assigned for Review',
    message: `You have been assigned to review the research proposal "${proposal.title}".`,
    link: '/proposals',
  });

  res.status(200).json({
    success: true,
    message: 'Reviewers assigned successfully',
    data: proposal,
  });
});

/**
 * POST /api/proposals/:id/review
 */
const submitProposalReview = asyncHandler(async (req, res) => {
  const { decision, score, comments, strengths, weaknesses, recommendations, finalizeStatus } = req.body;
  const proposal = await ResearchProposal.findById(req.params.id).populate({
    path: 'student',
    populate: { path: 'user', select: 'firstName lastName' },
  });
  if (!proposal) throw new ApiError(404, 'Proposal not found');

  const review = await ProposalReview.findOneAndUpdate(
    { proposal: proposal._id, reviewer: req.user._id },
    {
      proposal: proposal._id,
      reviewer: req.user._id,
      decision,
      score,
      comments,
      strengths,
      weaknesses,
      recommendations,
      reviewedAt: new Date(),
    },
    { upsert: true, new: true, runValidators: true }
  );

  // Coordinator/Admin can directly finalize proposal status, or supervisor/reviewer feedback updates status
  const newStatus =
    finalizeStatus ||
    (['coordinator', 'admin'].includes(req.user.role) && decision !== 'Pending' ? decision : null);

  if (newStatus && ['Under Review', 'Revision Required', 'Approved', 'Rejected'].includes(newStatus)) {
    proposal.status = newStatus;
    if (newStatus === 'Approved') {
      proposal.approvedAt = new Date();
      await Student.findByIdAndUpdate(proposal.student._id, { researchStatus: 'In Progress' });
    }
    proposal.history.push({
      status: newStatus,
      changedBy: req.user._id,
      comment: comments || `Decision recorded: ${newStatus}`,
    });
    await proposal.save();

    await createNotification({
      recipients: [proposal.student.user._id],
      sender: req.user._id,
      type: 'Proposal',
      title: `Proposal ${newStatus}`,
      message: `Your proposal "${proposal.title}" has been marked as ${newStatus}.`,
      link: '/proposals',
    });
  } else {
    // Notify student of new reviewer feedback
    await createNotification({
      recipients: [proposal.student.user._id],
      sender: req.user._id,
      type: 'Review',
      title: 'New Proposal Review Feedback',
      message: `A reviewer submitted feedback on your proposal "${proposal.title}".`,
      link: '/proposals',
    });
  }

  await logActivity({
    user: req.user._id,
    action: 'REVIEW_PROPOSAL',
    resource: 'ProposalReview',
    resourceId: review._id,
    details: `Reviewed proposal "${proposal.title}" with decision: ${decision}`,
    req,
  });

  res.status(200).json({
    success: true,
    message: 'Proposal review submitted successfully',
    data: { review, proposalStatus: proposal.status },
  });
});

module.exports = {
  getProposals,
  getProposalById,
  createProposal,
  updateProposal,
  uploadProposalDocument,
  assignReviewers,
  submitProposalReview,
};
