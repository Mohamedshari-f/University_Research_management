const Student = require('../models/Student');
const Supervisor = require('../models/Supervisor');
const ResearchProposal = require('../models/ResearchProposal');
const ResearchProject = require('../models/ResearchProject');
const ProgressReport = require('../models/ProgressReport');
const ThesisSubmission = require('../models/ThesisSubmission');
const Department = require('../models/Department');
const asyncHandler = require('../utils/asyncHandler');

/**
 * GET /api/reports/overview
 * Generates filterable institutional or supervisor-scoped reports.
 */
const getReports = asyncHandler(async (req, res) => {
  const { reportType = 'students', department, status } = req.query;
  const filter = {};
  if (department) filter.department = department;

  if (req.user.role === 'supervisor' && req.supervisorProfile) {
    if (reportType === 'students') filter.assignedSupervisor = req.supervisorProfile._id;
    if (reportType === 'projects') filter.supervisor = req.supervisorProfile._id;
  }

  let rows = [];
  let summary = {};

  switch (reportType) {
    case 'students': {
      if (status) filter.researchStatus = status;
      const students = await Student.find(filter)
        .populate('user', 'firstName lastName email isActive')
        .populate('department', 'name code')
        .populate({ path: 'assignedSupervisor', populate: { path: 'user', select: 'firstName lastName' } })
        .sort('-createdAt');
      rows = students.map((s) => ({
        studentId: s.studentId,
        name: `${s.user?.firstName || ''} ${s.user?.lastName || ''}`.trim(),
        email: s.user?.email || '',
        department: s.department?.name || '',
        program: s.program,
        academicYear: s.academicYear,
        researchStatus: s.researchStatus,
        supervisor: s.assignedSupervisor
          ? `${s.assignedSupervisor.title} ${s.assignedSupervisor.user?.firstName || ''} ${s.assignedSupervisor.user?.lastName || ''}`.trim()
          : 'Unassigned',
      }));
      summary = { total: rows.length };
      break;
    }

    case 'supervisors': {
      const supervisors = await Supervisor.find(filter)
        .populate('user', 'firstName lastName email isActive')
        .populate('department', 'name code');
      rows = await Promise.all(
        supervisors.map(async (sup) => {
          const studentCount = await Student.countDocuments({ assignedSupervisor: sup._id });
          const activeProjects = await ResearchProject.countDocuments({
            supervisor: sup._id,
            status: { $ne: 'Completed' },
          });
          return {
            staffId: sup.staffId,
            name: `${sup.title} ${sup.user?.firstName || ''} ${sup.user?.lastName || ''}`.trim(),
            email: sup.user?.email || '',
            department: sup.department?.name || '',
            specialization: sup.specialization,
            assignedStudents: studentCount,
            maxCapacity: sup.maxStudents,
            activeProjects,
          };
        })
      );
      summary = { total: rows.length };
      break;
    }

    case 'proposals': {
      if (status) filter.status = status;
      const proposals = await ResearchProposal.find(filter)
        .populate({ path: 'student', populate: { path: 'user', select: 'firstName lastName' } })
        .populate('department', 'name code')
        .sort('-createdAt');
      rows = proposals.map((p) => ({
        title: p.title,
        student: `${p.student?.user?.firstName || ''} ${p.student?.user?.lastName || ''}`.trim(),
        studentId: p.student?.studentId || '',
        department: p.department?.name || '',
        status: p.status,
        version: `v${p.version}`,
        submittedAt: p.submittedAt ? new Date(p.submittedAt).toLocaleDateString() : 'Draft',
      }));
      summary = {
        total: rows.length,
        approved: proposals.filter((p) => p.status === 'Approved').length,
        rejected: proposals.filter((p) => p.status === 'Rejected').length,
      };
      break;
    }

    case 'projects': {
      if (status) filter.status = status;
      const projects = await ResearchProject.find(filter)
        .populate({ path: 'student', populate: { path: 'user', select: 'firstName lastName' } })
        .populate({ path: 'supervisor', populate: { path: 'user', select: 'firstName lastName' } })
        .populate('department', 'name code')
        .sort('-createdAt');
      rows = projects.map((pr) => ({
        title: pr.title,
        student: `${pr.student?.user?.firstName || ''} ${pr.student?.user?.lastName || ''}`.trim(),
        supervisor: `${pr.supervisor?.user?.firstName || ''} ${pr.supervisor?.user?.lastName || ''}`.trim(),
        department: pr.department?.name || '',
        status: pr.status,
        progress: `${pr.progressPercentage}%`,
        expectedEndDate: new Date(pr.expectedEndDate).toLocaleDateString(),
      }));
      summary = {
        total: rows.length,
        completed: projects.filter((p) => p.status === 'Completed').length,
      };
      break;
    }

    case 'progress': {
      const reports = await ProgressReport.find()
        .populate('project', 'title')
        .populate({ path: 'student', populate: { path: 'user', select: 'firstName lastName' } })
        .sort('-createdAt');
      rows = reports.map((r) => ({
        project: r.project?.title || '',
        student: `${r.student?.user?.firstName || ''} ${r.student?.user?.lastName || ''}`.trim(),
        period: r.periodLabel,
        type: r.reportType,
        completion: `${r.completionPercentage}%`,
        status: r.status,
      }));
      summary = { total: rows.length };
      break;
    }

    case 'theses': {
      const theses = await ThesisSubmission.find()
        .populate('project', 'title')
        .populate({ path: 'student', populate: { path: 'user', select: 'firstName lastName' } })
        .sort('-submittedAt');
      rows = theses.map((t) => ({
        title: t.title,
        type: t.submissionType,
        student: `${t.student?.user?.firstName || ''} ${t.student?.user?.lastName || ''}`.trim(),
        project: t.project?.title || '',
        version: `v${t.version}`,
        status: t.status,
        submittedAt: new Date(t.submittedAt).toLocaleDateString(),
      }));
      summary = { total: rows.length };
      break;
    }

    case 'departments': {
      const departments = await Department.find().sort('name');
      rows = await Promise.all(
        departments.map(async (d) => {
          const [students, supervisors, proposals, projects, completed] = await Promise.all([
            Student.countDocuments({ department: d._id }),
            Supervisor.countDocuments({ department: d._id }),
            ResearchProposal.countDocuments({ department: d._id }),
            ResearchProject.countDocuments({ department: d._id }),
            ResearchProject.countDocuments({ department: d._id, status: 'Completed' }),
          ]);
          return {
            code: d.code,
            department: d.name,
            faculty: d.faculty,
            students,
            supervisors,
            proposals,
            projects,
            completed,
          };
        })
      );
      summary = { total: rows.length };
      break;
    }

    default:
      rows = [];
  }

  res.status(200).json({
    success: true,
    data: { reportType, summary, rows },
  });
});

module.exports = { getReports };
