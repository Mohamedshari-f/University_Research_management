# University Research and Thesis Management System (URTMS) — Architecture & Design

## 1. System Architecture

URTMS follows a decoupled **3-tier client-server architecture**:

- **Presentation Layer (Frontend)**: React 18 + Vite SPA styled with Tailwind CSS, using React Router DOM v6 for role-protected routing, Context API for authentication and notification state, React Hook Form for validated forms, Axios (with JWT request/response interceptors) for API communication, Recharts for analytics visualizations, and `react-hot-toast` for feedback.
- **Application Layer (Backend)**: Node.js + Express.js RESTful API organized into `config/`, `models/`, `controllers/`, `routes/`, `middleware/`, `services/`, `validators/`, and `utils/`. Secured with Helmet, CORS, Express Rate Limit, JWT authentication, bcryptjs password hashing, and Multer file validation.
- **Data Layer (Database & Storage)**: MongoDB with Mongoose ODM enforcing schema validation, unique compound indexes, timestamps (`createdAt`, `updatedAt`), and ObjectId references across 18+ collections, plus structured local file storage under `backend/uploads/` tracked via the `Documents` collection.

---

## 2. Role-Permission Matrix (RBAC)

| Module / Capability | System Admin (`admin`) | Research Coordinator (`coordinator`) | Student (`student`) | Research Supervisor (`supervisor`) | Reviewer / Examiner (`examiner`) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Dashboard (Role-Scoped)** | System-wide stats & logs | Institutional research stats | Personal research progress | Assigned students & projects | Assigned reviews & defenses |
| **User Accounts & Roles** | Full CRUD, activate/deactivate | Read-only (students/supervisors) | Own profile only | Own profile only | Own profile only |
| **Departments & Programs** | Full CRUD | Read | Read | Read | Read |
| **System Settings & Activity Logs** | Full access & backups | Read | — | — | — |
| **Student Management** | Full CRUD | Full CRUD + assign supervisor | View own record | View assigned students | — |
| **Supervisor Management** | Full CRUD | Full CRUD + workload view | View assigned supervisor | View/update own profile | — |
| **Research Proposals** | Read all | Read all, status override | Create, edit draft, submit, resubmit | View assigned student proposals | View assigned proposals |
| **Proposal Review & Approval** | Read all | Assign reviewers, approve/reject | View feedback on own proposals | Review & recommend revisions | Evaluate & submit review |
| **Research Projects & Milestones** | Full CRUD | Full CRUD | View own project & milestones | Manage milestones for assigned | View assigned |
| **Progress Reports & Meetings** | Read all | Monitor all | Submit reports, request meetings | Review reports, schedule/log meetings | — |
| **Thesis Submissions** | Read all | Read all, manage workflow | Upload chapters & final thesis | Review chapters, recommend final | View assigned theses |
| **Thesis Evaluation & Examiners** | Read all | Assign examiners, finalize | View own evaluation results | View feedback | Submit marks, grades, feedback |
| **Defense Management** | Read all | Schedule, assign panel, record outcome | View own defense schedule | View assigned student defenses | View assigned & submit outcome |
| **Document Management** | Full access | Read/download institutional docs | Upload & download own docs | Download assigned docs | Download assigned docs |
| **Notifications** | Receive & manage own | Receive & manage own | Receive & manage own | Receive & manage own | Receive & manage own |
| **Reports & Analytics (PDF/Excel)** | Full institutional reports | Full institutional reports | — | Assigned student reports | — |

---

## 3. Database Schema & Entity Relationships

### Core Identity & Organization
1. **`users`**: `_id`, `firstName`, `lastName`, `email` (unique, indexed), `password` (bcrypt hashed, `select: false`), `role` (`admin` | `coordinator` | `student` | `supervisor` | `examiner`), `phone`, `avatar`, `department` (ref `Department`), `isActive`, `lastLogin`, `timestamps`.
2. **`departments`**: `_id`, `name` (unique), `code` (unique, indexed), `faculty`, `headOfDepartment`, `programs` (`[{ name, degreeLevel, durationYears }]`), `description`, `isActive`, `timestamps`.
3. **`students`**: `_id`, `user` (ref `User`, unique), `studentId` (unique, indexed), `department` (ref `Department`), `program`, `academicYear`, `enrollmentDate`, `researchStatus` (`Not Started` | `Proposal Stage` | `In Progress` | `Thesis Submitted` | `Defense Scheduled` | `Completed`), `assignedSupervisor` (ref `Supervisor`), `gpa`, `timestamps`.
4. **`supervisors`**: `_id`, `user` (ref `User`, unique), `staffId` (unique, indexed), `department` (ref `Department`), `title`, `qualifications`, `specialization`, `researchInterests` (`[String]`), `maxStudents`, `isAvailable`, `timestamps`.
5. **`examiners`**: `_id`, `user` (ref `User`, unique), `examinerId` (unique, indexed), `department` (ref `Department`), `institution`, `isExternal`, `specialization`, `qualifications`, `timestamps`.

