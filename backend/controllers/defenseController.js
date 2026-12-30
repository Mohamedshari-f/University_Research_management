const DefenseSchedule = require('../models/DefenseSchedule');
const ResearchProject = require('../models/ResearchProject');
const ThesisSubmission = require('../models/ThesisSubmission');
const Student = require('../models/Student');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { parsePagination, paginatedResponse } = require('../utils/pagination');
const { createNotification } = require('../services/notificationService');
const { logActivity } = require('../services/activityService');

/**
 * GET /api/defenses
 */
const getDefenses = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, 'defenseDate');
  const filter = {};

  if (req.user.role === 'student') {
    if (!req.studentProfile) return paginatedResponse(res, { data: [], total: 0, page, limit });
    filter.student = req.studentProfile._id;
  } else if (req.user.role === 'supervisor') {
    if (!req.supervisorProfile) return paginatedResponse(res, { data: [], total: 0, page, limit });
    const projects = await ResearchProject.find({ supervisor: req.supervisorProfile._id }).select('_id');
    filter.project = { $in: projects.map((p) => p._id) };
  } else if (req.user.role === 'examiner') {
    filter['panelMembers.user'] = req.user._id;
  }

  if (req.query.status) filter.status = req.query.status;
  if (req.query.outcome) filter.outcome = req.query.outcome;

  const [defenses, total] = await Promise.all([
    DefenseSchedule.find(filter)
      .populate({
        path: 'project',
        select: 'title status supervisor',
        populate: { path: 'supervisor', populate: { path: 'user', select: 'firstName lastName' } },
      })
      .populate({ path: 'student', populate: { path: 'user', select: 'firstName lastName email' } })
      .populate('thesis', 'title version status')
      .populate('panelMembers.user', 'firstName lastName email role')
      .sort('defenseDate')
      .skip(skip)
      .limit(limit),
    DefenseSchedule.countDocuments(filter),
  ]);

  return paginatedResponse(res, { data: defenses, total, page, limit });
});

/**
 * POST /api/defenses
 */
const scheduleDefense = asyncHandler(async (req, res) => {
  const { projectId, thesisId, defenseDate, startTime, endTime, venue, mode, panelMembers } = req.body;

  const project = await ResearchProject.findById(projectId)
    .populate({ path: 'student', populate: { path: 'user', select: 'firstName lastName' } })
    .populate({ path: 'supervisor', populate: { path: 'user', select: 'firstName lastName' } });

  if (!project) throw new ApiError(404, 'Research project not found');

  const defense = await DefenseSchedule.create({
    project: project._id,
    student: project.student._id,
    thesis: thesisId || undefined,
    defenseDate,
    startTime,
    endTime: endTime || '',
    venue,
    mode: mode || 'In-Person',
    panelMembers: Array.isArray(panelMembers) ? panelMembers : [],
  });

  project.status = 'Defense Stage';
  project.history.push({
    status: 'Defense Stage',
    note: `Defense scheduled for ${new Date(defenseDate).toDateString()} at ${venue}`,
    updatedBy: req.user._id,
  });
  await project.save();

  await Student.findByIdAndUpdate(project.student._id, { researchStatus: 'Defense Scheduled' });

  const panelUserIds = (panelMembers || []).map((p) => p.user);
  await createNotification({
    recipients: [project.student.user._id, project.supervisor.user._id, ...panelUserIds],
    sender: req.user._id,
    type: 'Defense',
    title: 'Thesis Defense Scheduled',
    message: `Thesis defense for "${project.title}" is scheduled on ${new Date(defenseDate).toLocaleDateString()} at ${startTime} (${venue}).`,
    link: '/defenses',
  });

  await logActivity({
    user: req.user._id,
    action: 'SCHEDULE_DEFENSE',
    resource: 'DefenseSchedule',
    resourceId: defense._id,
    details: `Scheduled defense for "${project.title}" at ${venue}`,
    req,
  });

  res.status(201).json({
    success: true,
    message: 'Defense scheduled successfully',
    data: defense,
  });
});

/**
 * PUT /api/defenses/:id
 * Update defense schedule or record defense outcome.
 */
const updateDefense = asyncHandler(async (req, res) => {
  const defense = await DefenseSchedule.findById(req.params.id).populate({
    path: 'student',
    populate: { path: 'user', select: 'firstName lastName' },
  });
  if (!defense) throw new ApiError(404, 'Defense schedule not found');

  const { defenseDate, startTime, endTime, venue, mode, panelMembers, status, outcome, finalGrade, recommendations, minutes } =
    req.body;

  if (defenseDate) defense.defenseDate = defenseDate;
  if (startTime) defense.startTime = startTime;
  if (endTime !== undefined) defense.endTime = endTime;
  if (venue) defense.venue = venue;
  if (mode) defense.mode = mode;
  if (panelMembers) defense.panelMembers = panelMembers;
  if (status) defense.status = status;
  if (outcome) defense.outcome = outcome;
  if (finalGrade !== undefined) defense.finalGrade = finalGrade;
  if (recommendations !== undefined) defense.recommendations = recommendations;
  if (minutes !== undefined) defense.minutes = minutes;

  await defense.save();

  // If Passed, mark project and student as Completed
  if (outcome === 'Passed' || (status === 'Completed' && outcome === 'Passed with Corrections')) {
    if (outcome === 'Passed') {
      await ResearchProject.findByIdAndUpdate(defense.project, {
        status: 'Completed',
        progressPercentage: 100,
        actualEndDate: new Date(),
        $push: {
          history: {
            status: 'Completed',
            note: `Defense passed${finalGrade ? ` with grade ${finalGrade}` : ''}`,
            updatedBy: req.user._id,
          },
        },
      });
      await Student.findByIdAndUpdate(defense.student._id, { researchStatus: 'Completed' });
      if (defense.thesis) {
        await ThesisSubmission.findByIdAndUpdate(defense.thesis, { status: 'Final Approved' });
      }
    }

    await createNotification({
      recipients: [defense.student.user._id],
      sender: req.user._id,
      type: 'Defense',
      title: `Defense Outcome: ${outcome}`,
      message: `Your thesis defense outcome has been recorded as "${outcome}"${finalGrade ? ` (Grade: ${finalGrade})` : ''}.`,
      link: '/defenses',
    });
  }

  res.status(200).json({
    success: true,
    message: 'Defense record updated successfully',
    data: defense,
  });
});

module.exports = { getDefenses, scheduleDefense, updateDefense };
