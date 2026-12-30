const Student = require('../models/Student');
const Supervisor = require('../models/Supervisor');
const ResearchProposal = require('../models/ResearchProposal');
const ResearchProject = require('../models/ResearchProject');
const ThesisSubmission = require('../models/ThesisSubmission');
const DefenseSchedule = require('../models/DefenseSchedule');
const Notification = require('../models/Notification');
const ActivityLog = require('../models/ActivityLog');
const Department = require('../models/Department');
const asyncHandler = require('../utils/asyncHandler');

/**
 * GET /api/dashboard/summary
 * Returns role-appropriate KPI metrics, chart datasets, upcoming defenses, and recent activities.
 */
const getDashboardSummary = asyncHandler(async (req, res) => {
  const role = req.user.role;
  const now = new Date();

  const proposalFilter = {};
  const projectFilter = {};
  const thesisFilter = {};
  const defenseFilter = { defenseDate: { $gte: now }, status: 'Scheduled' };

  if (role === 'student' && req.studentProfile) {
    proposalFilter.student = req.studentProfile._id;
    projectFilter.student = req.studentProfile._id;
    thesisFilter.student = req.studentProfile._id;
    defenseFilter.student = req.studentProfile._id;
  } else if (role === 'supervisor' && req.supervisorProfile) {
    const assignedStudents = await Student.find({ assignedSupervisor: req.supervisorProfile._id }).select('_id');
    const studentIds = assignedStudents.map((s) => s._id);
    proposalFilter.$or = [{ student: { $in: studentIds } }, { assignedReviewers: req.user._id }];
    projectFilter.supervisor = req.supervisorProfile._id;
    const supProjects = await ResearchProject.find({ supervisor: req.supervisorProfile._id }).select('_id');
    const projIds = supProjects.map((p) => p._id);
    thesisFilter.project = { $in: projIds };
    defenseFilter.project = { $in: projIds };
  } else if (role === 'examiner') {
    proposalFilter.assignedReviewers = req.user._id;
    thesisFilter.assignedExaminers = req.user._id;
    defenseFilter['panelMembers.user'] = req.user._id;
  }

  const [
    totalStudents,
    totalSupervisors,
    totalProposals,
    pendingProposals,
    approvedProposals,
    rejectedProposals,
    activeProjects,
    completedTheses,
    pendingThesisReviews,
    upcomingDefenses,
    recentNotifications,
    unreadNotifications,
  ] = await Promise.all([
    role === 'supervisor' && req.supervisorProfile
      ? Student.countDocuments({ assignedSupervisor: req.supervisorProfile._id })
      : Student.countDocuments(),
    Supervisor.countDocuments(),
    ResearchProposal.countDocuments(proposalFilter),
    ResearchProposal.countDocuments({
      ...proposalFilter,
      status: { $in: ['Submitted', 'Under Review', 'Revision Required'] },
    }),
    ResearchProposal.countDocuments({ ...proposalFilter, status: 'Approved' }),
    ResearchProposal.countDocuments({ ...proposalFilter, status: 'Rejected' }),
    ResearchProject.countDocuments({ ...projectFilter, status: { $ne: 'Completed' } }),
    ResearchProject.countDocuments({ ...projectFilter, status: 'Completed' }),
    ThesisSubmission.countDocuments({
      ...thesisFilter,
      status: { $in: ['Submitted', 'Under Review'] },
    }),
    DefenseSchedule.find(defenseFilter)
      .populate({ path: 'student', populate: { path: 'user', select: 'firstName lastName' } })
      .populate('project', 'title')
      .sort('defenseDate')
      .limit(5),
    Notification.find({ recipient: req.user._id }).sort('-createdAt').limit(6),
    Notification.countDocuments({ recipient: req.user._id, isRead: false }),
  ]);

  // Proposal status distribution chart
  const proposalStatusAgg = await ResearchProposal.aggregate([
    { $match: proposalFilter },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);
  const proposalChart = proposalStatusAgg.map((item) => ({
    name: item._id,
    value: item.count,
  }));

  // Department research projects chart (Admin/Coordinator)
  let departmentChart = [];
  if (['admin', 'coordinator'].includes(role)) {
    const depts = await Department.find().select('name code');
    const projAgg = await ResearchProject.aggregate([
      { $group: { _id: '$department', total: { $sum: 1 } } },
    ]);
    const propAgg = await ResearchProposal.aggregate([
      { $group: { _id: '$department', total: { $sum: 1 } } },
    ]);
    departmentChart = depts.map((d) => ({
      department: d.code,
      fullName: d.name,
      projects: projAgg.find((p) => p._id?.toString() === d._id.toString())?.total || 0,
      proposals: propAgg.find((p) => p._id?.toString() === d._id.toString())?.total || 0,
    }));
  }

  // Recent activities
  const activityFilter = ['admin', 'coordinator'].includes(role) ? {} : { user: req.user._id };
  const recentActivities = await ActivityLog.find(activityFilter)
    .populate('user', 'firstName lastName role')
    .sort('-createdAt')
    .limit(8);

  res.status(200).json({
    success: true,
    data: {
      metrics: {
        totalStudents,
        totalSupervisors,
        totalProposals,
        pendingProposals,
        approvedProposals,
        rejectedProposals,
        activeProjects,
        completedTheses,
        pendingThesisReviews,
        upcomingDefensesCount: upcomingDefenses.length,
        unreadNotifications,
      },
      charts: {
        proposalChart,
        departmentChart,
      },
      upcomingDefenses,
      recentActivities,
      recentNotifications,
    },
  });
});

module.exports = { getDashboardSummary };