### Proposal & Assignment Workflow
6. **`researchproposals`**: `_id`, `student` (ref `Student`, indexed), `department` (ref `Department`), `title`, `abstract`, `background`, `problemStatement`, `objectives` (`[String]`), `researchQuestions` (`[String]`), `significance`, `scope`, `methodology`, `references` (`[String]`), `status` (`Draft` | `Submitted` | `Under Review` | `Revision Required` | `Approved` | `Rejected`), `version`, `assignedReviewers` (`[ref User]`), `documents` (`[ref Document]`), `submittedAt`, `approvedAt`, `history` (`[{ status, changedBy, comment, changedAt }]`), `timestamps`.
7. **`proposalreviews`**: `_id`, `proposal` (ref `ResearchProposal`, indexed), `reviewer` (ref `User`, indexed), `decision` (`Pending` | `Approved` | `Revision Required` | `Rejected`), `score`, `comments`, `strengths`, `weaknesses`, `recommendations`, `reviewedAt`, `timestamps`.
8. **`supervisorassignments`**: `_id`, `student` (ref `Student`, indexed), `supervisor` (ref `Supervisor`, indexed), `assignedBy` (ref `User`), `role` (`Primary` | `Co-Supervisor`), `status` (`Active` | `Completed` | `Reassigned`), `assignedAt`, `notes`, `timestamps`.

### Research Execution & Supervision
9. **`researchprojects`**: `_id`, `title`, `description`, `student` (ref `Student`, unique/indexed), `supervisor` (ref `Supervisor`, indexed), `proposal` (ref `ResearchProposal`), `department` (ref `Department`), `status` (`Active` | `On Hold` | `Thesis Review` | `Defense Stage` | `Completed`), `progressPercentage`, `startDate`, `expectedEndDate`, `actualEndDate`, `history` (`[{ status, note, updatedBy, updatedAt }]`), `timestamps`.
10. **`researchmilestones`**: `_id`, `project` (ref `ResearchProject`, indexed), `title`, `description`, `dueDate`, `status` (`Pending` | `In Progress` | `Completed` | `Overdue`), `completedAt`, `order`, `timestamps`.
11. **`progressreports`**: `_id`, `project` (ref `ResearchProject`, indexed), `student` (ref `Student`), `supervisor` (ref `Supervisor`), `reportType` (`Weekly` | `Monthly` | `Milestone`), `periodLabel`, `summary`, `accomplishments`, `challenges`, `nextSteps`, `completionPercentage`, `supervisorFeedback`, `recommendations`, `status` (`Submitted` | `Reviewed` | `Needs Attention`), `reviewedAt`, `documents` (`[ref Document]`), `timestamps`.
12. **`supervisionmeetings`**: `_id`, `project` (ref `ResearchProject`, indexed), `student` (ref `Student`), `supervisor` (ref `Supervisor`), `scheduledDate`, `durationMinutes`, `mode` (`In-Person` | `Online`), `locationOrLink`, `agenda`, `notes`, `actionItems` (`[String]`), `status` (`Scheduled` | `Completed` | `Cancelled`), `requestedBy` (ref `User`), `timestamps`.

### Thesis, Evaluation & Defense
13. **`thesissubmissions`**: `_id`, `project` (ref `ResearchProject`, indexed), `student` (ref `Student`, indexed), `submissionType` (`Chapter` | `Final Thesis` | `Revised Final`), `chapterNumber`, `title`, `abstract`, `version`, `document` (ref `Document`), `status` (`Submitted` | `Under Review` | `Corrections Required` | `Supervisor Approved` | `Examiner Approved` | `Final Approved`), `supervisorComments`, `correctionNotes`, `submittedAt`, `timestamps`.
14. **`thesisreviews`**: `_id`, `thesis` (ref `ThesisSubmission`, indexed), `reviewer` (ref `User`), `reviewerRole` (`supervisor` | `examiner`), `decision` (`Pending` | `Approved` | `Corrections Required` | `Rejected`), `comments`, `correctionsList` (`[String]`), `reviewedAt`, `timestamps`.
15. **`evaluations`**: `_id`, `thesis` (ref `ThesisSubmission`, indexed), `project` (ref `ResearchProject`), `examiner` (ref `User`), `criteriaScores` (`{ originality, methodology, literatureReview, analysis, presentation }`), `totalMarks`, `maxMarks`, `grade`, `decision` (`Pass` | `Pass with Minor Corrections` | `Pass with Major Corrections` | `Fail`), `feedback`, `evaluatedAt`, `timestamps`.
16. **`defenseschedules`**: `_id`, `project` (ref `ResearchProject`, indexed), `student` (ref `Student`), `thesis` (ref `ThesisSubmission`), `defenseDate`, `startTime`, `endTime`, `venue`, `mode` (`In-Person` | `Hybrid` | `Online`), `panelMembers` (`[{ user: ref User, panelRole: String }]`), `status` (`Scheduled` | `Completed` | `Postponed` | `Cancelled`), `outcome` (`Pending` | `Passed` | `Passed with Corrections` | `Deferred` | `Failed`), `finalGrade`, `recommendations`, `minutes`, `timestamps`.

### Cross-Cutting Modules
17. **`documents`**: `_id`, `title`, `originalName`, `fileName`, `filePath`, `mimeType`, `fileSize`, `category` (`Proposal` | `Thesis Chapter` | `Final Thesis` | `Progress Report` | `Review Feedback` | `Evaluation` | `Approval Record` | `Defense Document`), `uploadedBy` (ref `User`, indexed), `relatedModel`, `relatedId`, `version`, `timestamps`.
18. **`notifications`**: `_id`, `recipient` (ref `User`, indexed), `sender` (ref `User`), `type` (`Proposal` | `Review` | `Assignment` | `Progress` | `Meeting` | `Thesis` | `Evaluation` | `Defense` | `Deadline` | `System`), `title`, `message`, `link`, `isRead` (indexed), `readAt`, `timestamps`.
19. **`activitylogs`** *(Admin audit trail)*: `_id`, `user` (ref `User`), `action`, `resource`, `resourceId`, `details`, `ipAddress`, `timestamps`.
20. **`systemsettings`** *(Admin configuration)*: `_id`, `key` (unique), `value`, `description`, `updatedBy` (ref `User`), `timestamps`.
