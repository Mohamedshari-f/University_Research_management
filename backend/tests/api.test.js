const assert = require('assert');
const http = require('http');
const connectDB = require('../config/db');
const app = require('../server');

let server;
let baseUrl;

const request = async (method, path, body = null, token = null) => {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await res.json();
  return { status: res.status, data };
};

const loginAs = async (email) => {
  const res = await request('POST', '/api/auth/login', {
    email,
    password: 'Password@123',
  });
  assert.strictEqual(res.status, 200, `Expected 200 login for ${email}, got ${res.status}`);
  return res.data.data;
};

const runTests = async () => {
  await connectDB();
  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });

  console.log(`Running URTMS integration tests against ${baseUrl}...`);

  // 1. Health check
  const health = await request('GET', '/api/health');
  assert.strictEqual(health.status, 200);
  assert.strictEqual(health.data.status, 'healthy');
  console.log('  [PASS] Health endpoint');

  // 2. Invalid login rejected
  const badLogin = await request('POST', '/api/auth/login', {
    email: 'admin@university.edu',
    password: 'WrongPassword',
  });
  assert.strictEqual(badLogin.status, 401);
  console.log('  [PASS] Invalid credentials rejected with 401');

  // 3. Login across all 5 roles
  const admin = await loginAs('admin@university.edu');
  const coordinator = await loginAs('coordinator@university.edu');
  const supervisor = await loginAs('supervisor@university.edu');
  const student = await loginAs('student@university.edu');
  const examiner = await loginAs('examiner@university.edu');
  console.log('  [PASS] All 5 roles authenticated via JWT');

  // 4. RBAC Enforcement checks
  const stuAdminAttempt = await request('GET', '/api/admin/users', null, student.token);
  assert.strictEqual(stuAdminAttempt.status, 403);
  const stuReportAttempt = await request('GET', '/api/reports/overview', null, student.token);
  assert.strictEqual(stuReportAttempt.status, 403);
  const adminUsers = await request('GET', '/api/admin/users', null, admin.token);
  assert.strictEqual(adminUsers.status, 200);
  console.log('  [PASS] RBAC enforcement verified (403 for unauthorized roles)');

  // 5. Dashboard summary
  const dash = await request('GET', '/api/dashboard/summary', null, coordinator.token);
  assert.strictEqual(dash.status, 200);
  assert.ok(dash.data.data.metrics.totalStudents >= 1);
  console.log('  [PASS] Dashboard summary returns live MongoDB metrics');

  // 6. Proposal submission -> Reviewer assignment -> Review -> Approval workflow
  const createProp = await request(
    'POST',
    '/api/proposals',
    {
      title: 'Automated Integration Test Proposal',
      abstract: 'Testing end-to-end proposal lifecycle.',
      background: 'Academic background context.',
      problemStatement: 'Problem statement for integration test.',
      objectives: ['Objective 1', 'Objective 2'],
      significance: 'High academic significance.',
      scope: 'University scope.',
      methodology: 'Empirical evaluation.',
      submitNow: true,
    },
    student.token
  );
  assert.strictEqual(createProp.status, 201);
  const proposalId = createProp.data.data._id;

  const assignRev = await request(
    'POST',
    `/api/proposals/${proposalId}/assign-reviewers`,
    { reviewerIds: [examiner.user._id] },
    coordinator.token
  );
  assert.strictEqual(assignRev.status, 200);

  const exReview = await request(
    'POST',
    `/api/proposals/${proposalId}/review`,
    { decision: 'Approved', score: 92, comments: 'Excellent proposal' },
    examiner.token
  );
  assert.strictEqual(exReview.status, 200);

  const coordApprove = await request(
    'POST',
    `/api/proposals/${proposalId}/review`,
    { decision: 'Approved', finalizeStatus: 'Approved', comments: 'Approved by coordinator' },
    coordinator.token
  );
  assert.strictEqual(coordApprove.status, 200);
  assert.strictEqual(coordApprove.data.data.proposalStatus, 'Approved');
  console.log('  [PASS] End-to-end Proposal -> Review -> Approval workflow');

  // 7. Reports & Notifications
  const reports = await request('GET', '/api/reports/overview?reportType=departments', null, coordinator.token);
  assert.strictEqual(reports.status, 200);
  assert.ok(reports.data.data.rows.length >= 1);

  const notifs = await request('GET', '/api/notifications', null, student.token);
  assert.strictEqual(notifs.status, 200);
  assert.ok(notifs.data.data.notifications.length >= 1);
  console.log('  [PASS] Reports and Notifications endpoints verified');

  // 8. University Settings, Student Profile, Supervisor Profile & Own Profile
  const uniPublic = await request('GET', '/api/university');
  assert.strictEqual(uniPublic.status, 200);
  assert.ok(uniPublic.data.data.universityName);

  const uniStudentAttempt = await request(
    'PUT',
    '/api/university',
    { universityName: 'Unauthorized Change' },
    student.token
  );
  assert.strictEqual(uniStudentAttempt.status, 403);

  const uniAdminUpdate = await request(
    'PUT',
    '/api/university',
    { shortName: 'URTMS', motto: 'Advancing Knowledge Through Rigorous Inquiry' },
    admin.token
  );
  assert.strictEqual(uniAdminUpdate.status, 200);

  const studentsList = await request('GET', '/api/students', null, admin.token);
  assert.strictEqual(studentsList.status, 200);
  const firstStudentId = studentsList.data.data[0]._id;
  const studentDetail = await request('GET', `/api/students/${firstStudentId}`, null, admin.token);
  assert.strictEqual(studentDetail.status, 200);
  assert.ok(Array.isArray(studentDetail.data.data.history.documents));

  const supsList = await request('GET', '/api/supervisors', null, admin.token);
  assert.strictEqual(supsList.status, 200);
  const firstSupId = supsList.data.data[0]._id;
  const supDetail = await request('GET', `/api/supervisors/${firstSupId}`, null, admin.token);
  assert.strictEqual(supDetail.status, 200);
  assert.ok(supDetail.data.data.stats);

  const ownProfileUpdate = await request(
    'PUT',
    '/api/auth/profile',
    { phone: '+1-555-0199', nationality: 'International' },
    student.token
  );
  assert.strictEqual(ownProfileUpdate.status, 200);
  console.log('  [PASS] University Settings, Student/Supervisor Full Profiles & RBAC verified');

  // Cleanup test proposal
  const mongoose = require('mongoose');
  await mongoose.model('ResearchProposal').findByIdAndDelete(proposalId);
  await mongoose.model('ProposalReview').deleteMany({ proposal: proposalId });

  server.close();
  await mongoose.disconnect();
  console.log('All integration tests passed!');
};

runTests().catch((err) => {
  console.error('Test failed:', err);
  if (server) server.close();
  process.exit(1);
});
