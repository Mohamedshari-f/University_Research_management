const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Department = require('../models/Department');
const User = require('../models/User');
const Student = require('../models/Student');
const Supervisor = require('../models/Supervisor');
const Examiner = require('../models/Examiner');
const ResearchProposal = require('../models/ResearchProposal');
const ProposalReview = require('../models/ProposalReview');
const SupervisorAssignment = require('../models/SupervisorAssignment');
const ResearchProject = require('../models/ResearchProject');
const ResearchMilestone = require('../models/ResearchMilestone');
const ProgressReport = require('../models/ProgressReport');
const SupervisionMeeting = require('../models/SupervisionMeeting');
const ThesisSubmission = require('../models/ThesisSubmission');
const Evaluation = require('../models/Evaluation');
const DefenseSchedule = require('../models/DefenseSchedule');
const Notification = require('../models/Notification');
const SystemSetting = require('../models/SystemSetting');
const ActivityLog = require('../models/ActivityLog');

const seedDatabase = async () => {
  await connectDB();

  console.log('Clearing existing URTMS collections...');
  await Promise.all([
    Department.deleteMany({}),
    User.deleteMany({}),
    Student.deleteMany({}),
    Supervisor.deleteMany({}),
    Examiner.deleteMany({}),
    ResearchProposal.deleteMany({}),
    ProposalReview.deleteMany({}),
    SupervisorAssignment.deleteMany({}),
    ResearchProject.deleteMany({}),
    ResearchMilestone.deleteMany({}),
    ProgressReport.deleteMany({}),
    SupervisionMeeting.deleteMany({}),
    ThesisSubmission.deleteMany({}),
    Evaluation.deleteMany({}),
    DefenseSchedule.deleteMany({}),
    Notification.deleteMany({}),
    SystemSetting.deleteMany({}),
    ActivityLog.deleteMany({}),
  ]);

  console.log('Seeding departments...');
  const departments = await Department.insertMany([
    {
      name: 'Computer Science & Software Engineering',
      code: 'CSSE',
      faculty: 'Faculty of Computing & Informatics',
      headOfDepartment: 'Prof. Alan Vance',
      description: 'Research in AI, Distributed Systems, Cybersecurity, and Software Architecture.',
      programs: [
        { name: 'MSc Computer Science', degreeLevel: 'Master', durationYears: 2 },
        { name: 'PhD Computer Science', degreeLevel: 'PhD', durationYears: 4 },
      ],
    },
    {
      name: 'Information Systems & Data Science',
      code: 'ISDS',
      faculty: 'Faculty of Computing & Informatics',
      headOfDepartment: 'Dr. Nadia Mansour',
      description: 'Enterprise systems, health informatics, and big data analytics.',
      programs: [
        { name: 'MSc Data Science', degreeLevel: 'Master', durationYears: 2 },
        { name: 'MSc Information Systems', degreeLevel: 'Master', durationYears: 2 },
      ],
    },
    {
      name: 'Electrical & Electronics Engineering',
      code: 'EEE',
      faculty: 'Faculty of Engineering',
      headOfDepartment: 'Prof. Tariq Al-Harbi',
      description: 'Smart grids, embedded systems, and renewable energy.',
      programs: [
        { name: 'MSc Electrical Engineering', degreeLevel: 'Master', durationYears: 2 },
        { name: 'PhD Power Systems', degreeLevel: 'PhD', durationYears: 4 },
      ],
    },
  ]);

  const [csDept, isDept, eeDept] = departments;

  console.log('Seeding users across all 5 roles...');
  const adminUser = await User.create({
    firstName: 'System',
    lastName: 'Administrator',
    email: 'admin@university.edu',
    password: 'Password@123',
    role: 'admin',
    phone: '+1-555-0100',
    department: csDept._id,
  });

  const coordinatorUser = await User.create({
    firstName: 'Dr. Elena',
    lastName: 'Rostova',
    email: 'coordinator@university.edu',
    password: 'Password@123',
    role: 'coordinator',
    phone: '+1-555-0101',
    department: csDept._id,
  });

  const supUser1 = await User.create({
    firstName: 'Marcus',
    lastName: 'Thorne',
    email: 'supervisor@university.edu',
    password: 'Password@123',
    role: 'supervisor',
    phone: '+1-555-0102',
    department: csDept._id,
  });

  const supUser2 = await User.create({
    firstName: 'Nadia',
    lastName: 'Mansour',
    email: 'nadia.mansour@university.edu',
    password: 'Password@123',
    role: 'supervisor',
    phone: '+1-555-0103',
    department: isDept._id,
  });

  const examinerUser = await User.create({
    firstName: 'Prof. Henrik',
    lastName: 'Lindqvist',
    email: 'examiner@university.edu',
    password: 'Password@123',
    role: 'examiner',
    phone: '+1-555-0104',
    department: csDept._id,
  });

  const stuUser1 = await User.create({
    firstName: 'Amina',
    lastName: 'Hassan',
    email: 'student@university.edu',
    password: 'Password@123',
    role: 'student',
    phone: '+1-555-0105',
    department: csDept._id,
  });

  const stuUser2 = await User.create({
    firstName: 'Daniel',
    lastName: 'Okafor',
    email: 'daniel.okafor@university.edu',
    password: 'Password@123',
    role: 'student',
    phone: '+1-555-0106',
    department: isDept._id,
  });

  const stuUser3 = await User.create({
    firstName: 'Sophia',
    lastName: 'Chen',
    email: 'sophia.chen@university.edu',
    password: 'Password@123',
    role: 'student',
    phone: '+1-555-0107',
    department: eeDept._id,
  });

  const sup1 = await Supervisor.create({
    user: supUser1._id,
    staffId: 'SUP-1001',
    department: csDept._id,
    title: 'Prof.',
    qualifications: 'PhD Computer Science, MSc Distributed Systems',
    specialization: 'Artificial Intelligence & Distributed Systems',
    researchInterests: ['Federated Learning', 'Cloud Security', 'Edge AI'],
    maxStudents: 8,
  });

  const sup2 = await Supervisor.create({
    user: supUser2._id,
    staffId: 'SUP-1002',
    department: isDept._id,
    title: 'Dr.',
    qualifications: 'PhD Information Systems',
    specialization: 'Healthcare Informatics & Data Mining',
    researchInterests: ['Clinical NLP', 'Predictive Analytics', 'EHR Interoperability'],
    maxStudents: 6,
  });

  await Examiner.create({
    user: examinerUser._id,
    examinerId: 'EXM-2001',
    department: csDept._id,
    institution: 'Nordic Institute of Technology (External)',
    isExternal: true,
    specialization: 'Machine Learning & Formal Verification',
    qualifications: 'PhD, IEEE Senior Member',
  });

  const stu1 = await Student.create({
    user: stuUser1._id,
    studentId: 'PG-2026-001',
    department: csDept._id,
    faculty: csDept.faculty,
    program: 'MSc Computer Science',
    academicYear: '2026/2027',
    researchStatus: 'In Progress',
    assignedSupervisor: sup1._id,
    gpa: 3.88,
  });

  const stu2 = await Student.create({
    user: stuUser2._id,
    studentId: 'PG-2026-002',
    department: isDept._id,
    faculty: isDept.faculty,
    program: 'MSc Data Science',
    academicYear: '2026/2027',
    researchStatus: 'Proposal Stage',
    assignedSupervisor: sup2._id,
    gpa: 3.74,
  });

  const stu3 = await Student.create({
    user: stuUser3._id,
    studentId: 'PG-2026-003',
    department: eeDept._id,
    faculty: eeDept.faculty,
    program: 'MSc Electrical Engineering',
    academicYear: '2026/2027',
    researchStatus: 'Defense Scheduled',
    assignedSupervisor: sup1._id,
    gpa: 3.92,
  });

  await SupervisorAssignment.insertMany([
    { student: stu1._id, supervisor: sup1._id, assignedBy: coordinatorUser._id, role: 'Primary', status: 'Active' },
    { student: stu2._id, supervisor: sup2._id, assignedBy: coordinatorUser._id, role: 'Primary', status: 'Active' },
    { student: stu3._id, supervisor: sup1._id, assignedBy: coordinatorUser._id, role: 'Primary', status: 'Active' },
  ]);

  console.log('Seeding research proposals & reviews...');
  const prop1 = await ResearchProposal.create({
    student: stu1._id,
    department: csDept._id,
    title: 'Privacy-Preserving Federated Learning for Edge Healthcare IoT Networks',
    abstract:
      'This research proposes a lightweight differential privacy and secure aggregation protocol for federated learning across resource-constrained medical IoT devices.',
    background: 'Healthcare IoT devices generate sensitive telemetry data that cannot be centralized due to privacy regulations.',
    problemStatement: 'Existing federated learning frameworks suffer from high communication overhead and vulnerability to gradient inversion attacks on edge devices.',
    objectives: [
      'Design a quantized secure aggregation scheme for edge nodes',
      'Evaluate privacy-utility trade-offs under differential privacy budgets',
      'Benchmark latency and energy consumption on embedded testbeds',
    ],
    researchQuestions: [
      'How does adaptive gradient sparsification affect model convergence in non-IID medical datasets?',
    ],
    significance: 'Enables collaborative clinical AI training without exposing patient records.',
    scope: 'Focused on wearable ECG and glucose monitoring edge gateways.',
    methodology: 'Experimental simulation using PySyft and Flower frameworks with MIMIC-III derived edge partitions.',
    references: ['McMahan et al. (2017) Communication-Efficient Learning of Deep Networks', 'Kairouz et al. (2021) Advances in Federated Learning'],
    status: 'Approved',
    version: 1,
    assignedReviewers: [examinerUser._id, supUser1._id],
    submittedAt: new Date(Date.now() - 35 * 86400000),
    approvedAt: new Date(Date.now() - 25 * 86400000),
    history: [
      { status: 'Submitted', changedBy: stuUser1._id, comment: 'Initial submission' },
      { status: 'Under Review', changedBy: coordinatorUser._id, comment: 'Assigned to review panel' },
      { status: 'Approved', changedBy: coordinatorUser._id, comment: 'Unanimously approved by reviewers' },
    ],
  });

  const prop2 = await ResearchProposal.create({
    student: stu2._id,
    department: isDept._id,
    title: 'Transformer-Based Early Sepsis Risk Stratification Using Multimodal EHR Streams',
    abstract: 'A temporal attention architecture combining structured vitals and unstructured clinical notes.',
    background: 'Early sepsis detection reduces ICU mortality significantly.',
    problemStatement: 'Current scoring systems ignore unstructured nursing notes and irregular sampling intervals.',
    objectives: ['Build a multimodal temporal fusion model', 'Validate calibration across diverse patient cohorts'],
    researchQuestions: ['Does clinical note fusion improve AUROC 6 hours prior to onset?'],
    significance: 'Improves clinical decision support timeliness.',
    scope: 'Adult ICU admissions dataset.',
    methodology: 'Retrospective cohort study with temporal cross-validation.',
    references: ['Johnson et al. (2023) MIMIC-IV'],
    status: 'Under Review',
    version: 1,
    assignedReviewers: [examinerUser._id],
    submittedAt: new Date(Date.now() - 5 * 86400000),
    history: [
      { status: 'Submitted', changedBy: stuUser2._id, comment: 'Submitted for review' },
      { status: 'Under Review', changedBy: coordinatorUser._id, comment: 'Assigned to external examiner' },
    ],
  });

  await ProposalReview.create({
    proposal: prop1._id,
    reviewer: examinerUser._id,
    decision: 'Approved',
    score: 91,
    comments: 'Strong methodology and well-defined experimental evaluation plan.',
    strengths: 'Clear privacy threat model and realistic edge constraints.',
    weaknesses: 'Minor clarification needed on dataset partitioning.',
    recommendations: 'Proceed to implementation phase.',
    reviewedAt: new Date(Date.now() - 27 * 86400000),
  });

  console.log('Seeding research projects, milestones, progress reports & meetings...');
  const proj1 = await ResearchProject.create({
    title: prop1.title,
    description: prop1.abstract,
    student: stu1._id,
    supervisor: sup1._id,
    proposal: prop1._id,
    department: csDept._id,
    status: 'Active',
    progressPercentage: 65,
    startDate: new Date(Date.now() - 24 * 86400000),
    expectedEndDate: new Date(Date.now() + 90 * 86400000),
    history: [{ status: 'Active', note: 'Project initiated after proposal approval', updatedBy: coordinatorUser._id }],
  });

  const proj3 = await ResearchProject.create({
    title: 'Autonomous Microgrid Fault Isolation Using Graph Neural Networks',
    description: 'Real-time fault localization and islanding control in distributed renewable microgrids.',
    student: stu3._id,
    supervisor: sup1._id,
    department: eeDept._id,
    status: 'Defense Stage',
    progressPercentage: 95,
    startDate: new Date(Date.now() - 150 * 86400000),
    expectedEndDate: new Date(Date.now() + 14 * 86400000),
    history: [
      { status: 'Active', note: 'Project started', updatedBy: coordinatorUser._id },
      { status: 'Defense Stage', note: 'Thesis evaluated and defense scheduled', updatedBy: coordinatorUser._id },
    ],
  });

  await ResearchMilestone.insertMany([
    {
      project: proj1._id,
      title: 'Literature Review & Threat Model',
      description: 'Complete systematic review of federated learning privacy attacks.',
      dueDate: new Date(Date.now() - 10 * 86400000),
      status: 'Completed',
      completedAt: new Date(Date.now() - 11 * 86400000),
      order: 1,
    },
    {
      project: proj1._id,
      title: 'Secure Aggregation Prototype',
      description: 'Implement quantized aggregation in Python/Flower.',
      dueDate: new Date(Date.now() + 15 * 86400000),
      status: 'In Progress',
      order: 2,
    },
    {
      project: proj1._id,
      title: 'Edge Benchmark & Thesis Draft',
      description: 'Run Raspberry Pi edge benchmarks and draft Chapters 3-4.',
      dueDate: new Date(Date.now() + 45 * 86400000),
      status: 'Pending',
      order: 3,
    },
  ]);

  await ProgressReport.create({
    project: proj1._id,
    student: stu1._id,
    supervisor: sup1._id,
    reportType: 'Monthly',
    periodLabel: 'Month 1 - Literature & Architecture',
    summary: 'Completed systematic review of 42 papers and finalized secure aggregation protocol equations.',
    accomplishments: 'Finished Chapter 2 draft and set up Flower simulation cluster.',
    challenges: 'Non-IID convergence degradation under strict epsilon=1.0 privacy budget.',
    nextSteps: 'Test adaptive clipping threshold in Month 2.',
    completionPercentage: 65,
    supervisorFeedback: 'Excellent pace. Consider comparing against FedProx baseline in your next experiment.',
    recommendations: 'Prepare benchmark plots for next supervision meeting.',
    status: 'Reviewed',
    reviewedAt: new Date(Date.now() - 3 * 86400000),
  });

  await SupervisionMeeting.create({
    project: proj1._id,
    student: stu1._id,
    supervisor: sup1._id,
    scheduledDate: new Date(Date.now() + 3 * 86400000),
    durationMinutes: 45,
    mode: 'Online',
    locationOrLink: 'https://meet.university.edu/research-room-4',
    agenda: 'Review quantized aggregation convergence results and Chapter 3 structure',
    status: 'Scheduled',
    requestedBy: supUser1._id,
  });

  console.log('Seeding defense schedule & notifications...');
  await DefenseSchedule.create({
    project: proj3._id,
    student: stu3._id,
    defenseDate: new Date(Date.now() + 7 * 86400000),
    startTime: '10:00 AM',
    endTime: '11:30 AM',
    venue: 'Engineering Senate Hall B-204',
    mode: 'Hybrid',
    panelMembers: [
      { user: examinerUser._id, panelRole: 'External Examiner' },
      { user: supUser1._id, panelRole: 'Supervisor' },
      { user: coordinatorUser._id, panelRole: 'Chair' },
    ],
    status: 'Scheduled',
    outcome: 'Pending',
  });

  await Notification.insertMany([
    {
      recipient: stuUser1._id,
      sender: supUser1._id,
      type: 'Progress',
      title: 'Progress Report Reviewed',
      message: 'Prof. Marcus Thorne reviewed your Month 1 progress report.',
      link: '/supervision',
    },
    {
      recipient: stuUser1._id,
      sender: supUser1._id,
      type: 'Meeting',
      title: 'Upcoming Supervision Meeting',
      message: 'You have a supervision meeting scheduled in 3 days.',
      link: '/supervision',
    },
    {
      recipient: examinerUser._id,
      sender: coordinatorUser._id,
      type: 'Review',
      title: 'Proposal Pending Review',
      message: 'Daniel Okafor’s proposal is awaiting your evaluation.',
      link: '/proposals',
    },
    {
      recipient: stuUser3._id,
      sender: coordinatorUser._id,
      type: 'Defense',
      title: 'Thesis Defense Scheduled',
      message: 'Your thesis defense is scheduled at Engineering Senate Hall B-204.',
      link: '/defenses',
    },
  ]);

  await SystemSetting.insertMany([
    { key: 'academic_year_current', value: '2026/2027', description: 'Active university academic year', updatedBy: adminUser._id },
    { key: 'max_upload_size_mb', value: 20, description: 'Maximum thesis/proposal upload size in MB', updatedBy: adminUser._id },
    { key: 'proposal_review_days', value: 14, description: 'Target turnaround days for proposal review', updatedBy: adminUser._id },
  ]);

  await ActivityLog.create({
    user: adminUser._id,
    action: 'SYSTEM_SEED',
    resource: 'System',
    details: 'Initialized URTMS database with sample institutional records',
  });

  console.log('Seed completed successfully!');
  console.log('Demo Credentials (Password for all: Password@123):');
  console.log('  Admin:       admin@university.edu');
  console.log('  Coordinator: coordinator@university.edu');
  console.log('  Supervisor:  supervisor@university.edu');
  console.log('  Student:     student@university.edu');
  console.log('  Examiner:    examiner@university.edu');
  await mongoose.disconnect();
};

seedDatabase().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
